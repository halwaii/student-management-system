from django.db import migrations


KEYS = [('student', 'student_id'), ('DEPARTMENT', 'dept_id'), ('COURSE', 'course_id'),
        ('faculty', 'faculty_id'), ('subjects', 'subject_id'), ('CLASSROOM', 'CLASS_ID'),
        ('enrollment', 'enrollment_id'), ('fees', 'fees_id'), ('Examination', 'exam_id'),
        ('Result', 'result_id'), ('Library', 'issue_id'), ('Attendance', 'attendance_id')]


def generated_ids(apps, schema_editor):
    connection = schema_editor.connection
    if connection.vendor != 'mysql':
        return
    with connection.cursor() as cursor:
        changes = []
        for table, key in KEYS:
            cursor.execute('SELECT COLUMN_TYPE, COLUMN_KEY, EXTRA FROM information_schema.columns '
                           'WHERE TABLE_SCHEMA=DATABASE() AND (BINARY TABLE_NAME=%s OR '
                           '(@@lower_case_table_names <> 0 AND LOWER(TABLE_NAME)=LOWER(%s))) AND COLUMN_NAME=%s',
                           [table, table, key])
            column = cursor.fetchone()
            if not column or column[1] != 'PRI' or column[0] not in ('int', 'int unsigned'):
                raise RuntimeError(f'Check the primary key on {table} before migrating.')
            if 'auto_increment' not in column[2]:
                changes.append((table, key, column[0]))
        cursor.execute('SELECT @@SESSION.foreign_key_checks')
        original = cursor.fetchone()[0]
        try:
            cursor.execute('SET SESSION foreign_key_checks=0')
            for table, key, kind in changes:
                cursor.execute(f'ALTER TABLE `{table}` MODIFY `{key}` {kind} NOT NULL AUTO_INCREMENT')
        finally:
            cursor.execute('SET SESSION foreign_key_checks=%s', [original])


class Migration(migrations.Migration):
    atomic = False
    dependencies = [('accounts', '0003_fee_student_reference')]
    operations = [migrations.RunPython(generated_ids)]
