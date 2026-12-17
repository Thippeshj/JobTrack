# JobTrack — Smart Job Application Tracker
A MERN career workspace for tracking job applications, interview dates and follow-ups. Users can register, sign in, manage their own applications, search/filter records and view dashboard statistics.

## Architecture
React/Vite → JSON REST API → Express routes and authentication middleware → Mongoose → MongoDB. JWT bearer tokens expire after eight hours; passwords are hashed with bcrypt. All application queries are scoped to the authenticated user. The frontend stores the session in sessionStorage and uses a Vite proxy for same-origin API requests.

## Setup (Windows / VS Code)
Install Node.js 22, Git, VS Code and MongoDB Community Server (or use MongoDB Atlas). Open this folder in VS Code. Install Code0 from https://marketplace.visualstudio.com/items?itemName=frigga.code0 and use it for the activities in CODE0_EXPERIENCE.md.

Terminal 1 (PowerShell):
```powershell
cd server
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Paste the generated value into JWT_SECRET in server/.env. Set MONGO_URI to your running local MongoDB instance or Atlas connection string. Never commit .env. For Atlas, create a database user and allow your own IP in Network Access. Then run `npm run dev`.

Terminal 2 (from project root):
```powershell
cd client
npm install
npm run dev
```
Open the URL Vite prints (normally http://localhost:5173). Register an account and create an application. API health: http://localhost:5000/api/health. If using a different backend port, update client/vite.config.js accordingly.

## API
POST /api/auth/register, POST /api/auth/login; GET/POST /api/applications; GET/PUT/DELETE /api/applications/:id; GET /api/stats; GET /api/health. Protected routes require Authorization: Bearer TOKEN. Errors use JSON message fields and HTTP status codes.

## Testing
From server: `npm test`. For database integration tests, set `$env:TEST_MONGO_URI='mongodb://127.0.0.1:27017'` before running tests. The integration test creates and drops a uniquely named test database. Use a test-only MongoDB instance or credentials. From client: `npm run build`.

Manual verification: register, reject duplicate registration, log in with wrong password, create a record, edit status and dates, search/filter, refresh to confirm persistence, sign out, register another user and verify isolation, delete a record, resize to mobile width. Record actual outcomes in TEST_RESULTS.md.

## Demonstration
Before submission, capture actual screenshots of the dashboard, add/edit form and mobile layout; save them in screenshots/ and embed them here using Markdown image links. Alternatively include a short demonstration video link. No screenshots or demo are claimed yet.

## AI development experience
See CODE0_EXPERIENCE.md. Complete the activity log with actual Code0 usage, independent checks and results before submission. Initial scaffolding was assisted by ChatGPT; Code0 activities must be performed and verified separately.

## Limitations
Single-user workspace per account; no email notifications, password reset, or automated job scraping. Dates are day-level, not time-of-day. Session storage is accessible to JavaScript; a production deployment should consider HttpOnly cookies and CSRF protection. Dashboard uses client-side filtering suitable for small datasets. Local development is configured; production hosting requires a same-origin reverse proxy or appropriate API configuration and HTTPS.
