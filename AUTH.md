# Google Login credentials setup

CampusDesk uses the Google Identity Services button in popup mode. The popup returns a Google ID token to the browser's JavaScript. The browser sends it to Django, which verifies it and starts a CampusDesk session. Follow [Authentication setup](AUTHENTICATION_SETUP.md) for the application startup and sign-in steps.

## A. Set up Google Cloud Console

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and sign in with the Google account you want to use to manage the app. For a school-managed deployment, use an account with access to the school's Cloud project.
2. Click the project name or **Select a project** at the top of the console. To reuse a project, select it from the list. To create one, click **New project**, enter a name such as `Campus Desk Development`, select the organization or location if asked, and click **Create**. Then open the project picker again and select your new project. [Google Cloud project creation guide](https://docs.cloud.google.com/resource-manager/docs/creating-managing-projects)
3. Search for **Google Auth Platform** in the console and open **Branding**. If Google says the platform needs configuration, click **Get started**. Check the project name in the header before continuing.
4. In **App information**, enter the app name users will recognize, such as `Campus Desk`, and choose a **User support email**. Click **Next**. [Google's branding guide](https://support.google.com/cloud/answer/15549049?hl=en)
5. Choose **External** if personal Gmail accounts or users outside your school organization should be eligible. Choose **Internal** only if the project belongs to your Google Cloud organization and sign-in should be limited to its members. Click **Next**, enter a contact email for Google notices, then review the policy. If you agree, accept it and click **Continue** and **Create**. For an existing setup, review **Branding** and **Audience** directly. [Google's audience guide](https://support.google.com/cloud/answer/15549945?hl=en)
6. On **Branding**, check the saved app name and support email. For production, enter the real homepage, privacy policy URL, terms URL if applicable, and authorized domain as requested by the console. Save changes and follow any domain or branding verification prompts. [Google's brand verification guide](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification)
7. On **Audience**, check the user type and publishing status. If an External app in **Testing** requires listed testers, open **Test users**, click **Add users**, enter the exact Google account email addresses, and save. Google's testing rules exempt basic Sign in with Google and apps requesting only basic identity scopes. For an External production project, choose **Publish app** when ready for the intended audience and complete any verification Google requires. [Google's audience and testing rules](https://support.google.com/cloud/answer/15549945?hl=en)
8. In **Google Auth Platform**, open **Clients** and click **Create client**. Set **Application type** to **Web application**, and give it a name such as `Campus Desk local web`.
9. Under **Authorized JavaScript origins**, click **Add URI** for each applicable entry. For development on Vite's example port, add `http://localhost` and `http://localhost:5173`. For a production client, add the actual HTTPS frontend origin. Section C explains how to identify it. [Google's Sign in with Google setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
10. Leave **Authorized redirect URIs** blank. The Google popup returns its credential to the JavaScript handler. CampusDesk's browser code then calls Django over the API.
11. Click **Create**. For edits to an existing client, click **Save**. Copy the **Client ID** from the result or reopen the client under **Clients** to find it. The value ends in `.apps.googleusercontent.com`. Keep the development and production client IDs labeled so you can tell them apart.

## B. Obtain the credentials

1. **Google client ID.** Get it from **Google Auth Platform → Clients → your Web application**. Set the same public ID in `GOOGLE_CLIENT_ID` for Django and `VITE_GOOGLE_CLIENT_ID` for the frontend. [Google's client ID setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
2. **Google client secret.** A web client's details in **Clients** are where you manage this credential. CampusDesk verifies Google ID tokens using Google's public keys and the client ID. Leave `GOOGLE_CLIENT_SECRET` unset for this flow. [Google's ID token verification guide](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token?hl=en)
3. **Django secret key.** Generate a fresh key privately for each environment. With your Django virtual environment activated, run the command below and copy its output directly into `DJANGO_SECRET_KEY`. [Django deployment checklist](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/#secret-key)

   ```powershell
   python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
   ```

4. **MySQL connection details.** Open the provider's connection settings or ask the administrator of your local MySQL server for the database name, username, password, hostname, and port. Set or reset the password through the provider if needed. If the provider displays a connection URL, use its individual fields. Follow [Database setup](DATABASE_SETUP.md) to prepare the schema and test the connection.

## C. Match the frontend and backend URLs

Use the actual URLs of your deployment. These are examples.

| Environment | Frontend origin | Backend origin |
| --- | --- | --- |
| Development | `http://localhost:5173` | `http://localhost:8000` |
| Production | `https://your-domain.com` | `https://api.your-domain.com` |

1. **Authorized JavaScript origins** tell Google which browser pages can use a client. An origin includes the scheme (`http` or `https`), hostname, and port when applicable. Copy the origin of the page that will show the sign-in button, without a path, query string, or trailing slash. The browser's developer console shows it with `window.location.origin`. [Google's origin requirements](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
2. **Authorized redirect URIs** are exact return URLs used when Google sends the browser to a callback route. A backend callback includes its full path. CampusDesk uses a JavaScript popup callback and then a browser request to `POST /api/auth/google/`. Register the frontend origin and leave the Google redirect list blank. [Google's JavaScript API reference](https://developers.google.com/identity/gsi/web/reference/js-reference)
3. **Development.** Open the frontend using the localhost address printed by `npm run dev`. If Vite selects another port, add that actual origin to the development client. `localhost` and `127.0.0.1` are distinct hostnames, so use the same hostname in the browser and the Google configuration. [Google's localhost setup guidance](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
4. **Production.** Use HTTPS for the real frontend and API. Add the exact frontend origin to the production Google client. If users can sign in on both the bare domain and `www`, authorize both frontend origins. Use a separate web client for development and production. Separate Google Cloud projects also let you control audience and publishing status independently. [Google's Sign in with Google setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

## D. Configure `.env`

1. Django and Vite both read the project-root `.env` beside `package.json`. From the root, copy the example if you do not already have a local file.

   ```powershell
   if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
   ```

2. Fill the empty credential fields with your own values. The development example below matches [`.env.example`](.env.example). Set `VITE_ENABLE_SEED_DATA=false` to use the authenticated personal workspace as the main dashboard. The demo setting also lets you test sign-in separately at `/login`.

   ```dotenv
   VITE_ENABLE_SEED_DATA=true
   VITE_API_BASE_URL=http://localhost:8000/api
   VITE_GOOGLE_CLIENT_ID=
   VITE_RECORDS_MODE=personal

   DJANGO_SECRET_KEY=
   DJANGO_DEBUG=True
   DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
   CORS_ALLOWED_ORIGINS=http://localhost:5173
   CSRF_TRUSTED_ORIGINS=http://localhost:5173
   DJANGO_TRUST_PROXY_HTTPS=False
   DJANGO_API_PROXY_COUNT=0

   DB_ENGINE=django.db.backends.mysql
   DB_NAME=SMS
   DB_USER=
   DB_PASSWORD=
   DB_HOST=localhost
   DB_PORT=3306
   DB_SSL_CA=

   GOOGLE_CLIENT_ID=
   JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
   JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
   ```

3. Use one `NAME=value` entry per line with no spaces around `=`, and comma-separated hosts or origins. Use straight quotes around a private value that contains whitespace or a comment character. Escape an embedded quote as required by the parser. If your backend secret contains dollar-sign interpolation syntax, set it directly in the backend process environment to preserve it literally. [Vite environment variable guide](https://vite.dev/guide/env-and-mode)
4. Keep private values out of GitHub. The root [`.gitignore`](.gitignore) ignores `.env` and `.env.*`, and allows `.env.example`. Run `git check-ignore -v .env` from the root to verify the rule. Run `git ls-files -- .env` to check whether it is already tracked. A path printed by the second command means the ignore rule alone cannot protect it. If a secret was pushed, rotate it. Keep all secrets out of `VITE_` variables, which are visible in the browser bundle. [Vite guidance on secret variables](https://vite.dev/guide/env-and-mode#env-variables)
5. Keep development values in your local file and set production secrets in the backend hosting service's environment. Set the production frontend API base URL to your real HTTPS API origin plus `/api`. Use separate Django keys, Google clients, and database accounts. See [Production deployment](deployment.md).
6. After changing backend settings, stop the local Django server with `Ctrl+C` and start it again with `python backend/myproject/manage.py runserver localhost:8000`. Restart the hosted Django process to pick up production changes. Restart Vite locally or rebuild and redeploy the frontend for changes to `VITE_` variables.

## E. Google Login activation checklist

Check these items in each environment after filling the credentials.

- [ ] Google Cloud project created or selected.
- [ ] Google Auth Platform configured.
- [ ] OAuth consent screen and branding configured.
- [ ] Test users added if required.
- [ ] OAuth Client ID generated.
- [ ] Authorized JavaScript origins configured.
- [ ] Authorized redirect URI list left blank for the popup flow.
- [ ] The same client ID set in `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`.
- [ ] Google client secret left unset for the popup flow.
- [ ] MySQL credentials configured.
- [ ] Django database connectivity verified against MySQL.
- [ ] Google Login tested on localhost.
- [ ] Google Login tested on the production domain.
- [ ] Application JWT authentication verified against a protected endpoint.

## F. Troubleshooting

1. **No Google button or login request in the browser.** Open `/login` and check `VITE_GOOGLE_CLIENT_ID` and `VITE_API_BASE_URL` in the frontend build. In the browser's Network panel, check access to `accounts.google.com` and a successful request to `/api/auth/csrf/?login=1`.
2. **Error 400 `redirect_uri_mismatch`.** CampusDesk's popup setup leaves this field blank. Check that you are testing the current `/login` page and that the error came from the expected application and client. A redirect request from a different integration must match that client's registered URI exactly, including the path and trailing slash. [Google's error reference](https://developers.google.com/identity/openid-connect/reference)
3. **`origin_mismatch`.** Compare `window.location.origin` in the frontend tab with the **Authorized JavaScript origins** of the client ID in use. Correct the scheme, hostname, or port and save the client. Check for `www`, a preview domain, or a different local port. [Google's error reference](https://developers.google.com/identity/openid-connect/reference)
4. **Error 403 `access_denied`.** Start a fresh sign-in and check that the user completed the consent prompt with the intended account. On **Audience**, verify the account is eligible. For an Internal app, use an account in the project's organization. If the organization blocks the app, ask its Google Workspace administrator to review the policy. [Google's audience guide](https://support.google.com/cloud/answer/15549945?hl=en)
5. **Invalid Google Client ID.** Copy the full ID from the correct **Web application** in **Clients**. Check for spaces, truncation, a deleted client, or a mix-up between environments. Confirm that the frontend and Django have the same client ID, then rebuild the frontend and restart Django. [Google's client ID setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)
6. **OAuth consent screen missing or incomplete.** Confirm the selected project owns the web client. Open **Google Auth Platform → Branding**, finish **Get started** if prompted, save the required app and support details, and review **Audience**. [Google's branding guide](https://support.google.com/cloud/answer/15549049?hl=en)
7. **App is in Testing or the user is missing from Test users.** For an External app that requires a test-user list, add the account's exact email under **Audience → Test users** and retry with that account. Basic Sign in with Google may be exempt. If the eligible account still receives a denial, check Workspace restrictions and whether the request includes extra permissions. [Google's testing rules](https://support.google.com/cloud/answer/15549945?hl=en)
8. **Invalid or expired Google ID token.** Reload sign-in and start again for a fresh challenge and credential. Verify that the client IDs match, the Django server clock is accurate, and the backend can reach Google's public keys. Keep raw tokens out of logs and support requests. [Google's ID token verification guide](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token?hl=en)
9. **CORS or CSRF error.** Check the target URL, `Origin` header, and preflight response in the browser's **Network** panel. Add the exact frontend origin to `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`. Use `localhost` consistently on both services for local testing. In production, use HTTPS for both services and deploy on the same site, such as sibling subdomains of your own domain.
10. **Django database connection error.** Check the database name, user, password, host, port, driver installation and database grants. From the root with the virtual environment active, run the following command and look for `mysql`. [Database setup](DATABASE_SETUP.md)

    ```powershell
    python backend/myproject/manage.py shell -c "from django.db import connection; connection.ensure_connection(); print(connection.vendor)"
    ```

11. **JWT authentication failure.** Check that the request goes to the backend that issued the access token and sends `Authorization: Bearer ACCESS_TOKEN`. The browser refreshes an expired access token using the refresh cookie. If the cookie is missing, expired, or revoked, sign in again. Check that all Django instances share the same signing key and database. [API documentation](API_DOCUMENTATION.md)

## Credentials I Need to Configure Manually

Set local values in the root `.env`. In production, set Django credentials in the backend host's private environment and the public `VITE_GOOGLE_CLIENT_ID` in the frontend build environment.

| `.env` variable | Purpose | Where to obtain it | Mandatory? |
| --- | --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Expected audience for verified Google ID tokens | Google Auth Platform → Clients → your Web application → Client ID | Required for Google Login |
| `VITE_GOOGLE_CLIENT_ID` | Configures the browser's Google sign-in button | Same client ID as `GOOGLE_CLIENT_ID` | Required for Google Login |
| `GOOGLE_CLIENT_SECRET` | Server-side Google OAuth secret | Google Auth Platform → your web client's secret settings | Unused in this flow. Leave unset |
| `DJANGO_SECRET_KEY` | Signs Django data, Google login challenge cookies, and application JWTs | Generate a fresh value using the command in section B | Required |
| `DB_NAME` | Selects the MySQL database | Provider's database details or local MySQL administrator | Required for MySQL |
| `DB_USER` | Identifies the MySQL application account | Provider's database user settings or local MySQL administrator | Required for MySQL |
| `DB_PASSWORD` | Authenticates the MySQL account | Set or reset the password through MySQL or the provider | Required for MySQL |
| `DB_HOST` | Identifies the MySQL server | Provider's hostname or local MySQL administrator | Defaults to `localhost`. Set the actual hostname when different |
| `DB_PORT` | Selects the MySQL listener port | Provider's connection details or local MySQL settings | Defaults to `3306`. Set the actual port when different |
| `DB_SSL_CA` | Verifies the MySQL server's TLS certificate and hostname | Download the trusted CA certificate from the provider and use its file path | Set for remote MySQL deployments requiring verified TLS |
