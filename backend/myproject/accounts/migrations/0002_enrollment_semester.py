from django.db import migrations


def ensure_semester(apps, schema_editor):
    connection = schema_editor.connection
    if connection.vendor == 'mysql':
        with connection.cursor() as cursor:
            columns = connection.introspection.get_table_description(cursor, 'enrollment')
            if not any(column.name.lower() == 'semester' for column in columns):
                cursor.execute('ALTER TABLE enrollment ADD COLUMN semester INT NULL')


class Migration(migrations.Migration):
    dependencies = [('accounts', '0001_initial')]
    operations = [migrations.RunPython(ensure_semester, migrations.RunPython.noop)]
