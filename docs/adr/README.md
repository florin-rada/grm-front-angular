# Architecture Decision Records

This directory records the architecture decisions for the GRM frontend (Angular 21, zoneless, wired to the grm-back `/api/v1` API).

An ADR captures one decision, its context, the alternatives considered and its consequences. Use [template.md](template.md) for new records.

## Rules

- One decision per file, named `NNNN-kebab-title.md` (4-digit, sequential).
- Sections come from `template.md`: Title, Status, Date, Deciders, Context, Decision, Considered alternatives, Consequences.
- Status is one of `Proposed` | `Accepted` | `Deprecated` | `Superseded by NNNN`.
- Accepted ADRs are never rewritten. A changed decision gets a new ADR that supersedes the old one; only the old ADR's Status line changes.
- Every ADR is listed in the index below.
- Work that makes a new architectural decision, or departs from an existing ADR, adds or supersedes an ADR in the same commit, and names it in the commit message (for example `... (ADR-0014)`).

## Index

| # | Title | Status | Date |
|---|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions as ADRs | Accepted | 2026-12-09 |
| [0002](0002-domain-driven-structure-and-barrels.md) | Organise the app by DDD domains with barrel exports | Accepted | 2026-12-09 |
| [0003](0003-api-dtos-mirror-openapi-snake-case.md) | Mirror OpenAPI DTOs verbatim in snake_case | Accepted | 2026-12-09 |
| [0004](0004-typed-api-client-and-error-model.md) | Unwrap envelopes in a typed API client and map errors to ApiError | Accepted | 2026-12-09 |
| [0005](0005-cookie-session-authentication.md) | Authenticate with a server cookie session and no tokens in JS | Accepted | 2026-12-09 |
| [0006](0006-error-handling-retry-and-notifications.md) | Handle errors in one interceptor with GET-only retry | Accepted | 2026-12-09 |
| [0007](0007-signals-for-render-state-zoneless.md) | Hold render state in signals in a zoneless app | Accepted | 2026-12-09 |
| [0008](0008-smart-components-constructor-injection.md) | Inject smart components through the constructor | Superseded by 0017 | 2026-12-09 |
| [0009](0009-per-team-permissions.md) | Model permissions per team with the server authoritative | Accepted | 2026-12-09 |
| [0010](0010-shared-report-filter-state.md) | Share report filter state in one FiltersService signal | Accepted | 2026-12-09 |
| [0011](0011-server-side-aggregation-and-insights.md) | Compute aggregation and insights on the server | Accepted | 2026-12-09 |
| [0012](0012-money-handling-multi-currency.md) | Keep money per currency with integer-cent arithmetic | Accepted | 2026-12-09 |
| [0013](0013-server-side-exports.md) | Export data through server endpoints fetched as Blob | Accepted | 2026-12-09 |
| [0014](0014-repurpose-report-charts.md) | Repurpose the report charts to what the API provides | Accepted | 2026-12-09 |
| [0015](0015-settings-map-to-api-governance.md) | Map the Settings tabs to the API's governance resources | Accepted | 2026-12-09 |
| [0016](0016-team-membership-cache-per-session-user.md) | Cache team membership per session user and load it with the session | Accepted | 2026-12-09 |
| [0017](0017-component-injection-policy.md) | Component dependency injection policy | Accepted | 2026-12-09 |
| [0018](0018-rolling-report-windows-and-session-scoped-ui-state.md) | Resolve rolling report windows at query time and scope UI state to the session user | Accepted | 2026-12-09 |
