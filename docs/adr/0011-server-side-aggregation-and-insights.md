# 0011. Compute aggregation and insights on the server

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The current frontend computes totals, costs, anomalies and insights from mock data in services such as `insights-engine.service.ts` and `dashboard.service.ts`. The backend now provides statistics, cost reports, trends, top lists, utilisation, offenders, anomalies and insights through `/api/v1` endpoints. Two copies of the same logic (client and server) would disagree on rounding, time zones and currency handling, and the server holds the complete data set that the client can only see page by page.

## Decision
We will take all aggregation, cost calculation and insight detection from the backend. The client only formats and presents what it receives.

- Dashboard, costs and reports load their numbers from the domain services over the API (for example `CostsService.report`, `ReportsService.summary`).
- `InsightsService` loads insights from the server and marks them resolved through `POST`.
- `InsightsEngineService` only phrases the server's insight (what, why, action) from a fixed copy table per insight type. It never detects, classifies or recomputes an insight.
- Presentation helpers such as `calculateDelta` or percent formatting are display-only and must not change the meaning of a server value.

## Considered alternatives
- Keep the client-side engine and feed it real data — rejected: the client would see only pages, not the full data set, and results would differ from the server's.
- Compute insights on both sides and compare — rejected: duplicates the logic and doubles maintenance without a clear benefit.
- Use a separate analytics service — rejected: the backend already exposes the endpoints.

## Consequences
- One source of truth for numbers and insight rules; a fix on the server reaches every page.
- The client is thinner and simpler to test, because tests can use fixture DTOs.
- Changing an insight's meaning requires a backend change; the frontend copy can only change the wording.
- Pages depend on the availability and latency of several endpoints; each card loads separately so one failure does not blank the page (see ADR-0006).
- Offline or client-side preview of new insight types is not possible until the backend provides them.
