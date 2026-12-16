# Defence plan (15 minutes)

**Before our slot:** start PostgreSQL and the app, run `make seed`, open three browser windows:
one logged in as **aigerim** (club leader), one private window as **alina** (student), and one logged out.
Keep the repository and the slides open.

## 0–2 min · Problem and architecture (Student 4)
- Problem: students struggle to find clubs, and leaders handle applications in chats and spreadsheets.
- Users: students, club leaders, admin.
- Architecture slide: Browser → FastAPI (routers → services) → SQLAlchemy → PostgreSQL; JWT login, Argon2 hashes.

## 2–7 min · Live demo (Student 3 drives)
1. Logged out: club directory, search "debate", filter by category and "recruiting only". In DevTools → Network show that the data comes from `/api/clubs`.
2. As **alina**: open *Qazaq DC* (she was rejected before) → apply again with a message → *My clubs* shows *Pending*.
3. As **aigerim**: *Leader dashboard* → *Qazaq DC* → approve alina, reject another applicant → the member count goes up by one.
4. As **alina**: the club page now says she is a member.
5. CRUD: aigerim creates a club, edits it, closes recruiting, deletes it.
6. Persistence: restart the backend, reload the page → the data is still there.
7. Rejected actions:
   - alina applies to the same club twice → **409** message.
   - In Swagger with alina's token, approve an application of someone else's club → **403**.
   - Create a club with a 2-letter name → **422** message under the field.

## 7–13 min · Each member explains their part (about 1.5 min each)

| Student | Be ready to explain |
|---|---|
| 1 — Database | ERD, why memberships keep history, the partial unique index, cascade rules, Alembic upgrade/downgrade, the separate test database |
| 2 — Backend | router → service → model layers, permission checks, the status flow and 409 answers, row locking, Argon2 and JWT |
| 3 — Frontend | page structure, safe DOM building with `textContent`, responsive layout, accessibility, dark theme |
| 4 — Integration | `api.js` (token header, status checks, 401 → back to login, 422 → field errors), `auth.js` session and `safeNext`, header in `layout.js`, login/register, README and deployment |

## One action from button to database: the leader clicks **Approve**
1. The dashboard page calls `api("/applications/12/approve", { method: "POST" })`; `api.js` adds `Authorization: Bearer <token>`.
2. FastAPI runs the approve route; the current-user dependency checks the JWT and loads the user from PostgreSQL (401 if the token is bad or expired).
3. The membership service locks the application row, checks that the user leads this club (403 if not) and that the status is `pending` (409 if not).
4. It sets the status to `approved`, stores who decided and when, and commits.
5. The API returns 200 with the updated membership; the page shows a toast and reloads the list.

## 13–15 min · Questions
