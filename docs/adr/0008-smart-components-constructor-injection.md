# 0008. Inject smart components through the constructor

- Status: Superseded by [0017](0017-component-injection-styles.md)
- Date: 2026-12-09
- Deciders: Project team

## Context
The architecture spec (section 2.3) states that smart components "must inject dependencies through constructors", and that presentational components are stateless, receive all data through `@Input()`, emit through `@Output()`, and never access services. Angular offers two styles: constructor parameters and the `inject()` function in field initialisers. The spec's wording is explicit, and reviewers check it against the spec.

## Decision
We will inject dependencies of smart (page and container) components through the constructor. Presentational components use `@Input()` and `@Output()` only and inject no services. Only services call `ApiClientService`, and components never touch `HttpClient` (spec section 11).

## Considered alternatives
- `inject()` in field initialisers — rejected for smart components: it is the modern Angular default and works well, but it departs from the written spec in section 2.3. It remains acceptable inside services and helper functions, where the spec does not apply.
- Constructor injection everywhere, including presentational components — rejected: presentational components should not have dependencies at all, so this would only be confusing.

## Consequences
- Dependencies are visible in the constructor signature, which makes tests straightforward to set up with `TestBed.inject` or direct providers.
- Constructor injection is more verbose than `inject()` in classes with many dependencies, and it requires a parameter list for each page.
- Reviewers can check the rule mechanically: smart components have constructor parameters, presentational components have no injected services.
- Services and guards may still use `inject()`, which means the codebase uses two styles; the rule is scoped to smart components to limit this.
- Changing the rule would require a new ADR and touching every page component.
