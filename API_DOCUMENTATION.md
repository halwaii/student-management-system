# CampusDesk authentication API

The examples use `http://localhost:8001` locally. Use the production API's HTTPS origin for production. Paths below include `/api`. For protected requests send `Authorization: Bearer ACCESS_TOKEN`. This is the application's access JWT returned by login or refresh.

| Method and path | Authorization | Input | Success |
| --- | --- | --- | --- |
| `GET /api/auth/csrf/` | Public | Optional query `login=1` to request a Google nonce | `200` with a masked CSRF token, and a nonce when requested |
| `POST /api/auth/google/` | Browser CSRF cookie and header, signed challenge cookie, verified Google ID token | JSON `{"credential":"GOOGLE_ID_TOKEN"}` | `200` with an access JWT, own profile, and a refresh cookie |
| `POST /api/auth/token/refresh/` | Refresh cookie and CSRF cookie/header | Empty body | `200` with a new access JWT, own profile, and a rotated refresh cookie |
| `POST /api/auth/logout/` | CSRF cookie/header. The refresh cookie identifies the session to revoke | Empty body | `204` and clears the refresh cookie |
| `GET /api/auth/me/` | Access JWT | None | `200` with the signed-in user's profile |
| `POST /api/auth/token/verify/` | Access JWT provided in JSON | `{"token":"ACCESS_TOKEN"}` | `200` with `{"valid":true}` |
| `GET /api/health/` | Public | None | `200` with `{"status":"ok"}` |
| `GET /api/health/database/` | Access JWT for a Django staff account | None | `200` with `{"status":"ok","database":"available"}` |
| `GET /api/records/mine/` | Access JWT | None. Django derives the student from the administrator-assigned account link | `200` with the user's student, enrollment and attendance records |

## Browser sign-in request

1. Fetch `GET /api/auth/csrf/?login=1` with credentials included. The server sets the CSRF and short-lived challenge cookies, and returns values shaped like `{"csrfToken":"CSRF_TOKEN","nonce":"GOOGLE_NONCE"}`.
2. Initialize the official Google button with that nonce. Send the credential returned by its JavaScript callback to the Google endpoint as JSON. For this POST and the refresh and logout POSTs, include cookies and send `X-CSRFToken` with the masked value from setup. A page restoring an existing session only needs `GET /api/auth/csrf/`.
3. Login and refresh return the following shape. The refresh cookie has an `/api/auth/` path, uses HttpOnly and SameSite Lax, and is Secure outside development. Browser code keeps the access JWT in memory. A rotated refresh token can be used once to get the next one. The session has a fixed expiry set at login. Logout revokes the entire session, including its access tokens.

   ```json
   {
     "access": "ACCESS_TOKEN",
     "user": { "id": 1, "name": "Example Student", "email": "student@example.test", "is_staff": false, "is_superuser": false }
   }
   ```

4. `GET /api/auth/me/` returns the profile object alone. Names may be empty if Google did not supply them. `GET /api/records/mine/` returns the shape below. Calendar dates use ISO format. Nullable fields preserve the source data. Accounts awaiting a link receive a `null` student and empty lists.

   ```json
   {
     "student": { "id": 10, "name": "Example Student", "department": "Science" },
     "enrollment": [{ "id": 1, "course": "Biology", "date": "2026-01-01", "semester": 1 }],
     "attendance": [{ "id": 1, "subject": "Biology", "date": "2026-01-02", "status": "Present" }]
   }
   ```

## Error responses

| HTTP status | Example or cause |
| --- | --- |
| `400` | Invalid JSON, missing field, or malformed request. Validation can return field errors such as `{"credential":["This field is required."]}`. |
| `401` | Missing, invalid, expired or revoked token, inactive account, or invalid Google credential or nonce. Example `{"detail":"This session has ended."}`. Simple JWT can also include a machine-readable `code`. |
| `403` | Invalid browser CSRF proof or a staff-only check called by a nonstaff account. |
| `405` | Unsupported HTTP method. |
| `409` | Email belongs to an existing application account. The user can contact their institution for manual reconciliation. |
| `429` | Request limit reached. |
| `503` | MySQL connection failure, Google verification unavailable, or Google client ID missing on the server. Responses omit private connection and token details. |

## Campus management API

Staff and superusers use these routes with a bearer access token. Django admin uses its own session and model permissions. Students use the read-only personal endpoint above.

| Method | Path | Response |
| --- | --- | --- |
| GET | /api/dashboard/ | Counts per module, attendance, unpaid amount, monthly enrollments, weekly attendance and upcoming exams |
| GET | /api/records/{module} | Object with results, count, page and page_size |
| POST | /api/records/{module} | 201 with the saved row |
| GET | /api/records/{module}/{id} | Saved row with id and version |
| PATCH | /api/records/{module}/{id} | 200 with the updated row |
| DELETE | /api/records/{module}/{id} | 204 |

Use the keys and input fields in [campus_fields.json](backend/myproject/accounts/campus_fields.json). List results are ordered by descending ID. Pass `q` for literal substring search across displayed values and related names, `page` and `page_size` (maximum 100), and field keys for exact filters. Each list row includes related display labels. IDs are strings. Optional null fields display as empty strings.

For PATCH and DELETE, send the version obtained when opening the record in a quoted `If-Match` header, for example `If-Match: "VERSION"`. A missing version returns 428. A stale version returns 412. Read the current record before retrying. Foreign-key deletion conflicts return 409. Serializer validation returns 400 with field errors. Successful writes affect one record and MySQL generates IDs.
