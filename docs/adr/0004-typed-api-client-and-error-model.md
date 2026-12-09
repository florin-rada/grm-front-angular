# 0004. Unwrap envelopes in a typed API client and map errors to ApiError

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The API wraps every success body as `{"data": ...}`, paginated bodies as `{"data": [...], "meta": {"page","per_page","total"}}`, and every error as `{"error": {"code","message"}}`. A `204` has no body. Pagination uses `page` (default 1) and `per_page` (default 25, maximum 100). Multi-value query parameters such as `runner_id`, `team_id` and `tag` are repeated keys (`runner_id=1&runner_id=2`). Callers should not handle envelopes or raw `HttpErrorResponse` objects, and components must not touch `HttpClient` (spec section 11).

## Decision
We will provide one `ApiClientService` in `core/api` that is the only code that calls `HttpClient`.

- `get` returns `body.data`; `getPage` returns a `Page<T>` built from `data` and `meta`; `post`, `put` and `delete` return `body.data`, or `undefined` for a 204.
- Array query parameters are sent as repeated keys. `null`, `undefined`, empty strings and empty arrays are dropped. `Date` values are serialised with `toISOString()`.
- Every failure becomes an `ApiError` carrying `status`, `code` (an `ErrorCode`, or `network` or `unknown`) and the server `message`. A status 0 becomes the network message.
- Services return DTOs; components subscribe through signals or the `async` pipe.

## Considered alternatives
- Each service calls `HttpClient` directly and unwraps its own envelopes — rejected: envelope and error handling would be duplicated in every domain and drift apart.
- Pass raw `HttpErrorResponse` to callers — rejected: callers would need to know the envelope format and status logic.
- Use a generic REST client library — rejected: the envelope rules are specific to this API and a thin wrapper is simpler to test.

## Consequences
- One place to change when the envelope format or query serialisation changes, and one place to test it (`api-client.service.spec.ts`).
- Callers branch on `ApiError.code` and `status`, which keeps error handling uniform.
- Repeated-key serialisation must be applied to every multi-value filter. A missed array would be sent as a single comma-joined value and silently return wrong results.
- Blob responses (exports) need a separate path, because their errors arrive as Blob bodies that must be parsed as JSON (see ADR-0013).
- Wrapping every call adds one layer of indirection that a developer must learn.
