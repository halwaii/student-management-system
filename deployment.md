# Deploy Campus Desk

## 1. Project overview

Campus Desk is a static college administration SPA. It supports local demo records and a separately hosted records API.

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
Copy-Item .env.example .env.local
npm run dev
```

## 7. Environment variables

| Variable | Meaning |
| --- | --- |
| VITE_ENABLE_SEED_DATA | Set to true for demo mode or false for backend mode. Defaults to true when absent. |
| VITE_API_BASE_URL | Backend origin and optional path prefix, such as https://api.your-college.example/api. Localhost HTTP is supported for development. |

Vite embeds these values at build time. Restart the development server or deploy a new build after changing them. VITE_ values are public browser configuration. Store secrets on the backend. Local environment files are ignored and .env.example is tracked.

## 8. Enable or disable seed data

Use `VITE_ENABLE_SEED_DATA=true` to load the demo. CRUD updates are stored in localStorage for that browser origin. Clear the site's local storage to reset it. Use `VITE_ENABLE_SEED_DATA=false` and set the API URL to switch to API data. An empty or unreachable API displays empty or error states as appropriate. Demo records stay isolated in browser storage.

## 9. API backend configuration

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

In Project Settings, open Environment Variables. For the demo add VITE_ENABLE_SEED_DATA=true to Production and Preview. For live data set it to false and add the HTTPS API URL. Preview can use separate settings and a separate backend.

## 17. Deploy

Choose Deploy and review the installation and build logs. Open the assigned URL after the deployment succeeds.

## 18. Test the deployed application

Open the dashboard, navigate to Students, paste /attendance into a new browser tab, refresh it, and open an unknown route. Check the favicon, charts, navigation, and form submissions. In backend mode test an empty collection and confirm a successful change against the API. Use preview data for destructive checks.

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

## 23. Integrate a future backend

Implement the contract in section 9 or map your existing contract in src/services/apiRecords.js. Keep session and database credentials on the backend. Configure CORS with the exact allowed frontend origins and allow credentials, methods and headers as required. The client supports HTTP-only cookie sessions and optional in-memory bearer headers for an eventual authentication integration. Enforce authorization and CSRF controls server-side. This project has no sign-in flow. Verify browser third-party cookie behavior if the frontend and API use different sites. Prefer related HTTPS hostnames for cookie sessions.

## 24. Roll back

Open Deployments, locate the previous successful production deployment and use Vercel's Instant Rollback when available. Verify the production URL and check the restored environment settings. A frontend rollback leaves backend data as it was. Another option is to revert the Git commit and push the revert.

## 25. Production maintenance

Check deployment logs, verify previews before merging, keep the lockfile committed, run npm audit and npm test regularly, verify backend CORS and authentication after domain changes, and repeat direct URL and CRUD smoke checks after releases.

References: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Project settings](https://vercel.com/docs/project-configuration/project-settings), [Production rollback](https://vercel.com/docs/deployments/rollback-production-deployment).
