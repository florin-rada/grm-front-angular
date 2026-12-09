# GRM Frontend — Backend Integration & Missing Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace every mock service in the Angular app with the real grm-back `/api/v1` API. Add the features the API offers that the UI lacks: teams, runner registration, jobs/pipelines, cost models, alert rules, PAT, exports, insight resolution and permissions. Bring the code in line with the architecture spec.

**Architecture:** A typed API layer (`core/api`) unwraps the `{data}` / `{data, meta}` envelopes and turns the error envelope into `ApiError`. A signal-based `SessionStore` plus `AuthService` (cookie session, `GET /me`) and a `PermissionService` (per-team roles from `GET /teams`) sit on top of it. Every domain gets an HTTP service that returns API DTOs, plus a smart page that holds `AsyncData` in **signals**, plus stateless presentational components. Shared filter state (time window, team, runner…) lives in `FiltersService` and becomes query params in one place.

**Tech Stack:** Angular 21 (standalone, zoneless, strict), RxJS 7.8, Tailwind 3, @swimlane/ngx-charts 24, Vitest via `@angular/build:unit-test`.

**Spec:**
- Architecture spec: `E:\Programming\go_workspace\src\grm-front-ang-new\angular_gitlab_runner_control_plane_spec.md`
- API contract: `E:\Programming\go_workspace\src\grm-back-workspace\grm-back\docs\api\openapi.yaml` (OpenAPI 3.1; **the source of truth for every DTO, path, param and status code**)

Repo root for all paths below: `E:\Programming\go_workspace\src\grm-front-ang-new\grm-front-angular` (paths written relative to it).

## Global Constraints

- All routes are under `/api/v1`; `environment.apiBaseUrl = '/api/v1'` (dev server proxies `/api` → `http://localhost:8080`).
- Auth is the HttpOnly cookie `GILMO_SESSION`. Send every request with `withCredentials: true`. Never use `Authorization` headers or store tokens in JS.
- Success body `{"data": ...}`. Paginated body `{"data": [...], "meta": {"page","per_page","total"}}`. Errors `{"error": {"code","message"}}`. A `204` has no body.
- Error codes: `unauthorized`(401), `forbidden`(403), `not_found`(404), `conflict`(409), `gitlab_credentials_missing`(412), `validation_failed`(422), `internal`(500), `gitlab_error`/`keycloak_error`(502). Branch on `code` + status. Show `message` to humans.
- Pagination: `page` (default 1), `per_page` (default 25, **max 100**). Never send `per_page > 100`.
- Report filter: `from`/`to` RFC 3339, window `[from,to)`, at most **366 days**, `from < to`. Default `to = now`, `from = to − 30 days`. Multi-value params (`team_id`, `runner_id`, `project_id`, `tag`, `status`, `branch`, `name`) are sent **repeated** (`runner_id=1&runner_id=2`). `bucket` ∈ `hour|day|week|month` (default `day`).
- JSON fields are snake_case. DTO interfaces mirror the OpenAPI schemas **verbatim** (snake_case, same names). Do not map to camelCase.
- Money is `{currency: "EUR", amount: "12.34"}` with `amount` a string. **Never add amounts of different currencies.** An empty `Moneys` list means "no priced jobs" and renders `—`.
- Rates and thresholds are decimal strings in responses. Send them as strings. At most 6 decimals, ≥ 0, < 1e12. Cost rates are per **minute**.
- `failure_rate` is a 0–1 fraction (display ×100 with one decimal plus `%`). `utilization_pct` is already 0–100.
- Team roles rank `member` < `admin` < `owner`. A runner can be changed only by an admin of one of `runner.teams`. Only a system admin (`user.is_admin`) can manage `global` cost models.
- The app is **zoneless** (no zone.js). State read by an OnPush template must be a `signal`/`computed` or go through the `async` pipe. Never assign plain fields inside `subscribe` for rendering.
- Smart (page) components inject dependencies through their **constructor** (spec §2.3). Presentational components use `@Input()`/`@Output()` only, inject no services and keep no business logic.
- Only services call `ApiClientService`; components never touch `HttpClient` (spec §11).
- Each domain exposes its public surface through `src/app/domains/<domain>/index.ts`. Another domain imports only from that barrel.
- Every data-driven component supports loading, empty and error states (spec §14). Lists use `trackBy` / `@for (…; track …)`.
- Accessibility (spec §19): interactive elements are real `<button>`/`<a>`, form controls have `<label>`, icon-only buttons have `aria-label`, tables use `<th scope="col">`, and `npx ng lint` (templateAccessibility rules) passes.
- Test runner: `npx ng test --watch=false` (all), or `npx ng test --watch=false --include <path-to-spec>` (one file). Build: `npx ng build`. Lint: `npx ng lint`.
- Work on branch `feat/api-integration`. Commit at the end of every task.
- **Architecture decisions are recorded as ADRs** in `docs/adr/`, following ADR best practices:
  - one decision per file, named `NNNN-kebab-title.md` (4-digit, sequential);
  - sections from `docs/adr/template.md`: Title, Status, Date, Context, Decision, Considered alternatives, Consequences;
  - status is one of `Proposed` | `Accepted` | `Deprecated` | `Superseded by NNNN`;
  - accepted ADRs are never rewritten: a changed decision gets a new ADR that supersedes the old one, and only the old one's Status line changes;
  - every ADR is listed in `docs/adr/README.md`.
  
  Task 1b writes ADRs 0001–0013 for the decisions this plan already makes. Any task that makes a **new** architectural decision, or departs from an existing ADR, adds or supersedes an ADR **in the same commit**. Its commit message names the ADR (e.g. `… (ADR-0014)`). Implementers follow the accepted ADRs; where an ADR and this plan disagree, stop and ask.

## Review Focus

1. **Multi-currency and empty money.** A report with EUR and USD totals, or with `totals: []`, must show each currency separately or `—`, never a summed or `0.00` value. → tests in Task 3 (`sumMoneys`, `money` pipe) and Task 12 (costs page with two currencies).
2. **Session expiring mid-use.** Several parallel requests return 401. The session is cleared once and the app navigates once to `/auth/login?returnUrl=<current>`, with no error-toast storm. → test in Task 2 (interceptor).
3. **Insufficient role or missing GitLab credentials.** A `member` sees no edit controls. If the server still answers 403/412/422 on a runner edit, the drawer shows the message inline, links to Settings → GitLab access on 412, and keeps the old values (no optimistic update). → tests in Task 8.
4. **Invalid time window.** `from ≥ to` or a window over 366 days sends **no** request and shows the validation message next to the filter. → tests in Task 3 (`validate`) and Task 13 (reports page sends nothing).
5. **Brand-new user** (only a personal team, no runners, no cost models). Every page ends in an empty state, not a spinner or error. `top_jobs` returning `{}` renders "No priced jobs". → tests in Task 11 (dashboard) and Task 12 (costs).

## Execution order

| Wave | Tasks | Notes |
|---|---|---|
| 0 | 1, 1b | Baseline; must be green before anything else. 1b (ADRs, docs only) can run in parallel with 1 |
| 1 | 2 | API core + all DTO types |
| 2 | 3, 4 | Parallel (shared primitives ∥ auth) |
| 3 | 5 | Permissions, guards, route constants (needs 4) |
| 4 | 6, 7, 8, 10, 12, 13 | Parallel domain work |
| 5 | 9, 11, 14 | 9 needs 8 (+10, 13 barrels); 11 needs 10 + 12; 14 needs 7 + 8 |
| 6 | 15, 16 | Zoneless sweep, then integration tests, cleanup, README |

If tasks run in parallel in one working tree, give each subagent its own worktree, or run one wave at a time and merge at the end of each wave.

---

### Task 1: Baseline — install, make tests/build/lint green, branch

**Files:**
- Modify: `package.json` (add devDependency `typescript-eslint`, which `eslint.config.js` requires but is not installed)
- Modify: `src/environments/environment.ts`, `src/environments/environment.prod.ts`
- Modify: `proxy.conf.json`
- Modify: `src/app/app.config.ts` (add `provideZonelessChangeDetection()` explicitly)
- Delete: `src/app/app.spec.ts` (asserts the CLI placeholder "Hello, frontend")
- Delete: `src/app/core/services/token.service.spec.ts`, `src/app/core/services/auth.service.spec.ts`, `src/app/core/interceptors/auth.interceptor.spec.ts`, `src/app/domains/auth/auth-flow.spec.ts` (they test APIs that no longer exist: `AuthToken`, `login()`, `Authorization` header). Tasks 2 and 4 replace them.

**Interfaces:**
- Produces: `environment = { production: boolean; apiBaseUrl: '/api/v1' }` (remove `authEnabled` and `gitlabOAuthUrl`, which Task 4 stops using). Until Task 4 lands, keep `authEnabled` in the files only if removing it breaks compilation; Task 4 removes the last reader.

- [ ] **Step 1:** `git checkout -b feat/api-integration`, then `npm install` and `npm install -D typescript-eslint@^8.59.3`.
- [ ] **Step 2:** Set `apiBaseUrl: '/api/v1'` in both environment files. Set the proxy target to `http://localhost:8080` (keep the key `/api`).
- [ ] **Step 3:** Delete the five obsolete spec files listed above.
- [ ] **Step 4:** Run `npx ng test --watch=false`. Expected: PASS (fix any remaining spec that fails only because of the deletions, e.g. imports). Run `npx ng build`. Expected: success. Run `npx ng lint`. Record existing lint errors in the commit message; fixing them is not required here except for errors in files this task touched.
- [ ] **Step 5:** Commit: `chore: baseline — real API base path, proxy to :8080, drop obsolete specs`.

---

### Task 1b: Architecture Decision Records for the decisions in this plan

Docs only; no code. Later tasks cite these ADR numbers.

**Files:**
- Create: `docs/adr/README.md` — what ADRs are here for, the rules from Global Constraints, and an index table `| # | Title | Status | Date |`
- Create: `docs/adr/template.md`
- Create: `docs/adr/0001-record-architecture-decisions.md` … `docs/adr/0013-*.md` (list below)

**Interfaces:**
- Produces: ADR numbers 0001–0013, all with `Status: Accepted`, `Date: 2026-12-09`. Later tasks reference them by number.

Template (`docs/adr/template.md`), exact headings:

```markdown
# NNNN. <Short decision title in imperative form>

- Status: Proposed | Accepted | Deprecated | Superseded by [NNNN](NNNN-title.md)
- Date: YYYY-MM-DD
- Deciders: <names/roles>

## Context
<Forces at play: requirement, constraint, problem. Neutral, factual.>

## Decision
<"We will …" — the decision in active voice.>

## Considered alternatives
- <Alternative> — <why not chosen>

## Consequences
<What becomes easier or harder; follow-up work; risks. Positive and negative.>
```

ADRs to write. Context and Decision come from the plan section in brackets. Each one needs at least one real alternative.

| # | File | Decision | Source in this plan |
|---|---|---|---|
| 0001 | `0001-record-architecture-decisions.md` | Use ADRs in `docs/adr/` (Nygard format, immutable, superseded not edited) | Global Constraints |
| 0002 | `0002-domain-driven-structure-and-barrels.md` | `core`/`shared`/`layout`/`domains/*`; cross-domain imports only via `domains/<d>/index.ts` | Spec §2.2, §4; Global Constraints |
| 0003 | `0003-api-dtos-mirror-openapi-snake-case.md` | DTOs mirror OpenAPI schemas verbatim (snake_case, same names) in `core/api/api.types.ts`; no camelCase mapping layer. Alternatives: a camelCase mapping layer; generated types (openapi-typescript) | Task 2 |
| 0004 | `0004-typed-api-client-and-error-model.md` | `ApiClientService` unwraps the envelopes; errors become `ApiError`; arrays sent as repeated params | Task 2 |
| 0005 | `0005-cookie-session-authentication.md` | Server cookie session; state from `GET /me` in `SessionStore`; no tokens in JS; GitLab login by full-page navigation; Keycloak forms; frontend `/auth/callback` as the post-login target | Task 4 |
| 0006 | `0006-error-handling-retry-and-notifications.md` | Interceptor: 401 → single redirect; toast only for 0/5xx/412; callers show 403/404/409/422 inline; GET-only retry (2×, on 0/502/503/504) | Task 2 |
| 0007 | `0007-signals-for-render-state-zoneless.md` | Zoneless app; render state in signals / `toSignal` with `AsyncData` via `toAsyncData`; no plain fields set in `subscribe` | Global Constraints, Task 15 |
| 0008 | `0008-smart-components-constructor-injection.md` | Smart components inject through the constructor (spec §2.3); presentational components use `@Input`/`@Output` only. Alternative: `inject()` | Global Constraints |
| 0009 | `0009-per-team-permissions.md` | Roles are per team; `TeamMembershipService` + `PermissionService` + `*appHasPermission`; no global role guard; the server stays authoritative (UI hides controls, still handles 403) | Task 5 |
| 0010 | `0010-shared-report-filter-state.md` | One `FiltersService` signal holds the time window and filters across dashboard/costs/reports; validated client-side (366 days, from < to) before any request | Task 3 |
| 0011 | `0011-server-side-aggregation-and-insights.md` | All aggregation, costs and insight detection come from the backend; the client only formats; `InsightsEngineService` phrases what/why/action and never detects | Tasks 10–13 |
| 0012 | `0012-money-handling-multi-currency.md` | Money stays `{currency, amount:string}`; integer-cent arithmetic; never sum across currencies; empty → `—` | Task 3 |
| 0013 | `0013-server-side-exports.md` | Exports use backend `/export/*` endpoints fetched as Blob (errors parsed from the Blob body), not client-generated CSV | Tasks 3, 12, 13 |

- [ ] **Step 1:** Write `template.md` and `README.md` (index lists all 13).
- [ ] **Step 2:** Write ADRs 0001–0013. Each one is 15–40 lines; Consequences name at least one downside (e.g. 0003: "templates use snake_case field names"; 0005: "local development needs the backend running").
- [ ] **Step 3:** Verify: `ls docs/adr | wc -l` → 15 files. Every ADR file appears in the README index (`grep -c "\](0" docs/adr/README.md` → 13).
- [ ] **Step 4:** Commit `docs(adr): record architecture decisions 0001–0013`.

---

### Task 2: API core — DTO types, ApiClientService, ApiError, interceptors

**Files:**
- Create: `src/app/core/api/api.types.ts` — every OpenAPI schema as a TS type
- Create: `src/app/core/api/api-error.ts`
- Create: `src/app/core/api/http-context.ts`
- Create: `src/app/core/services/session.store.ts`
- Rewrite: `src/app/core/services/api-client.service.ts`
- Rewrite: `src/app/core/interceptors/auth.interceptor.ts` (keep: `withCredentials: true`)
- Rewrite: `src/app/core/interceptors/error.interceptor.ts`
- Delete: `src/app/shared/models/pagination.model.ts` (replaced by `Page<T>`/`PageRequest`). Update its importers to compile; their real rewrite happens in the domain tasks.
- Test: `src/app/core/services/api-client.service.spec.ts`, `src/app/core/interceptors/error.interceptor.spec.ts` (rewrite), `src/app/core/api/api-error.spec.ts`

**Interfaces:**
- Produces (`api.types.ts`): one exported `interface`/`type` per OpenAPI schema, with the **same name and fields**: `ErrorCode`, `Money`, `Currency` (=string), `User`, `GitlabStatus`, `MeResponse {user: User; gitlab: GitlabStatus}`, `TeamRole`, `Team`, `TeamInput`, `TeamSummary`, `TeamWithRole`, `Member`, `SharingInput`, `Assignment`, `TeamRunner`, `Runner`, `RunnerTeamRef {id; name; is_shared}`, `RunnerView` (= `Runner & {teams: RunnerTeamRef[]}`), `RunnerUpdate`, `GitlabRunner`, `JobStatus` + `const JOB_STATUSES: readonly JobStatus[]`, `Job`, `Pipeline`, `PipelineDetail {pipeline; project: Project|null; jobs: Job[]}`, `Project`, `Stats`, `SeriesPoint` (= `{bucket_start: string} & Stats`), `Breakdown`, `SummaryReport`, `RunnerReport`, `TeamReport`, `ProjectReport`, `TagsReport`, `Bucket` (`'hour'|'day'|'week'|'month'`), `CostGroupBy` (`'runner'|'team'|'project'|'tag'|'none'`), `CostModelType`, `CostModel`, `CostModelCreate`, `CostModelUpdate {rate: string; currency: string}`, `CostReport`, `CostReportGroup`, `TrendPoint`, `JobCost`, `RunnerCost`, `Anomaly`, `InsightType` + `INSIGHT_TYPES`, `InsightSeverity` + `INSIGHT_SEVERITIES`, `Insight`, `AlertRuleType` + `ALERT_RULE_TYPES`, `AlertRule`, `AlertRuleCreate`, `AlertRuleUpdate`, `Overview`, `UtilizationReport {window_seconds; runners: Utilization[]}`, `Utilization`, `Offender`, `TopOffenders`, `ExportJobRow`, `RegisterRunnerInput {gitlab_runner_id; team_id?: number|null; is_shared?: boolean}`, `AddMemberInput {email; role: 'member'|'admin'}`, `KeycloakLoginInput`, `KeycloakRegisterInput`, `PatInput {instance_url; token}`. Nullable fields use `T | null`; fields not marked required in the schema are optional (`?`).
- Produces (`api.types.ts`): `interface Page<T> { items: T[]; page: number; per_page: number; total: number }`, `interface PageRequest { page: number; per_page: number }`, `const DEFAULT_PAGE: PageRequest = { page: 1, per_page: 25 }`.
- Produces (`api-error.ts`): `class ApiError extends Error { constructor(readonly status: number, readonly code: ErrorCode | 'network' | 'unknown', message: string) }`, `static fromHttpError(err: HttpErrorResponse): ApiError` (sync, for JSON bodies), `static fromBlobHttpError(err: HttpErrorResponse): Promise<ApiError>` (reads `err.error.text()`), `function errorMessage(err: unknown, fallback = 'Unexpected error'): string`.
- Produces (`http-context.ts`): `SKIP_AUTH_REDIRECT = new HttpContextToken<boolean>(() => false)` and `SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false)`.
- Produces (`session.store.ts`, no dependencies): `@Injectable({providedIn:'root'}) class SessionStore { readonly user: Signal<User|null>; readonly gitlab: Signal<GitlabStatus|null>; readonly isAuthenticated: Signal<boolean>; readonly checked: Signal<boolean>; set(me: MeResponse): void; clear(): void; markChecked(): void }`.
- Produces (`ApiClientService`):
  - `type QueryValue = string | number | boolean | Date | null | undefined | readonly (string | number)[]`, `type QueryParams = Record<string, QueryValue>`
  - `get<T>(path: string, params?: QueryParams, ctx?: HttpContext): Observable<T>` — returns `body.data`
  - `getPage<T>(path: string, params?: QueryParams): Observable<Page<T>>` — maps `{data, meta}` to `Page<T>`
  - `post<T = void>(path: string, body?: unknown, ctx?: HttpContext): Observable<T>`, `put<T = void>(…)`, `delete<T = void>(path: string): Observable<T>`. These return `body?.data`, or `undefined` for 204.
  - `getBlob(path: string, params?: QueryParams): Observable<{ blob: Blob; filename: string | null }>` — filename comes from `Content-Disposition`
  - `url(path: string, params?: QueryParams): string` — for full-page navigation (GitLab login)
  - Param serialisation: arrays → repeated keys; `Date` → `toISOString()`; drop `null`/`undefined`/`''`/empty arrays.

- [ ] **Step 1: Write failing tests** (`api-client.service.spec.ts`, using `provideHttpClient()`, `provideHttpClientTesting()`, `{provide: APP_CONFIG, useValue: {apiBaseUrl: '/api/v1'}}`):

```ts
it('get unwraps data', ...)            // flush {data:{id:1}} → emits {id:1}; req.url === '/api/v1/runners/1'
it('getPage maps meta', ...)           // flush {data:[{id:1}], meta:{page:2,per_page:25,total:26}} → {items:[{id:1}], page:2, per_page:25, total:26}
it('repeats array params and drops empties', ...)
  // get('/x', {runner_id:[1,2], tag:[], team_id:null, name:'', page:1})
  // expect(req.request.urlWithParams).toBe('/api/v1/x?runner_id=1&runner_id=2&page=1')
it('serialises Date as ISO', ...)       // {from: new Date('2026-01-01T00:00:00Z')} → from=2026-01-01T00:00:00.000Z
it('delete of 204 emits undefined', ...)
it('getBlob reads filename from Content-Disposition', ...)
  // headers {'Content-Disposition': 'attachment; filename="jobs-20260101-20260131.csv"'} → filename 'jobs-20260101-20260131.csv'
```

`api-error.spec.ts`:
```ts
it('fromHttpError reads envelope', …)   // status 409, error {error:{code:'conflict',message:'team exists'}} → code 'conflict', message 'team exists'
it('fromHttpError status 0 → network', …) // message 'Cannot reach the server. Check your connection.'
it('fromBlobHttpError parses JSON blob', async …) // Blob('{"error":{"code":"validation_failed","message":"export exceeds 100000 rows; narrow the filter"}}')
```

`error.interceptor.spec.ts` (providers: `SessionStore` real, `NotificationService` mock, `Router` mock with `url: '/runners'`):
```ts
it('401 clears session and navigates to login with returnUrl', …)
  // expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], {queryParams:{returnUrl:'/runners'}})
it('three parallel 401s navigate once', …)        // navigate called 1 time
it('401 with SKIP_AUTH_REDIRECT does not navigate', …)
it('500 toasts and rethrows ApiError', …)         // notification.error called once; caught error instanceof ApiError, status 500
it('412 toasts the PAT hint', …)                  // notification.error('Add a GitLab personal access token in Settings → GitLab access.')
it('422 does not toast (caller shows it)', …)     // notification.error not called; error.code 'validation_failed'
it('GET retried on 503 then succeeds', …)         // with vi.useFakeTimers: first flush 503, advance 500ms, second flush 200 → value emitted
it('POST is not retried on 503', …)
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include src/app/core/**/*.spec.ts`. Expected: FAIL (missing modules).
- [ ] **Step 3: Implement.** Error interceptor rules:
  - retry GETs only, at most 2 times, delay `500ms × attempt`, only on status 0/502/503/504.
  - convert errors to `ApiError` (use `fromBlobHttpError` when `err.error instanceof Blob`).
  - on 401 without `SKIP_AUTH_REDIRECT`: `sessionStore.clear()`, then navigate only if not already redirecting (module-level flag reset on `NavigationEnd`, or `router.url` already starts with `/auth`).
  - toast for status 0, ≥500 and 412 unless `SKIP_ERROR_TOAST`.
  - inject only `SessionStore`, `NotificationService` and `Router`. **Never `AuthService`**, which would create a DI cycle through HttpClient.
- [ ] **Step 4:** Re-run the tests. Expected: PASS. Run `npx ng build`. Expected: success.
- [ ] **Step 5:** Commit `feat(core): typed API client, ApiError, session store, error interceptor`.

---

### Task 3: Shared primitives — filters, money, async state, UI upgrades

**Files:**
- Create: `src/app/shared/models/report-filter.model.ts`
- Rewrite: `src/app/shared/services/filters.service.ts` (+ spec rewrite)
- Rewrite: `src/app/shared/services/cost-calculation.service.ts` (+ spec rewrite) — money operations
- Rewrite: `src/app/shared/services/date-aggregation.service.ts` (+ spec rewrite) — bucket labels
- Rewrite: `src/app/shared/services/export.service.ts` (+ new spec)
- Create: `src/app/shared/services/filter-options.service.ts`
- Create: `src/app/shared/utils/async-state.ts` (+ spec)
- Create: `src/app/shared/pipes/money.pipe.ts` (+ spec). Delete `cost-format.pipe.ts` and replace its usages.
- Modify: `src/app/shared/pipes/duration.pipe.ts` (round fractional seconds) (+ spec)
- Modify: `src/app/shared/ui/tables/data-table.component.ts` (+ spec), create `src/app/shared/ui/tables/table-cell.directive.ts`
- Modify: `src/app/shared/ui/tables/pagination.component.ts` (page sizes `[10, 25, 50, 100]`, default 25)
- Modify: `src/app/shared/ui/modals/modal.component.ts`, `src/app/shared/ui/drawers/drawer.component.ts` (Escape on `document:keydown.escape`; focus the panel on open; `role="dialog"` + `aria-modal="true"` for the drawer)
- Modify: `src/app/shared/ui/badges/status-badge.component.ts` (accept any `string`; add `online`, `stale`, `never_contacted`, `pending`, `canceled`, `critical`, `info`, `open`, `resolved` colour mappings)
- Create: `src/app/shared/ui/modals/confirm-dialog.component.ts`
- Create: `src/app/shared/ui/tabs/tabs.component.ts`
- Create: `src/app/shared/ui/filters/time-window-filter.component.ts` (+ spec)
- Create: `src/app/shared/ui/states/inline-error.component.ts`
- Delete: `src/app/shared/services/insights-engine.service.ts` + spec (moves to the insights domain in Task 10; leave a re-export only if needed to keep the build green until Task 10)
- Delete: `src/app/shared/directives/loading-skeleton.directive.ts` (unused, DOM-hacking)

**Interfaces:**
- Consumes: `Money`, `Bucket`, `JobStatus`, `QueryParams`, `ApiClientService`, `errorMessage` (Task 2).
- Produces:
  - `interface ReportFilter { from: Date; to: Date; bucket: Bucket; team_ids: number[]; runner_ids: number[]; project_ids: number[]; tags: string[]; statuses: JobStatus[]; branches: string[]; names: string[] }`, `type TimePreset = '24h' | '7d' | '30d' | '90d'`, `const MAX_WINDOW_DAYS = 366`.
  - `FiltersService`: `readonly filter: Signal<ReportFilter>`, `readonly filter$: Observable<ReportFilter>`, `update(patch: Partial<ReportFilter>): void`, `applyPreset(p: TimePreset, now?: Date): void`, `reset(now?: Date): void` (defaults: last 30 days, bucket `day`, all arrays empty), `validate(f: ReportFilter): string | null`, `toQueryParams(f: ReportFilter, omit?: (keyof ReportFilter)[]): QueryParams` (keys: `from`,`to`,`bucket`,`team_id`,`runner_id`,`project_id`,`tag`,`status`,`branch`,`name`).
  - `CostCalculationService`: `toCents(m: Money): number`, `sumMoneys(lists: Money[][]): Money[]` (grouped per currency, sorted by currency, string amounts with 2 decimals, integer-cent arithmetic), `amountFor(ms: Money[], currency: string): number`, `currencies(...lists: Money[][]): string[]`, `primaryCurrency(ms: Money[]): string | null` (largest amount), `divide(m: Money, by: number): Money | null` (null when `by <= 0`), `formatMoney(m: Money): string` (Intl currency `en-US`), `formatMoneys(ms: Money[] | null | undefined): string` (`'—'` when empty, joined with `' · '`), `calculateDelta(current: number, previous: number): Delta` (unchanged behaviour).
  - `DateAggregationService`: `bucketLabel(bucketStartIso: string, bucket: Bucket): string`.
  - `function toAsyncData<T>(source: Observable<T>): Observable<AsyncData<T>>` — emits `asyncLoading()` first, then `asyncSuccess`, or `asyncError(errorMessage(err))`. Never errors itself.
  - `MoneyPipe` (`name: 'money'`): `transform(v: Money | Money[] | null | undefined): string`.
  - `ExportService`: `download(path: string, params: QueryParams, fallbackName: string): Observable<void>` (uses `api.getBlob`, saves through an object URL), plus `exportToCsv` kept for client-side tables.
  - `FilterOptionsService`: `teams(): Observable<FilterOption[]>` (value = team id, label = name; from `GET /teams?per_page=100`), `runners(teamId?: number): Observable<FilterOption[]>` (`GET /runners?per_page=100`; label `description || 'Runner #'+gitlab_runner_id`), `tags(): Observable<FilterOption[]>` (unique sorted tags of those runners), `projects(q: string): Observable<FilterOption[]>` (`GET /projects?q=&per_page=25`; label `path_with_namespace`), `invalidate(): void`. Cache with `shareReplay({bufferSize:1, refCount:false})` until `invalidate()`.
  - `TableColumn<T = unknown> { field: string; header: string; width?: string; cell?: (row: T) => string }`. `DataTableComponent` adds `@Input() rowClickable = true`, `@Input() caption = ''` (sr-only `<caption>`), and `@ContentChildren(TableCellDirective)` (`<ng-template appTableCell="status" let-row>`). Clickable rows get `tabindex="0"` and `(keydown.enter)`. **Remove sorting**: the API has no sort params.
  - `ConfirmDialogComponent` (`app-confirm-dialog`): inputs `open`, `title`, `message`, `confirmLabel = 'Confirm'`, `danger = true`, `busy = false`; outputs `confirmed`, `cancelled`.
  - `TabsComponent` (`app-tabs`): inputs `tabs: {key: string; label: string}[]`, `active: string`; output `activeChange: string`. Uses `role="tablist"`/`tab`/`aria-selected`; ArrowLeft/ArrowRight move between tabs.
  - `TimeWindowFilterComponent` (`app-time-window-filter`): inputs `from: Date`, `to: Date`, `bucket: Bucket`, `showBucket = true`, `error: string | null`; outputs `preset: TimePreset`, `rangeChange: {from: Date; to: Date}`, `bucketChange: Bucket`. Uses `<input type="date">` with labels; shows `error` with `role="alert"`.
  - `InlineErrorComponent` (`app-inline-error`): inputs `message: string | null`, `linkLabel?: string`, `linkTo?: string`.

- [ ] **Step 1: Write failing tests**

```ts
// filters.service.spec.ts  (now = new Date('2026-12-09T12:00:00Z'))
reset(now) → filter().to.toISOString() === '2026-12-09T12:00:00.000Z' && from === '2026-11-09T12:00:00.000Z' && bucket === 'day'
applyPreset('7d', now) → from '2026-12-02T12:00:00.000Z'
validate({...f, from: to}) === 'Start must be before end.'
validate({...f, from: new Date('2025-12-01T00:00:00Z'), to: new Date('2026-12-09T00:00:00Z')}) === 'The time window can be at most 366 days.'
validate(defaultFilter) === null
toQueryParams({...f, team_ids:[3], tags:['docker','k8s'], statuses:['failed']}) toEqual
  { from: f.from, to: f.to, bucket: 'day', team_id: [3], runner_id: [], project_id: [], tag: ['docker','k8s'], status: ['failed'], branch: [], name: [] }
toQueryParams(f, ['bucket']) has no 'bucket' key

// cost-calculation.service.spec.ts
sumMoneys([[{currency:'EUR',amount:'0.10'}],[{currency:'EUR',amount:'0.20'},{currency:'USD',amount:'1.00'}]])
  toEqual [{currency:'EUR',amount:'0.30'},{currency:'USD',amount:'1.00'}]       // no float drift, never mixed
sumMoneys([]) toEqual []
formatMoneys([]) === '—'
formatMoneys([{currency:'EUR',amount:'12.34'},{currency:'USD',amount:'5.00'}]) === '€12.34 · $5.00'
primaryCurrency([{currency:'EUR',amount:'1.00'},{currency:'USD',amount:'9.00'}]) === 'USD'
divide({currency:'EUR',amount:'10.00'}, 4) toEqual {currency:'EUR',amount:'2.50'}; divide(m, 0) === null
calculateDelta(110, 100) toEqual {value:10, percent:10, direction:'up'}

// date-aggregation.service.spec.ts
bucketLabel('2026-12-09T14:00:00Z','hour') === '2026-12-09 14:00'
bucketLabel('2026-12-09T00:00:00Z','day') === '2026-12-09'
bucketLabel('2026-12-07T00:00:00Z','week') === 'Week of 2026-12-07'
bucketLabel('2026-12-01T00:00:00Z','month') === '2026-12'      // all UTC

// async-state.spec.ts
toAsyncData(of(5)) emits [{state:'loading',...},{state:'success',data:5,error:null}]
toAsyncData(throwError(() => new ApiError(404,'not_found','runner not found'))) last emission {state:'error', error:'runner not found'}

// money.pipe.spec.ts
transform(null) === '—'; transform({currency:'EUR',amount:'3.50'}) === '€3.50'

// duration.pipe.spec.ts
transform(125.6) === '2m 6s'; transform(0) === '0s'; transform(3600) === '1h'

// data-table.component.spec.ts
renders `cell(row)` output when provided; renders projected appTableCell template for its field;
pressing Enter on a row emits rowClick with that row; rowClickable=false → rows have no tabindex

// time-window-filter.component.spec.ts
clicking the "7d" preset button emits preset '7d'; `error` text rendered inside [role=alert]

// export.service.spec.ts
download('/export/jobs.csv', {from: d}, 'jobs.csv') → GET /api/v1/export/jobs.csv?from=…; anchor.download === server filename when present, else 'jobs.csv'
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include src/app/shared/**/*.spec.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the interfaces above. Do not change the `AsyncData`/`asyncX` helpers in `loading-state.model.ts`.
- [ ] **Step 4:** Run the shared tests (PASS), then `npx ng build`. Fix compile breaks in the old domain code with the smallest possible edits; the domain tasks rewrite it.
- [ ] **Step 5:** Commit `feat(shared): report filter, money ops, async state, table/tabs/confirm/time-window primitives`.

---

### Task 4: Auth domain — cookie session, GitLab/Keycloak login, register, callback

**Files:**
- Rewrite: `src/app/core/services/auth.service.ts` (+ spec)
- Delete: `src/app/core/services/token.service.ts`, `src/app/core/models/auth.model.ts`, `src/app/core/models/user.model.ts` (use `User`/`MeResponse` from `api.types.ts`)
- Rewrite: `src/app/core/guards/auth.guard.ts` (+ spec)
- Create: `src/app/core/guards/guest.guard.ts`
- Create: `src/app/domains/auth/models/login-errors.ts` (+ spec)
- Create: `src/app/domains/auth/utils/password.validator.ts` (+ spec)
- Rewrite: `src/app/domains/auth/pages/login-page/*` (split template into `.html`; GitLab button + Keycloak form)
- Create: `src/app/domains/auth/pages/register-page/*`
- Rewrite: `src/app/domains/auth/pages/callback-page/*`
- Modify: `src/app/domains/auth/auth.routes.ts` (add `register`; `guestGuard` on `login`/`register`)
- Delete: `src/app/domains/auth/models/auth-page.model.ts`
- Create: `src/app/domains/auth/index.ts`
- Modify: `src/environments/*.ts` (remove `authEnabled`, `gitlabOAuthUrl`)
- Test: `src/app/domains/auth/auth-flow.spec.ts` (new)

**Interfaces:**
- Consumes: `ApiClientService`, `SessionStore`, `SKIP_AUTH_REDIRECT`, `SKIP_ERROR_TOAST`, `MeResponse`, `KeycloakLoginInput`, `KeycloakRegisterInput` (Task 2).
- Produces:
  - `AuthService`: `ensureSession(): Observable<boolean>` (returns `of(true)` if the store is authenticated, `of(false)` if already checked and not authenticated, otherwise calls `refreshSession()`). `refreshSession(): Observable<boolean>`: `GET /me` with both context tokens; success → `store.set`; 401 → `store.clear()` and `false`; always `markChecked`. Other members: `loginWithGitlab(returnUrl?: string): void` (stores `returnUrl` in `sessionStorage['grm.returnUrl']`, then `window.location.assign(api.url('/auth/gitlab/login'))`); `loginWithKeycloak(input): Observable<void>` (POST `/auth/keycloak/login`, then `refreshSession`); `register(input): Observable<void>`; `logout(): Observable<void>` (POST `/auth/logout`; clears the store on success **and** on error); `consumeReturnUrl(): string` (reads and removes the stored value; default `'/dashboard'`; only accepts values starting with `/` and not `//`).
  - `authGuard: CanActivateFn` → `ensureSession()` → `true` or `UrlTree('/auth/login?returnUrl=<state.url>')`.
  - `guestGuard: CanActivateFn` → authenticated ⇒ `UrlTree('/dashboard')`.
  - `loginErrorMessage(code: string | null): string | null` with exactly these texts: `invalid_state` → "The sign-in took too long or the link was reused. Please try again."; `exchange_failed` → "GitLab sign-in could not be completed. Please try again."; `gitlab_error` → "GitLab is not responding. Please try again later."; `email_conflict` → "Your GitLab email already belongs to another account. Sign in with that account instead."; `internal` → "Something went wrong on our side. Please try again."; any other non-null value → "Sign-in failed."; `null` → `null`.
  - `strongPasswordValidator: ValidatorFn` → `{ passwordStrength: true }` unless length ≥ 10 **and** it contains a lower-case letter, an upper-case letter, a digit and a non-alphanumeric character.
- Backend config requirement (document in README in Task 16): `GITLAB_POST_LOGIN_REDIRECT=http://localhost:4200/auth/callback`.

- [ ] **Step 1: Write failing tests**

```ts
// auth.service.spec.ts (HttpTestingController)
refreshSession: flush {data:{user:{id:1,email:'a@b.c',is_admin:false}, gitlab:{has_oauth:true,has_pat:false}}} → emits true; store.user().id === 1
refreshSession: flush 401 envelope → emits false; store.isAuthenticated() false; store.checked() true
ensureSession twice after success → only one GET /api/v1/me
logout → POST /api/v1/auth/logout; flush 500 → store cleared anyway
consumeReturnUrl: stored '//evil.com' → returns '/dashboard'; stored '/costs?x=1' → returns '/costs?x=1' and removes it

// auth.guard.spec.ts
not authenticated → result is UrlTree serialising to '/auth/login?returnUrl=%2Fcosts' for state.url '/costs'

// login-errors.spec.ts — one assertion per code above, plus 'weird' → 'Sign-in failed.' and null → null
// password.validator.spec.ts — 'Abcdefgh1!' valid; 'abcdefgh1!' invalid; 'Abcdefghij' invalid; 'Abc1!' invalid

// auth-flow.spec.ts
LoginPage: ?login_error=email_conflict shows the email_conflict text in [role=alert]
LoginPage: Keycloak submit with {username:'u', password:'p'} calls loginWithKeycloak once, then navigates to consumeReturnUrl()
LoginPage: Keycloak 404 → shows 'Username/password sign-in is not enabled on this server.'
LoginPage: Keycloak 401 → shows 'Wrong username or password.'
RegisterPage: weak password disables submit and shows the rule text; success navigates to '/auth/login' with queryParams {registered: 1}
CallbackPage: no login_error → refreshSession true → router.navigateByUrl(consumeReturnUrl())
CallbackPage: ?login_error=invalid_state → shows message, does not call refreshSession
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/{core,domains/auth}/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement. Pages hold state in signals and use constructor injection. Login page copy: title "GRM Platform"; GitLab button "Sign in with GitLab"; then a divider "or" and a form "Username", "Password", "Sign in"; link "Create an account". Show `?registered=1` as the success note "Account created. You can sign in now.".
- [ ] **Step 4:** Run the tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Make sure ADR-0005's Consequences mention that the `authEnabled` dev switch and stub users are removed, so local development needs the backend. If ADR-0005 is already `Accepted` and lacks this, add a new ADR that supersedes it rather than editing it.
- [ ] **Step 6:** Commit `feat(auth): cookie session via /me, GitLab + Keycloak login, register, callback (ADR-0005)`.

---

### Task 5: Permissions, team membership, route constants, guards, routing

**Files:**
- Create: `src/app/core/services/team-membership.service.ts` (+ spec)
- Create: `src/app/core/services/permission.service.ts` (+ spec)
- Create: `src/app/core/config/app-paths.ts`
- Rewrite: `src/app/core/guards/team-access.guard.ts` (+ spec)
- Delete: `src/app/core/guards/role.guard.ts` (roles are per team; checks go through `PermissionService`)
- Rewrite: `src/app/shared/directives/has-permission.directive.ts` (+ spec)
- Modify: `src/app/app.routes.ts` (use `authGuard` with async session; `teams/:id` child route added by Task 7; `runners/:id` added by Task 9), `src/app/app.routes.spec.ts` (rewrite for the new guards)

**Interfaces:**
- Consumes: `ApiClientService`, `SessionStore`, `TeamSummary`, `TeamRole`, `RunnerView` (Task 2), `AuthService` (Task 4).
- Produces:
  - `TeamMembershipService`: `readonly teams: Signal<TeamSummary[]>`, `readonly loaded: Signal<boolean>`, `load(): Observable<TeamSummary[]>` (fetches **all pages** of `GET /teams?per_page=100`; cached after the first success), `refresh(): Observable<TeamSummary[]>` (forces a reload), `clear(): void` (call on logout — wire this into `AuthService.logout` via `SessionStore.clear` subscribers, or call it from `TopbarComponent.logout`).
  - `PermissionService`: `roleIn(teamId: number): TeamRole | null`, `canAdminTeam(teamId: number): boolean` (admin|owner), `isTeamOwner(teamId: number): boolean`, `canAdminRunner(runner: Pick<RunnerView, 'teams'>): boolean` (admin in any of `runner.teams`), `isAdminOfAnyTeam(): boolean`, `isSystemAdmin(): boolean`, `adminTeams(): TeamSummary[]` (teams where `canAdminTeam`). All are pure reads of the signals, so they are reactive inside `computed`.
  - `APP_PATHS = { dashboard: '/dashboard', runners: '/runners', runner: (id: number) => \`/runners/${id}\`, costs: '/costs', insights: '/insights', reports: '/reports', settings: '/settings', settingsTab: (tab: SettingsTab) => \`/settings?tab=${tab}\`, teams: '/teams', team: (id: number) => \`/teams/${id}\`, login: '/auth/login', register: '/auth/register', callback: '/auth/callback' } as const`, and `type SettingsTab = 'cost-models' | 'alert-rules' | 'gitlab' | 'ownership'`.
  - `teamAccessGuard: CanActivateFn` → `membership.load()` → member of `route.paramMap.get('id')` ⇒ `true`, else `UrlTree(APP_PATHS.teams)`.
  - `HasPermissionDirective` (`*appHasPermission`): input `appHasPermission: PermissionCheck` where `type PermissionCheck = { kind: 'team-admin'; teamId: number } | { kind: 'team-owner'; teamId: number } | { kind: 'runner-admin'; runner: Pick<RunnerView,'teams'> } | { kind: 'any-team-admin' } | { kind: 'system-admin' }`. Re-evaluates on input change **and** on signal change (use an `effect`).

- [ ] **Step 1: Write failing tests**

```ts
// team-membership.service.spec.ts
load(): first GET /api/v1/teams?per_page=100&page=1 returns meta.total 150 → second request page=2; teams().length === 150
load() twice → only the initial requests (cached)

// permission.service.spec.ts  (teams: [{team:{id:1},role:'member'},{team:{id:2},role:'admin'},{team:{id:3},role:'owner'}])
canAdminTeam(1) false; canAdminTeam(2) true; canAdminTeam(3) true; canAdminTeam(99) false
isTeamOwner(2) false; isTeamOwner(3) true
canAdminRunner({teams:[{id:1,name:'a',is_shared:false}]}) false; with teams [{id:1},{id:2}] true
isSystemAdmin() reflects session.user().is_admin

// team-access.guard.spec.ts
member of 2, route id '2' → true; route id '7' → UrlTree '/teams'

// has-permission.directive.spec.ts
renders content for {kind:'team-admin',teamId:2}; not for teamId 1; appears after membership signal changes from [] to admin

// app.routes.spec.ts
unauthenticated GET '/costs' → lands on '/auth/login?returnUrl=%2Fcosts'
authenticated '' → '/dashboard'; authenticated '/auth/login' → '/dashboard'
```

- [ ] **Step 2:** Run the specs. Expected: FAIL.
- [ ] **Step 3:** Implement. Replace hard-coded route strings in `sidebar.component.ts` with `APP_PATHS`.
- [ ] **Step 4:** Run the specs (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(core): team membership, permission service, route constants, guards`.

---

### Task 6: Layout — topbar session, sidebar, toasts, a11y shell

**Files:**
- Modify: `src/app/layout/topbar/topbar.component.{ts,html}` (+ spec)
- Modify: `src/app/layout/sidebar/sidebar.component.{ts,html}`
- Modify: `src/app/layout/topbar/notification-toast.component.{ts,html}` (+ spec)
- Modify: `src/app/layout/shell/shell.component.{ts,html}` (+ spec update)
- Modify: `src/app/core/services/notification.service.ts` (add an optional `action?: {label: string; link: string}` to `AppNotification`)

**Interfaces:**
- Consumes: `SessionStore`, `AuthService.logout`, `TeamMembershipService.clear`, `APP_PATHS`.
- Produces: `NotificationService.error(message: string, duration?: number, action?: {label: string; link: string})` (same for the other levels). The Task 2 interceptor's 412 toast should pass `{label: 'Open settings', link: APP_PATHS.settingsTab('gitlab')}` (update Task 2's call when this lands).

- [ ] **Step 1: Write failing tests**

```ts
// topbar.component.spec.ts
user {full_name:'Ada Lovelace', email:'ada@x.io'} → shows 'Ada Lovelace'
gitlab {has_oauth:false, has_pat:false} → shows link text 'Connect GitLab' pointing to '/settings?tab=gitlab'
gitlab {has_oauth:true, has_pat:false} → shows 'GitLab read-only' with title 'Add a personal access token with the api scope to edit runners'
gitlab {has_pat:true} → shows 'GitLab connected'
clicking 'Log out' calls authService.logout(), then router.navigateByUrl('/auth/login')

// notification-toast.component.spec.ts
error toast container has role="alert"; info toast has role="status"
toast with action renders <a href="/settings?tab=gitlab">Open settings</a>
a toast disappears after its duration (vi.useFakeTimers, advance 4000)
```

- [ ] **Step 2:** Run the specs. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - toasts held in a `signal<AppNotification[]>`; subscribe with `takeUntilDestroyed`.
  - shell gets a "Skip to content" link targeting `<main id="main-content" tabindex="-1">`.
  - sidebar links get `routerLinkActive` + `ariaCurrentWhenActive="page"`, and the duplicated ⚙ icon is replaced. Sidebar starts collapsed when `window.matchMedia('(max-width: 767px)').matches`.
  - topbar uses `computed` from `SessionStore`.
- [ ] **Step 4:** Run the specs (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(layout): session-aware topbar, accessible shell and toasts`.

---

### Task 7: Teams domain — teams, members, runner assignments

**Files:**
- Rewrite: `src/app/domains/teams/services/teams.service.ts` (+ spec)
- Create: `src/app/domains/teams/services/team-rules.service.ts` (+ spec)
- Delete: `src/app/domains/teams/models/team.model.ts` (use the DTOs). Create `src/app/domains/teams/models/team-forms.model.ts` only if form value types are needed.
- Rewrite: `src/app/domains/teams/pages/teams-page/*` (+ spec)
- Create: `src/app/domains/teams/pages/team-detail-page/*` (+ spec)
- Create components (presentational): `components/team-list/`, `components/team-form/` (name ≤100 required, description ≤1000), `components/members-table/`, `components/add-member-form/`, `components/team-runners-table/`, `components/assign-runner-form/`
- Modify: `src/app/domains/teams/teams.routes.ts` (`''` → list; `':id'` → detail with `canActivate: [teamAccessGuard]`)
- Create: `src/app/domains/teams/index.ts` (exports `TeamsService`)

**Interfaces:**
- Consumes: `ApiClientService`, `Page`, `PageRequest`, `TeamSummary`, `TeamWithRole`, `TeamInput`, `Member`, `AddMemberInput`, `TeamRunner`, `Assignment`, `TeamRole` (Task 2); `TeamMembershipService`, `PermissionService`, `APP_PATHS`, `teamAccessGuard` (Task 5); `toAsyncData`, `ConfirmDialogComponent`, `TabsComponent`, `DataTableComponent`, `FilterOptionsService` (Task 3).
- Produces (`TeamsService`, every mutating call ends with `membership.refresh()` where team list/role changes, and `filterOptions.invalidate()` where runner sets change):
  - `list(p: PageRequest): Observable<Page<TeamSummary>>` · `get(id: number): Observable<TeamWithRole>` · `create(input: TeamInput): Observable<TeamSummary>` · `update(id: number, input: TeamInput): Observable<TeamWithRole>` · `remove(id: number): Observable<void>`
  - `listMembers(teamId: number, p: PageRequest): Observable<Page<Member>>` · `addMember(teamId: number, input: AddMemberInput): Observable<Member>` · `changeRole(teamId: number, userId: number, role: TeamRole): Observable<void>` · `removeMember(teamId: number, userId: number): Observable<void>`
  - `listRunners(teamId: number, p: PageRequest): Observable<Page<TeamRunner>>` · `assignRunner(teamId: number, runnerId: number, isShared: boolean): Observable<Assignment>` · `setSharing(teamId: number, runnerId: number, isShared: boolean): Observable<Assignment>` · `unassignRunner(teamId: number, runnerId: number): Observable<{ runner_deleted: boolean }>`
- Produces (`TeamRulesService`, pure): `canEditTeam(team: Team, role: TeamRole | null): boolean` (admin+ and not personal) · `canDeleteTeam(team, role)` (owner and not personal) · `canAddMembers(team, role)` (admin+ and not personal) · `assignableRoles(callerRole: TeamRole, target: Member): TeamRole[]` · `canRemoveMember(callerRole: TeamRole, callerUserId: number, target: Member): boolean` · `canLeave(callerRole: TeamRole): boolean` (not owner).

- [ ] **Step 1: Write failing tests**

```ts
// team-rules.service.spec.ts (exact openapi rules)
canEditTeam({is_personal:true}, 'owner') false; canEditTeam({is_personal:false}, 'admin') true; (…,'member') false
canDeleteTeam({is_personal:false}, 'admin') false; (…,'owner') true
assignableRoles('owner', {role:'member'}) toEqual ['member','admin','owner']
assignableRoles('owner', {role:'owner'}) toEqual []            // owner's own role changes only by transfer
assignableRoles('admin', {role:'member'}) toEqual ['member','admin']
assignableRoles('admin', {role:'admin'}) toEqual []            // only the owner changes another admin
assignableRoles('member', {role:'member'}) toEqual []
canRemoveMember('admin', 5, {user_id:6, role:'member'}) true
canRemoveMember('admin', 5, {user_id:6, role:'admin'}) false   // needs owner
canRemoveMember('owner', 5, {user_id:6, role:'owner'}) false   // owner can't be removed
canRemoveMember('member', 5, {user_id:5, role:'member'}) true  // leaving
canLeave('owner') false

// teams.service.spec.ts
create → POST /api/v1/teams body {name:'Platform', description:''}; then GET /teams (membership refresh) issued
unassignRunner → DELETE /api/v1/teams/2/runners/9; emits {runner_deleted:true}
changeRole(2, 7, 'owner') → PUT /api/v1/teams/2/members/7 body {role:'owner'}

// team-detail-page.component.spec.ts (mock services)
as member: no 'Add member' form, no 'Delete team' button
as owner of non-personal team: 'Delete team' visible; confirming calls remove(2), then navigates to '/teams'
409 on addMember shows the server message inline (from ApiError.message), not a toast
unassign with runner_deleted true → notification.info('Runner and its jobs were deleted because no team uses it any more.')
choosing role 'owner' opens a confirm dialog 'Transfer ownership? You will become an admin.' before calling changeRole
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/teams/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement. The list page shows a table: Name (with a "Personal" badge), Your role, Members, Runners, plus a "New team" button opening a modal with `team-form`. The detail page has a header (name, description, Edit/Delete per rules) and tabs **Members | Runners**. The Runners tab's "Assign runner" offers `FilterOptionsService.runners()` minus runners already in the team; runners the caller cannot see are not offered. Delete confirmation text: "Delete team "{name}"? Runners that belong to no other team are deleted with their jobs."
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(teams): team CRUD, members, runner assignments with role rules`.

---

### Task 8: Runners domain — inventory, drawer controls, registration

**Files:**
- Rewrite: `src/app/domains/runners/models/runner.model.ts` → `RunnerListFilter`, `RunnerEditForm`, `RunnerDisplayStatus`
- Rewrite: `src/app/domains/runners/services/runners.service.ts` (+ spec)
- Create: `src/app/domains/runners/services/runner-state.service.ts` (+ spec)
- Rewrite: `src/app/domains/runners/services/runner-insights.service.ts` (delegates to the insights barrel; if Task 10 has not landed, call `GET /runners/{id}/insights` directly and leave `// TODO(task10): delegate`)
- Modify/rewrite components: `runner-filters`, `runner-table`, `runner-summary`, `runner-drawer`. Create `components/runner-edit-form/`, `components/register-runner-dialog/`
- Rewrite: `src/app/domains/runners/pages/runners-page/*` (+ spec)
- Create: `src/app/domains/runners/index.ts` (exports `RunnersService`, `RunnerStateService`)

**Interfaces:**
- Consumes: Task 2 DTOs (`RunnerView`, `RunnerUpdate`, `GitlabRunner`, `RegisterRunnerInput`, `Job`, `Insight`, `Page`, `PageRequest`, `ApiError`); `PermissionService`, `APP_PATHS` (Task 5); `toAsyncData`, `FilterOptionsService`, `InlineErrorComponent`, `DataTableComponent`, `TableCellDirective`, `StatusBadgeComponent`, `RelativeTimePipe` (Task 3).
- Produces:
  - `interface RunnerListFilter { team_id?: number; tag?: string; status?: 'online' | 'offline' | 'stale' | 'never_contacted'; online?: boolean }`
  - `RunnersService`: `list(f: RunnerListFilter, p: PageRequest): Observable<Page<RunnerView>>` · `get(id: number): Observable<RunnerView>` · `update(id: number, patch: RunnerUpdate): Observable<RunnerView>` · `pause(id: number)` / `resume(id: number)` (= update with `{paused}`) · `setSyncUser(id: number, userId: number): Observable<void>` · `listFromGitlab(): Observable<GitlabRunner[]>` · `register(input: RegisterRunnerInput): Observable<RunnerView>` (then `filterOptions.invalidate()` + `membership.refresh()`) · `latestJobs(id: number, limit = 10): Observable<Job[]>`
  - `RunnerStateService`: `displayStatus(r: Runner): RunnerDisplayStatus` (`'paused'` if `paused`; else `status` if it is one of `online|offline|stale|never_contacted`; else `'unknown'`) · `displayName(r: Pick<Runner,'description'|'gitlab_runner_id'>): string` (`description.trim()` or `Runner #<gitlab_runner_id>`) · `parseTags(input: string): { tags: string[]; error: string | null }` (split on commas, trim, drop empties, dedupe keeping first order; errors: > 100 tags → "At most 100 tags."; a tag > 255 chars → "Tags can be at most 255 characters.") · `diff(original: RunnerView, form: RunnerEditForm): RunnerUpdate` (only changed fields; tags compared as ordered arrays).
- Drawer outputs (presentational): `pauseToggle: {id: number; paused: boolean}`, `save: {id: number; patch: RunnerUpdate}`, `resolveInsight: number`, `closed: void`. Drawer inputs: `runner`, `canAdmin: boolean`, `insights: AsyncData<Insight[]>`, `latestJobs: AsyncData<Job[]>`, `saving: boolean`, `error: ApiError | null`.

- [ ] **Step 1: Write failing tests**

```ts
// runner-state.service.spec.ts
displayStatus({paused:true, status:'online'}) === 'paused'; ({paused:false,status:'stale'}) === 'stale'; ({paused:false,status:'weird'}) === 'unknown'
displayName({description:'  ', gitlab_runner_id:42}) === 'Runner #42'
parseTags(' docker, k8s,,docker ') toEqual {tags:['docker','k8s'], error:null}
parseTags(Array(101).fill(0).map((_,i)=>'t'+i).join(',')).error === 'At most 100 tags.'
diff(runner{description:'a',tags:['x'],locked:false}, form{description:'a',tags:['x','y'],locked:true,...unchanged}) toEqual {tags:['x','y'], locked:true}

// runners.service.spec.ts
list({team_id:3, status:'online'}, {page:2, per_page:25}) → GET /api/v1/runners?team_id=3&status=online&page=2&per_page=25
pause(5) → PUT /api/v1/runners/5 body {paused:true}
register({gitlab_runner_id:77, team_id:null, is_shared:false}) → POST /api/v1/runners with exactly that body

// runners-page.component.spec.ts
initial load requests page 1 per_page 25; table rows show displayName and teams joined by ', '
changing the filter resets page to 1
member (canAdminRunner false): drawer shows no Pause button and no edit form
admin: save → update called; on ApiError(422,'validation_failed','GitLab refused: a token with the api scope is needed') the drawer shows that message, and the runner in the table is unchanged
admin: save → ApiError(412,'gitlab_credentials_missing',…) → inline error with link to '/settings?tab=gitlab'
pause success → row status becomes 'paused' from the returned RunnerView (no optimistic change before the response)
register dialog: GitlabRunner with registered_runner_id 9 is rendered disabled with text 'Already registered'
register dialog: team select lists only permission.adminTeams() plus 'Personal team' (team_id null)
empty list → 'No runners yet. Add one from GitLab.' with an 'Add runner' button
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/runners/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - Page state is all signals: `filter`, `page`, `runners = toSignal(combine(filter, page, reload$) → switchMap(list) → toAsyncData)`, `selected`, `insights`, `latestJobs`, `saving`, `editError`.
  - Table columns: Runner, Status (badge), Type (`runner_type`), Teams, Tags, Last contact (`contacted_at` relative), Sync (`sync_active` Yes/No).
  - Drawer sections: Summary; Open insights (resolve visible when `canAdmin`); Latest jobs (name, status badge, branch, relative `created_at`, link to `web_url` with `target="_blank" rel="noopener"`); a "View details" link to `APP_PATHS.runner(id)`; Edit form (description ≤1000, tags, run_untagged, locked, maximum_timeout ≥0 seconds, sync_active).
  - Filters: team (membership teams), tag (text), status select, "Online only" checkbox.
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(runners): real inventory, permission-aware controls, GitLab registration`.

---

### Task 9: Runner detail page — jobs, pipelines, runner report

**Files:**
- Create: `src/app/domains/runners/services/runner-jobs.service.ts` (+ spec)
- Create: `src/app/domains/runners/pages/runner-detail-page/*` (+ spec)
- Create components: `components/job-search-form/`, `components/jobs-table/`, `components/pipelines-table/`, `components/pipeline-drawer/`
- Modify: `src/app/domains/runners/runners.routes.ts` (add `':id'` → detail page; typed input `@Input({ transform: numberAttribute }) id!: number` via `withComponentInputBinding`)

**Interfaces:**
- Consumes: `RunnersService.get`, `RunnerStateService` (Task 8); `ReportsService.runnerReport` from the reports barrel (Task 13; until it exists, call `GET /reports/runners/{id}` through a local private method marked `// TODO(task13)`); `InsightsService.listForRunner/resolve` from the insights barrel (Task 10); `FiltersService`, `TimeWindowFilterComponent`, `LineChartComponent`, `TabsComponent` (Task 3).
- Produces:
  - `interface JobSearch { name?: string; stage?: string; branch?: string; statuses?: JobStatus[]; created_from?: Date; created_to?: Date; order: 'asc' | 'desc' }`
  - `interface PipelineSearch { status?: string; ref?: string; from?: Date; to?: Date }`
  - `RunnerJobsService`: `search(runnerId: number, q: JobSearch, p: PageRequest): Observable<Page<Job>>` (statuses → repeated `status`) · `listPipelines(runnerId: number, q: PipelineSearch, p: PageRequest): Observable<Page<Pipeline>>` · `getPipeline(id: number): Observable<PipelineDetail>`

- [ ] **Step 1: Write failing tests**

```ts
// runner-jobs.service.spec.ts
search(4, {name:'build', statuses:['failed','canceled'], order:'desc'}, {page:1,per_page:25})
  → GET /api/v1/runners/4/jobs?name=build&status=failed&status=canceled&order=desc&page=1&per_page=25
getPipeline(12) → GET /api/v1/pipelines/12, emits {pipeline, project, jobs}

// runner-detail-page.component.spec.ts
id input 4 → loads runner 4; heading shows displayName
404 from get(4) → error state 'Runner not found or not visible to you.' with a link back to '/runners'
tabs: 'Jobs' | 'Pipelines' | 'Insights' | 'Report'; switching to Pipelines triggers the first listPipelines call (lazy)
clicking a pipeline row opens the pipeline drawer and calls getPipeline(id)
Report tab uses FiltersService window: report request carries from/to of filter()
```

- [ ] **Step 2:** Run the specs. Expected: FAIL.
- [ ] **Step 3:** Implement. The Jobs table shows name, stage, status badge, branch, created (relative), duration (`duration` pipe), queued, plus a GitLab link. The Report tab shows KPI cards (jobs, failure rate %, avg duration, total duration) and a jobs/failures line chart from `series` (labels via `DateAggregationService.bucketLabel`).
- [ ] **Step 4:** Run the specs (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(runners): runner detail page with jobs, pipelines, insights and report`.

---

### Task 10: Insights domain — real insights, resolve, presentation engine

**Files:**
- Delete: `src/app/domains/insights/models/insight.model.ts` → create `insight-view.model.ts` (`InsightQuery`, `InsightPresentation`, `InsightView`)
- Create: `src/app/domains/insights/services/insights-engine.service.ts` (+ spec) — **moved from shared and rewritten**
- Rewrite: `src/app/domains/insights/services/insights.service.ts` (+ spec)
- Modify components: `insight-card` (+ spec rewrite), `insights-feed`, `insights-filters`
- Rewrite: `src/app/domains/insights/pages/insights-page/*` (+ spec)
- Create: `src/app/domains/insights/index.ts` (exports `InsightsService`, `InsightsEngineService`, `InsightsFeedComponent`, `InsightView`)

**Interfaces:**
- Consumes: `Insight`, `InsightType`, `InsightSeverity`, `Page`, `PageRequest` (Task 2); `PermissionService`, `APP_PATHS` (Task 5); `toAsyncData`, `FilterOptionsService` (Task 3).
- Produces:
  - `interface InsightQuery { status: 'open' | 'resolved' | 'all'; types: InsightType[]; severities: InsightSeverity[]; runner_ids: number[] }`
  - `interface InsightPresentation { title: string; why: string; action: string; severityRank: 0 | 1 | 2 }` (critical=0, warning=1, info=2)
  - `interface InsightView { insight: Insight; view: InsightPresentation }`
  - `InsightsService`: `list(q: InsightQuery, p: PageRequest): Observable<Page<InsightView>>` (`GET /insights`, multi-values repeated: `type`, `severity`, `runner_id`) · `listForRunner(runnerId: number, q: Omit<InsightQuery,'runner_ids'>, p: PageRequest): Observable<Page<InsightView>>` · `resolve(id: number): Observable<InsightView>` (409 → rethrow `ApiError` so the caller can show "Already resolved.")
  - `InsightsEngineService` (pure; the UI never computes insights, it only phrases them): `present(i: Insight): InsightPresentation` · `sort(list: InsightView[]): InsightView[]` (severityRank asc, then `detected_at` desc). Copy per type, `{value}` = `details.value`:
    - `idle`: title "Idle runner"; why "No jobs for {value} h — it may be costing money while doing nothing."; action "Pause the runner or remove it from its team."
    - `zombie`: "Unreachable runner"; "Offline for {value} h but still registered."; "Check the runner host, or unregister it."
    - `underutilized`: "Underutilized runner"; "Only {value} jobs in the window."; "Move workloads onto fewer runners."
    - `high_failure_rate`: "High failure rate"; "{value}% of finished jobs failed ({failed}/{finished})."; "Review the recent failed jobs on this runner."
    - `cost_spike`: "Cost spike"; "Cost rose {value}% ({previous} → {current} {currency})."; "Review the most expensive jobs on this runner."
    - `sync_failure`: "Sync failing"; "Jobs are no longer synchronized from GitLab."; "Check the sync user's GitLab credentials."
    - Missing detail keys render as `?`.

- [ ] **Step 1: Write failing tests**

```ts
// insights-engine.service.spec.ts
present({type:'high_failure_rate', severity:'critical', details:{value:42.5, failed:17, finished:40}}) toEqual
  {title:'High failure rate', why:'42.5% of finished jobs failed (17/40).', action:'Review the recent failed jobs on this runner.', severityRank:0}
present({type:'cost_spike', severity:'warning', details:{value:80, previous:'10.00', current:'18.00', currency:'EUR'}}).why === 'Cost rose 80% (10.00 → 18.00 EUR).'
present({type:'idle', severity:'info', details:{value:72}}).why starts with 'No jobs for 72 h'
sort: [info new, critical old, warning] → [critical, warning, info]

// insights.service.spec.ts
list({status:'open', types:['idle','zombie'], severities:[], runner_ids:[3]}, {page:1,per_page:25})
  → GET /api/v1/insights?status=open&type=idle&type=zombie&runner_id=3&page=1&per_page=25
resolve(8) → PUT /api/v1/insights/8/resolve with an empty body

// insight-card.component.spec.ts
renders title, severity badge text 'critical', why, action, runner link href '/runners/3'
'Resolve' button present only when [canResolve]=true; click emits resolve with insight id
resolved insight (resolved_at set) shows 'Resolved (manual)' and no button

// insights-page.component.spec.ts
resolve 409 → card stays, notification.info('Already resolved.') and the list reloads
resolve success with status filter 'open' → card removed
empty → 'No open insights. Your runners look healthy.'
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/insights/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement. `canResolve` = `permission.isAdminOfAnyTeam()` (the server still enforces per-runner admin; a 403 shows `ApiError.message` as a toast). The insights feed renders a list of `InsightView` with `trackBy` id and supports loading/empty inputs. Remove the old "dismiss" output (replaced by `resolve`).
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(insights): server insights, resolve flow, what/why/action presentation`.

---

### Task 11: Dashboard domain — overview, utilization, offenders, trend, feed

**Files:**
- Rewrite: `src/app/domains/dashboard/models/dashboard.model.ts` → `DashboardScope`, `KpiItem`
- Rewrite: `src/app/domains/dashboard/services/dashboard.service.ts` (+ spec)
- Modify components: `kpi-row`, `cost-trend-chart`, `cost-distribution-chart`, `top-offenders-table`. Create `components/utilization-chart/` and `components/recent-failures-table/`
- Rewrite: `src/app/domains/dashboard/pages/dashboard-page/*` (+ spec rewrite)

**Interfaces:**
- Consumes: `Overview`, `UtilizationReport`, `TopOffenders`, `TrendPoint` (Task 2); `FiltersService`, `CostCalculationService`, `toAsyncData`, `MoneyPipe`, chart wrappers (Task 3); `InsightsService`, `InsightsEngineService`, `InsightsFeedComponent` from `domains/insights` (Task 10); `CostsService.trends`, `CostsService.trendToSeries` from `domains/costs` (Task 12; if absent, call `GET /reports/cost/trends` directly and mark `// TODO(task12)`).
- Produces:
  - `interface DashboardScope { team_ids: number[]; runner_ids: number[]; tags: string[] }`
  - `interface KpiItem { label: string; value: string; tone?: 'neutral' | 'good' | 'bad' }`
  - `DashboardService`: `overview(s: DashboardScope): Observable<Overview>` (only `team_id`/`runner_id`/`tag`) · `utilization(f: ReportFilter): Observable<UtilizationReport>` · `topOffenders(f: ReportFilter, limit = 5): Observable<TopOffenders>` · `toKpis(o: Overview): KpiItem[]` (pure) · `utilizationChart(u: UtilizationReport, top = 10): ChartDataPoint[]` (label = `description` or `Runner #<runner_id>`, value = `utilization_pct`).

- [ ] **Step 1: Write failing tests**

```ts
// dashboard.service.spec.ts
overview({team_ids:[2], runner_ids:[], tags:['gpu']}) → GET /api/v1/dashboard/overview?team_id=2&tag=gpu   (no from/to)
toKpis({total_runners:12, active_runners:9, running_jobs:3, pending_jobs:1, failures_24h:4, cost_today:[{currency:'EUR',amount:'3.20'}], recent_failures:[], open_insights:{critical:1,warning:2,info:0}})
  toEqual [
    {label:'Runners', value:'12'}, {label:'Active runners', value:'9'}, {label:'Running jobs', value:'3'},
    {label:'Pending jobs', value:'1'}, {label:'Failures (24h)', value:'4', tone:'bad'},
    {label:'Cost today', value:'€3.20'}, {label:'Open insights', value:'1 critical · 2 warning · 0 info', tone:'bad'} ]
toKpis with failures_24h 0 → that item's tone 'good'; cost_today [] → value '—'
utilizationChart sorts nothing (server already sorted) and truncates to 10

// dashboard-page.component.spec.ts
each section has its own AsyncData: an error in topOffenders shows app-error-state in that card only; KPIs still render
brand-new user (overview zeros, utilization runners [], offenders by_cost {}, trends [], insights total 0)
  → no app-page-spinner, no app-error-state; renders 'No runners yet' empty states and a link 'Add a runner' to '/runners'
changing team scope reloads overview, utilization, offenders and trend once each
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/dashboard/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement the layout:
  - Row 1: KPI row.
  - Row 2: cost trend (one series per currency) and cost distribution pie (`by_cost.runners[currency]`, with a currency select when more than one currency exists).
  - Row 3: top offenders (tabs: Costly runners | Costly projects | Costly jobs | Failing runners | Failing projects; failure rate shown as `%` with one decimal) and utilization bar chart.
  - Row 4: recent failures table (job name, runner link, branch, finished relative, GitLab link) and an insights feed of the top 5 open insights with a "View all" link.
  - Each card renders independently with its own `toAsyncData`. Scope filter: team select + time window (overview ignores the window; show the note "Headline numbers use fixed windows").
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(dashboard): live overview, utilization, offenders, trend and insights`.

---

### Task 12: Costs domain — cost report, trends, top lists, anomalies, export

**Files:**
- Rewrite: `src/app/domains/costs/models/cost.model.ts` → `CostsView`, `EfficiencyMetric`
- Rewrite: `src/app/domains/costs/services/costs.service.ts` (+ spec rewrite)
- Modify components: `costs-filters`, `cost-trend-chart`, `cost-breakdown-table`, `efficiency-panel`, `expensive-jobs-table`. Create `components/top-runners-table/`, `components/anomalies-list/`, `components/unpriced-banner/`
- Rewrite: `src/app/domains/costs/pages/costs-page/*` (+ spec)
- Create: `src/app/domains/costs/index.ts` (exports `CostsService`)

**Interfaces:**
- Consumes: `CostReport`, `TrendPoint`, `JobCost`, `RunnerCost`, `Anomaly`, `CostGroupBy`, `UtilizationReport` (Task 2); `FiltersService`, `CostCalculationService`, `DateAggregationService`, `ExportService`, `toAsyncData`, `TimeWindowFilterComponent` (Task 3); `DashboardService.utilization` is **not** imported (cross-domain); call `GET /dashboard/runner_utilization` here through `CostsService.utilization`.
- Produces:
  - `CostsService`: `report(f: ReportFilter, groupBy: CostGroupBy): Observable<CostReport>` (`group_by` param; no `bucket`) · `trends(f: ReportFilter): Observable<TrendPoint[]>` · `topJobs(f, limit = 10): Observable<Record<string, JobCost[]>>` · `topRunners(f, limit = 10): Observable<Record<string, RunnerCost[]>>` · `anomalies(f): Observable<Anomaly[]>` · `utilization(f): Observable<UtilizationReport>` · `exportCsv(f: ReportFilter, groupBy: CostGroupBy): Observable<void>` (via `ExportService.download('/export/cost_report.csv', …, 'cost-report.csv')`) · `trendToSeries(points: TrendPoint[], bucket: Bucket): ChartSeries[]` (one series per currency, name = currency, point name = `bucketLabel`, value = amount as number) · `efficiency(r: CostReport, u: UtilizationReport | null): EfficiencyMetric`
  - `interface EfficiencyMetric { avgUtilizationPct: number | null; costPerJob: Money[]; pricedJobs: number; unpricedJobs: number; unpricedSharePct: number }`. `pricedJobs = Σ groups.job_count − unpriced_jobs`; `costPerJob = totals.map(m => divide(m, pricedJobs))` with nulls dropped; `avgUtilizationPct` = mean of `utilization_pct` rounded to 1 decimal, `null` when there are no runners; `unpricedSharePct` = unpriced / Σ job_count × 100 (1 decimal; 0 when there are no jobs).

- [ ] **Step 1: Write failing tests**

```ts
// costs.service.spec.ts
report(f, 'project') → GET /api/v1/reports/cost?from=…&to=…&group_by=project (no bucket param)
topJobs flush {data:{}} → emits {}
trendToSeries([{bucket_start:'2026-12-01T00:00:00Z', costs:[{currency:'EUR',amount:'1.50'},{currency:'USD',amount:'2.00'}]},
               {bucket_start:'2026-12-02T00:00:00Z', costs:[{currency:'EUR',amount:'0.00'},{currency:'USD',amount:'3.00'}]}], 'day')
  toEqual [{name:'EUR', series:[{name:'2026-12-01',value:1.5},{name:'2026-12-02',value:0}]},
           {name:'USD', series:[{name:'2026-12-01',value:2},{name:'2026-12-02',value:3}]}]
efficiency({totals:[{currency:'EUR',amount:'90.00'}], unpriced_jobs:10, groups:[{job_count:40},{job_count:10}]}, {runners:[{utilization_pct:50},{utilization_pct:75}]})
  toEqual {avgUtilizationPct:62.5, costPerJob:[{currency:'EUR',amount:'2.25'}], pricedJobs:40, unpricedJobs:10, unpricedSharePct:20}
efficiency with no groups and u null → {avgUtilizationPct:null, costPerJob:[], pricedJobs:0, unpricedJobs:0, unpricedSharePct:0}
exportCsv 422 'export exceeds 100000 rows; narrow the filter' → observable errors with that ApiError message

// costs-page.component.spec.ts
two currencies in totals → efficiency panel shows '€90.00 · $12.00' style, a currency select appears for top lists, no summed figure anywhere
unpriced_jobs 10 → banner '10 jobs have no cost model and are not counted.' with link 'Add a cost model' → '/settings?tab=cost-models'
top_jobs {} → expensive jobs card shows 'No priced jobs in this window.'
invalid window (from after to) → no HTTP requests; the time-window filter shows 'Start must be before end.'
Export click → costsService.exportCsv called with current filter + groupBy; on error the message is shown via notification.error
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/costs/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement:
  - Page cards: filters (time window + bucket, group-by select `runner|team|project|tag|none`, team select); unpriced banner; efficiency panel; trend chart; anomalies list (day, cost vs baseline mean, `+{pct_above}%`; empty: "No unusual days."); breakdown table (label, costs via `money` pipe, jobs, duration, unpriced); expensive jobs; top runners (link to runner).
  - Each card has its own `AsyncData`. The page reacts to `FiltersService.filter$` (debounce 300 ms) plus local `groupBy`, and skips the request when `validate()` returns a message.
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Commit `feat(costs): live cost reports, trends, top lists, anomalies, server CSV export`.

---

### Task 13: Reports domain — summary, scoped reports, tags, job explorer, export

**Files:**
- Rewrite: `src/app/domains/reports/models/report.model.ts` → `ReportScope`, `ReportSummary`, `StatusBreakdown`, `ReportView`
- Rewrite: `src/app/domains/reports/services/reports.service.ts` (+ spec)
- Rewrite: `src/app/domains/reports/services/aggregation.service.ts` (+ spec)
- Modify components: `reports-filters`, `reports-summary`, `status-breakdown-chart`, `duration-histogram` (now: avg duration per bucket, bar chart), `correlation-chart` (now: tag breakdown bubble chart, x = job_count, y = failure rate %, r = avg duration). Create `components/breakdown-table/`, `components/jobs-explorer-table/`
- Move the inline template of `reports-page.component.ts` to `reports-page.component.html`; rewrite the page (+ spec)
- Create: `src/app/domains/reports/index.ts` (exports `ReportsService`)

**Interfaces:**
- Consumes: `SummaryReport`, `RunnerReport`, `TeamReport`, `ProjectReport`, `TagsReport`, `Breakdown`, `SeriesPoint`, `Job`, `Page` (Task 2); `FiltersService`, `FilterOptionsService`, `DateAggregationService`, `ExportService`, `toAsyncData` (Task 3).
- Produces:
  - `type ReportScope = { kind: 'all' } | { kind: 'team'; id: number } | { kind: 'runner'; id: number } | { kind: 'project'; id: number }`
  - `interface ReportView { label: string; totals: Stats; series: SeriesPoint[]; by_status: Record<string, number>; by_runner: Breakdown[] | null; runner_count: number | null }`
  - `ReportsService`: `summary(f)` · `runnerReport(id, f)` · `teamReport(id, f)` · `projectReport(id, f)` · `tags(f): Observable<Breakdown[]>` · `load(scope: ReportScope, f: ReportFilter): Observable<ReportView>` (dispatches; for team/runner/project the `team_id`/`runner_id`/`project_id` key is omitted from the query, since the path id replaces it; `by_status` falls back to `totals.status_counts`) · `searchJobs(f, p): Observable<Page<Job>>` (`GET /statistics`, `bucket` omitted) · `exportJobs(f, format: 'csv' | 'json'): Observable<void>` (`/export/jobs.csv` / `/export/jobs.json`, `bucket` omitted)
  - `AggregationService`: `statusBreakdown(byStatus: Record<string, number>): StatusBreakdown[]` (`{status, count, percent}` with percent to 1 decimal, sorted by count desc; empty → `[]`) · `toSummary(v: ReportView): ReportSummary` (`{jobCount, failureRatePct (×100, 1 decimal), avgDurationSeconds, totalDurationSeconds, runnerCount}`) · `volumeSeries(series: SeriesPoint[], bucket): ChartSeries[]` (two series: "Jobs" = job_count, "Failed" = status_counts.failed ?? 0) · `avgDurationBars(series, bucket): ChartDataPoint[]` · `tagBubbles(b: Breakdown[]): BubbleSeries[]` (ngx-charts bubble format: `[{name: label, series:[{name: label, x: job_count, y: failure_rate*100, r: avg_duration_seconds}]}]`)

- [ ] **Step 1: Write failing tests**

```ts
// reports.service.spec.ts
load({kind:'team', id:5}, {...f, team_ids:[9]}) → GET /api/v1/reports/teams/5?from=…&to=…&bucket=day (no team_id param)
searchJobs(f, {page:1,per_page:50}) → GET /api/v1/statistics?...&page=1&per_page=50 (no bucket)
exportJobs(f, 'json') → GET /api/v1/export/jobs.json?...

// aggregation.service.spec.ts
statusBreakdown({success:40, failed:3, canceled:7}) toEqual
  [{status:'success',count:40,percent:80},{status:'canceled',count:7,percent:14},{status:'failed',count:3,percent:6}]
statusBreakdown({}) toEqual []
toSummary({totals:{job_count:50, failure_rate:0.0698, avg_duration_seconds:120.5, duration_seconds:6025}, runner_count:3,…})
  toEqual {jobCount:50, failureRatePct:7, avgDurationSeconds:120.5, totalDurationSeconds:6025, runnerCount:3}
volumeSeries([{bucket_start:'2026-12-01T00:00:00Z', job_count:10, status_counts:{failed:2}}], 'day')
  toEqual [{name:'Jobs', series:[{name:'2026-12-01', value:10}]}, {name:'Failed', series:[{name:'2026-12-01', value:2}]}]

// reports-page.component.spec.ts
scope select 'Runner' + choose runner 4 → reportsService.load called with {kind:'runner', id:4}
team scope shows the breakdown table from by_runner; 'all' scope hides it
filter window > 366 days → no load/searchJobs call; filter shows 'The time window can be at most 366 days.'
Export CSV with a 422 → notification.error('export exceeds 100000 rows; narrow the filter')
jobs explorer paginates server-side (page change → searchJobs with page 2)
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/reports/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement. The filters component renders: time window + bucket; scope select (All / Team / Runner / Project, then an entity select; the project select uses `FilterOptionsService.projects(q)` with a 300 ms debounced text input); team, runner and tag selects; job status multi-select (checkbox group over `JOB_STATUSES`); branch and job-name text inputs (exact match; one value each is enough). Remove all hard-coded team/project arrays.
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Write `docs/adr/NNNN-repurpose-report-charts.md` (next free number) and add it to the README index. Decision: the duration histogram shows average duration per bucket, and the correlation chart shows job count vs failure rate per tag, because the API has no per-job duration distribution or cost/duration correlation. Alternative: fetch `/statistics` pages and compute client-side (rejected by ADR-0011).
- [ ] **Step 6:** Commit `feat(reports): scoped job statistics, tag correlation, job explorer, exports (ADR-NNNN)`.

---

### Task 14: Settings domain — cost models, alert rules, GitLab access, ownership

**Files:**
- Rewrite: `src/app/domains/settings/models/settings.model.ts` → form value types `CostModelForm`, `AlertRuleForm`, `PatForm`
- Delete: `src/app/domains/settings/services/settings.service.ts`
- Create services (+ spec each): `services/cost-models.service.ts`, `services/alert-rules.service.ts`, `services/gitlab-access.service.ts`, `services/ownership.service.ts`, `services/settings-validation.service.ts`
- Replace components: `cost-config-table` → `cost-models-table` + `cost-model-form`; `thresholds-form` → `alert-rules-table` + `alert-rule-form`; create `gitlab-access-form`; `ownership-settings` becomes the runner sync-user/teams overview
- Rewrite: `src/app/domains/settings/pages/settings-page/*` (+ spec). The active tab comes from query param `tab` (`SettingsTab`, default `cost-models`) and is written back on change.

**Interfaces:**
- Consumes: `CostModel`, `CostModelCreate`, `CostModelUpdate`, `CostModelType`, `AlertRule`, `AlertRuleCreate`, `AlertRuleUpdate`, `AlertRuleType`, `PatInput`, `RunnerView`, `Member` (Task 2); `SessionStore`, `AuthService.refreshSession` (Task 4); `PermissionService`, `TeamMembershipService`, `APP_PATHS`, `SettingsTab` (Task 5); `TeamsService.listMembers` from `domains/teams` (Task 7); `RunnersService.list/setSyncUser`, `RunnerStateService.displayName` from `domains/runners` (Task 8); `TabsComponent`, `ConfirmDialogComponent` (Task 3).
- Produces:
  - `CostModelsService`: `list(q: {team_id?: number; type?: CostModelType}, p: PageRequest): Observable<Page<CostModel>>` · `create(input: CostModelCreate): Observable<CostModel>` · `update(id: number, input: CostModelUpdate): Observable<CostModel>` (body has only `rate`,`currency`) · `remove(id: number): Observable<void>`
  - `AlertRulesService`: `list(p)`, `create(input: AlertRuleCreate)`, `update(id, input: AlertRuleUpdate)` (always sends `enabled`, `team_id`, `threshold`; `null` clears), `remove(id)`
  - `GitlabAccessService`: `status: Signal<GitlabStatus | null>` (from `SessionStore`) · `savePat(input: PatInput): Observable<void>` (PUT `/me/gitlab/pat`, then `auth.refreshSession()`) · `removePat(): Observable<void>` (DELETE, then refresh)
  - `OwnershipService`: `runners(p): Observable<Page<RunnerView>>` · `syncCandidates(runner: RunnerView): Observable<Member[]>` (union of members of `runner.teams`, deduped by `user_id`) · `setSyncUser(runnerId: number, userId: number): Observable<void>`
  - `SettingsValidationService`: `decimalError(v: string, required: boolean): string | null` (regex `^\d{1,12}(\.\d{1,6})?$` and value < 1e12; messages: "Required." / "Use a number ≥ 0 with at most 6 decimals."), `currencyError(v: string): string | null` (`^[A-Z]{3}$` → "Use a 3-letter currency code, e.g. EUR."), `costModelScopeErrors(f: CostModelForm): Partial<Record<'team_id'|'runner_id'|'tag', string>>` (the openapi table: `per_team` needs team; `per_runner` needs team + runner; `per_tag` needs team + tag (1–255 chars); `global` needs none), `allowedCostModelTypes(isSystemAdmin: boolean): CostModelType[]` (`global` only for system admin), `thresholdLabel(t: AlertRuleType): string` (`cost_spike` → "% increase", `high_failure_rate` → "Failure %", `runner_inactivity` → "Idle hours", `runner_health` → "Offline hours").

- [ ] **Step 1: Write failing tests**

```ts
// settings-validation.service.spec.ts
decimalError('1.5', true) null; decimalError('1.1234567', true) 'Use a number ≥ 0 with at most 6 decimals.'; decimalError('-1', true) same; decimalError('', true) 'Required.'; decimalError('', false) null
currencyError('eur') 'Use a 3-letter currency code, e.g. EUR.'
costModelScopeErrors({type:'per_runner', team_id:2, runner_id:null}) toEqual {runner_id:'Required.'}
costModelScopeErrors({type:'per_tag', team_id:2, tag:''}) toEqual {tag:'Required.'}
allowedCostModelTypes(false) toEqual ['per_team','per_runner','per_tag']; (true) starts with 'global'

// cost-models.service.spec.ts
create({type:'per_team', team_id:2, rate:'0.05', currency:'EUR'}) → POST /api/v1/cost_models with that body (rate sent as string)
update(4, {rate:'0.06', currency:'EUR'}) → PUT body exactly {rate:'0.06', currency:'EUR'}

// alert-rules.service.spec.ts
update(3, {enabled:false, team_id:null, threshold:null}) → PUT body {enabled:false, team_id:null, threshold:null}

// gitlab-access.service.spec.ts
savePat → PUT /api/v1/me/gitlab/pat {instance_url:'https://gitlab.com', token:'glpat-x'} then GET /api/v1/me

// settings-page.component.spec.ts
?tab=gitlab opens the GitLab tab; clicking 'Alert rules' navigates with queryParams {tab:'alert-rules'}
non-admin: type select in cost-model form has no 'global' option
409 on cost model create → inline 'A cost model for this scope already exists.' (server message shown verbatim if present)
PAT 422 'token rejected by GitLab' → inline under the token field; token input cleared, never echoed in the DOM after save
GitLab tab shows 'Signed in with GitLab (read-only)' when has_oauth, 'Personal access token stored for {pat_instance_url}' when has_pat
alert rule form label changes to 'Idle hours' when type 'runner_inactivity'
ownership: sync user select lists syncCandidates; non-admin sees read-only text
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/domains/settings/**/*.spec.ts"`. Expected: FAIL.
- [ ] **Step 3:** Implement the four tabs, **Cost models | Alert rules | GitLab access | Ownership**:
  - Cost models: table of type, scope (team name / runner name / tag / "Global"), `{rate} {currency} / min`, edit (rate + currency only; the scope is read-only after create) and delete with confirm. The form shows the fields required by the type.
  - Alert rules: type, team ("All my teams" when null), threshold with unit label, enabled toggle (saves immediately), delete. Explain under the form: "You get one digest email per evaluation run."
  - GitLab access: a status block; form `instance_url` (default `https://gitlab.com`) + `token` (`type="password"`, `autocomplete="off"`); "Remove token" with confirm; the note "Editing runners needs a token with the api scope."
  - Ownership: paginated runners with teams (shared/exclusive badge) and a sync-user select (admin only).
- [ ] **Step 4:** Run the domain tests (PASS) and `npx ng build`.
- [ ] **Step 5:** Write `docs/adr/NNNN-settings-map-to-api-governance.md` (next free number) and add it to the README index. Decision: the Settings tabs map to the API's governance resources: cost config → cost models (per-minute rates, scope precedence per_runner > per_tag > per_team > global); thresholds → alert rules; a new GitLab access tab; ownership → runner sync user plus a team-assignment overview. The old pattern-based ownership rules and per-hour rates are dropped because no API backs them.
- [ ] **Step 6:** Commit `feat(settings): cost models, alert rules, GitLab PAT, runner ownership (ADR-NNNN)`.

---

### Task 15: Zoneless render-state sweep

Make sure no smart component still renders plain fields set inside `subscribe` (zoneless bug). This task runs **after** Tasks 6–14 are merged and covers anything they left behind.

**Files:**
- Modify: any `src/app/**/pages/**/*.ts` or `src/app/layout/**/*.ts` that matches the grep below.
- Test: `src/app/zoneless-guard.spec.ts` (a static check)

**Interfaces:** none new.

- [ ] **Step 1: Write the failing test** `zoneless-guard.spec.ts`. Use `import.meta.glob('./**/pages/**/*.component.ts', { query: '?raw', eager: true })` (Vite raw import) to read page sources. Assert that no file contains a `.subscribe(` call whose callback assigns `this.<field> =` for a field that is not declared with `signal(`/`computed(`/`toSignal(`. Simplified rule: fail if a file contains both the regex `/\.subscribe\(\{?[\s\S]{0,200}?this\.\w+\s*=(?!=)/` and no `ChangeDetectorRef`. Expected message: `"<file>: render state must be signals (zoneless app)"`.
- [ ] **Step 2:** Run it. Expected: FAIL if any page is left over, otherwise PASS. In that case, still keep the test as a regression guard.
- [ ] **Step 3:** Convert the offenders to signals / `toSignal`.
- [ ] **Step 4:** Run `npx ng test --watch=false`. Expected: all PASS.
- [ ] **Step 5:** Commit `test: guard against non-signal render state in zoneless pages`.

---

### Task 16: Integration tests, dead-code removal, README

**Files:**
- Create: `src/app/integration/routing.integration.spec.ts`
- Create: `src/app/integration/runners-api.integration.spec.ts`
- Create: `src/app/integration/costs-flow.integration.spec.ts`
- Delete any leftovers: `src/app/core/services/token.service.ts`, `src/app/shared/pipes/cost-format.pipe.ts`, `src/app/shared/services/insights-engine.service.ts` (if still present), every `MOCK_*` constant, and `delay(` imports used for fake latency (`grep -rn "MOCK_\|delay(" src/app` must print nothing in services)
- Modify: `README.md` (replace the CLI boilerplate)

**Interfaces:** Consumes everything above; produces nothing new.

- [ ] **Step 1: Write the integration tests** (real services; only `HttpTestingController` faked; `provideRouter(routes)`; `RouterTestingHarness`):

```ts
// routing.integration.spec.ts
'/costs' unauthenticated: GET /api/v1/me → 401 → URL '/auth/login?returnUrl=%2Fcosts'
'/teams/7' authenticated, /teams returns teams [2] → URL '/teams'
'/teams/2' authenticated member → renders app-team-detail-page
an API 401 while on '/runners' → URL '/auth/login?returnUrl=%2Frunners' and SessionStore cleared

// runners-api.integration.spec.ts
navigate '/runners' → expectOne GET /api/v1/runners?page=1&per_page=25; flush 2 runners → 2 rows rendered
row click → GET /runners/{id}/insights?status=open… and GET /runners/{id}/jobs/latest?limit=10
as admin, Pause → PUT /api/v1/runners/{id} {paused:true}; flush updated runner → badge text 'Paused'

// costs-flow.integration.spec.ts
navigate '/costs' → requests: /reports/cost, /reports/cost/trends, /reports/cost/top_jobs, /reports/cost/top_runners, /reports/cost/anomalies, /dashboard/runner_utilization — all with identical from/to
time preset '7d' → each of those endpoints requested again exactly once with the new from
```

- [ ] **Step 2:** Run `npx ng test --watch=false --include "src/app/integration/**/*.spec.ts"`. Expected: PASS (they exercise finished features). Fix any wiring bugs they reveal in the owning files.
- [ ] **Step 3:** Remove the dead code listed above. The README must cover:
  - prerequisites;
  - `npm install`, `npm start` (proxy to `http://localhost:8080`);
  - backend settings: `GITLAB_POST_LOGIN_REDIRECT=http://localhost:4200/auth/callback`, the CORS allow-list containing `http://localhost:4200` (only when not using the proxy), optional Keycloak;
  - the test, lint and build commands;
  - the architecture overview (`core` / `shared` / `layout` / `domains`, the barrel rule, signals in a zoneless app).
- [ ] **Step 4:** ADR audit:
  - every file in `docs/adr/` except `README.md` and `template.md` appears in the README index;
  - numbers are contiguous;
  - every `Superseded by` link resolves;
  - the README "Architecture" section links to `docs/adr/README.md`;
  - every decision made during implementation that is not yet recorded gets an ADR now.
- [ ] **Step 5:** Final verification. `npx ng test --watch=false` → all PASS. `npx ng lint` → 0 errors. `npx ng build` → success, and the initial bundle stays under the 1 MB error budget.
- [ ] **Step 6:** Commit `test: routing/API integration suites; remove mocks; document setup`.

---

## Self-review notes (coverage map)

| Spec / API area | Task |
|---|---|
| Project rule: architecture decisions recorded as ADRs in `docs/adr/` | 1b (0001–0013), 4, 13, 14, audit in 16 |
| §2.4 services hold business logic; §11 no HttpClient in components | 2, every domain task |
| §2.5/§10 lazy routes, guards, typed params, route constants | 4, 5, 7, 9 |
| §3 strict, typed forms, RxJS; zoneless correctness | 1, 15 |
| §5 core: AuthService, ApiClientService, NotificationService, interceptors | 2, 4, 6 |
| §6 shared UI primitives (tables, tabs, modals, drawers, filters, loaders) | 3 |
| §9.1 dashboard | 11 |
| §9.2 runners (pause, tags, ownership, lifecycle, filtering) | 8, 9, 14 (ownership/sync user), 7 (team assignment) |
| §9.3 costs (aggregation, deltas, anomalies, grouping) | 12 |
| §9.4 insights (engine/service, UI never computes) | 10 |
| §9.5 reports (exports, advanced filtering) | 13 |
| §9.6 settings (cost config, thresholds, governance, ownership) | 14 |
| Teams domain; `/teams/*` API | 7 |
| §13 global interceptor, notification, retry | 2, 6 |
| §14 loading/empty/error | every domain task (tests named) |
| §16 unit + integration tests | every task, 16 |
| §17 session auth, role/team validation, protected sensitive ops | 4, 5, 7, 8, 14 |
| §18 what/why/action | 10 (presentation), 11, 12 (banners) |
| §19 accessibility | 3, 6, lint in 16 |
| API: auth, me, PAT, teams, runners, from_gitlab, sync_user, jobs, pipelines, projects, statistics, reports, cost models, cost reports, insights, alert rules, dashboard, export | 4, 14, 7, 8, 9, 3/13, 13, 14, 12, 10, 14, 11, 12/13 |
| Not implemented, deliberately: `POST /tracking` (anonymous front-page analytics; there is no public landing page in this app), `GET /health` | — |
