# 0007. Hold render state in signals in a zoneless app

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The application runs without zone.js (`provideZonelessChangeDetection()`). Change detection runs only when a signal read by a template changes, an `async` pipe emits, or an event fires. A plain field assigned inside a `subscribe` callback does not schedule a render, so the page can show stale data until the next user interaction. Loading, success and error states must all be rendered for every data-driven card (spec section 14). The plan also needs a single shape for these states.

## Decision
We will make the app zoneless and keep everything the template reads in signals or observables.

- Smart components hold data as `toSignal(...)` or as `signal` values, and async state as `AsyncData<T>` produced by `toAsyncData(source)`.
- `toAsyncData` emits `loading` first, then `success` or `error` with the message from `errorMessage(err)`, and never errors itself.
- Derived values use `computed`. Templates read signals directly or through the `async` pipe.
- Plain fields must not be assigned inside `subscribe` for rendering. A static test (`zoneless-guard.spec.ts`) scans page components for `.subscribe(` calls that assign fields.
- Existing `AsyncData` and `asyncX` helpers in `loading-state.model.ts` are kept as they are.

## Considered alternatives
- Keep zone.js and plain fields — rejected: it hides the bug class rather than preventing it, and zoneless is the target runtime.
- Use `ChangeDetectorRef.markForCheck()` after each assignment — rejected: every subscribe would need the call, and the mistake is easy to repeat.
- Use NgRx or ComponentStore for all state — rejected: the spec says to avoid global state unless needed, and per-page signals cover the need.

## Consequences
- Rendering is correct by construction for signal and `async` reads, and the change-detection cost is lower without zone.js.
- A single `AsyncData` shape gives every card the same loading, empty and error handling.
- Developers must learn `toSignal`, `computed` and the `async` pipe; mixing plain fields and signals in one component is an easy mistake the static guard only partly catches.
- Third-party libraries that depend on zone-triggered change detection must be checked; charts and some UI libraries may need explicit signal wiring.
- The guard test is a text scan, so it can miss a field set through another method call.
