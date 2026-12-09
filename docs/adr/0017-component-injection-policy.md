# 0017. Component dependency injection policy

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team
- Supersedes: [0008](0008-smart-components-constructor-injection.md)

## Context
ADR-0008 required smart components to inject through the constructor (spec section 2.3) and said presentational components "inject no services". The finished code follows the first half: all page components use constructor injection. Nine presentational components (runner-drawer, runner-edit-form, runner-summary, runner-table, alert-rule-form, alert-rules-table, cost-model-form, ownership-settings, members-table) inject services with `inject()`. They are `RunnerStateService`, `SettingsValidationService` and `TeamRulesService`: stateless, synchronous helpers for labels, validation and rules. None touches `HttpClient`, `ApiClientService`, the router or a store.

Separately, the ESLint rule `@angular-eslint/prefer-inject` (part of the Angular recommended set) flags every constructor-injected class, which contradicts the spec-mandated style for pages. ADR-0008 did not say how lint should be reconciled.

## Decision
We will keep and restate the injection policy in full:

- Smart components (pages and containers) inject dependencies through the constructor, as the spec requires.
- `@angular-eslint/prefer-inject` is turned off for `src/app/**/pages/**/*.ts` in `eslint.config.js`, with a comment citing this ADR. It stays on everywhere else. No other rule is relaxed.
- Services, guards, interceptors and helpers use `inject()`.
- Presentational components receive data through `@Input()` and emit through `@Output()`. They must not inject `HttpClient`, `ApiClientService`, domain data services, `Router`, `SessionStore` or anything stateful or doing I/O.
- The nine components listed above, which inject the pure helper services named in the Context, are accepted exceptions to the "no services" rule. They are technical debt: new presentational components should not add service injection, and these should move to inputs when they are next reworked.

## Considered alternatives
- Convert pages to `inject()` and drop the constructor rule — rejected: it departs from spec section 2.3 and would touch every page; it can be adopted later by a new ADR.
- Disable `prefer-inject` project-wide or with per-file comments — rejected: the override is scoped to the one place the policy requires it.
- Remove helper services from the nine components now — rejected: it duplicates display and validation logic in parents; deferred as debt.

## Consequences
- Lint reports zero errors while pages keep constructor injection.
- Two injection styles coexist, split by role and enforced by the page-scoped lint override.
- A page-path file that should use `inject()` would not be flagged; reviewers check this.
- The nine exceptions are visible in this ADR and can be cleaned up incrementally.
