# GRM Frontend

Angular 21 single-page app (standalone components, zoneless, strict TypeScript) that is the control plane UI for GitLab runners: runners, teams, cost reports, insights, reports and settings. It talks to the `grm-back` REST API under `/api/v1` using a cookie session.

## Prerequisites

- Node.js 20.19+ or 22.12+ and npm 11 (see `packageManager` in `package.json`)
- A running `grm-back` instance, by default on `http://localhost:8080`

## Getting started

```bash
npm install
npm start
```

`npm start` runs `ng serve` on `http://localhost:4200` and proxies `/api` to `http://localhost:8080` (see `proxy.conf.json`). Because the browser only talks to the dev server, the session cookie stays same-origin and no CORS setup is needed.

### Backend settings

- `GITLAB_POST_LOGIN_REDIRECT=http://localhost:4200/auth/callback` so the GitLab OAuth login returns to the app's callback page.
- CORS allow-list containing `http://localhost:4200`, only needed when the browser calls the backend directly instead of through the proxy.
- Keycloak is optional. When it is configured, the login and register pages offer username/password sign-in; GitLab OAuth works without it.

## Commands

| Task | Command |
|---|---|
| Unit and integration tests | `npx ng test --watch=false` |
| Watch mode | `npm run test:watch` |
| Lint | `npx ng lint` |
| Development build | `npx ng build` |
| Production build | `npm run build:prod` |

The production build enforces a 1 MB initial-bundle error budget.

## Architecture

Source lives in `src/app`:

- `core/` - singletons used app-wide: typed `ApiClientService`, `ApiError`, API DTO types, `AuthService`, `SessionStore`, team membership and permission services, HTTP interceptors, guards, route constants.
- `shared/` - reusable UI primitives (tables, tabs, modals, drawers, filters, charts, states), pipes, models and cross-domain services such as the shared report filters.
- `layout/` - the shell, sidebar, topbar and page container.
- `domains/<name>/` - one folder per feature (`auth`, `dashboard`, `runners`, `costs`, `insights`, `reports`, `settings`, `teams`) with `pages/`, `components/`, `services/`, `models/` and lazy-loaded `*.routes.ts`.
- `integration/` - route and API integration specs that run the real router, guards, interceptors and services against a faked HTTP backend.

Rules to keep in mind:

- **Barrel rule.** A domain exposes its public surface through its `index.ts`. Other domains import from the barrel, never from deep paths inside a domain.
- **Services own logic and HTTP.** Components never inject `HttpClient`; only services call `ApiClientService`, which unwraps the API envelopes and maps failures to `ApiError`.
- **Signals in a zoneless app.** Anything rendered must live in a signal (or arrive via an `@Input`/`async` boundary), because nothing triggers change detection implicitly. A guard spec fails the test run when a page keeps render state in a plain field.
- **Server is authoritative.** Aggregation, insights, exports and authorisation come from the API; the UI hides what the user cannot do but still handles 403s.

Decisions are recorded as ADRs: see [docs/adr/README.md](docs/adr/README.md) for the index and the rules for adding or superseding one.
