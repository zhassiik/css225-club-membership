# ClubHub — student club membership

CSS 225 Web Programming final project · **Topic 9: Student Club Membership**

**Live demo:** https://css225-club-membership.vercel.app · **API docs:** https://css225-club-membership.vercel.app/docs

ClubHub helps students find campus clubs and apply to join them. Club leaders create clubs,
review applications and manage their members, all in one place instead of chats and spreadsheets.

| Part | Technologies |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript (ES modules), Fetch API with `async/await`, responsive layout, light and dark theme |
| Backend | Python 3.12, FastAPI, Pydantic v2; code split into routers, schemas, models and services |
| Database | PostgreSQL, SQLAlchemy 2.x, Alembic migrations |
| Security | JWT login (HS256), Argon2id password hashes, ownership and role checks on the server |
| Quality | pytest suite on a separate test database, ruff for linting and formatting |

## Features

**Anyone (no login needed)**
- Browse the club directory: search by name or description, filter by category or "recruiting only", page through results. Filters stay in the URL.
- Open a club page with its description, leader and member count.

**Logged-in students**
- Register, log in and log out.
- Apply to a club with an optional message, withdraw a pending application, leave a club.
- *My clubs* page with current memberships, pending applications and past ones.

**Club leaders** (whoever creates a club becomes its leader)
- Create, edit and delete their clubs; open or close recruitment.
- Approve or reject applications, see members with e-mails, remove members.

**Admin** (a seeded account) can manage every club.

## Business rules (checked by the backend)

1. Only the club's leader (or the admin) can manage its applications and members. The current user is taken from the verified token and the database, never from the request body.
2. A user can have only one active application or membership per club. The API answers 409, and a partial unique index in PostgreSQL blocks duplicates even for simultaneous requests.
3. Leaders cannot apply to their own club, and nobody can apply to a club that is not recruiting (400).
4. Only `pending` applications can be approved, rejected or withdrawn; only `approved` members can leave or be removed. Anything else returns 409.
5. After a rejection, withdrawal, leaving or removal the user may apply again; old records are kept as history.
6. Club names are unique regardless of letter case.

The ER diagram and the status flow are in [docs/ERD.md](docs/ERD.md).

## Architecture

```
Browser (HTML, CSS, JS modules)
   │  fetch("/api/...")  with  Authorization: Bearer <JWT>
   ▼
FastAPI routers  →  Pydantic validation, current user (deps.py)
   ▼
Services         →  business rules and permission checks
   ▼
SQLAlchemy ORM   →  PostgreSQL (constraints, indexes, Alembic migrations)
```

The browser always calls the API on the same origin. Locally FastAPI also serves the `public/`
folder; on Vercel the CDN serves `public/` and `/api/*` goes to the Python function.

```
.
├── backend/
│   ├── app/
│   │   ├── main.py        app, error handlers, security headers, static files
│   │   ├── deps.py        database session and current user
│   │   ├── core/          settings, password hashing, JWT, domain errors
│   │   ├── db/            engine, session, base class
│   │   ├── models/        User, Club, Membership
│   │   ├── schemas/       request and response models
│   │   ├── services/      auth, clubs, memberships, permissions
│   │   └── routers/       auth, me, clubs, applications
│   ├── alembic/           migrations
│   ├── tests/             pytest suite
│   └── scripts/seed.py    demo data
├── public/                frontend pages, css/, js/ (api.js, auth.js, ui.js, layout.js, pages/)
├── docs/                  ERD.md, DEFENCE.md
├── server.py, vercel.json Vercel deployment
└── Makefile
```

## Getting started

You need **Python 3.12+** and a running **PostgreSQL 14+**.

```bash
git clone https://github.com/zhassiik/css225-club-membership.git
cd css225-club-membership

make install                       # virtual environment + dependencies
cp backend/.env.example backend/.env
# open backend/.env: set your PostgreSQL user/password and a JWT_SECRET
python3 -c "import secrets; print(secrets.token_urlsafe(48))"

make db                            # creates club_membership and club_membership_test
make migrate                       # creates the tables
make seed                          # loads demo data
make run                           # http://127.0.0.1:8000
```

Open <http://127.0.0.1:8000> for the site and <http://127.0.0.1:8000/docs> for Swagger.
In Swagger, call `POST /api/auth/login`, copy `access_token` and paste it into **Authorize**.

### Demo data

The seed script loads clubs from the public SDU Life page (names, founding years, categories and
member counts). **All people are fictional** demo accounts. Every account uses the password **`Demo12345`**.

| E-mail | What to try with it |
|---|---|
| `aigerim@example.com` | Leader of *Qazaq DC*, has pending applications to review |
| `daniyar@example.com` | Leader of *Speaking Club* |
| `alina@example.com` | Leader of *Demeu*; was rejected by *Qazaq DC* and can apply again |
| `madina@example.com` | Leader of *Vision Club* |
| `asel@example.com` | Leader of *Student Government* (not recruiting) |
| `admin@example.com` | Admin, can manage any club |

## Deployment (Vercel + Neon)

1. Import the repository in Vercel, then add a Neon PostgreSQL database under **Storage**. Vercel sets `DATABASE_URL`.
2. Add `JWT_SECRET` in **Settings → Environment Variables** (a long random string, never shared).
3. From your computer, create the tables and demo data in Neon using the *unpooled* connection string:
   ```bash
   cd backend
   .venv/bin/alembic -x db_url="$NEON_URL" upgrade head
   DATABASE_URL="$NEON_URL" .venv/bin/python -m scripts.seed --reset
   ```
4. Deploy and check: `/api/health` returns `{"status": "ok", "database": "ok"}`, `/docs` opens, `/api/me` without a token returns 401.

## Tests

```bash
make test
```

Tests run against **`TEST_DATABASE_URL`**, a separate database. The suite stops if that URL points
to the main database. Tables are created once and cleaned after every test.

Covered: successful registration and login; protected requests without a token, with a wrong token
and with an expired token (401); creating a club; another user trying to change someone else's club
or applications (403); invalid input (422); rule violations such as a duplicate application (409)
or applying to your own club (400).

### Manual checklist

- [ ] Register, log out, log in again; your name appears in the header.
- [ ] Create a club, edit it, close recruiting, delete it.
- [ ] Reload the page and restart the backend: the data is still there.
- [ ] As a student apply → *Pending* in *My clubs* → withdraw → apply again.
- [ ] As the leader approve one application and reject another.
- [ ] Error cases show clear messages: duplicate application (409), another leader's club (403), bad form input (422, under the field).
- [ ] Expired token (edit `clubhub.expires` in DevTools) sends you to the login page with a message.
- [ ] Stop the backend: the UI says it cannot reach the server.
- [ ] Phone-sized screen and dark mode look right.

## API overview

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create an account (201) |
| POST | `/api/auth/login` | public | Get an access token |
| GET | `/api/me` | user | Current user |
| GET | `/api/me/memberships` | user | My applications and memberships |
| GET | `/api/me/clubs` | user | Clubs I lead |
| GET | `/api/clubs` | public | Directory with `search`, `category`, `recruiting`, `page`, `size` |
| GET | `/api/clubs/categories` | public | Category list |
| POST | `/api/clubs` | user | Create a club (201) |
| GET | `/api/clubs/{id}` | public | Club details |
| PATCH | `/api/clubs/{id}` | leader/admin | Update a club |
| DELETE | `/api/clubs/{id}` | leader/admin | Delete a club (204) |
| POST | `/api/clubs/{id}/applications` | user | Apply (201) |
| GET | `/api/clubs/{id}/applications` | leader/admin | Applications, optional `?status=` |
| POST | `/api/applications/{id}/approve` | leader/admin | Approve a pending application |
| POST | `/api/applications/{id}/reject` | leader/admin | Reject a pending application |
| POST | `/api/applications/{id}/cancel` | applicant | Withdraw a pending application |
| GET | `/api/clubs/{id}/members` | user | Member list |
| POST | `/api/clubs/{id}/leave` | member | Leave a club |
| DELETE | `/api/clubs/{id}/members/{user_id}` | leader/admin | Remove a member |
| GET | `/api/health` | public | API and database check |

Every error has the form `{"detail": "message"}`. A 422 also has
`"errors": [{"field": "...", "message": "..."}]`, which the frontend shows under the matching field.

## Security notes

- Only Argon2id password hashes are stored, never passwords.
- The JWT holds just the user id and the expiry time; roles and ownership are always read from the database.
- The frontend writes user text with `textContent`, never `innerHTML`, and a strict Content-Security-Policy is sent for every page.
- After login, `?next=` only accepts our own page paths, so the login page cannot be used to redirect to other sites.
- Real secrets stay in `backend/.env`, which git ignores; the repository only has `.env.example`.

## Team and contributions

`main` is protected: every change goes through a pull request that another member reviews.

| Member | Role | Pull requests | Reviewed |
|---|---|---|---|
| Student 1 — *name* | Database models, relationships, migrations, ERD, database tests | *links* | Project setup, Student 2's API |
| Student 2 — *name* | Backend CRUD, business rules, ownership checks, API tests | *links* | Student 1's database, Student 3's UI |
| Student 3 — *name* | Frontend pages, forms, responsive styling, accessibility | *links* | Frontend integration |
| Student 4 — zhassiik | Frontend API/auth integration, UI states, integration checks, README, deployment | [#1 project setup](https://github.com/zhassiik/css225-club-membership/pull/1), frontend integration, README and deploy | Student 3's UI, Student 2's API |

## AI-use statement

We used AI coding assistants during the project, as the assignment allows.

- **Student 4:** an AI assistant (Claude) helped write the first versions of `api.js`, `auth.js`, `layout.js`,
  the login and registration scripts, the deployment config and parts of this README, following our own
  specification. I read every file, ran the checks from the manual checklist and can explain each line.
- *Students 1–3: add which tools you used and for what.*

Every member reviewed, tested and can explain the code they submitted. No secrets or personal data were
shared with AI services.
