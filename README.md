# CampusDesk

CampusDesk combines a React 19/Vite frontend, Django REST API and MySQL 8 database. Staff use the live dashboard and twelve management modules. Students can view only the profile, enrollment and attendance linked to their account by a trusted administrator. Superusers manage users and access assignments in Django admin.

## Windows quick start

From the repository root in PowerShell, run:

```powershell
.\scripts\setup.ps1 -InstallTools
.\scripts\dev.ps1
```

Setup checks for Python 3.12, Node 24.x, npm and Docker Desktop, installs project dependencies, prepares an ignored local environment, and initializes a dedicated MySQL container with a persistent volume. On the first Docker Desktop install, complete its Windows onboarding, start Linux containers, then rerun setup. If tools are already present, omit `-InstallTools`. For a separately provisioned development database, populate the root .env first and run setup with `-ExistingDatabase`. Keep production credentials out of local development.

Set the same public Google web client ID in `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` before starting. Register `http://localhost` and `http://localhost:5173` as authorized JavaScript origins. Open http://localhost:5173. Django listens at http://localhost:8001. Use localhost consistently for cookies.

To bootstrap a trusted admin, run `.\.venv\Scripts\python.exe backend/myproject/manage.py createsuperuser` with a separate admin identity. Sign the application user in with Google once. In Django admin at /admin/, grant staff status to an authorized campus administrator or assign Student Access to a verified student. Never infer staff or student access from an email match.

## Demo and live modes

The setup template enables live mode. Set `VITE_ENABLE_SEED_DATA=true` and restart Vite for the separate browser-only demo. Demo records use localStorage. Live management and personal records persist in MySQL. Appearance and sidebar preferences are local. Public routes are / and /login. Staff enter /dashboard and students enter /account.

The twelve modules cover Students, Departments, Courses, Faculty, Subjects, Classrooms, Enrollment, Fees, Examinations, Results, Library, and Attendance. Staff lists load one filtered page, selectors search related modules, and edit dialogs require the version read when opened. The dashboard requests server-side aggregates.

## Verification

```powershell
npm test
npm run build
.\.venv\Scripts\python.exe backend/myproject/manage.py test accounts --settings=myproject.test_settings
```

SQLite skips the MySQL integration case. For MySQL, follow the isolated database procedure in [database setup](DATABASE_SETUP.md). Authentication tests mock Google's verification service.

[API contract](API_DOCUMENTATION.md) · [Google authentication](AUTHENTICATION_SETUP.md) · [Railway and Vercel deployment](deployment.md)
