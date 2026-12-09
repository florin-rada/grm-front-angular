# 0017. Constructor injection in smart components; pure helpers allowed in presentational ones

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
ADR-0008 required smart components to inject through the constructor and said presentational components "inject no services". The finished code follows the first half: all eight page components use constructor injection. Nine presentational components (runner-drawer, runner-edit-form, runner-summary, runner-table, alert-rule-form, alert-rules-table, cost-model-form, ownership-settings, members-table) do inject services with `inject()`. Reviewing them shows the services are `RunnerStateService`, `SettingsValidationService` and `TeamRulesService`: stateless, synchronous helpers that format labels or evaluate validation and business rules. None touches `HttpClient`, `ApiClientService`, the router or any signal store.

Removing them would mean computing display names, statuses and validation messages in every parent and passing them down as inputs, which duplicates logic and makes the table and form components harder to reuse. Keeping the rule as written would leave nine components in standing violation.

## Decision
We will keep constructor injection for smart (page and container) components, and relax the presentational rule from "no services" to "no I/O and no state".

- Presentational components may inject pure, synchronous, stateless helper services (display, formatting, validation, rule evaluation) with `inject()`.
- They must not inject `HttpClient`, `ApiClientService`, domain data services, `Router`, `SessionStore` or any service that holds state or performs I/O. Data and callbacks arrive through `@Input()` and `@Output()`.
- Services, guards and interceptors continue to use `inject()`.

## Considered alternatives
- Enforce "no services" and push helper output through inputs — rejected for the duplication described above.
- Make every component use `inject()` and drop constructor injection — rejected here: it departs from the written spec (section 2.3) that ADR-0008 follows, and would touch every page. It remains an option for a later ADR.
- Leave the deviation undocumented — rejected by ADR-0001.

## Consequences
- The existing nine components are compliant; no code change is needed.
- Reviewers check a clearer, checkable rule: presentational components import no data service, router or store.
- The codebase keeps two injection styles, scoped by component role.
- The ESLint rule `@angular-eslint/prefer-inject` flags constructor injection in the page components. The lint configuration has not been relaxed for them, so reaching a zero-error lint requires either a project decision to exempt pages or a superseding ADR that adopts `inject()` in pages.
