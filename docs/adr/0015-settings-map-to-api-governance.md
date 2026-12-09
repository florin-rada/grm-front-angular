# 0015. Map the Settings tabs to the API's governance resources

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The mock Settings page had three tabs: per-runner hourly cost configuration, alert thresholds with warn and critical levels, and ownership rules that matched project path patterns to teams. The backend offers none of these shapes. It has cost models priced per minute with a scope (`global`, `per_team`, `per_runner`, `per_tag`; precedence per_runner > per_tag > per_team > global, one model per scope, scope immutable), alert rules (`cost_spike`, `high_failure_rate`, `runner_inactivity`, `runner_health`, one nullable threshold, email digest), a stored GitLab personal access token (`PUT/DELETE /me/gitlab/pat`, write-only) and, for ownership, runner team assignments (`is_shared`) plus a runner sync user. Permissions are per team (ADR-0009) and the server stays authoritative.

## Decision
We will make each Settings tab edit one API governance resource, and drop what no endpoint backs.

- Cost config becomes **Cost models**: per-minute rates with a scope, created by team admins (a system admin for `global`) and edited for rate and currency only.
- Thresholds become **Alert rules**: type, optional team, one threshold labelled per type, an enabled toggle that saves at once.
- A new **GitLab access** tab shows the OAuth or token status from `/me` and stores or removes a personal access token. The token is write-only: it is never shown, kept or logged after submit, and the session is re-read afterwards so runner write gating updates.
- Ownership becomes an overview of runners with their teams (shared or exclusive) and a sync-user selector for team admins.
- The active tab lives in the `tab` query parameter (`cost-models`, `alert-rules`, `gitlab`, `ownership`) so other screens can deep-link to it.
- The pattern-based ownership rules, per-hour rates and warn/critical thresholds are removed.

## Considered alternatives
- Keep the old mock tabs behind a client-side store — they would show data the server cannot persist or honour.
- Put the PAT form in the profile menu — runner write gating and cost setup point users to Settings, so one place is easier to find.
- Emulate hourly rates by multiplying per-minute rates — it hides the real unit and invites rounding differences with the server's pricing.

## Consequences
- Settings reflects what the backend enforces; no data is stored only in the browser.
- Users lose pattern-based ownership rules and warn/critical levels until the API offers them.
- Team admins can see and change only the cost models of their teams; other cases rely on 403/404 responses shown inline.
- The sync-user selector needs the members of each runner's teams, which costs extra requests per ownership page.
