# MySQL setup and schema mapping

## Prepare a database

1. Install MySQL 8, or create a MySQL service through your hosting provider. The project uses the official Django MySQL backend and the `mysqlclient` driver. [Django's MySQL notes](https://docs.djangoproject.com/en/5.2/ref/databases/#mysql-notes)
2. On a **new** local server, open the MySQL client as a database administrator. Use `SOURCE` with the absolute path to [schema.sql](schema.sql), using forward slashes on Windows. The script creates `SMS` and the campus tables. On a hosted service that creates the database for you, ask the database administrator to import the table definitions into the provider-assigned schema. For an existing campus database, confirm its table names and columns and take a backup before adding authentication tables.

   ```sql
   SOURCE C:/path/to/project/schema.sql
   ```

3. Create a dedicated application account through your provider or database administrator. Give the runtime account SELECT, INSERT, UPDATE and DELETE on the twelve managed campus tables and the Django-owned tables used by authentication and administration. Keep CREATE, ALTER, INDEX and REFERENCES privileges with the schema/migration account. For a fresh schema the migration account also needs to create the campus and Django tables, indexes, and foreign keys, alter existing campus keys, and update migration metadata. Use verified TLS for remote connections. Set `DB_SSL_CA` to the CA certificate file supplied by the provider and use the hostname covered by the certificate.
4. Create and activate a virtual environment if needed. From the repository root, install the [backend requirements](backend/requirements.txt).

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r backend/requirements.txt
   if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
   ```

   If PowerShell blocks activation, use the virtual environment executable directly, `.\.venv\Scripts\python.exe`, in place of `python`.

5. In `.env`, fill in `DJANGO_SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`. Leave `DB_ENGINE=django.db.backends.mysql`. Generate the Django key using the command in [AUTH.md](AUTH.md#b-obtain-the-credentials). Keep the file private.
6. Once the campus schema is present, confirm Django can connect, review the migration plan, then apply it.

   ```powershell
   python backend/myproject/manage.py check
   python backend/myproject/manage.py shell -c "from django.db import connection; connection.ensure_connection(); print(connection.vendor)"
   python backend/myproject/manage.py migrate --plan
   python backend/myproject/manage.py migrate
   ```

   The connection check should print `mysql`. To verify over HTTP, use an approved staff account with a valid access token on `GET /api/health/database/`. Liveness alone is checked by `GET /api/health/`. [API documentation](API_DOCUMENTATION.md)

## Schema mapping

| Table | Django mapping |
| --- | --- |
| `auth_user` | Django's existing user model. Password login is disabled for Google-created accounts. |
| `accounts_googleidentity` | One identity per Django user, with unique Google `sub` and unique verified email. The subject identifies returning users even if Google later reports a different email. |
| `accounts_loginsession` | One row per CampusDesk session. Holds the unique sign-in nonce, active refresh token ID, expiry, state and foreign key to the Django user. Raw Google and application tokens are kept out of the database. |
| `accounts_studentaccess` | Administrator-controlled one-to-one link between a Django user and `student.student_id`, enforced by a database foreign key. |
| `student`, `DEPARTMENT` | Unmanaged ORM projections for the linked student and department. Use the supplied primary keys and join on `dept_id`. |
| `enrollment`, `COURSE` | Unmanaged projections joined on the existing student and course keys, with the supplied enrollment uniqueness rule preserved. |
| `Attendance`, `subjects` | Unmanaged projections joined on the existing student and subject keys. |

`schema.sql` has no application account, Google identity or student-to-login mapping. The initial accounts migration adds the three app-owned tables above. Django's standard migrations create its normal supporting tables if they are missing. The migration leaves the campus tables, keys and constraints in place. Models project only the campus columns used by the personal endpoint. The other campus tables remain under the supplied SQL schema.

With seed data disabled and `VITE_RECORDS_MODE=personal`, Django staff can manage the twelve campus modules. Students see the profile, enrollment and attendance for their assigned Student Access record. The admin forms use the actual database fields, including application dates for enrollment, payment amounts and paid status for fees, and loan dates for library records. They leave campus columns outside the forms untouched. Assignment and Hostel have no management screen.

Migration `0004_generated_ids` preserves existing integer keys and references while enabling MySQL AUTO_INCREMENT. Run it during a maintenance window with a tested backup.

Migrations `0002_enrollment_semester` and `0003_fee_student_reference` add the nullable columns when missing on MySQL. The fee migration adds a student reference when it creates that column. Existing fees stay unlinked until assigned by staff. On installations where enrollment also requires a department, the API derives it from the selected student. Deletes that would break dependencies return HTTP 409. [API documentation](API_DOCUMENTATION.md)

## Assign student access

1. Use an existing trusted Django administrator, or create one locally with `python backend/myproject/manage.py createsuperuser`.
2. Have the user complete Google sign-in so the Django account exists. Independently verify that the campus student record belongs to the account owner. A matching email address by itself grants no access.
3. In Django admin at `/admin/`, open **Student accesses**, select the Django user and the existing student ID, then save. To revoke campus record access, remove that link. The user's personal account can still sign in and will have no student record.

## Run the database tests

The portable suite uses an in-memory SQLite database and creates test-only representations of the mapped campus tables. Run `python backend/myproject/manage.py test accounts --settings=myproject.test_settings`.

For MySQL verification, use a disposable server or isolated test environment. Pre-import the campus schema into a dedicated database named `test_<DB_NAME>`. On the test instance only, set `CAMPUSDESK_TEST_MYSQL=1`, set the MySQL environment values for that instance, then run `python backend/myproject/manage.py test accounts --settings=myproject.test_settings --keepdb`. The MySQL account must have migration privileges on the test database.
