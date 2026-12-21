# CampusDesk API endpoint inventory

> Historical design document. For the implemented endpoints and payloads, see [the current API contract](API_DOCUMENTATION.md).


**Status:** The compatibility contract below is observed in the frontend. The versioned DRF catalog is a proposal reconciled against the supplied SMS schema, with blocking field and workflow mismatches. The two contracts differ in URL and response shape. No server has been verified.

## Existing frontend compatibility contract

Paths are appended to `VITE_API_BASE_URL`, currently illustrated as `http://localhost:8000/api`. A version prefix can be included in that base. Current paths have no trailing slash and requests reject redirects. Module keys are the exact snapshot keys listed below. The item ID is the opaque string in a record's `id`, URL-encoded by the client.

| Method and path | Purpose and logical tables | Parameters / request body | Successful response | Errors and access |
| --- | --- | --- | --- | --- |
| `GET /records` | Workspace load and retry; reads all 12 logical collections | No path params, query, or body | `200` full snapshot | Authenticated scoped read proposed; common errors below |
| `POST /records/{module}` | Create one record in the named module | Required module path key; JSON module input fields | `201` recommended, full post-write snapshot | Authenticated scoped create proposed; validation and common errors |
| `PATCH /records/{module}/{id}` | Edit one record in the named module | Required module and item ID; current client sends all editable fields as JSON | `200` full post-write snapshot | Authenticated scoped change proposed; validation and common errors |
| `DELETE /records/{module}/{id}` | Delete one record and apply approved related effects | Required module and item ID; no body | `200` full post-write snapshot | Authenticated scoped delete proposed; conflict and common errors |

No query parameters are sent by the existing browser adapter. All successful responses must supply this JSON envelope (shape shown with empty collections). A `204` delete produces `null` in the client and fails snapshot normalization.

```json
{
  "records": {
    "students": [], "enrollment": [], "fees": [], "courses": [],
    "departments": [], "subjects": [], "faculty": [], "classrooms": [],
    "results": [], "attendance": [], "library": [], "examinations": []
  }
}
```

Each item has a nonempty string `id` unique within its collection. Foreign references contain the target resource's string `id`. The student's separate `studentId` is an institutional code, while `studentId` in other collections refers to `students.id`. Preserve common field names, case-sensitive enum strings, numeric JSON values, calendar dates formatted as `YYYY-MM-DD`, and an empty string for an unassigned library borrower. Current normalization requires `library.studentId` to be present and a string even though the borrower is optional in the form. A physical SQL NULL may be serialized differently at the adapter boundary.

### Common validation and permissions

- Use campus or institution-scoped authentication and action-specific access for reads, creates, edits, and deletes. Validate scope for referenced objects too. Resolve precise roles and visibility with the institution. The Admin text in the UI does not grant permissions.
- Use field-keyed `400 Bad Request` validation or `{"detail":"Error description."}` as appropriate, `401` or `403` when dictated by the authenticator/permission/CSRF decision, `404` for an unknown resource or missing item, and `409` when modeling a write or deletion conflict. `429` may apply where throttled. The current client displays generally applicable text keyed on the status and discards the body.
- Validate all writes server-side. Preserve exact enum values unless a mapping is agreed. The browser checks three unique names (department name, course name and room number) plus student code case-insensitively within the loaded module, and checks that paid does not exceed assessed. These are UI behavior, not verified DB constraints.
- Cookie requests use `credentials: 'include'`. DRF session authentication requires CSRF protection for unsafe browser methods. Existing record calls send no CSRF header or bearer token. Configure an approved credentialed-origin policy if cross-origin. No authentication URLs are called by the current UI. [DRF authentication](https://www.django-rest-framework.org/api-guide/authentication/)

## Proposed versioned DRF resource catalog

These are migration targets alongside, or replacements for, the compatibility contract after frontend integration and resolution of the [schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). The per-resource fields below describe the required UI wire shape. They do not imply that the supplied tables can persist those fields as written. Assignment and Hostel are deliberately outside this catalog. Use an explicit version prefix and consistent trailing slashes. Use these shared rules for the endpoint inventory per resource. [DRF routers](https://www.django-rest-framework.org/api-guide/routers/)

| Operation | Request fields and queries | Success JSON | Permissions |
| --- | --- | --- | --- |
| List GET | No required inputs; optional `page`, `page_size`, `search` and resource-specific filters as documented below if enabled | `200 {"count":0,"next":null,"previous":null,"results":[]}`; results contain items R | Scoped view; filter the queryset before pagination |
| Detail GET | Required `{id}` path parameter; no body or query | `200` item R | Scoped view of item |
| Create POST | Required and optional JSON inputs per resource; no query | `201` created item R | Scoped create and permitted relationships |
| Replace PUT | Required `{id}` and all writable fields; explicitly submit value or empty for optional borrower for deterministic replacement | `200` updated item R | Scoped change and permitted relationships |
| Update PATCH | Required `{id}` and supplied writable subset; omitted fields stay unchanged; explicit empty borrower clears it | `200` updated item R | Scoped change and permitted relationships |
| Delete DELETE | Required `{id}`; no query or body | `204` empty body | Scoped delete and approved relationship effects |

R is a JSON object containing string `id`, the module fields below, and any listed derived fields when provided in the resource representation. Apply the common validation/auth errors above. Resource detail GET and PUT are documented for conventional coverage. The current UI already has rows when opening Edit and uses PATCH. No feature depends on those two operations.

For a future paginated client, default page size 10 matches the screens. Cap `page_size` and define stable ordering with an ID tie-breaker. Exact filters use the named wire fields or approved aliases. `search` should include appropriate names/display IDs and relevant related labels where permission allows. Current search also matches formatted values, so explicitly test or approve differences if moving it server-side. Current tables have no sorting controls, so user-selectable `ordering` is deferred. The snapshot must remain unpaginated for this version of the UI. [DRF pagination](https://www.django-rest-framework.org/api-guide/pagination/) - [DRF filtering](https://www.django-rest-framework.org/api-guide/filtering/)

### Students

Snapshot key: students. Logical data: student and related department. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `departmentId`, `year`, `status`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/students/` | List students |
| GET | `/api/v1/students/{id}/` | Detail student |
| POST | `/api/v1/students/` | Create student |
| PUT | `/api/v1/students/{id}/` | Replace student |
| PATCH | `/api/v1/students/{id}/` | Update student |
| DELETE | `/api/v1/students/{id}/` | Delete student |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `studentId` | Yes | Trimmed text, case-insensitive uniqueness checked in the module. |
| `name` | Yes | Trimmed text. |
| `email` | Yes | Email string. |
| `phone` | Yes | Telephone string; UI allows digits, spaces, dots, hyphens and an optional leading plus. |
| `departmentId` | Yes | String ID referencing departments. |
| `year` | Yes | String, one of Year 1, Year 2, Year 3, Year 4. |
| `status` | Yes | String, one of Active, Graduated, Inactive. |
| `admissionDate` | Yes | Date string (YYYY-MM-DD). |

Response R: string `id` plus the fields above.

### Enrollment

Snapshot key: enrollment. Logical data: enrollment and related student, course. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `courseId`, `status`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/enrollments/` | List enrollment |
| GET | `/api/v1/enrollments/{id}/` | Detail enrollment |
| POST | `/api/v1/enrollments/` | Create enrollment |
| PUT | `/api/v1/enrollments/{id}/` | Replace enrollment |
| PATCH | `/api/v1/enrollments/{id}/` | Update enrollment |
| DELETE | `/api/v1/enrollments/{id}/` | Delete enrollment |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `studentId` | Yes | String ID referencing students. |
| `courseId` | Yes | String ID referencing courses. |
| `date` | Yes | Date string (YYYY-MM-DD). |
| `status` | Yes | String, one of Enrolled, Completed, Withdrawn. |

Response R: string `id` plus the fields above.

### Fees

Snapshot key: fees. Logical data: Fee record and Student. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `status`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/fees/` | List fees |
| GET | `/api/v1/fees/{id}/` | Detail fee record |
| POST | `/api/v1/fees/` | Create fee record |
| PUT | `/api/v1/fees/{id}/` | Replace fee record |
| PATCH | `/api/v1/fees/{id}/` | Update fee record |
| DELETE | `/api/v1/fees/{id}/` | Delete fee record |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `studentId` | Yes | String ID referencing students. |
| `total` | Yes | JSON number; UI bounds 1 minimum (INR). |
| `paid` | Yes | JSON number; UI bounds 0 minimum (INR). |

Cross-field check: paid must not exceed total.

Response R: string `id` plus the fields above and pending (number, total minus paid), status (Paid if balance is zero, Pending if nothing paid, Partial otherwise).

### Courses

Snapshot key: courses. Logical data: course and related department. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `departmentId`, `duration`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/courses/` | List courses |
| GET | `/api/v1/courses/{id}/` | Detail course |
| POST | `/api/v1/courses/` | Create course |
| PUT | `/api/v1/courses/{id}/` | Replace course |
| PATCH | `/api/v1/courses/{id}/` | Update course |
| DELETE | `/api/v1/courses/{id}/` | Delete course |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text, case-insensitive uniqueness checked in the module. |
| `departmentId` | Yes | String ID referencing departments. |
| `duration` | Yes | JSON number; UI bounds 1-8 yr. |
| `credits` | Yes | JSON number; UI bounds 1-300. |

Response R: string `id` plus the fields above.

### Departments

Snapshot key: departments. Logical data: Department; HOD is wire text. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `hod`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/departments/` | List departments |
| GET | `/api/v1/departments/{id}/` | Detail department |
| POST | `/api/v1/departments/` | Create department |
| PUT | `/api/v1/departments/{id}/` | Replace department |
| PATCH | `/api/v1/departments/{id}/` | Update department |
| DELETE | `/api/v1/departments/{id}/` | Delete department |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text, case-insensitive uniqueness checked in the module. |
| `hod` | Yes | Trimmed text. |
| `description` | Yes | Trimmed text, UI maximum 300 characters. |

Response R: string `id` plus the fields above.

### Subjects

Snapshot key: subjects. Logical data: subject and related course. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `courseId`, `semester`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/subjects/` | List subjects |
| GET | `/api/v1/subjects/{id}/` | Detail subject |
| POST | `/api/v1/subjects/` | Create subject |
| PUT | `/api/v1/subjects/{id}/` | Replace subject |
| PATCH | `/api/v1/subjects/{id}/` | Update subject |
| DELETE | `/api/v1/subjects/{id}/` | Delete subject |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text. |
| `courseId` | Yes | String ID referencing courses. |
| `semester` | Yes | JSON number; UI bounds 1-16. |
| `credits` | Yes | JSON number; UI bounds 1-30. |

Response R: string `id` plus the fields above.

### Faculty

Snapshot key: faculty. Logical data: faculty member and related department. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `departmentId`, `designation`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/faculty/` | List faculty |
| GET | `/api/v1/faculty/{id}/` | Detail faculty member |
| POST | `/api/v1/faculty/` | Create faculty member |
| PUT | `/api/v1/faculty/{id}/` | Replace faculty member |
| PATCH | `/api/v1/faculty/{id}/` | Update faculty member |
| DELETE | `/api/v1/faculty/{id}/` | Delete faculty member |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text. |
| `departmentId` | Yes | String ID referencing departments. |
| `designation` | Yes | String, one of Professor, Associate Professor, Assistant Professor, Lecturer. |
| `email` | Yes | Email string. |
| `phone` | Yes | Telephone string; UI allows digits, spaces, dots, hyphens and an optional leading plus. |

Response R: string `id` plus the fields above.

### Classrooms

Snapshot key: classrooms. Logical data: Classroom; building is wire text. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `building`, `availability`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/classrooms/` | List classrooms |
| GET | `/api/v1/classrooms/{id}/` | Detail classroom |
| POST | `/api/v1/classrooms/` | Create classroom |
| PUT | `/api/v1/classrooms/{id}/` | Replace classroom |
| PATCH | `/api/v1/classrooms/{id}/` | Update classroom |
| DELETE | `/api/v1/classrooms/{id}/` | Delete classroom |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text, case-insensitive uniqueness checked in the module. |
| `building` | Yes | Trimmed text. |
| `capacity` | Yes | JSON number; UI bounds 1-1000. |
| `availability` | Yes | String, one of Available, Occupied, Maintenance. |

Response R: string `id` plus the fields above.

### Results

Snapshot key: results. Logical data: Result, Student and Subject. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `subjectId`, `status`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/results/` | List results |
| GET | `/api/v1/results/{id}/` | Detail result |
| POST | `/api/v1/results/` | Create result |
| PUT | `/api/v1/results/{id}/` | Replace result |
| PATCH | `/api/v1/results/{id}/` | Update result |
| DELETE | `/api/v1/results/{id}/` | Delete result |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `studentId` | Yes | String ID referencing students. |
| `subjectId` | Yes | String ID referencing subjects. |
| `marks` | Yes | JSON number; UI bounds 0-100. |

Response R: string `id` plus the fields above and grade (O >= 90, A+ >= 80, A >= 70, B+ >= 60, B >= 50, C >= 40, F below 40), status (Fail for F, Pass otherwise).

### Attendance

Snapshot key: attendance. Logical data: attendance record and related student, subject. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `subjectId`, `date`, `status`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/attendance/` | List attendance |
| GET | `/api/v1/attendance/{id}/` | Detail attendance record |
| POST | `/api/v1/attendance/` | Create attendance record |
| PUT | `/api/v1/attendance/{id}/` | Replace attendance record |
| PATCH | `/api/v1/attendance/{id}/` | Update attendance record |
| DELETE | `/api/v1/attendance/{id}/` | Delete attendance record |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `studentId` | Yes | String ID referencing students. |
| `subjectId` | Yes | String ID referencing subjects. |
| `date` | Yes | Date string (YYYY-MM-DD). |
| `status` | Yes | String, one of Present, Absent. |

Response R: string `id` plus the fields above.

### Library

Snapshot key: library. Logical data: Catalogue entry and Student. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `category`, `availability`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/library-books/` | List library |
| GET | `/api/v1/library-books/{id}/` | Detail book |
| POST | `/api/v1/library-books/` | Create book |
| PUT | `/api/v1/library-books/{id}/` | Replace book |
| PATCH | `/api/v1/library-books/{id}/` | Update book |
| DELETE | `/api/v1/library-books/{id}/` | Delete book |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text. |
| `author` | Yes | Trimmed text. |
| `category` | Yes | Trimmed text. |
| `studentId` | No; empty string means unassigned | String ID referencing students. |

Response R: string `id` plus the fields above and availability (Issued if a borrower is assigned, Available otherwise).

### Examinations

Snapshot key: examinations. Logical data: examination and related subject, classroom. See the [physical mapping and schema blockers](API_SCHEMA_MAPPING.md#api-mapping-and-unresolved-fields). Proposed exact filters: `subjectId`, `classroomId`.

| Method | Proposed URL | Purpose |
| --- | --- | --- |
| GET | `/api/v1/examinations/` | List examinations |
| GET | `/api/v1/examinations/{id}/` | Detail examination |
| POST | `/api/v1/examinations/` | Create examination |
| PUT | `/api/v1/examinations/{id}/` | Replace examination |
| PATCH | `/api/v1/examinations/{id}/` | Update examination |
| DELETE | `/api/v1/examinations/{id}/` | Delete examination |

| Request field | Required on create | Type and validation observed in UI |
| --- | --- | --- |
| `name` | Yes | Trimmed text. |
| `subjectId` | Yes | String ID referencing subjects. |
| `date` | Yes | Date string (YYYY-MM-DD). |
| `duration` | Yes | JSON number; UI bounds 15-480 min. |
| `classroomId` | Yes | String ID referencing classrooms. |

Response R: string `id` plus the fields above.

## Backend acceptance checks

These are requirements for future implementation and live testing. The checks below have not been run against a server. See the [operation readiness matrix](API_GAP_REPORT.md#operation-readiness-against-the-supplied-schema) before enabling a module.

| Workflow | Request under test | Acceptance criterion |
| --- | --- | --- |
| Load and retry | Authorized GET snapshot | 200 with all 12 arrays, even when empty. Validate required fields, dates, numeric values, unique string IDs, and FK labels within the authorized scope. |
| Add | POST for each enabled module | 201 with durable record and complete post-write snapshot. Verify generated ID and follow-up GET. Reject missing required input or illegal relationship without creating a row. |
| Edit | PATCH by ID for each enabled module | 200 with persisted changes and complete snapshot. For optional resource-style PUT/PATCH, test full replacement versus omitted-field preservation. |
| Delete | DELETE by ID for each enabled module | 200 snapshot on compatibility route, 204 on proposed resource route. Verify approved effects atomically. For protected records return a conflict, retain the original rows, and test Assignment, Hostel, Result, and Library dependencies. |
| Authorization | Unauthenticated, out-of-scope, and read-only cases | Use the status behavior agreed with the authenticator. Never return unauthorized records or sensitive columns on either list or relation queries. Verify cookies and CSRF if using session auth. |
| Schema constraints | Duplicate enrollment, student phone or email, faculty email, course code, subject name, or room number | Reject duplicate inputs within the DDL or approved business scope. Distinguish database constraints from frontend uniqueness checks. |
| Reporting parity | Compare the UI with known authorized records around date boundaries | Preserve six-month enrollment series, four-week attendance series, fees, recent admissions and exam reminders. Verify that changing a row updates them through the snapshot. |
| Error handling | Unknown record, malformed JSON, unsupported method, and conflicting write | Return documented 4xx JSON without HTML redirects. Confirm the client handles the approved response envelope and failures. |
| Future resource lists | List with search, supported filters and page | Preserve permission scoping before result counts and pagination. Check stable ordering, empty results, related-label search, and out-of-range pages. |
