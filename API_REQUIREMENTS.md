# CampusDesk API requirements

> Historical design document. For the implemented endpoints and payloads, see [the current API contract](API_DOCUMENTATION.md).


**Status:** Frontend and supplied SMS DDL audited. Several workflows cannot round-trip through the physical schema as written. See [schema mapping](API_SCHEMA_MAPPING.md), [endpoint inventory](API_ENDPOINTS.md), and [gap report](API_GAP_REPORT.md).

## Route and component coverage

Reviewed 14 named pages: public landing (`/`), workspace dashboard (`/dashboard`), and the 12 management routes below. The wildcard 404 was also reviewed. The current frontend data path is `Workspace -> useRecords -> apiRecords -> apiClient` when `VITE_ENABLE_SEED_DATA=false`. Seed mode defaults to enabled and uses browser storage. The public landing always uses its own sample dataset.

| Surface and components | User action or display | Logical data | API requirement |
| --- | --- | --- | --- |
| `/`: Landing, LandingFeatures, CampusDemo, ProductPreview, CampusStories | Browse sections, switch previews, interact with workflow timeline and module connections, launch a workspace route | Local sample records | None. Launching a workspace route creates a workspace snapshot consumer. |
| `/dashboard`: Dashboard, CampusCharts, AnimatedNumber | See enrollment and attendance trends, recent admissions, upcoming exams, counts, fees, and campus activity | Students, faculty, departments, courses, enrollment, attendance, fees, examinations, classrooms for exam labels | Authenticated `GET /records` snapshot. All calculations and dashboard links are client-side. |
| Workspace header: Layout | View upcoming examination reminders, acknowledge locally, open exam list using `?q=` | Examinations from workspace snapshot | Same authenticated snapshot. No notification read/write endpoint. |
| Workspace shell: Layout, CommandPalette, Theme, Brand | Navigate by page name, use sidebar, change theme, open static Admin profile | Route registry, local preferences | None. The command palette searches page names. Admin is display text. |
| Workspace recovery: App, PageState | Retry failed initial load | All snapshot collections | Same authenticated `GET /records`. No separate health request. |
| Wildcard 404 and render-error states | Back, navigate home or reload | Browser history and routes | None specifically. The wildcard currently mounts the workspace provider, which can start the snapshot request as a side effect. |
| All 12 Management routes | Open list, see summaries, search, filter, change page and open Add/Edit/Delete dialogs | Snapshot and related selector collections listed below | One authenticated snapshot provides lists and lookup data. Search, exact filters, paging at 10 rows, and module statistics are local. Edit and delete dialogs use already-loaded rows. |
| All 12 Management routes and Dialogs | Submit Add | Resource fields from form | `POST /records/{module}` with the writable fields in [endpoint inventory](API_ENDPOINTS.md). Return the full post-write snapshot. |
| All 12 Management routes and Dialogs | Submit Edit | Resource ID from row and writable fields | `PATCH /records/{module}/{id}`. Current form submits the complete editable field set. Return the full post-write snapshot. |
| All 12 Management routes and Dialogs | Confirm Delete | Resource ID and any affected dependents | `DELETE /records/{module}/{id}`. Body absent. Return the full post-delete snapshot. Canceling is local. |

Paths in this table are relative to `VITE_API_BASE_URL`. Scoped read access is proposed for snapshot access and corresponding create/change/delete permission is proposed for writes. Exact auth policy is pending. The client currently sends cookies when available.

## Module-specific forms and lookup data

Each row covers list/read, add, edit and delete in the shared Management and Dialogs components. The names in the data column are frontend concepts. See the [verified table names, relationships, and mapping blockers](API_SCHEMA_MAPPING.md).

| Route and snapshot key | Logical data | Selectors loaded with snapshot | Local exact filters |
| --- | --- | --- | --- |
| `/students` | Student | Department | departmentId, year, status |
| `/enrollment` | Enrollment | Student, course | courseId, status |
| `/fees` | Fee record | Student | status (derived) |
| `/courses` | Course | Department | departmentId, duration |
| `/departments` | Department | HOD is entered as text | hod |
| `/subjects` | Subject | Course | courseId, semester |
| `/faculty` | Faculty member | Department | departmentId, designation |
| `/classrooms` | Classroom | Building is entered as text | building, availability |
| `/results` | Result | Student, subject | subjectId, status (derived) |
| `/attendance` | Attendance entry | Student, subject | subjectId, date, status |
| `/library` | Catalogue entry and optional current borrower | Student | category, availability (derived) |
| `/examinations` | Examination | Subject, classroom | subjectId, classroomId |

Student selectors display name and institutional student code. Other selectors show the related record name. Search uses the readable table cell strings, including related labels, formatted dates and currency. The route query `q` is a browser parameter, never sent to the API. Records are displayed in snapshot order. Sorting of filter labels and dashboard dates is local, and management tables have no sorting control.

## Dashboard and workflow semantics

- Counts use the loaded collections. Monthly enrollment uses the last six calendar months, excludes withdrawn and future rows, and counts the remaining enrollment rows. The attendance overview counts present and absent entries in four seven-day windows ending on the viewer's local today. Overall attendance uses all loaded entries.
- Recent admissions are the latest four by admission date. Upcoming examinations are today's or later, sorted ascending, and shown as four dashboard items and up to three header reminders. Activity combines the latest admission, latest enrollment, and next examination. These are views of existing records.
- Fee collection tracks assessed and paid amounts on the same editable record. Library issue and return are edits to the optional borrower on a catalogue entry. Exam scheduling is create or edit. Results and attendance have no separate publish or bulk action. There is no payment processor, export, report download, reminder delivery, or account-management UI.

## Schema reconciliation

The supplied SQL contains 14 physical tables. Twelve correspond by domain to a current module, although several have different row semantics and mandatory inputs. Assignment and Hostel have no frontend screens or public API requirement. Attendance has columns for all four editable fields, subject to status, event-count and ID policies. Neither the public demo nor the dashboard should use sensitive physical columns or stored counters as a substitute for the current UI calculations without an approved metric definition.
