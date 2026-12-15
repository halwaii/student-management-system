# Deploy Campus Desk

## 1. Project overview

CampusDesk ships a Vite frontend and a Django API for Google sign-in and personal student records. The demo runs with browser-local records. The original workspace can also connect to a separately implemented campus-wide records API.

## 2. Technology stack and versions

React and React DOM 19.3.1, Vite 7.3.8, Vite React plugin 5.2.0, React Router DOM 7.18.7, Tailwind CSS and its Vite plugin 4.3.5, Lucide React 0.468.0, and Recharts 3.11.3. Versions are locked in package-lock.json.

## 3. System requirements

Use Node.js 24.x, npm 10 or later, Git, and a current browser. Check with `node --version`, `npm --version` and `git --version`.

## 4. Project structure

`src/components` contains navigation, dialogs and recovery states. `src/pages` contains the dashboard and management routes. `src/data` contains module definitions and sample records. `src/hooks` connects the UI to services. `src/config` centralizes endpoints and settings. `src/services` contains independent API and seed implementations. `src/utils` contains record helpers. `tests` contains Node tests. `public` contains the favicon.

## 5. Installation

Run `npm ci` from the folder containing package.json.

## 6. Local development

Copy the example if you want explicit settings. Start Vite and open the URL it prints.

```powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
npm.cmd run dev
```

## 7. Environment variables

| Variable | Meaning |
| --- | --- |
| VITE_ENABLE_SEED_DATA | Set to true for demo mode or false for backend mode. Defaults to true when absent. |
| VITE_API_BASE_URL | Backend origin and optional path prefix, such as https://api.your-college.example/api. Localhost HTTP is supported for development. |
| VITE_GOOGLE_CLIENT_ID | Public web application client ID. Match the backend's GOOGLE_CLIENT_ID. |
| VITE_RECORDS_MODE | Set to personal for Django's student workspace or workspace for the existing separately hosted records API. |

Vite embeds these values at build time. Restart the development server or deploy a new build after changing them. VITE_ values are public browser configuration. Store secrets on the backend. Local environment files are ignored and .env.example is tracked.

## 8. Enable or disable seed data

Use `VITE_ENABLE_SEED_DATA=true` to load the demo. CRUD updates are stored in localStorage for that browser origin. Clear the site's local storage to reset it. For Django's read-only personal workspace, use `VITE_ENABLE_SEED_DATA=false`, `VITE_RECORDS_MODE=personal`, and set the API URL. The original campus-wide workspace uses the contract below.

## 9. External campus-wide records API contract

The paths are relative to VITE_API_BASE_URL and defined in src/config/api.js.

| Method | Path | Operation |
| --- | --- | --- |
| GET | /records | Load all collections |
| POST | /records/{module} | Create a record using form fields |
| PATCH | /records/{module}/{id} | Update a record using form fields |
| DELETE | /records/{module}/{id} | Delete a record and handle relations |

Every successful operation returns JSON shaped as `{ "records": { "students": [], "enrollment": [], "fees": [], "courses": [], "departments": [], "subjects": [], "faculty": [], "classrooms": [], "results": [], "attendance": [], "library": [], "examinations": [] } }`. Include all collections even when empty. Return the authoritative snapshot after mutations. Use stable string IDs and the field names in src/data/modules.js, numeric amounts and marks, and YYYY-MM-DD dates. Use an empty string for unassigned loans. Apply linked-record deletion and library loan release atomically. Return appropriate non-2xx statuses for rejected operations.

## 10. Production build

```sh
npm test
npm run build
npm run preview
```

The build emits dist/. Test using the preview URL printed by Vite.

## 11. Vercel account setup

Sign in to Vercel with GitHub and choose the team that should own the project.

## 12. GitHub repository setup

This working copy has Git metadata. Run `git status`, `git branch --show-current` and `git remote -v` first. For a new working copy with no Git metadata, run `git init -b main` and create an empty repository on GitHub. Review .gitignore before staging.

## 13. Push to GitHub

Stage reviewed files, inspect the staged changes, then commit and push. Substitute your repository address. Run the remote-add command only if origin is absent.

```sh
git add .
git diff --cached
git commit -m "Prepare Campus Desk for Vercel"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

## 14. Connect GitHub to Vercel

In Vercel, choose Add New, then Project, authorize repository access, and import the Campus Desk repository.

## 15. Configure project settings

Select Vite and the root containing package.json. Verify Node 24.x, build command `npm run build`, output `dist` and the Git production branch `main`. Vercel detects npm from the lockfile. To enforce a frozen install, set the Install Command to `npm ci`. Keep vercel.json at the project root.

## 16. Configure production variables

In Project Settings, open Environment Variables. For the demo set `VITE_ENABLE_SEED_DATA=true`. For live Django access set it to `false`, set `VITE_RECORDS_MODE=personal`, set the real HTTPS API URL with its `/api` suffix, and set `VITE_GOOGLE_CLIENT_ID`. Set preview variables separately and use a preview hostname on the same site as its API if you want to test login.

## 17. Deploy

Choose Deploy and review the installation and build logs. Open the assigned URL after the deployment succeeds.

## 18. Test the deployed application

In demo mode, open the dashboard, test the Students and Attendance page URLs, and check forms and unknown routes. In personal mode, open `/dashboard` in a private browser window, sign in, check that an unlinked account receives empty records, verify a linked account sees its own records, refresh the page, then sign out. Check `GET /api/health/` and verify that an unauthenticated request to `/api/auth/me/` returns 401.

## 19. Configure a custom domain

Open Project Settings, then Domains, add the hostname and configure the DNS records Vercel displays at your provider. Wait for verification and test HTTPS.

## 20. Troubleshoot deployment errors

- Build failure. Confirm Node 24.x, run npm ci locally, and compare Vercel logs.
- Refresh gives a Vercel 404. Verify the project root and committed vercel.json.
- API fails. Check the HTTPS URL, backend health, browser Network panel, and CORS responses.
- Mode changes do not appear. Check variable scope and deploy a new build.
- Writes return 401 or 403. Check the institution's session and permission settings.
- Client 404 returns HTTP 200. The static SPA rewrite serves index.html before React handles the route.

## 21. Update after deployment

Create a branch, make changes, run npm test and npm run build, then push the branch and open a pull request. Review the Vercel Preview Deployment before merging.

## 22. Redeploy

A push to the connected main branch automatically builds and deploys to Production. For an environment-only change, use Redeploy from the intended deployment's menu and verify the new build.

## 23. Deploy the Django API

1. Deploy `backend/myproject` to a Python host. Install `backend/requirements.txt` and use the host's production WSGI server with `myproject.wsgi:application` as the application and `backend/myproject` as the working directory. For ASGI hosting, the equivalent entry point is `myproject.asgi:application`. Configure admin static files with `python manage.py collectstatic --noinput` and serve its output at `/static/`.
2. Provision MySQL and apply migrations after importing the campus schema. Configure `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` and the provider's `DB_SSL_CA` for verified remote TLS. Configure private service networking and database backups through the provider. [Database setup](DATABASE_SETUP.md)
3. Set `DJANGO_DEBUG=False`, generate `DJANGO_SECRET_KEY`, and list the API hostnames in `DJANGO_ALLOWED_HOSTS`. For the example `https://api.your-domain.com`, use `api.your-domain.com`. Keep HTTPS enabled. Set `DJANGO_TRUST_PROXY_HTTPS=True` only if the trusted TLS-terminating proxy overwrites the incoming forwarded protocol header. Django sends HSTS for the API hostname. Review subdomain and preload policies separately. [Django deployment checklist](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/)
4. Configure `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` with the exact HTTPS frontend origin, such as `https://your-domain.com`. Use HTTPS frontend and API hostnames on the same site, such as those two examples, so the SameSite Lax refresh cookie works. On a frontend host other than Vercel, configure `Cross-Origin-Opener-Policy: same-origin-allow-popups` for pages using the Google button. Avoid treating a shared Vercel preview domain and an unrelated API domain as same-site. [Google's Sign in with Google setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
5. In the production Google project, register the frontend origin, complete the applicable audience and branding checks, and set `GOOGLE_CLIENT_ID` to the exact ID used by the frontend build. Leave Google redirect URIs blank for the popup configuration. [Google credentials guide](AUTH.md)
6. Run `python manage.py check --deploy`. Check the public liveness endpoint and use a staff account to check database health. Then exercise login, page reload, refresh, access to your linked record, and logout in a browser. Check that expired sessions stay invalid after deployment. [API documentation](API_DOCUMENTATION.md)
7. Put an edge rate limit on authentication routes for a multi-worker deployment. Django's application throttles use its per-process default cache and the address of the direct peer by default. Set `DJANGO_API_PROXY_COUNT` to the known proxy hop count only when the trusted proxy infrastructure sanitizes the forwarded client IP header. Keep application JWTs, browser cookies, Google tokens and database credentials out of logs. Expired rows can be pruned with `python manage.py shell -c "from accounts.models import LoginSession; from django.utils import timezone; LoginSession.objects.filter(expires_at__lt=timezone.now()).delete()"`. [DRF throttling configuration](https://www.django-rest-framework.org/api-guide/throttling/#how-clients-are-identified)

## 24. Roll back

Open Deployments, locate the previous successful production deployment and use Vercel's Instant Rollback when available. Verify the production URL and check the restored environment settings. A frontend rollback leaves backend data as it was. Another option is to revert the Git commit and push the revert.

## 25. Production maintenance

Check deployment logs, verify previews before merging, keep the lockfile committed, run npm audit and npm test regularly, verify backend CORS and authentication after domain changes, and repeat direct URL and CRUD smoke checks after releases.

References: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Project settings](https://vercel.com/docs/project-configuration/project-settings), [Production rollback](https://vercel.com/docs/deployments/rollback-production-deployment).
