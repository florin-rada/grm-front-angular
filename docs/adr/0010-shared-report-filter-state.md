# 0010. Share report filter state in one FiltersService signal

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The dashboard, costs and reports pages all filter by a time window (`from`, `to`) and by scope (team, runner, project, tag, status, branch). The API requires `[from, to)` in RFC 3339, `from < to`, a window of at most 366 days, and defaults of `to = now` and `from = to − 30 days`. Multi-value parameters are sent repeated. A user who moves from the costs page to reports expects the same window. Invalid windows must not reach the server (review focus 4 in the plan).

## Decision
We will keep the shared filter in one `FiltersService` that holds a signal `filter` (time window, scope and bucket).

- `validate(filter)` returns a message and blocks the request when `from >= to` or the window exceeds 366 days. The message appears next to the filter, and no request is sent.
- The filter is written to and read from URL query params in one place.
- Pages read the filter as a signal and debounce changes (300 ms) before requesting data. Local controls such as `groupBy` stay on the page.
- Dashboard overview headline numbers ignore the window and say so in the UI.

## Considered alternatives
- Each page keeps its own filter state — rejected: the same window would need to be re-entered on each page, and the URL rules would be duplicated.
- A global NgRx store for filters — rejected: a single signal and query params cover the need without new dependencies (spec section 3 says to avoid global state unless needed).
- Validate only on the server — rejected: the plan requires the client to show the problem without a round trip.

## Consequences
- One place defines the window rules, the defaults and the URL format, so the three pages stay consistent.
- Users keep their window when they navigate between report pages.
- Shared state means a change on one page affects others when they are next visible; this is intended but must be tested.
- Validation duplicates the server's 366-day rule, so a change in the backend limit needs a matching change here.
- Query-param sync adds parsing code that must handle malformed URLs safely.
