from pathlib import Path
import re

from django.core.management.base import BaseCommand, CommandError
from django.db import connection


class Command(BaseCommand):
    help = 'Create the bundled campus tables in an empty configured MySQL database.'

    def handle(self, **options):
        if connection.vendor != 'mysql':
            raise CommandError('Select the MySQL database first.')
        schema = Path(__file__).resolve().parents[5] / 'schema.sql'
        statements = [part.strip() for part in schema.read_text().split(';') if part.strip().startswith('CREATE TABLE')]
        expected = {re.match(r'CREATE TABLE (\w+)', sql)[1].lower() for sql in statements}
        if len(expected) != 14:
            raise CommandError('Unexpected schema.sql structure.')
        with connection.cursor() as cursor:
            cursor.execute("SELECT GET_LOCK(CONCAT('campusdesk.init.', LEFT(DATABASE(), 40)), 30)")
            if cursor.fetchone()[0] != 1:
                raise CommandError('Another initialization is running.')
            try:
                existing = {table.lower() for table in connection.introspection.table_names(cursor)}
                if expected <= existing:
                    self.stdout.write('Campus schema already present.')
                    return
                if existing:
                    raise CommandError('Partial or unrelated schema. Review the selected database before initialization.')
                for sql in statements:
                    cursor.execute(sql)
                self.stdout.write('Created campus tables.')
            finally:
                cursor.execute("SELECT RELEASE_LOCK(CONCAT('campusdesk.init.', LEFT(DATABASE(), 40)))")
