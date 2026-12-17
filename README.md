# JobTrack - Smart Job Application Tracker

JobTrack is a MERN career workspace for registering an account, tracking job applications, managing interview and follow-up dates, filtering opportunities, and reviewing dashboard statistics.

## Features

- User registration and login
- Password hashing with bcrypt
- Eight-hour JWT bearer authentication
- Per-user application ownership and cross-user data isolation
- Create, read, update, and delete job applications
- Company and role search
- Status filtering
- Dashboard totals and status pipeline
- Upcoming interview and follow-up activity
- MongoDB aggregation for dashboard statistics
- Responsive application table, authentication, and editor views
- Keyboard-accessible application editor with Escape handling and focus containment

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Security middleware | Helmet, express-rate-limit |
| API testing | Node.js test runner, Supertest |

## Architecture

```text
React/Vite
  -> JSON REST API
  -> Express routes and authentication middleware
  -> Mongoose
  -> MongoDB
```

Protected application routes verify an HS256 JWT and scope database operations to the authenticated `userId`. Passwords are hashed with bcrypt before storage. The React frontend stores the bearer session in `sessionStorage` and uses the Vite `/api` proxy during local development.

## Folder Structure

```text
JobTrack/
|-- client/
|   |-- src/
|   |   |-- App.jsx
|   |   |-- api.js
|   |   |-- main.jsx
|   |   `-- style.css
|   |-- index.html
|   |-- vite.config.js
|   `-- package.json
|-- server/
|   |-- middleware/
|   |   `-- auth.js
|   |-- models/
|   |   |-- Application.js
|   |   `-- User.js
|   |-- routes/
|   |   |-- applications.js
|   |   `-- auth.js
|   |-- tests/
|   |   `-- api.test.js
|   |-- app.js
|   |-- server.js
|   `-- package.json
|-- CODE0_EXPERIENCE.md
|-- TEST_RESULTS.md
`-- README.md
```

## Installation

Requirements:

- Node.js 22
- npm
- MongoDB Community Server or MongoDB Atlas
- Git

From the project root:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Configure `server/.env` using placeholders, not production credentials:

```dotenv
PORT=5000
MONGO_URI=<dedicated MongoDB connection string>
JWT_SECRET=<long randomly generated secret>
```

Generate a local JWT secret without printing or committing its value:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the backend:

```powershell
npm run dev
```

In a separate terminal:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL shown in the terminal. The API health endpoint is `GET http://localhost:5000/api/health`. Never commit `.env` or credentials.

## API Endpoints

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health status |
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Sign in and return a JWT |
| GET | `/api/applications` | Bearer token | List the authenticated user's applications |
| POST | `/api/applications` | Bearer token | Create an application |
| GET | `/api/applications/:id` | Bearer token | Get one owned application |
| PUT | `/api/applications/:id` | Bearer token | Update one owned application |
| DELETE | `/api/applications/:id` | Bearer token | Delete one owned application |
| GET | `/api/stats` | Bearer token | Return dashboard totals by status |

Protected requests use:

```http
Authorization: Bearer <token>
```

API errors use JSON `message` fields and HTTP status codes.

## Environment Variables

| Variable | Purpose |
|---|---|
| `PORT` | Express listening port |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `TEST_MONGO_URI` | Optional dedicated URI used only for database integration tests |

`TEST_MONGO_URI` should point to an isolated test MongoDB deployment or user with a database name override. The integration test creates and drops a uniquely named `jobtrack_test_*` database. Do not use the production URI or credentials.

## Testing

Run backend tests:

```powershell
cd server
npm test
```

Run frontend build verification:

```powershell
cd client
npm run build
```

Current actual result:

- 7 tests total
- 6 passed
- 0 failed
- 1 skipped
- The skipped test is the MongoDB integration test because `TEST_MONGO_URI` was unavailable
- Frontend production build passed

For a dedicated MongoDB instance, set a test-only variable in the shell rather than placing it in application `.env`:

```powershell
$env:TEST_MONGO_URI='mongodb://127.0.0.1:27017'
npm test
Remove-Item Env:TEST_MONGO_URI
```

Use an isolated database, least-privilege test credentials, and TLS for a remote test deployment. The test adds a `dbName` option and drops only the uniquely named test database.

## Dependency Audit Status

The frontend `npm audit --omit=dev` result reported zero vulnerabilities.

The backend audit reported unresolved MongoDB/Mongoose dependency-chain findings:

- MongoDB driver advisory GHSA-qmhq-mh7j-xr7c: SRV validation and DNS redirection risk
- MongoDB driver advisory GHSA-77w5-j825-v4qm: timeout response exposure risk
- MongoDB driver advisory GHSA-c5cf-gf4q-92vj: OIDC `ENVIRONMENT` confusion risk
- The audit summarized 2 critical severity vulnerability entries
- The available forced fix would install Mongoose 9.13.6, a breaking major upgrade

No forced major upgrade or production dependency change was applied. Review Mongoose 9 migration behavior and Node.js compatibility before updating. Do not expose or replace the configured MongoDB URI without deployment validation.

## Application Screenshots

### Sign-In

The sign-in screen provides account access through the existing JWT authentication flow.

![JobTrack sign-in screen](screenshots/01-login.png)

### Registration

The registration form creates a personal career workspace account.

![JobTrack registration screen](screenshots/02-register.png)

### Dashboard

The dashboard summarizes application totals, status counts, the application pipeline, and upcoming activity.

![JobTrack dashboard](screenshots/03-dashboard.png)

### Add Application

The add form captures company, role, location, job type, status, dates, job URL, and notes.

![Adding a new JobTrack application](screenshots/04-add-application.png)

### Edit Application

The edit form updates an existing application while preserving the same application fields and UI flow.

![Editing a JobTrack application](screenshots/05-edit-application.png)

### Search and Status Filter

Search and status controls filter the application list without changing the API-backed record set.

![JobTrack search and status filtering](screenshots/06-search-filter.png)

### Mobile View

The responsive layout presents the dashboard and application records on smaller screens.

![JobTrack mobile view](screenshots/07-mobile-view.png)

### Test Results

The test evidence records the backend Node test runner output for the assessment submission.

![JobTrack test results](screenshots/08-test-results.png)

## Known Limitations

- Session storage is readable by JavaScript; cookie-based HttpOnly authentication would reduce XSS exposure
- Application filtering currently happens in the browser and is suitable for small datasets
- The application has no pagination or server-side search
- No password reset or email verification flow is implemented
- No refresh-token rotation or immediate JWT revocation flow is implemented
- In-memory rate limiting is not shared across multiple server instances
- Dates are day-level values rather than times
- The MongoDB integration test may be skipped unless a dedicated test URI is available

## Future Improvements

- Add server-side pagination and filtering
- Add refresh tokens or shorter-lived HttpOnly cookies with CSRF protection
- Add password reset and email verification
- Configure distributed rate limiting for production
- Add React component and end-to-end browser tests
- Add CI coverage for the dedicated MongoDB integration test
- Review and test Mongoose 9 migration after compatibility analysis
- Add centralized API validation and structured logging
- Add production readiness, monitoring, and database backup procedures
