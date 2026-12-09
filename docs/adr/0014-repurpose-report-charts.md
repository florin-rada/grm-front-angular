# 0014. Repurpose the report charts to what the API provides

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The mock reports page showed a job duration histogram (jobs per duration range) and a duration-versus-cost scatter plot. The backend has no per-job duration distribution and no endpoint that relates duration to cost. `/reports/summary`, the scoped reports and `/reports/tags` return totals, a time series with `avg_duration_seconds`, status counts and per-tag statistics (`job_count`, `failure_rate`, `avg_duration_seconds`). `/statistics` returns pages of jobs only. ADR-0011 requires aggregation to happen on the server.

## Decision
We will show only what the report endpoints aggregate.

- The duration histogram becomes a bar chart of the average job duration per time bucket, from `series[].avg_duration_seconds`.
- The duration-versus-cost scatter plot becomes a tag bubble chart from `/reports/tags`: x is `job_count`, y is the failure rate in percent, and the bubble radius is `avg_duration_seconds`.
- Both charts are fed by `AggregationService`, which only reshapes server values for ngx-charts.

## Considered alternatives
- Fetch `/statistics` pages and build the duration distribution and correlation in the browser — rejected by ADR-0011: the client sees only pages, would need many requests for a large window, and could disagree with the server's numbers.
- Remove both charts — rejected: the series and tag statistics answer useful questions (is a period slow, which tags fail often) at no extra cost.
- Ask the backend for a duration histogram and a cost correlation endpoint — deferred: it needs backend work. A later ADR can supersede this one when the endpoints exist.

## Consequences
- Both charts match the API and need no client-side aggregation.
- The page no longer shows the spread of job durations or any duration-to-cost relation; averages can hide outliers.
- Tag groups overlap, because a job counts under every tag of its runner, so the bubbles must not be summed.
- The component names `duration-histogram` and `correlation-chart` stay, but their meaning changed; the titles and axis labels state what is shown.
