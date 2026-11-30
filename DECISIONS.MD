# Decisions

---

## 1. Next.js as a client-only app

**Context.** The site only displays data from the API. It has no database and no secrets, and search engines do not need to see its pages.

**Decision.** Use Next.js with directory-based routing, but make every page a client component and use no Next.js API routes.

**Alternatives.** A plain React app built with Vite. Next.js with server-side rendering and its own API routes.

**Consequences.**
- Folder-based routing, a production build, a small standalone server for Docker and one place for headers and forwarding.
- No server logic or secrets in the frontend, so less to protect.
- Pages load first and then fetch data, so a short loading state is shown.
- Next.js is a large dependency, so there are more packages to keep updated.

---

## 2. The browser calls `/api` on our own site

**Context.** The login cookie is set by the backend. If the website and the backend are on different domains, some browsers and phones block that cookie as a "third-party" cookie.

**Decision.** The browser only calls `/api/...` on the frontend's own address. Next.js forwards those calls to the backend (a rewrite in `next.config.ts`). The cookie therefore belongs to the frontend's domain.

**Alternatives.** Call the backend address directly with CORS and `SameSite=None` cookies. Put both behind one domain with a reverse proxy.

**Consequences.**
- Login works on all browsers and devices without special cookie settings.
- The backend's `CORS_ORIGIN` must be the frontend's public address.
- Every API call passes through the frontend server, which adds a small delay and means the frontend must be running for the API to be reachable from the website.
- The site's `connect-src` can be limited to its own address.

---

## 3. No token handling in the frontend

**Context.** Keeping a login token in JavaScript makes it readable by any script that runs on the page.

**Decision.** The frontend never reads, stores or sends a token itself. The backend sets an `httpOnly` cookie, the browser sends it automatically (`credentials: 'include'`), and the app learns who is logged in by calling `/auth/me`.

**Alternatives.** Store a token in `localStorage` and add an `Authorization` header.

**Consequences.**
- A script injected into the page cannot steal the token.
- Every page load makes one extra call to `/auth/me`.
- If the backend cannot be reached, the app cannot tell whether the user is logged in, so it shows an error state with a retry button.

---

## 4. Roles in the interface are for convenience only

**Context.** Users should not see buttons and pages they cannot use. But anyone can call the API directly, so hiding things proves nothing about security.

**Decision.** `lib/roles.ts` decides which menu links each role sees, and `RequireRole` guards each page. Both are treated as user experience only. The backend checks every request.

**Alternatives.** No role handling in the frontend, so everyone sees every page and gets errors. Or trusting the frontend as the real check.

**Consequences.**
- A clean menu for each role, and a clear message if someone opens a page they should not.
- The role rules exist in two places (frontend menu and backend checks) and must be changed together.
- Changing the frontend code in the browser cannot give anyone more access.

---

## 5. A small API client instead of a library

**Context.** The app makes a modest number of calls, and every file must be explainable.

**Decision.** One file (`lib/api.ts`) holds the only `fetch` call, builds URLs, turns every error into one `ApiError` and exposes a typed function for each endpoint. A small hook (`useApiData`) handles loading, errors and ignoring out-of-date answers.

**Alternatives.** axios, or a data library such as SWR or TanStack Query.

**Consequences.**
- Few moving parts and no extra dependencies.
- No built-in caching, retry or background refresh. If those are needed later, a library may be better.
- The hook must be used correctly: every input of a request has to be part of its `key`.

---

## 6. Form checks repeated from the backend

**Context.** A user should hear about a mistake (for example a leave date in the past) before the request is sent. But the frontend can always be bypassed.

**Decision.** The leave form is checked with Zod using the same rules as the backend (`lib/leaveSchema.ts`) for quick feedback. The backend checks again and decides. Errors the backend returns are shown next to the matching field.

**Alternatives.** Check only on the backend. Or share one schema between the two repositories.

**Consequences.**
- Fast, friendly feedback.
- The rules exist twice, so they can drift apart. The backend is always the final authority.

---

## 7. Tailwind CSS and a self-hosted font

**Context.** The look must be consistent and quick to build, and the Content-Security-Policy should stay strict.

**Decision.** Use Tailwind CSS, and load the font from the package (`@fontsource-variable/plus-jakarta-sans`) so it is served from our own site.

**Alternatives.** Component libraries with their own styles. Fonts loaded from Google Fonts.

**Consequences.**
- No request to another site, so `font-src 'self'` and `style-src 'self'` can stay tight, and there is no third party to trust.
- Styles are written as class names, which takes a little time to read at first.
- The font files make the build slightly larger.

---

## 8. Security headers and the Content-Security-Policy

**Context.** The browser can block many attacks (injected scripts, framing, content sniffing) if the site tells it to.

**Decision.** `next.config.ts` sends a Content-Security-Policy limited to our own site, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a Referrer-Policy, a Permissions-Policy that switches off camera, microphone and location, and HSTS. The `X-Powered-By` header is turned off.

**Alternatives.** No extra headers. Or a stricter policy using a fresh nonce for every request.

**Consequences.**
- Several classes of attack are blocked by the browser even if a bug exists in the code.
- The policy allows inline scripts, because Next.js needs them to start and a nonce would need extra middleware. This weakens the script protection and is listed as a known limit in [SECURITY.md](SECURITY.md).
- `unsafe-eval` and websocket connections are allowed in development only, for hot reload.
- A new feature that needs another origin (for example an image host) needs a change to the policy.

---

## 9. Vitest and React Testing Library

**Context.** Components and helpers need fast tests that run in the pipeline.

**Decision.** Use Vitest with jsdom and React Testing Library, with a test file next to each main component and helper. Tests use fake API data from `src/test/fixtures.ts`.

**Alternatives.** Jest. Browser tests with Cypress or Playwright.

**Consequences.**
- Fast tests that match the Vite-style tooling and run in CI on every pull request.
- Tests describe what the user sees (text, buttons, roles) rather than internals.
- There are no end-to-end tests that drive a real browser against a real backend, so the connection between the two repositories is not tested automatically.

---

## 10. A hardened Docker image

**Context.** Scanners such as Trivy check everything in an image, including tools the app never uses.

**Decision.** Build in stages and keep only the standalone server and built files in the final image. Run as the `node` user. Remove `npm`, `npx`, `corepack` and `yarn` from the final image, because the app starts with `node` directly. In compose, use a read-only filesystem, drop all extra privileges and block privilege escalation.

**Alternatives.** Run `npm start` in a full node image. Run as root. Accept the scanner findings.

**Consequences.**
- A smaller image with fewer packages to be vulnerable, and a compromised process can do less.
- Nobody can run `npm` inside the container for debugging. A temporary writable folder (`/tmp`) is the only place the app can write to.

---

## 11. The API address is fixed at build time

**Context.** Next.js writes `NEXT_PUBLIC_` variables into the JavaScript when the app is built, so they cannot be changed when the container starts.

**Decision.** Pass the backend address as a build argument. CI builds with `http://localhost:3000` only to prove the image builds. CD builds the real image with the production address from the `API_BASE_URL` variable, and refuses a value that does not start with `https://` or that ends with a slash.

**Alternatives.** Read the address when the container starts. Use one image for all environments.

**Consequences.**
- Simple and predictable, and the address is public anyway (it is not a secret).
- A different environment needs a different build. The image CI scans is not the exact image CD deploys, so CD scans its own image again before pushing.

---

## 12. The same pipeline as the backend

**Context.** Both repositories should be protected in the same way, and the author must explain one approach, not two.

**Decision.** `main` is protected and is the only deploy branch. Work goes through `feature/<name>` branches and pull requests, with Conventional Commits. CI runs lint, type-check, tests with coverage, Gitleaks, dependency audit, CodeQL, and a Docker build with a start-up test, a header check and a Trivy scan. CD runs only after CI passes on `main`, pushes to GitHub Container Registry tagged by commit, deploys to Render and checks the site. Every action is pinned to a commit and permissions are read-only by default.

**Alternatives.** Simpler pipelines without scanning. Deploying the frontend to a different platform.

**Consequences.**
- One set of ideas to learn and explain, and the same protections in both repositories.
- The workflow files are repeated in both repositories and must be kept in step by hand. Dependabot updates the pinned actions in each.
- The reasoning behind each tool is in the backend's `docs/DECISIONS.md` (decisions 9 to 12).