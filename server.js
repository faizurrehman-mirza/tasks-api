require("dotenv").config();
const express = require("express");
const {
  createTask,
  getAllTasks,
  getTaskById,
  deleteTask,
  updateTask,
  getTasksPage,
} = require("./taskStore");
const { validateTask,VALID_STATUSES } = require("./validation");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(express.json());

function parseId(raw) {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id > 0 ? id : null;
}

function parseQueryInt(raw, { default: def, max = Infinity } = {}) {
  if (raw === undefined) return def;
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  if (num < 1 || num > max) return null;
  return num;
}

app.get("/", (req, res) => {
  res.json({ message: "Tasks API is running" });
});

// POST: tasks
app.post("/tasks", (req, res) => {
  const error = validateTask(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  const task = createTask({
    title: req.body.title,
    description: req.body.description,
    status: req.body.status,
  });

  res.status(201).json(task);
});

// GET: tasks
app.get("/tasks", (req, res) => {
  const page = parseQueryInt(req.query.page, { default: 1 });
  const limit = parseQueryInt(req.query.limit, { default: 10, max: 100 });

  if (page === null)
    return res.status(400).json({ error: "page must be a positive integer" });
  if (limit === null)
    return res
      .status(400)
      .json({ error: "limit must be a positive integer (max 100)" });

  // status filtering
  let status;
  if (req.query.status !== undefined) {
    if (typeof req.query.status !== "string") {
      return res
        .status(400)
        .json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
    }
    if (!VALID_STATUSES.includes(req.query.status)) {
      return res
        .status(400)
        .json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
    }
    status = req.query.status;
  }

  const { items, total } = getTasksPage({ page, limit, status });

  res.json({
    data: items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// GET: tasks/id
app.get("/tasks/:id", (req, res) => {
  const id = parseId(req.params.id);

  if (id === null) {
    return res.status(400).json({ error: "id must be a positive integer" });
  }

  const task = getTaskById(id);

  if (!task) {
    return res.status(404).json({ error: "task not found" });
  }

  return res.status(200).json(task);
});

// PUT tasks/:id
app.put("/tasks/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null)
    return res.status(400).json({ error: "id must be positive integer" });

  const error = validateTask(req.body);
  if (error) return res.status(400).json({ error });

  const task = updateTask(id, {
    title: req.body.title,
    description: req.body.description,
    status: req.body.status,
    updatedAt: new Date().toISOString(),
  });

  if (!task) return res.status(404).json({ error: "task not found" });

  return res.status(200).json(task);
});

// DELETE tasks/:id
app.delete("/tasks/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null)
    return res.status(400).json({ error: "id must be positive integer" });

  const task = deleteTask(id);
  if (!task) return res.status(404).json({ error: "task not found" });

  return res.status(204).send();
});

app.use(notFound);

app.use(errorHandler);

app.listen(process.env.PORT || 3000, () => {
  console.log(`server running on port ${process.env.PORT || 3000}`);
});
