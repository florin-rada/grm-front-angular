# 0009. Model permissions per team with the server authoritative

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The backend assigns roles per team: `member` < `admin` < `owner`. A user can be a member of several teams with different roles. Runners belong to one or more teams, and a runner can be changed only by an admin of one of its teams. Only a system admin (`user.is_admin`) can manage `global` cost models. A global role guard, as in the old `role.guard.ts`, cannot express these rules. The UI should hide controls the user cannot use, but the server must still enforce every rule.

## Decision
We will model permissions per team on the client and keep the server as the authority.

- `TeamMembershipService` loads all pages of `GET /teams?per_page=100` once and caches them. It is cleared on logout.
- `PermissionService` answers questions from those signals: `roleIn`, `canAdminTeam`, `isTeamOwner`, `canAdminRunner`, `isAdminOfAnyTeam`, `isSystemAdmin`, `adminTeams`.
- `*appHasPermission` shows or hides elements from a `PermissionCheck` and re-evaluates when the membership or session signals change.
- `teamAccessGuard` protects `teams/:id` by membership. There is no global role guard.
- Even when the UI hides a control, the component still handles a 403 from the server (see ADR-0006).

## Considered alternatives
- A global role per user (the old `role.guard.ts`) — rejected: the backend does not model global roles for team operations, so the check would be wrong.
- Trust the client alone — rejected: hidden controls are not a security boundary.
- Ask the server for a permission per action on every render — rejected: it adds round trips and the team list already contains the roles.

## Consequences
- Controls appear and disappear without extra requests, using the team list the app already loads.
- The client can disagree with the server if roles change during a session. The 403 handling covers this, but the user may see a control that then fails.
- Team membership must be reloaded when it changes, and the cache adds a stale-data window.
- Permission logic is duplicated in concept on both sides; tests must keep the rules aligned with the backend.
- Loading every team page at startup costs requests for users in many teams; the `per_page=100` limit keeps this bounded.
