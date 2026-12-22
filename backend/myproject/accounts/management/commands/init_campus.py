
from pathlib import Path
import re

from django.core.management.base import BaseCommand, CommandError
from django.db import connection


class Command(BaseCommand):
    help = "Initialize or safely resume the campus MySQL schema."

    def handle(self, **options):
        if connection.vendor != "mysql":
            raise CommandError("Select the MySQL database first.")

        schema = Path(__file__).resolve().parents[5] / "schema.sql"

        statements = [
            part.strip()
            for part in schema.read_text(encoding="utf-8").split(";")
            if part.strip().startswith("CREATE TABLE")
        ]

        tables = []

        for sql in statements:
            match = re.match(
                r"CREATE TABLE\s+`?(\w+)`?\s*\(",
                sql,
                re.IGNORECASE,
            )

            if not match:
                raise CommandError("Unexpected CREATE TABLE statement.")

            tables.append((match.group(1), sql))

        ordered_names = [name.lower() for name, _ in tables]
        expected = set(ordered_names)

        if len(expected) != 14 or len(tables) != 14:
            raise CommandError("Unexpected schema.sql structure.")

        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT GET_LOCK("
                "CONCAT('campusdesk.init.', LEFT(DATABASE(), 40)), 30)"
            )

            if cursor.fetchone()[0] != 1:
                raise CommandError("Another initialization is running.")

            try:
                existing_tables = {
                    name.lower(): name
                    for name in connection.introspection.table_names(cursor)
                }

                existing = set(existing_tables)

                if expected <= existing:
                    self.stdout.write("Campus schema already present.")
                    return

                if existing != set(ordered_names[:len(existing)]):
                    raise CommandError(
                        "Unexpected partial or unrelated schema. "
                        "Review the database before continuing."
                    )

                ignored = {
                    "FOREIGN", "PRIMARY", "UNIQUE",
                    "CHECK", "CONSTRAINT", "KEY", "INDEX"
                }

                for name, sql in tables:
                    if name.lower() not in existing:
                        continue

                    expected_columns = set()

                    for line in sql.splitlines()[1:]:
                        match = re.match(r"\s*`?(\w+)`?\s+", line)

                        if match and match.group(1).upper() not in ignored:
                            expected_columns.add(match.group(1).lower())

                    actual_columns = {
                        field.name.lower()
                        for field in connection.introspection
                        .get_table_description(
                            cursor, existing_tables[name.lower()]
                        )
                    }

                    if expected_columns != actual_columns:
                        raise CommandError(
                            f"Incompatible existing table: {name}"
                        )

                for name, sql in tables:
                    if name.lower() in existing:
                        self.stdout.write(f"Preserving table: {name}")
                        continue

                    cursor.execute(sql)
                    self.stdout.write(f"Created table: {name}")

                self.stdout.write(
                    self.style.SUCCESS(
                        "Campus schema initialization completed."
                    )
                )

            finally:
                cursor.execute(
                    "SELECT RELEASE_LOCK("
                    "CONCAT('campusdesk.init.', LEFT(DATABASE(), 40)))"
                )
