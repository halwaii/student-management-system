# Campus Desk project audit

> Historical design document. For the implemented endpoints and payloads, see [the current API contract](API_DOCUMENTATION.md).


## Starting point

The existing project was a JavaScript/JSX React SPA with HTML, CSS and JSON configuration. The npm lockfile resolved React and React DOM 19.3.1, Vite 7.3.8, Vite React plugin 5.2.0, React Router DOM 7.18.7, Tailwind CSS and its Vite plugin 4.3.5, Lucide React 0.468.0, and Recharts 3.11.3. The workstation originally used Node 26.15.0 and npm 11.21.3. Vite requires Node 20.19+ or 22.12+ on those release lines. Deployment now targets Node 24.x with npm 10 or later.

The root contained Vite configuration, the npm manifest and lockfile, the HTML entry, README, and Git ignore rules. The favicon lived in public/. The source tree had components/, pages/, data/, hooks/, and utils/. BrowserRouter renders the dashboard at / and twelve static module paths. The original wildcard redirected to the dashboard.

The original application used localStorage for all records. It had no API configuration, authentication, authorization, database, SSR, server routes, image processing, analytics, or external runtime services. The administrator profile is a display label. The original commands were npm run dev, npm run build and npm run preview.

## Findings and changes

| Finding | Resolution |
| --- | --- |
| No hosting fallback for browser-history routes | Added the Vite SPA rewrite recommended by Vercel. Vercel's Vite preset detects the build and dist directory. |
| Unknown paths redirected to the dashboard | Added a responsive client-side 404 with home and history actions. |
| All persistence and initial data came from browser storage | Split local and API services and added build-time environment configuration. |
| Missing backend, authorization and render recovery states | Added loading, retry, request timeout, unauthorized and forbidden messages, and a React error boundary. |
| Mutations assumed synchronous local persistence | Forms now wait for the selected service and surface genuine failures. |
| Platform Node version was unspecified | Declared Node 24.x in the manifest and documented npm and Vercel configuration. |
| No automated API tests | Added Node tests with no additional dependencies. |

All existing direct dependencies have active roles in the bundle or build. No missing peers, conflicts, backend-only runtime packages, or packages requiring replacement were identified in the installed tree. The registry audit reported zero known vulnerabilities. npm flagged the existing esbuild postinstall allowlist policy on npm 11.21.3. The installed platform binary built successfully. No dependency versions were intentionally changed.

React escapes record text. No unsafe HTML rendering or checked-in secrets were found. Vite's default production sourcemap setting is off. The dashboard/chart split remains in place and the seed service is loaded only in seed mode. The server must enforce authorization, input rules, CSRF protection when using cookies, and related-record deletion rules.

Vercel will serve the static application bundle. The client-side 404 renders after the rewrite delivers the SPA and can therefore have HTTP status 200. The live hosting project and the institution backend require external setup. See [deployment.md](deployment.md) for platform settings and the API contract.

Sources: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Vercel project settings](https://vercel.com/docs/project-configuration/project-settings).
