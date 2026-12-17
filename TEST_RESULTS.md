# JobTrack Test Results

Assessment run date: 2026-12-17

## Automated Backend Results

Command:

```powershell
cd server
npm test
```

Actual Node test runner result:

| Metric | Count |
|---|---:|
| Total tests | 7 |
| Passed | 6 |
| Failed | 0 |
| Skipped | 1 |

## Test Coverage

The expanded `server/tests/api.test.js` covers:

- Health and unauthenticated protected-route access
- Registration validation for missing, malformed, short-password, and oversized-name input
- Invalid login input and credential rejection
- Malformed JWT rejection
- JWT rejection with the wrong signing secret
- Expired JWT rejection
- Missing Bearer authorization
- Application payload allowlisting and invalid value types
- Mongoose status, required-date, and URL validation
- Invalid application ObjectIds
- MongoDB integration for registration, login, CRUD, cross-user isolation, and dashboard statistics

## Skipped Test Explanation

The MongoDB integration test was skipped because `TEST_MONGO_URI` was unavailable during the assessment run.

It is expected to skip whenever `TEST_MONGO_URI` is not set. It should not be enabled against production credentials or the production MongoDB database.

The integration test creates a unique database name in the form `jobtrack_test_<timestamp>` and drops that database in its `finally` cleanup block. For a safe local run:

```powershell
$env:TEST_MONGO_URI='mongodb://127.0.0.1:27017'
cd server
npm test
Remove-Item Env:TEST_MONGO_URI
```

For a remote test deployment, use a dedicated test cluster or database account with least privilege and TLS. Remove the shell variable after testing.

## Frontend Verification

Command:

```powershell
cd client
npm run build
```

Result: passed. Vite completed the production bundle build successfully.

## Dependency Audit

Frontend:

- `npm audit --omit=dev`
- 0 vulnerabilities

Backend:

- `npm audit --omit=dev`
- 2 critical severity vulnerability entries reported for the mongodb/mongoose dependency chain
- The report includes GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm, and GHSA-c5cf-gf4q-92vj
- The forced-remediation suggestion is Mongoose 9.13.6, which is a breaking major upgrade

These dependency findings remain unresolved in the submission. No forced upgrade was applied and no `.env` credentials were accessed.

## Manual Verification

The following workflows require browser or live MongoDB verification and were not claimed as passing by this automated run:

| Workflow | Result |
|---|---|
| Registration and duplicate email | Requires live integration verification |
| Login and invalid password | Covered by the guarded integration test; not run locally |
| CRUD and persistence | Requires live MongoDB integration verification |
| Cross-user access denied | Requires live MongoDB integration verification |
| Search and status filters | Not automated |
| Interview and follow-up date validation | Not fully browser-tested |
| Mobile layout | Implemented and production-built; visual browser verification not claimed |
| Automated API tests | 6 passed, 1 skipped |
| Frontend production build | Passed |
