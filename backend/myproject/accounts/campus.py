import hashlib
import json
from pathlib import Path

from django.db import IntegrityError, connection, transaction
from django.http import Http404
from rest_framework import serializers
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .errors import AccountConflict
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


LABELS = {
    'students': 'name', 'departments': 'dept_name', 'courses': 'course_Name',
    'faculty': 'faculty_name', 'subjects': 'subject_name', 'classrooms': 'CLASS_NAME',
    'enrollment': 'student_name', 'fees': 'student_name', 'examinations': 'exam_name',
    'results': 'student_Fname', 'library': 'book_title', 'attendance': 'attendance_id',
}
MINIMUM = {'age': 18, 'FEES': 1, 'CAPACITY': 1, 'FLOOR_NUMBER': 0, 'total_lectures': 0}


def serialize(module, result):
    _, _, fields = MODULES[module]
    row = {'id': str(result[0])}
    for (key, _, kind, *_), value in zip(fields, result[1:]):
        if value is None:
            value = ''
        elif kind == 'boolean':
            value = 'true' if value else 'false'
        elif kind == 'date':
            value = value.isoformat()
        elif isinstance(kind, str) and (kind in MODULES or kind == 'digits'):
            value = str(value)
        row[key] = value
    row['name'] = row.get(LABELS[module]) or '#' + row['id']
    row['version'] = hashlib.sha256(json.dumps(row, sort_keys=True, default=str).encode()).hexdigest()
    return row


def select_columns(module):
    _, pk, fields = MODULES[module]
    return ', '.join('r.' + quote(k) for k in [pk, *(field[0] for field in fields)])


def read_one(cursor, module, identifier, lock=False):
    table, pk, _ = MODULES[module]
    cursor.execute(f'SELECT {select_columns(module)} FROM {quote(table)} r WHERE r.{quote(pk)} = %s'
                   + (' FOR UPDATE' if lock else ''), [identifier])
    result = cursor.fetchone()
    if result is None:
        raise Http404
    return serialize(module, result)


def list_page(cursor, module, params):
    table, pk, fields = MODULES[module]
    try:
        page = max(1, int(params.get('page', 1)))
        size = min(100, max(1, int(params.get('page_size', 10))))
    except ValueError:
        raise ValidationError({'page': ['Use integer page and page_size values.']}) from None
    joins, names, labels, conditions, args = [], [], [], [], []
    for key, _, kind, *_ in fields:
        column = 'r.' + quote(key)
        names.append(column)
        if isinstance(kind, str) and kind in MODULES:
            related, related_pk, _ = MODULES[kind]
            alias = 'j' + str(len(joins))
            joins.append(f'LEFT JOIN {quote(related)} {alias} ON {column} = {alias}.{quote(related_pk)}')
            labels.append((key, f'{alias}.{quote(LABELS[kind])}'))
        if key in params:
            conditions.append(column + ' = %s')
            args.append(params[key])
    if term := params.get('q', '').strip():
        expressions = [f'LOCATE(%s, CAST({column} AS CHAR)) > 0' for column in
                       [*names, 'r.' + quote(pk), *(col for _, col in labels)]]
        conditions.append('(' + ' OR '.join(expressions) + ')')
        args.extend([term] * len(expressions))
    source = f' FROM {quote(table)} r ' + ' '.join(joins)
    if conditions:
        source += ' WHERE ' + ' AND '.join(conditions)
    cursor.execute('SELECT COUNT(*)' + source, args)
    count = cursor.fetchone()[0]
    page = min(page, max(1, (count + size - 1) // size))
    cols = ', '.join([select_columns(module), *(col for _, col in labels)])
    cursor.execute('SELECT ' + cols + source + f' ORDER BY r.{quote(pk)} DESC LIMIT %s OFFSET %s',
                   [*args, size, (page - 1) * size])
    rows = []
    for result in cursor.fetchall():
        row = serialize(module, result)
        row['labels'] = {key: str(label) if label is not None else ''
                         for (key, _), label in zip(labels, result[len(fields) + 1:])}
        rows.append(row)
    return {'results': rows, 'count': count, 'page': page, 'page_size': size}


def values_for_write(cursor, module, fields, data, identifier):
    if not isinstance(data, dict):
        raise ValidationError({'detail': 'Send a record object.'})
    definitions = {}
    cleaned = dict(data)
    for key, label, kind, *options in fields:
        length = options[0] if options else 0
        optional = len(options) > 1 and options[1]
        definitions[key] = field_serializer(kind, length, optional)
        if key in MINIMUM:
            definitions[key] = serializers.IntegerField(required=not optional, allow_null=optional,
                                                        min_value=MINIMUM[key], max_value=2147483647)
        if optional and cleaned.get(key) == '':
            cleaned[key] = None
    if set(cleaned) - definitions.keys():
        raise ValidationError({'detail': 'The request contains unsupported fields.'})
    if not cleaned and identifier is not None:
        raise ValidationError({'detail': 'Send at least one editable field.'})
    form = type('CampusRecordSerializer', (serializers.Serializer,), definitions)
    form = form(data=cleaned, partial=identifier is not None)
    form.is_valid(raise_exception=True)
    values = dict(form.validated_data)
    for key, label, kind, *_ in fields:
        if kind == 'digits' and values.get(key) and int(values[key]) > 9223372036854775807:
            raise ValidationError({key: ['Value exceeds the supported phone number range.']})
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

    def get(self, request, module, identifier=None):
        if module not in MODULES:
            raise Http404
        with connection.cursor() as cursor:
            if identifier is not None:
                return Response(read_one(cursor, module, identifier))
            return Response(list_page(cursor, module, request.query_params))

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
        try:
            with transaction.atomic(), connection.cursor() as cursor:
                if not creating:
                    current = read_one(cursor, module, identifier, lock=True)
                    if not request.headers.get('If-Match'):
                        return Response({'detail': 'Provide the record version in If-Match.'}, status=428)
                    if request.headers['If-Match'] != '"' + current['version'] + '"':
                        return Response({'detail': 'This record changed. Cancel and reopen it to review the latest values.'}, status=412)
                if request.method == 'DELETE':
                    ensure_unreferenced(cursor, module, identifier)
                    cursor.execute(f'DELETE FROM {quote(table)} WHERE {quote(pk)} = %s', [identifier])
                    return Response(status=204)
                values = values_for_write(cursor, module, fields, request.data, identifier)
                if creating:
                    columns = ', '.join(map(quote, values))
                    placeholders = ', '.join(['%s'] * len(values))
                    cursor.execute(f'INSERT INTO {quote(table)} ({columns}) VALUES ({placeholders})', list(values.values()))
                    identifier = cursor.lastrowid
                else:
                    assignments = ', '.join(f'{quote(key)} = %s' for key in values)
                    cursor.execute(f'UPDATE {quote(table)} SET {assignments} WHERE {quote(pk)} = %s',
                                   [*values.values(), identifier])
                row = read_one(cursor, module, identifier)
                return Response(row, status=201 if creating else 200, headers={'ETag': '"' + row['version'] + '"'})
        except IntegrityError as error:
            if error.args[0] == 1062:
                index = str(error.args[1]).rsplit("'", 2)[1].split('.')[-1]
                key = next((f[0] for f in fields if f[0].lower() == index.lower()), 'non_field_errors')
                raise ValidationError({key: ['This value or combination already exists.']}) from None
            if error.args[0] in (1451, 1452):
                raise AccountConflict('This record has a conflicting relationship.') from None
            raise
