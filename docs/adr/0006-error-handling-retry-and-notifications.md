# 0006. Handle errors in one interceptor with GET-only retry

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
Several requests can fail at the same time, for example when a session expires while a dashboard loads five cards in parallel. Without central rules, each would redirect to login, and each would show a toast. The API error codes are `unauthorized` (401), `forbidden` (403), `not_found` (404), `conflict` (409), `gitlab_credentials_missing` (412), `validation_failed` (422), `internal` (500) and `gitlab_error` or `keycloak_error` (502). Some 403, 404, 409 and 422 responses are specific to the form or page that made the call and are only useful next to that control. Transient failures (status 0, 502, 503, 504) can be retried safely only for reads.

## Decision
We will handle errors in one HTTP interceptor (`error.interceptor.ts`) that injects only `SessionStore`, `NotificationService` and `Router`.

- On 401, unless the request carries `SKIP_AUTH_REDIRECT`, the interceptor clears the session and navigates once to `/auth/login` with `returnUrl`. Parallel 401s do not navigate again.
- Toasts appear only for status 0, 5xx and 412 (the 412 toast points to Settings → GitLab access), unless the request carries `SKIP_ERROR_TOAST`.
- 403, 404, 409 and 422 are not toasted. The calling component shows them inline.
- GET requests are retried at most twice, with a delay of `500ms × attempt`, and only on status 0, 502, 503 or 504. Other methods are never retried.
- Every error is rethrown as an `ApiError` (see ADR-0004).

## Considered alternatives
- Toast every error — rejected: validation and permission errors would show twice (toast and inline) and a session expiry would produce a toast storm.
- Let each service handle its own errors — rejected: the 401 and 5xx rules would be duplicated and would disagree.
- Retry all methods on transient failures — rejected: a retried POST could create a runner or a team twice.
- Inject `AuthService` into the interceptor — rejected: `AuthService` depends on HttpClient, which creates a dependency cycle.

## Consequences
- Session expiry produces one redirect and no toast storm.
- Mutations are never retried, so duplicates cannot happen through the interceptor, but a network blip on a save still surfaces as an error the user must retry.
- Callers must handle 403, 404, 409 and 422 themselves, which adds code to each form and page.
- Retry on 503 can add up to about 1.5 seconds of latency before a failure is shown.
- The interceptor's rules are a shared contract: a change to the toast or retry policy changes behaviour in every domain.
