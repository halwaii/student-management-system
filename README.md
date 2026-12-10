# CampusDesk

CampusDesk is a frontend-only student management project. The public landing page is at `/`, and the administration dashboard is at `/dashboard`. The demo includes sample records for 36 students, 12 faculty members, and their academic and administrative activities.

## Features

- Landing page with interactive product previews powered by sample records.
- Dashboard with record totals, enrollment and attendance charts, recent admissions, upcoming examinations, fee summaries, and campus activity.
- Twelve modules covering Students, Enrollment, Fees, Courses, Departments, Subjects, Faculty, Classrooms, Results, Attendance, Library, and Examinations.
- Searchable, filterable and paginated tables with add, edit and delete actions, validated dialogs, and success notifications.
- Related records use IDs so display names update when a record is renamed. Delete previews list linked records to be removed or library loans to be cleared.
- Fee balances, fee status, grades and pass/fail status are calculated from the entered amounts or marks.
- Light, Dark, and Night appearance modes, a collapsible sidebar, and a keyboard command palette (`Ctrl+K` or `⌘K`). Theme and sidebar preferences are saved locally.
- Records are saved in browser localStorage for the current site origin. First launch seeds the demo data. Clearing the site's local storage resets the demo.

## Tech stack

React with JavaScript and JSX, Vite, Tailwind CSS, React Router, Lucide React, Recharts, Motion for React, Fontsource, and browser localStorage.

## Local setup

Prerequisites are Node.js 24.x and npm 10 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, normally http://localhost:5173.

```sh
npm run build
npm run preview
```

Vite writes the production files to `dist/`. If you host those files on a static server, configure an SPA fallback to `index.html` for React Router URLs.

## Source layout

| Path | Purpose |
| --- | --- |
| `src/components/` | Layout, dialogs, and shared table and status elements |
| `src/pages/` | Public landing page, dashboard, and reusable management page |
| `src/data/` | Module definitions and demo data |
| `src/hooks/` | Record persistence and mutations |
| `src/utils/` | Formatting, validation and dashboard calculations |
| `src/App.jsx` | App routes and notifications |
| `src/main.jsx` | Browser entry point |

See [deployment.md](deployment.md) for Vercel, environment modes, and backend integration.
