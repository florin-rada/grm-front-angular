# 0013. Export data through server endpoints fetched as Blob

- Status: Accepted
- Date: 2026-12-09
- Deciders: Project team

## Context
The API offers export endpoints under `/export/*` (for example `/export/jobs.csv` and `/export/jobs.json`). They can return up to 100000 rows, enforce the same filter rules as the report pages, and return a `Content-Disposition` filename. Errors such as `validation_failed` ("export exceeds 100000 rows; narrow the filter") arrive as JSON envelopes even though the success body is a file. The current app builds CSV on the client with `export.service.ts`, which cannot match the server's row limit or filter semantics.

## Decision
We will export through the backend's `/export/*` endpoints and download the result as a Blob.

- `ApiClientService.getBlob` fetches the file and reads the filename from `Content-Disposition`.
- `ExportService.download(path, params, fallbackName)` saves the Blob through an object URL, using the server filename when present.
- When the request fails and the body is a Blob, `ApiError.fromBlobHttpError` reads the Blob text and parses the JSON envelope, so the message can be shown.
- Client-side CSV generation (`exportToCsv`) is kept only for small client-side tables, not for report or job data.

## Considered alternatives
- Client-generated CSV from loaded pages — rejected: the client holds one page at a time, so the file would be incomplete, and the row limit and filter rules would not be enforced.
- Fetch the whole data set as JSON and build the file in the browser — rejected: it moves large payloads through the browser and duplicates the server's export format.
- Link directly to the export URL in a new tab — rejected: errors would show as raw JSON and the cookie session still needs to be sent with the request.

## Consequences
- Exports match the server's filters and limits, and they are one source of truth for the file format.
- The user sees the server's error message (for example the row-limit message) through the normal error path.
- Downloads load fully into browser memory as a Blob, so very large files are still bounded by the 100000-row limit.
- Error parsing depends on the server returning a JSON envelope with a Blob body; a change in that behaviour breaks error messages but not the download itself.
- Two export paths exist (server file and small client table), which contributors must keep apart.
