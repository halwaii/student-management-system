import json
from pathlib import Path

from django.db import DataError, IntegrityError, OperationalError, connection, transaction
from django.http import Http404
from rest_framework import serializers
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .errors import AccountConflict, ServiceUnavailable
from .views import PrivateView


MODULES = json.loads(Path(__file__).with_name('campus_fields.json').read_text(encoding='utf-8'))


def field_serializer(kind, length, optional):
    options = {'required': not optional, 'allow_null': optional}
    if isinstance(kind, list):
        return serializers.ChoiceField(kind, **options)
    if kind == 'boolean':
        return serializers.BooleanField(**options)
    if kind == 'date':
        return serializers.DateField(**options)
    if kind in MODULES or kind == 'number':
        return serializers.IntegerField(min_value=1 if kind in MODULES else -2147483648,
                                        max_value=2147483647, **options)
    if kind == 'digits':
        return serializers.RegexField(r'^(0|[1-9][0-9]{0,18})$', **options)
    if kind == 'email':
        return serializers.EmailField(max_length=length, **options)
    return serializers.CharField(max_length=length, **options)


def quote(name):
    return connection.ops.quote_name(name)


def snapshot(cursor):
    records = {}
    for module, (table, pk, fields) in MODULES.items():
        keys = ', '.join(quote(field[0]) for field in fields)
        cursor.execute(f'SELECT {quote(pk)}, {keys} FROM {quote(table)} ORDER BY {quote(pk)}')
        rows = []
        for identifier, *values in cursor.fetchall():
            row = {'id': str(identifier)}
            for (key, _, kind, *_), value in zip(fields, values):
                if value is None:
                    row[key] = ''
                elif kind == 'boolean':
                    row[key] = 'true' if value else 'false'
                elif kind == 'date':
                    row[key] = value.isoformat()
                elif isinstance(kind, str) and (kind in MODULES or kind == 'digits'):
                    row[key] = str(value)
                else:
                    row[key] = value
            labels = ('dept_name', 'course_Name', 'faculty_name', 'subject_name', 'CLASS_NAME',
                      'exam_name', 'book_title', 'student_name')
            row.setdefault('name', next((row[key] for key in labels if row.get(key)), f'#{identifier}'))
            rows.append(row)
        records[module] = rows
    return {'records': records}


def values_for_write(cursor, module, fields, data, identifier):
    if not isinstance(data, dict):
        raise ValidationError({'detail': 'Send a record object.'})
    definitions = {}
    cleaned = dict(data)
    for key, label, kind, *options in fields:
        length = options[0] if options else 0
        optional = len(options) > 1 and options[1]
        definitions[key] = field_serializer(kind, length, optional)
        if optional and cleaned.get(key) == '':
            cleaned[key] = None
    if set(cleaned) - definitions.keys():
        raise ValidationError({'detail': 'The request contains unsupported fields.'})
    if not cleaned:
        raise ValidationError({'detail': 'Send at least one editable field.'})
    form = type('CampusRecordSerializer', (serializers.Serializer,), definitions)
    form = form(data=cleaned, partial=identifier is not None)
    form.is_valid(raise_exception=True)
    values = dict(form.validated_data)
    for key, label, kind, *_ in fields:
        if isinstance(kind, str) and kind in MODULES and values.get(key) is not None:
            target, target_pk, _ = MODULES[kind]
            cursor.execute(f'SELECT 1 FROM {quote(target)} WHERE {quote(target_pk)} = %s FOR SHARE', [values[key]])
            if not cursor.fetchone():
                raise ValidationError({key: f'Select an existing {label.lower()}.'})
    if module == 'enrollment':
        columns = connection.introspection.get_table_description(cursor, 'enrollment')
        if any(column.name.lower() == 'dept_id' for column in columns):
            if values.get('student_id'):
                cursor.execute('SELECT dept_id FROM student WHERE student_id = %s', [values['student_id']])
                values['dept_id'] = cursor.fetchone()[0]
            elif identifier is None:
                raise ValidationError({'student_id': 'Select a student for this enrollment.'})
    return values


class CampusRecordsView(PrivateView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        with connection.cursor() as cursor:
            return Response(snapshot(cursor))


def ensure_unreferenced(cursor, module, identifier):
    # Some existing installations lack the foreign keys declared in schema.sql.
    for table, _, fields in MODULES.values():
        for column, _, kind, *_ in fields:
            if kind == module:
                cursor.execute(f'SELECT 1 FROM {quote(table)} WHERE {quote(column)} = %s LIMIT 1', [identifier])
                if cursor.fetchone():
                    raise AccountConflict('This record is referenced by other campus records.')


class CampusRecordWriteView(PrivateView):
    permission_classes = [IsAdminUser]

    def post(self, request, module, identifier=None):
        if identifier is not None:
            raise MethodNotAllowed(request.method)
        return self.write(request, module)

    def patch(self, request, module, identifier=None):
        if identifier is None:
            raise MethodNotAllowed(request.method)
        return self.write(request, module, identifier)

    def delete(self, request, module, identifier=None):
        if identifier is None:
            raise MethodNotAllowed(request.method)
        return self.write(request, module, identifier)

    def write(self, request, module, identifier=None):
        if module not in MODULES:
            raise Http404
        table, pk, fields = MODULES[module]
        creating = identifier is None
        with connection.cursor() as cursor:
            lock_name = f'campusdesk.{table}'
            if creating:
                cursor.execute('SELECT GET_LOCK(%s, 5)', [lock_name])
                if cursor.fetchone()[0] != 1:
                    raise ServiceUnavailable('This module is busy. Try again.')
            try:
                with transaction.atomic():
                    if not creating:
                        cursor.execute(f'SELECT 1 FROM {quote(table)} WHERE {quote(pk)} = %s FOR UPDATE', [identifier])
                        if not cursor.fetchone():
                            raise Http404
                    if request.method == 'DELETE':
                        ensure_unreferenced(cursor, module, identifier)
                        cursor.execute(f'DELETE FROM {quote(table)} WHERE {quote(pk)} = %s', [identifier])
                    else:
                        values = values_for_write(cursor, module, fields, request.data, identifier)
                        if creating:
                            cursor.execute(f'SELECT COALESCE(MAX({quote(pk)}), 0) + 1 FROM {quote(table)}')
                            values[pk] = cursor.fetchone()[0]
                            columns = ', '.join(map(quote, values))
                            placeholders = ', '.join(['%s'] * len(values))
                            cursor.execute(f'INSERT INTO {quote(table)} ({columns}) VALUES ({placeholders})',
                                           list(values.values()))
                        else:
                            assignments = ', '.join(f'{quote(key)} = %s' for key in values)
                            cursor.execute(f'UPDATE {quote(table)} SET {assignments} WHERE {quote(pk)} = %s',
                                           [*values.values(), identifier])
                    result = snapshot(cursor)
            except IntegrityError as error:
                message = {
                    1062: 'A record with the same unique value already exists.',
                    1451: 'This record is referenced by other records. Remove those links before deleting it.',
                    1452: 'A selected related record no longer exists.',
                }.get(error.args[0], 'The record violates a database constraint.')
                return Response({'detail': message}, status=409)
            except DataError:
                raise ValidationError({'detail': 'A field exceeds the database limit.'}) from None
            except OperationalError as error:
                if error.args[0] == 3819:
                    raise ValidationError({'detail': 'A field value violates a campus record rule.'}) from None
                raise
            finally:
                if creating:
                    cursor.execute('SELECT RELEASE_LOCK(%s)', [lock_name])
        return Response(result, status=201 if creating else 200)
