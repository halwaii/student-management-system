# CampusDesk

**[Live Demo — CampusDesk](https://student-management-system-virid-psi.vercel.app/)** · **[AWS Backend — Health Check](https://65.2.74.143/api/health/)**

**API base URL:** `https://65.2.74.143/api` · **[Frontend API proxy health check](https://student-management-system-virid-psi.vercel.app/api/health/)**

A full-stack student management system for managing campus records in one place. CampusDesk combines a React frontend, a Django REST API, and a persistent MySQL database, with Google sign-in and role-based access.

[Features](#features) · [Architecture](#architecture) · [Local setup](#local-setup) · [Deployment](#deployment)

## Features

- **Staff dashboard:** campus totals, fee summaries, enrollment trends, attendance charts, and upcoming exams.
- **12 management modules:** create, read, update, and delete records through the live API, with server-side search, filtering, pagination, and related-record selectors.
- **Student portal:** view only the student profile, enrollment, and attendance assigned to the signed-in account.
- **Google sign-in:** verified identities, JWT access tokens, rotating refresh cookies, and server-side session revocation.
- **Data integrity:** MySQL-generated IDs, foreign-key constraints, field validation, and version checks to prevent overwriting stale records.
- **Responsive interface:** light and dark themes, a collapsible sidebar, charts, and keyboard-friendly navigation.

| Academic | Administration | Student services |
| --- | --- | --- |
| Courses | Students | Enrollment |
| Subjects | Departments | Fees |
| Examinations | Faculty | Library |
| Results | Classrooms | Attendance |

### Explore the interface

- [Landing page and interactive product previews](https://student-management-system-virid-psi.vercel.app/)
- [Google sign-in](https://student-management-system-virid-psi.vercel.app/login)
- [Staff dashboard](https://student-management-system-virid-psi.vercel.app/dashboard) — approved staff only
- [Personal records](https://student-management-system-virid-psi.vercel.app/account) — signed-in users with an administrator-assigned student record

The public landing page contains product previews. These are not production campus records. Signing in does not automatically grant staff privileges or link a student record.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router |
| Interface | Motion, Lucide React, Recharts |
| Backend | Python 3.12, Django 5.2, Django REST Framework |
| Database | MySQL, mysqlclient |
| Authentication | Google Identity Services, Simple JWT, Django permissions |
| Deployment | Vercel, AWS EC2 (Ubuntu 24.04), Nginx, Gunicorn (systemd), WhiteNoise, Let's Encrypt |

## Architecture

The browser accesses the API through a same-origin Vercel rewrite. Django validates each protected request and handles database operations; the frontend never connects directly to MySQL.

```mermaid
flowchart TD
    U["Student / Staff"] --> F["React + Vite · Vercel"]
    F <-->|"Google sign-in"| G["Google Identity Services"]
    F <-->|"HTTPS /api/*"| P["Vercel rewrite proxy"]
    subgraph AWS["AWS EC2 · Mumbai"]
        N["Nginx · TLS reverse proxy"] <-->|"Local HTTP"| B["Gunicorn · Django REST API"]
        B <-->|"MySQL queries"| D[("MySQL · EBS storage")]
    end
    P <-->|"HTTPS"| N
    G -.->|"ID token verification keys"| B
```

### Authentication and access

```mermaid
flowchart TD
    A["Sign in with Google"] --> N["Request CSRF token and nonce"]
    N --> G["Google returns ID token"]
    G --> V["Django verifies identity and challenge"]
    V --> J["Create or resume account and session"]
    J --> R{"Approved staff or superuser?"}
    R -->|Yes| M["/dashboard · campus management"]
    R -->|No| S["/account · personal records"]
    S --> L{"Verified student link?"}
    L -->|Yes| P["Own profile, enrollment, attendance"]
    L -->|No| E["No student record linked"]
```

| Role | Access |
| --- | --- |
| Student / regular user | Read-only personal records when linked by an administrator |
| Staff | Dashboard and CRUD across the twelve management modules |
| Superuser | Staff workspace and Django administration, including user roles and student access assignments |

Access tokens are kept in browser memory; refresh tokens are stored in HttpOnly cookies (Secure in production). Logout revokes the application session. The server enforces role checks independently of frontend navigation.

## Database design

A simplified view of the core relationships:

```mermaid
erDiagram
    AUTH_USER ||--o| GOOGLE_IDENTITY : has
    AUTH_USER ||--o{ LOGIN_SESSION : starts
    AUTH_USER ||--o| STUDENT_ACCESS : receives
    STUDENT ||--o| STUDENT_ACCESS : assigned_to
    DEPARTMENT ||--o{ STUDENT : contains
    DEPARTMENT ||--o{ FACULTY : contains
    STUDENT ||--o{ ENROLLMENT : registers
    COURSE ||--o{ ENROLLMENT : includes
    STUDENT ||--o{ ATTENDANCE : has
    SUBJECT ||--o{ ATTENDANCE : tracks
    STUDENT ||--o{ LIBRARY : borrows
    STUDENT |o--o{ FEES : owes
    EXAMINATION ||--o{ RESULT : produces
    STUDENT ||--o{ RESULT : receives
```

The base schema contains 14 campus tables, including Assignment and Hostel (which do not currently have management screens). Django migrations add authentication and access tables and enable generated record IDs. See [schema.sql](schema.sql) and the [database guide](DATABASE_SETUP.md) for the full model.

## Local setup

### Prerequisites

- Git
- Node.js **24.x** and npm **10+**
- Python **3.12**
- Docker Desktop with Linux containers running, or a dedicated development MySQL 8 database
- A Google OAuth web client for local sign-in

Clone the repository:

```bash
git clone https://github.com/halwaii/student-management-system.git
cd student-management-system
```

### Windows quick start

Run from the repository root in PowerShell:

```powershell
.\scripts\setup.ps1 -InstallTools
```

The setup script installs missing tools and project dependencies, creates a virtual environment and ignored local `.env`, starts MySQL with persistent storage, initializes the campus tables, and runs Django migrations. If Docker Desktop has just been installed, finish onboarding, start Linux containers, and rerun setup. If the required tools are already installed, omit `-InstallTools`.

For a separately provisioned development database, populate `.env` with local connection values first, then run setup with `-ExistingDatabase`.

In Google Auth Platform, create a Web application client and register `http://localhost` and `http://localhost:5173` as authorized JavaScript origins. Set both of these in the root `.env` to that same public client ID:

```dotenv
GOOGLE_CLIENT_ID=YOUR_LOCAL_WEB_CLIENT_ID
VITE_GOOGLE_CLIENT_ID=YOUR_LOCAL_WEB_CLIENT_ID
```

Start the application:

```powershell
.\scripts\dev.ps1
```

| Service | Local address |
| --- | --- |
| React frontend | http://localhost:5173 |
| Django API | http://localhost:8001/api/health/ |
| Django admin | http://localhost:8001/admin/ |

Keep localhost consistent across the frontend and backend. Follow [authentication setup](AUTHENTICATION_SETUP.md) and [database setup](DATABASE_SETUP.md) for manual installation or other operating systems.

### Demo mode vs. live mode

| Mode | Configuration | Storage |
| --- | --- | --- |
| Live (default setup) | `VITE_ENABLE_SEED_DATA=false`, `VITE_RECORDS_MODE=personal` | MySQL through Django |
| Local demo | `VITE_ENABLE_SEED_DATA=true` | Browser localStorage; sample data only |

Restart Vite after changing build variables. The browser-only demo is separate from production records.

### Assign administrator access

Create a separate trusted Django superuser in the intended environment. For the local Windows virtual environment:

```powershell
.\.venv\Scripts\python.exe backend/myproject/manage.py createsuperuser
```

Have the application user complete Google sign-in once. In Django admin, grant staff status only to an approved administrator, or create a **Student access** link to an independently verified student. Never automatically assign permissions based on an email match. Google-created accounts do not use Django password login.

## API overview

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/api/health/` | Public liveness check |
| POST | `/api/auth/google/` | Google credential + browser CSRF |
| POST | `/api/auth/token/refresh/` | Session cookie + CSRF |
| GET | `/api/auth/me/` | Signed-in user |
| GET | `/api/records/mine/` | Signed-in user |
| GET | `/api/dashboard/` | Staff |
| GET / POST | `/api/records/{module}` | Staff |
| GET / PATCH / DELETE | `/api/records/{module}/{id}` | Staff |

See the [API contract](API_DOCUMENTATION.md) for all endpoints, request formats, pagination, validation, and version headers.

## Deployment

The live frontend is hosted on Vercel. The Django backend and MySQL database run on a single AWS EC2 instance in Mumbai (ap-south-1).

| Service | Configuration |
| --- | --- |
| EC2 | Ubuntu Server 24.04 LTS, t3.small, 20 GiB gp3 EBS |
| Application server | Gunicorn managed by systemd, bound to localhost:8000 |
| Reverse proxy | Nginx, HTTPS with a Let's Encrypt IP-address certificate |
| Database | MySQL on the same instance, not exposed publicly |
| Live backend | [https://65.2.74.143/api/health/](https://65.2.74.143/api/health/) |
| Frontend | [CampusDesk on Vercel](https://student-management-system-virid-psi.vercel.app/) |

1. **EC2:** install Python, Git, MySQL and Nginx; clone the repository and install `backend/requirements.txt` in a virtual environment. Configure an ignored root `.env`, then run `python manage.py init_campus`, `python manage.py migrate`, and `python manage.py collectstatic --noinput` from `backend/myproject`.
2. **Production services:** run Gunicorn under systemd and configure Nginx to terminate HTTPS and forward requests to localhost. Restrict SSH to trusted IPs; expose only HTTP and HTTPS publicly. Keep Certbot renewal and the Nginx reload hook enabled.
3. **Vercel:** deploy Vite from the repository root using Node 24.x, `npm run build`, and output directory `dist`. Set live-mode variables and the public Google client ID. Use the frontend HTTPS origin followed by `/api` as `VITE_API_BASE_URL` for the same-origin proxy in [vercel.json](vercel.json).
4. **Google:** register the exact production frontend origin as an authorized JavaScript origin. Use the same public client ID in Django and Vercel.
5. **Verify:** test the API health endpoint, Google sign-in, staff CRUD, session refresh, logout, and student-record isolation.

The EC2 public IPv4 address may change after a stop/start. Update the TLS certificate, allowed hosts, Nginx configuration, Vercel rewrite and documented links if the address changes. The IP certificate is short-lived and must renew automatically.

See [.env.production.example](.env.production.example) for environment variable names and [deployment.md](deployment.md) for the previous Railway deployment workflow. Railway is no longer the live backend and its deployment files remain for reference.

Keep Django secrets, SSH keys and database credentials out of Git and frontend variables. Back up the database before migrations or instance termination. Public sign-in does not grant administrative access.

## Repository structure

```text
student-management-system/
├── src/
│   ├── components/          # Reusable UI, layout and charts
│   ├── pages/               # Landing, login, dashboards and records
│   ├── services/            # API, sessions and demo storage
│   ├── hooks/               # Data fetching and state
│   └── data/                # Module definitions and demo data
├── backend/
│   ├── myproject/
│   │   ├── accounts/        # Auth, campus API, models, migrations, tests
│   │   ├── myproject/       # Django settings and URL routing
│   │   └── manage.py
│   └── requirements.txt
├── scripts/                 # Windows environment and startup
├── tests/                   # Frontend unit tests
├── schema.sql               # Campus database schema
├── compose.yaml             # Local MySQL
├── Dockerfile               # Production Django image
├── railway.json             # Release and health checks
└── vercel.json              # Frontend routing and API proxy
```

## Testing

```powershell
npm test
npm run build
.\.venv\Scripts\python.exe backend/myproject/manage.py test accounts --settings=myproject.test_settings
```

The portable backend suite uses SQLite and mocks Google's token verification. MySQL integration tests require a disposable test database; follow the [database test guide](DATABASE_SETUP.md#run-the-database-tests). Never run integration tests against production data.

## Further documentation

- [API contract](API_DOCUMENTATION.md)
- [Google authentication setup](AUTHENTICATION_SETUP.md)
- [MySQL schema and access management](DATABASE_SETUP.md)
- [Legacy Railway and Vercel deployment guide](deployment.md)
