# Architecture

How the frontend is built, in plain terms. This repository (`attendance-frontend`) is the website. The API is in a separate repository, [attendance-backend](https://github.com/7ahim/attendance-backend), and the two only talk over HTTP. The backend's own architecture is in its `docs/ARCHITECTURE.md`.

## 1. Components

```mermaid
flowchart LR
  user["User's browser"]
  subgraph fe["attendance-frontend (Next.js, port 3001)"]
    pages["Pages (src/app)"]
    comps["Components"]
    auth["AuthProvider and RequireRole"]
    hook["useApiData hook"]
    client["API client (lib/api.ts)"]
    proxy["/api forwarding (next.config.ts)"]
  end
  be["attendance-backend (Express, port 3000)"]
  db[("PostgreSQL")]

  user --> pages
  pages --> comps
  pages --> auth
  comps --> hook
  hook --> client
  auth --> client
  client -->|"fetch /api/..."| proxy
  proxy -->|"REST over HTTP"| be
  be --> db
```

- Pages are made of components. Components never call `fetch` themselves: they use the `useApiData` hook or call functions on the `api` object.
- `lib/api.ts` is the only place that calls `fetch`. Every request goes to `/api/...` on this site.
- The frontend has no database, no server logic of its own and no secrets. Everything it shows comes from the backend.

## 2. Login and page protection

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as AuthProvider
  participant F as Next.js /api
  participant A as Backend

  B->>P: open any page
  P->>F: GET /api/auth/me
  F->>A: GET /auth/me
  A-->>P: 200 user, or 401 if there is no valid cookie
  alt logged in
    P-->>B: status authenticated, show the page
  else not logged in
    P-->>B: status unauthenticated, go to /login
  end

  B->>P: submit login form
  P->>F: POST /api/auth/login
  F->>A: POST /auth/login
  A-->>B: 200 and Set-Cookie (httpOnly)
  P-->>B: status authenticated, go to /dashboard

  B->>P: any later call answers 401
  P-->>B: session cleared, go to /login
```

- The frontend learns who is logged in only by asking the backend (`/auth/me`). It never reads or stores the token.
- The status has four values: `loading`, `authenticated`, `unauthenticated` and `error` (the backend could not be reached, with a "Try again" button).
- `RequireRole` wraps each page. It sends logged-out users to `/login` and shows a "not allowed" message to a role that should not be there. This is for convenience only: the backend refuses the real request anyway.
- When any request answers 401 (for example the session expired), `useApiData` clears the session and the user is sent to `/login`.

## 3. Pages and who sees them

| Page | Roles | Backend calls |
|------|-------|---------------|
| `/login` | everyone | `POST /auth/login` |
| `/dashboard` | admin, manager, employee | `POST /attendance/check-in`, `POST /attendance/check-out`, `GET /attendance/me` |
| `/leave` | manager, employee | `POST /leave`, `GET /leave/me` |
| `/team` | admin, manager | `GET /attendance`, `GET /departments`, `GET /departments/:id/users` |
| `/team/leave` | admin, manager | `GET /leave`, `POST /leave/:id/approve`, `POST /leave/:id/reject` |
| `/reports` | admin, manager | `GET /reports/monthly`, `GET /reports/monthly/export` |
| `/users` | admin | `GET /users`, `POST /users`, `DELETE /users/:id`, `GET /departments` |
| every page | logged in | `GET /auth/me`, `POST /auth/logout` |

The menu list in `lib/roles.ts` decides which links each role sees.

## 4. How data gets to the screen

1. A component calls `useApiData(() => api.something(...), key)`. The `key` holds every input of the request (filters, page number), so the data reloads when one changes.
2. `api.ts` builds the URL, sends the request with `credentials: 'include'` (so the browser sends the cookie) and turns any error into one `ApiError` type.
3. The hook returns `data`, `loading` and a friendly `error` message. Answers that arrive after the page changed are ignored.
4. For the CSV report, the backend builds the file and the frontend only saves it (`lib/download.ts`).

Nothing is kept in `localStorage` or `sessionStorage`. The only thing the browser stores is the `httpOnly` cookie, which the frontend cannot read.

## 5. Forms

The leave form checks the dates and the reason with Zod (`lib/leaveSchema.ts`) so the user gets quick feedback. The backend checks the same rules again and has the final say. The backend's validation messages are shown next to the matching field.

## 6. Build and deployment

```mermaid
flowchart LR
  dev["Developer"] -->|"feature branch and pull request"| gh["GitHub"]
  gh --> ci["CI: lint, tests, Gitleaks, audit, CodeQL, Docker build, Trivy"]
  ci -->|"merge to main, CI passes"| cd["CD workflow"]
  cd -->|"build with API_BASE_URL, scan, push"| ghcr["GHCR image: commit SHA and latest"]
  cd -->|"deploy hook"| render["Render web service"]
  ghcr -->|"Render pulls the image"| render
  cd -->|"health check on /login"| render
  render -->|"/api forwarding"| be["attendance-backend"]
```

- The Dockerfile has three stages: install packages, build the app, then a small runtime image that holds only the standalone server and the built files. It runs as the `node` user, and npm is removed from the final image.
- `NEXT_PUBLIC_API_URL` is needed at build time and is written into the app. CI builds with `http://localhost:3000` only to prove the image builds. CD builds the real image with the production backend address (`API_BASE_URL`).
- The deployed image is tagged with the commit and Render is told to deploy that exact tag.
- The backend's `CORS_ORIGIN` must be set to this site's public address, because forwarded requests carry this site as their origin.

## 7. Trust boundaries

| Boundary | What crosses it | How it is protected |
|----------|-----------------|---------------------|
| User to browser page | What the user types | React escapes all displayed text. The code has no `dangerouslySetInnerHTML`. |
| Browser to this site | Pages, scripts, API calls | Security headers (CSP, no framing, no sniffing, referrer policy, HSTS). Scripts, styles, fonts and connections may only come from this site. |
| This site to the backend | Every API request | Forwarded on the server. The backend checks login, role, department and input. |
| Browser storage | The login cookie | `httpOnly`, so scripts cannot read it. No token or personal data in `localStorage`. |
| GitHub to Render | Deploy request | Secret hook URL in GitHub Secrets, never printed. CD runs only from `main` after CI passes. |
| Registry to production | The container image | Scanned by Trivy before it is pushed, tagged by commit, runs as non-root. |