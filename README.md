# Tasks API — Design Report

## Getting Started

```bash
git clone https://github.com/your-username/tasks-api.git
cd tasks-api
npm install
```


The API is built with **Express** and follows a layered structure:

- **`server.js`** — route definitions, query parsing, and response formatting
- **`taskStore.js`** — data access (create, read, update, delete, paginate)
- **`validation.js`** — input validation logic, shared between POST and PUT
- **`middleware/errorHandler.js`** — 404 catch-all and global error handler


## Storage

**in-memory array** with a counter.

draw-back of in-memory array: data is lost on every restart. The benefit is zero setup and immediate feedback during development.


## ID Generation

(`nextId`) is used instead of `tasks.length + 1`.

**Why not `length + 1`?** After deleting task 2 from `[1, 2, 3]`, the array length drops to 2, so the next ID would be 3 — which already exists. A counter never reuses an ID, even after all tasks are deleted.

IDs are **never reused**. Once assigned, an ID is gone permanently.

## Validation

All input is validated **at the boundary** (the route handler) before it reaches the store.


 a regex `/^\d+$/` is tested on the raw string **before** conversion. Only purely digit strings are accepted; everything else returns `null` → 400.

### Filter → Sort → Paginate

The pipeline in `getTasksPage` applies operations in this order:

1. **Filter** (status, search) — reduces the set
2. **Sort** (sortBy, order) — orders the filtered set
3. **Slice** (page, limit) — extracts one page

 