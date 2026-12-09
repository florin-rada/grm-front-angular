# 0003. Mirror OpenAPI DTOs verbatim in snake_case

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The backend contract is `docs/api/openapi.yaml` in grm-back (OpenAPI 3.1), which is the source of truth for every DTO, path, parameter and status code. Its JSON fields are snake_case (for example `bucket_start`, `per_page`, `is_shared`). The frontend needs typed interfaces for every schema. Keeping the names identical to the contract makes it easy to check the frontend against the spec by reading it.

## Decision
We will write the DTO interfaces by hand in `src/app/core/api/api.types.ts`. Each interface has the same name and the same field names as its OpenAPI schema, in snake_case. We will not map responses to camelCase. Nullable fields are typed `T | null`, and fields that the schema does not mark as required are optional (`?`).

## Considered alternatives
- A camelCase mapping layer between the wire format and the app model — rejected: it doubles the number of types, needs a mapper for every endpoint, and hides field-name mismatches with the contract.
- Generated types from the spec (for example `openapi-typescript`) — rejected for this phase: it adds a generation step and a dependency, and the schema set is small enough to transcribe. It remains a candidate if the contract grows. Switching to it would require a new ADR.
- Using `any` or loose `Record` types at the boundary — rejected: it removes the compile-time checks the plan depends on.

## Consequences
- Frontend types can be compared line by line with `openapi.yaml`, and a contract change shows up as a clear diff.
- No mapping code to maintain, and no mapping bugs between wire and model.
- Templates use snake_case field names (for example `{{ run.per_page }}` and `item.bucket_start`), which looks unusual next to camelCase TypeScript members and may surprise contributors.
- Hand-written types can drift from the contract if the backend changes and nobody updates `api.types.ts`.
- Lint and TypeScript rules for camelCase identifiers must allow these property names.
