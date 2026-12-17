from django.db import migrations


def ensure_fee_student(apps, schema_editor):
    connection = schema_editor.connection
    if connection.vendor == 'mysql':
        with connection.cursor() as cursor:
            columns = connection.introspection.get_table_description(cursor, 'fees')
            if not any(column.name.lower() == 'student_id' for column in columns):
                cursor.execute(
                    'ALTER TABLE fees ADD COLUMN student_id INT NULL, '
                    'ADD CONSTRAINT campusdesk_fee_student_fk FOREIGN KEY (student_id) REFERENCES student(student_id)'
                )


class Migration(migrations.Migration):
    dependencies = [('accounts', '0002_enrollment_semester')]
    operations = [migrations.RunPython(ensure_fee_student, migrations.RunPython.noop)]
