# 0016. Cache team membership per session user and load it with the session

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
ADR-0009 derives every permission from the team list (`TeamMembershipService`) and says the list is cached and cleared on logout. Implementation and integration testing exposed gaps in that sketch:

- The cache is app-wide, so it could outlive the user who loaded it (a second user signing in without a full reload, or a session that expires and is replaced) and show that user's roles to someone else.
- Several callers ask for the list at the same moment (the auth step, the team-access guard, the runners service after registering a runner). Without sharing, each would issue its own paged `GET /teams` sequence.
- A response that arrives after the user changed or the cache was cleared must not repopulate the cache.
- Nothing loaded the membership at startup, so on a direct visit to `/runners` as a team admin `PermissionService` reported no rights and the Pause and edit controls stayed hidden until some other page happened to load the list. The runners integration suite caught this.

## Decision
We will key the membership cache to the signed-in user and load it as part of establishing the session.

- `TeamMembershipService` remembers which user id owns the cached list. Any call (`load`, `refresh`) first reconciles with `SessionStore`: with nobody signed in it clears and returns an empty list; if the owner differs from the current user it clears before fetching.
- An in-flight fetch is shared (`shareReplay`) so concurrent callers get one request sequence. It is tagged with its owner and a generation counter; a result from a cleared generation or a different user is discarded instead of being stored.
- `AuthService.ensureSession` and `loginWithKeycloak` finish by calling `membership.load()` once `GET /me` succeeded, so the roles are known before any guarded page renders. A membership failure is swallowed there and never blocks sign-in; the global interceptor still reports it (ADR-0006).
- `AuthService.logout` clears the cache. Mutations that change membership (creating or deleting a team, registering a runner) call `refresh()`.

## Considered alternatives
- Keep a plain cache cleared only on logout — rejected: stale across user changes and racy with concurrent loads.
- Load membership lazily in each page that needs permissions — rejected: every page would have to remember to do it, and the missed case already shipped once.
- Include roles in `GET /me` — not available; the API exposes roles only through `/teams`.
- Fetch the list on every permission check — rejected: round trips on every render (see ADR-0009).

## Consequences
- Sign-in costs one extra paged request before the first guarded page renders; subsequent `load()` calls are free.
- Permission checks are correct on direct URL entry and after a user switch.
- The service carries more state (owner, in-flight owner, generation) than a naive cache; its spec covers the race cases.
- Roles that change on the server during a session are still not seen until `refresh()` runs; ADR-0009's 403 handling remains the safety net.
