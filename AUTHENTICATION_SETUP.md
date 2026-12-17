# Run CampusDesk with Google Sign-In

1. Create a **Web application** client in Google Auth Platform. Use [AUTH.md](AUTH.md) to configure branding, audience, and the exact JavaScript origin. With the example local settings, register `http://localhost` and `http://localhost:5173`. Leave redirect URIs blank. The Google Identity Services popup calls a JavaScript function, which submits the credential to Django. [Google's Sign in with Google setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
2. Install the Python dependencies, prepare MySQL, and create a root `.env` from [`.env.example`](.env.example) using the steps in [DATABASE_SETUP.md](DATABASE_SETUP.md). Generate a private Django key and enter the MySQL connection details. Copy the same Google web client ID into `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`. Leave the Google client secret unset.
3. For MySQL-backed records, set `VITE_ENABLE_SEED_DATA=false`, `VITE_RECORDS_MODE=personal`, and `VITE_API_BASE_URL=http://localhost:8001/api`. Signed-in Django staff use the management workspace at `/dashboard`. Students use their personal records at `/account`. With the demo enabled, `/dashboard` shows local sample records.
4. From the root, with the Python virtual environment active, start Django.

   ```powershell
   python backend/myproject/manage.py runserver 8001
   ```

5. In another terminal, run `npm.cmd ci` and `npm.cmd run dev` on Windows, or the equivalent commands with `npm` on other systems. Open `http://localhost:5173/login`. If the frontend uses a different port, adjust the Google origins, CORS, CSRF and browser URL to match. Use `localhost` in both frontend and API URLs so the refresh cookie remains same-site.
6. Select **Sign in with Google**. Successful sign-in creates or resumes a CampusDesk account. An existing Django account with the same email requires administrator-assisted reconciliation. A user can open their student records after a trusted administrator links that account to the existing student record. [Student access setup](DATABASE_SETUP.md#assign-student-access)
7. Reload the page to exercise cookie-based session refresh. Select **Sign out** and confirm that reloading leads back to sign-in. Use the staff-only database health endpoint if testing from an approved staff account. [API contract](API_DOCUMENTATION.md)
8. For production, register your production frontend origin against its own web client, use the production client ID on both services, set HTTPS and the corresponding CORS and CSRF origins, then rebuild Vite and restart Django. [Deployment instructions](deployment.md)

The application stores the access token in browser memory. Django keeps the refresh token in an HttpOnly cookie. Refresh rotates each token, and logout revokes the server-side session and any access tokens issued for it. The original Google credential is used only during the exchange.
