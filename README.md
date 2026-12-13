# Tasks API: Approach and Design Report

## Approach

The API is built with Express and split into four modules:

- **`server.js`** — routes, query parsing, and response formatting
- **`taskStore.js`** — all data access (create, read, update, delete, paginate)
- **`validation.js`** — input checks shared by POST and PUT
- **`middleware/errorHandler.js`** — 404 catch-all and global error handler

Each concern lives in its own file. Development was done on feature branches, merged into `main` after curl tests passed.

## Storage

Tasks are stored in an in-memory array, with a separate counter for IDs. The drawback of an in-memory array is that all data is lost on every restart. The benefit is zero setup and immediate feedback during development.

All storage logic is isolated in `taskStore.js`. Replacing the array with a database (SQLite, MongoDB, Postgres) would mean rewriting that one module — the routes and validation stay untouched.

## ID Generation

IDs come from a counter (`nextId`) instead of `tasks.length + 1`. The reason: after deleting task 2 from `[1, 2, 3]`, the array length drops to 2, so the next ID would be 3 — which already exists. A counter never reuses an ID, even after all tasks are deleted.

## Validation

Route IDs and query numbers (`page`, `limit`) are parsed with a regex `/^\d+$/` before calling `Number()`. This is necessary because `Number()` alone is too lenient — it accepts `"1e1"` (→ 10), `"0x10"` (→ 16), and `" 5 "` (→ 5). The regex rejects all of those at the boundary.

The `validateTask` function checks the request body:

- `req.body` exists and is an object
- `title` and `description` are strings that are non-empty after `.trim()`
- `status`, if provided, is one of the allowed values (`pending`, `in-progress`, `completed`)

This function is shared by both POST and PUT, so the same rules apply whether you're creating or replacing a task.

## Status Codes

| Code | Used for | Reason |
|---|---|---|
| **201** | POST | A new resource was created and assigned an ID |
| **200** | GET, PUT | The resource was found and returned |
| **204** | DELETE | The resource is gone; there is no meaningful body to send back |
| **400** | Bad input | The client sent a malformed request (bad ID, missing field, invalid status). The client can fix it. |
| **404** | Not found | The request is well-formed, but the resource doesn't exist |

The distinction between 400 and 404 matters: `?page=abc` is a syntax error (400), while `/tasks/999` is a valid request for something that isn't there (404).

## Error Handling

A 404 catch-all middleware (`app.use(notFound)`) is registered after all routes. It returns JSON (`{ "error": "Cannot GET /nope" }`) instead of Express's default HTML page.

The global error handler is registered last and must have exactly four parameters `(err, req, res, next)` — Express uses the argument count to identify it as an error handler. Inside it:

- If `err.type === "entity.parse.failed"` (set by `express.json()` for malformed JSON), the response is 400 with a clear message.
- Otherwise the response is a generic 500 with no internals. The real error is logged server-side with `console.error` but never sent to the client, preventing leakage of file paths or stack traces.

The order matters: the 404 handler must come after the routes (or it would swallow every request), and the error handler must come after the 404 handler (so it can catch errors thrown by the 404 handler itself).

## Algorithm Choices

**Lookup by ID.** `tasks.find((t) => t.id === id)` is O(n) — it scans the array until it finds a match. At this scale (a few dozen tasks in memory) that is perfectly acceptable. A `Map<id, task>` would give O(1) lookups at the cost of extra bookkeeping on insert and delete.

**Filtering.** `Array.filter` is O(n). It runs first in the pipeline so that `total` and page boundaries are calculated on the correct subset.

**Sorting.** `Array.sort` is O(n log n). It runs after filtering and before slicing, so pages are consistent with the sort order. Sorting is done on a copy (`[...filtered]`) because `Array.sort` mutates in place — sorting the stored array directly would reorder the data permanently.

**Tie-breaking.** When sorting by a field with many equal values (e.g. `status`), a secondary comparison by `id` is applied. This keeps page order stable across requests, so page 1 and page 2 don't shuffle between calls.

**Pipeline order: filter → sort → slice.** Filtering first makes `total` and page boundaries correct. Sorting before slicing keeps each page in the right order. If you sliced before sorting, you'd paginate the unsorted list and only sort within each page — producing wrong results.

## A Bug I Hit and Fixed

During development, `getTaskById` returned `null` even though the task existed. The cause: `req.params.id` arrives from the URL as a **string** (`"1"`), while the store holds **numbers** (`1`). The strict equality check `t.id === id` compared `"1" === 1`, which is always `false`.

The fix was applied at the boundary: `parseId` converts the URL param to a number once, using the regex + `Number()` approach. From that point on, all comparisons use strict `===` on numbers. I chose this over falling back to loose `==` because loose equality has its own surprises (e.g. `0 == "false"` is `true`), and fixing the type at the source keeps the rest of the code honest.

## Design for Change

All storage logic lives in `taskStore.js`. The route handlers call named functions (`createTask`, `getTaskById`, `deleteTask`, `getTasksPage`) and never touch the array directly. If I wanted to swap the in-memory array for a database, I would rewrite `taskStore.js` only — the routes, validation, and error handling would not change.

