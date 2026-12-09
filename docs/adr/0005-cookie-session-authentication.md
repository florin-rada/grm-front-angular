# 0005. Authenticate with a server cookie session and no tokens in JS

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The backend authenticates users with an HttpOnly cookie named `GILMO_SESSION`. Every request must send credentials. The API has no `Authorization` header flow for the frontend, and the Personal Access Token is stored on the server, not in the browser. Login happens through GitLab OAuth (a redirect flow that the server drives) or through Keycloak username and password. The current frontend has a `TokenService`, an `AuthToken` model, a dev-only `authEnabled` switch in `environment.ts`, and stub users that bypass the backend.

## Decision
We will rely on the server cookie session.

- The frontend never reads, stores or sends a token. Every request uses `withCredentials: true`.
- The session state comes from `GET /me`, held in a signal-based `SessionStore` (`user`, `gitlab`, `isAuthenticated`, `checked`).
- GitLab login is a full-page navigation to `/auth/gitlab/login`. The `returnUrl` is kept in `sessionStorage` and only values that start with `/` and not `//` are accepted.
- Keycloak login and registration are forms that POST to the backend, then refresh the session from `GET /me`.
- The post-login target is the frontend route `/auth/callback`, configured on the backend as `GITLAB_POST_LOGIN_REDIRECT=http://localhost:4200/auth/callback`.
- The `authEnabled` dev switch and the stub users are removed. Local development needs the backend running.

## Considered alternatives
- JWT or bearer tokens kept in memory or `localStorage` — rejected: tokens would be readable by any script, and the backend already issues cookies.
- Keep the `authEnabled` flag and stub users for offline development — rejected: they bypass the real auth path, so the app could work locally and fail against the real backend.
- Handle the GitLab OAuth exchange in the SPA with popups — rejected: the backend already owns the exchange and state checks; a full-page redirect keeps that logic on the server.

## Consequences
- No token handling in JavaScript, so there is less XSS exposure and no refresh logic.
- Session checks are a single `GET /me` call, cached in the store.
- Local development needs the backend running, with `GITLAB_POST_LOGIN_REDIRECT` set to `http://localhost:4200/auth/callback`. Developers can no longer run the UI alone with fake users.
- The GitLab login cannot be tested with a mock; end-to-end checks need a backend and a GitLab instance or a stub.
- Cookies are sent only to the same origin via the dev proxy (`/api` to `http://localhost:8080`), so the proxy must stay in place.
- Full-page navigation loses in-memory state on login; the `returnUrl` mechanism exists to restore the user's location.
