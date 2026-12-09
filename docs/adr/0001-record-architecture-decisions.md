# 0001. Record architecture decisions as ADRs

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The frontend is being rewired from mock services to the grm-back `/api/v1` API. Many decisions in the integration plan (API shape, auth model, state model, money handling) constrain later tasks and future contributors. Without a written record, the reasons behind them live only in a plan document that describes a one-time migration.

## Decision
We will record each significant architecture decision as an Architecture Decision Record in `docs/adr/`, using the Nygard format (Context, Decision, Considered alternatives, Consequences) from `docs/adr/template.md`.

- One decision per file, named `NNNN-kebab-title.md`, numbered sequentially.
- Accepted ADRs are immutable. A changed decision gets a new ADR that supersedes the old one; only the old ADR's Status line is edited.
- Every ADR is listed in `docs/adr/README.md`.

## Considered alternatives
- Keep decisions only in the implementation plan — rejected: the plan is a task list that is discarded once the migration is done.
- Record decisions in code comments or a single wiki page — rejected: comments drift from the code, and one long page is hard to supersede item by item.
- Use a heavier format (MADR or RFC-style proposals with review workflow) — rejected: the team is small and the overhead outweighs the benefit; Nygard's short form is enough.

## Consequences
- Decisions have a stable number that tasks, commits and reviews can cite (for example `ADR-0005`).
- Reversing a decision costs more: a new ADR and a Status edit on the old one, rather than an in-place fix.
- Authors must remember to write or supersede an ADR in the same commit as a new or changed decision; this is a process obligation that review has to enforce.
- The index in `README.md` must be kept in sync by hand, which can drift if ADRs are added without updating it.
