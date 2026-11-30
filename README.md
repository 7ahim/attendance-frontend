# Attendify: Attendance Frontend

The website for the office attendance system. Employees check in and out and request leave. Managers and admins see attendance, approve leave and download monthly reports.

It only shows data from the REST API in **[attendance-backend](https://github.com/7ahim/attendance-backend)**. 
**[attendance-frontend](https://github.com/7ahim/attendance-frontend)**.

## Pages

| Page | Who can open it | What it does |
|------|-----------------|--------------|
| `/login` | everyone | Log in |
| `/dashboard` | all roles | Check in and out, see own history |
| `/leave` | manager, employee | Request leave and see own requests |
| `/team` | admin, manager | Attendance of the team, with filters |
| `/team/leave` | admin, manager | Approve or reject leave requests |
| `/reports` | admin, manager | Monthly report and CSV download |
| `/users` | admin | Manage users |

The menu only shows what a role may use. This is for convenience: the backend checks every request.

The Users page calls `GET /users`, `POST /users` and `DELETE /users/:id` on the backend, so those must exist there.

## Tech

Next.js 15 (used as a client-side app), React 19, TypeScript, Tailwind CSS, Zod, Vitest and React Testing Library.

## How it talks to the backend

The browser never calls the backend directly. It calls `/api/...` on this site, and `next.config.ts` forwards the call to the backend address. The login cookie therefore belongs to this site, which works on all browsers and phones. The token is `httpOnly`, so this code never sees or stores it.

## Run locally

Start the backend first (it must be on `http://localhost:3000`), then:

```bash
npm ci
cp .env.example .env.local
npm run dev                    # http://localhost:3001
```

The backend's `CORS_ORIGIN` must contain `http://localhost:3001`. That is its default.

Log in with one of the demo users from the backend README, for example `admin@predigle.com`.

### With Docker

```bash
docker compose up --build      # http://localhost:3001
```

## Settings

| Variable | Meaning |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Address of the backend, no trailing slash. Default `http://localhost:3000`. It is baked in when the app is built and is public, so never put a secret here. Changing it needs a rebuild. |

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Run the tests (105 tests) |
| `npm run test:coverage` | Tests with coverage |

## Security headers

`next.config.ts` sends a Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a Referrer-Policy, a Permissions-Policy and HSTS. The Docker image runs as a non-root user, and the compose file uses a read-only filesystem and drops all extra privileges.

## Pipeline

`main` is protected. All work happens on a `feature/<name>` branch and reaches `main` through a pull request. Commit messages follow Conventional Commits.

**CI** (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`: lint and type-check, tests with coverage, Gitleaks, dependency audit, CodeQL, then a Docker build with a start-up test, a security-header check and a Trivy scan.

**CD** (`.github/workflows/cd.yml`) runs only after CI passes on `main`: it builds the image with the production API address, scans it, pushes it to GitHub Container Registry, asks Render to deploy that exact image and checks that `/login` answers.

Set these in GitHub (Settings > Secrets and variables > Actions):

| Name | Type | Value |
|------|------|-------|
| `RENDER_DEPLOY_HOOK_URL` | secret | Deploy hook URL of the frontend service on Render |
| `API_BASE_URL` | variable | Public `https://` address of the backend, no trailing slash |
| `SITE_URL` | variable | Public address of this site, used for the health check |

After deploying, put this site's public address into the backend's `CORS_ORIGIN`.

## Documents

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces fit together
- [docs/DECISIONS.md](docs/DECISIONS.md): why things are built this way
- [docs/SECURITY.md](docs/SECURITY.md): what is protected and what is not
- [docs/AI_USAGE.md](docs/AI_USAGE.md): how AI was used

## Project layout

```
src/
  app/            pages and layouts (one folder per page)
  components/     screen parts, each with its own test
  hooks/          useApiData: loads data from the API
  lib/            API client, types, roles, formatting, form rules
  test/           shared test data
next.config.ts    /api forwarding and security headers
Dockerfile        multi-stage build, runs as non-root
```