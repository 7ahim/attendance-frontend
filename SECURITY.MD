# Security

This page lists what protects the frontend, what each pipeline stage is for. 

To report a problem, open a private security advisory on the GitHub repository ([attendance-frontend](https://github.com/7ahim/attendance-frontend) or [attendance-backend](https://github.com/7ahim/attendance-backend)), or email fahimabdulfattah@gmail.com. Do not post details in a public issue.

## 1. What each pipeline stage protects against

| Stage | Protects against | Does not catch |
|-------|------------------|----------------|
| Protected `main` and pull requests | Unreviewed or untested changes reaching production | A mistake that passes all checks |
| Lint and type-check | Common coding mistakes and type errors | Logic or security bugs |
| Tests (Vitest, 105 tests) | Broken screens and rules: role guards, forms, login, tables, reports, API client | Cases nobody wrote a test for. Tests do not run in a real browser against the real backend. |
| Gitleaks | Passwords, tokens and keys committed to git, including old commits | Secrets in unusual formats. A secret that is already pushed must still be replaced. |
| Dependency audit (`npm audit`, high and above) | Known vulnerable packages | Unknown vulnerabilities, or ones not yet published |
| CodeQL | Insecure code patterns, for example unsafe handling of input in the browser code | Business-logic flaws |
| Docker build and start-up test | An image that does not build or does not start | Problems that only appear under real traffic |
| Security-header check in the start-up test | The Content-Security-Policy header silently disappearing | The other headers, and whether the policy itself is strong enough |
| Trivy image scan | Known vulnerabilities in the operating system and libraries inside the image (HIGH and CRITICAL) | Issues with no fix yet (ignored on purpose), or bugs in our own code |
| Dependabot | Packages, base image and actions falling out of date | Updates nobody reviews and merges |
| SHA-pinned actions and read-only permissions | A third-party action changing under us, or a step having more power than it needs | Code inside actions that other actions call |
| CD guards | Deploying from a pull request, a fork or a failed build. CD runs only after CI passes on `main`. The API address must start with `https://`. | A compromised account with permission to merge to `main` |
| Post-deploy check on `/login` | Deploying a version that does not start | A version that starts but cannot log in, for example because `CORS_ORIGIN` on the backend is wrong |

## 2. What protects the running website

| Risk | Protection |
|------|------------|
| Token theft | The login token is in an `httpOnly` cookie set by the backend. The frontend never reads or stores it, and nothing is kept in `localStorage` or `sessionStorage`. |
| Injected scripts (XSS) | React escapes everything it displays, and the code does not use `dangerouslySetInnerHTML`. The Content-Security-Policy allows scripts, styles, images, fonts and connections only from this site. |
| Loading code from other sites | No scripts or styles from a CDN. The font is served from this site. |
| Clickjacking | `frame-ancestors 'none'` and `X-Frame-Options: DENY`: nobody can embed the site in a frame. |
| Content sniffing | `X-Content-Type-Options: nosniff` |
| Leaking page addresses | `Referrer-Policy: strict-origin-when-cross-origin` |
| Unused browser features | `Permissions-Policy` switches off camera, microphone and location. |
| Downgrade to HTTP | HSTS for one year (browsers ignore it on plain `http://localhost`). |
| Forms sending data elsewhere | `form-action 'self'`, `base-uri 'self'`, `object-src 'none'` |
| Showing pages to the wrong role | Menu and page guards by role. This is convenience only: the backend refuses the real request. |
| An expired session | Any 401 answer clears the session and sends the user to `/login`. |
| Secrets in code | None in the repository. `.env.local` is ignored by git. `NEXT_PUBLIC_API_URL` is public by design and holds no secret. |
| Information leaks | The site shows friendly messages and does not display technical error details. The `X-Powered-By` header is off. |
| Unsafe containers | Multi-stage image, non-root user, `npm` removed from the final image. Compose uses a read-only filesystem, drops all extra privileges and blocks privilege escalation. |

