# 0002. Organise the app by DDD domains with barrel exports

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The architecture spec (sections 2.2 and 4) requires Domain Driven Design: each domain encapsulates its own components, services, models and routes, and exposes only the public API other domains need. The spec lists the top-level layers `core`, `shared`, `layout` and `domains/*` (dashboard, runners, costs, insights, reports, settings, teams, auth). Without an enforced import rule, pages in one domain would reach into another domain's internals, and the coupling would be hard to undo later.

## Decision
We will structure `src/app` as `core/` (singletons, API client, guards, session), `shared/` (reusable UI primitives, pipes, utilities with no domain knowledge), `layout/` (shell, sidebar, topbar, toasts) and `domains/<domain>/` (one folder per business domain).

- Each domain exposes its public surface only through `src/app/domains/<domain>/index.ts`.
- A domain imports another domain only through that barrel. Deep imports such as `domains/runners/services/...` from outside `runners` are not allowed.
- `shared` and `core` never import from `domains`.

## Considered alternatives
- Flat feature folders without barrels — rejected: nothing stops deep cross-domain imports, which is the coupling the spec wants to prevent.
- A single shared module that re-exports every domain — rejected: it turns the barrel into a global dependency hub and makes domains impossible to reason about separately.
- Nx-style library boundaries enforced by tooling — rejected for now: it adds build tooling to a single-application repository. The barrel rule is enforced by review and lint configuration.

## Consequences
- Domain boundaries are visible in the folder tree and in the barrel files, which helps new contributors find code.
- Changes inside a domain's internals do not ripple into other domains as long as the barrel stays stable.
- Barrels can hide circular dependencies if two domains import each other; these show up as build or runtime ordering problems and must be fixed by moving shared code into `shared` or `core`.
- Every new cross-domain need requires an explicit export in the barrel, which adds a small amount of ceremony.
- Risk: the rule is convention-based unless lint rules are added; a deep import can slip in unnoticed.
