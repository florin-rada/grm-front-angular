# 0018. Resolve rolling report windows at query time and scope UI state to the session user

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
ADR-0010 keeps the report filter (time window, scope, tags) in one `FiltersService` signal. The final review found two gaps:

- The default window ("last 30 days") computed `to = now` once, when the service was created. A tab left open, or a user navigating between pages hours later, kept querying a stale window.
- The filter and the cached filter options (teams, runners, tags) are root singletons. They outlived the user who produced them: after logout or a 401 the next user saw the previous user's selections and option lists.

## Decision
We will keep the active time preset in the filter state and resolve it when a query is built, and drop per-user UI state when the session user changes.

- `ReportFilter.preset` records the rolling window (`24h`, `7d`, `30d`, `90d`). `applyPreset` and `reset` set it; patching an absolute `from`/`to` clears it, so custom ranges stay fixed.
- `FiltersService.resolve(filter, now)` returns the filter with `from`/`to` recomputed against the clock when a preset is active. Pages call it once per query, so every request of one load shares identical bounds, and reload or navigation moves the window forward. `validate()` and `toQueryParams()` are unchanged.
- `SessionScopeService` (root, instantiated through `provideAppInitializer`) watches `SessionStore.user`. When the user id changes, including to nobody, it calls `FilterOptionsService.invalidate()` and `FiltersService.reset()`. Logout and the 401 path both pass through it.
- `NotificationService` suppresses an identical type and message for 3 seconds, so one outage that fails many parallel requests shows one toast (ADR-0006 still decides which errors toast).

## Considered alternatives
- Recompute `to` on a timer — rejected: needless churn and refetches; resolving at query time is enough.
- Clear the stores from `AuthService.logout` only — rejected: misses the 401 path and user switches.
- Have `SessionStore` call the services — rejected: inverts dependencies (core would import shared) and risks cycles.

## Consequences
- The displayed `from`/`to` of a preset window can lag the queried window until the filter is touched again; the queried window is always current.
- One more root service runs at startup, driven by an effect, so cleanup happens on the next change-detection flush rather than synchronously with `clear()`.
- Pages that build report queries must call `resolve()`; a spec per page covers it.
