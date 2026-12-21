# Deploy CampusDesk on Railway and Vercel

Use two HTTPS hostnames on the same site, for example app.example.edu and api.example.edu. The refresh and CSRF cookies use SameSite=Lax. Unrelated default Railway and Vercel domains cannot support that cookie flow reliably.

## Railway database and API
Use [.env.production.example](.env.production.example) as the variable checklist.

1. Create a Railway project. Add a MySQL 8 service with persistent storage. Enable backups. Choose an empty database for a fresh installation. Back up an existing installation and verify a restore before applying schema changes.
2. Add an API service from this GitHub repository on main. Keep the repository root as its build context. Railway reads railway.json and the root Dockerfile. Add the API custom domain, apply its DNS record, and wait for TLS.
3. In API Variables, set the values below. Use Railway variable references to the MySQL service. Set the runtime account's privileges as described in [database setup](DATABASE_SETUP.md). For a single service performing both release and runtime operations, its database user must also have schema/migration privileges. To separate privileges, run the two release commands with migration credentials in a release job and remove the automatic pre-deploy command from that service's configuration.
4. Deploy. The pre-deploy command initializes an empty schema and runs Django migrations, including conversion of existing primary keys to AUTO_INCREMENT. Existing complete campus schemas are retained. A partial schema requires operator review. Gunicorn binds Railway's PORT. WhiteNoise serves collected admin assets. Set edge rate limits for authentication routes; configure the trusted proxy count only after verifying your proxy chain.
5. Open the Railway service shell. Run `python manage.py check --deploy` and `python manage.py createsuperuser`. Verify the HTTPS liveness endpoint at /api/health/ and the login page at /admin/.

| API variable | Value |
| --- | --- |
| DJANGO_SECRET_KEY | New random secret, generated with Python secrets.token_urlsafe(64) |
| DJANGO_DEBUG | False |
| DJANGO_ALLOWED_HOSTS | api.example.edu,healthcheck.railway.app |
| DJANGO_TRUST_PROXY_HTTPS | True when Railway's trusted ingress sets X-Forwarded-Proto |
| CORS_ALLOWED_ORIGINS and CSRF_TRUSTED_ORIGINS | https://app.example.edu |
| GOOGLE_CLIENT_ID | Google OAuth web client ID |
| DB_ENGINE | django.db.backends.mysql |
| DB_NAME, DB_USER, DB_PASSWORD | Database name and dedicated credentials |
| DB_HOST, DB_PORT | Railway private database hostname and MySQL port |
| DB_SSL_CA | Path to the mounted provider CA file when using verified database TLS |

Use Railway references such as `${{MySQL.MYSQLDATABASE}}`, `${{MySQL.MYSQLHOST}}` and `${{MySQL.MYSQLPORT}}` with the actual service and variable names from your project. Keep backend secrets in Railway.

## Vercel and Google

1. Import this repository in Vercel. Select Vite, Node 24.x, repository root, build command npm run build and output directory dist. Add the frontend custom domain and configure its DNS.
2. Set production variables VITE_ENABLE_SEED_DATA=false, VITE_RECORDS_MODE=personal, VITE_API_BASE_URL=https://api.example.edu/api and VITE_GOOGLE_CLIENT_ID to the same public client ID configured on Railway. Deploy again after any build-variable change. The versioned vercel.json handles SPA routing and Google popup compatibility.
3. In Google Auth Platform configure Branding and Audience, add test users if the app is in testing, and create a Web application client. Add https://app.example.edu as an authorized JavaScript origin. Use the popup callback flow. Local development should use a separate web client.
4. Sign in at /login. Use Django admin to link the verified student, or grant staff status to an approved administrator. Verify a student sees only personal records, a staff member can save and reload a record, and sign-out ends the session. Test a refresh and a deep link on the final custom domains.
