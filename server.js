require("dotenv").config();
const express = require("express");
const {
  createTask,
  getAllTasks,
  getTaskById,
  deleteTask,
  updateTask,
} = require("./taskStore");
const { validateTask } = require("./validation");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(express.json());

function parseId(raw) {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id > 0 ? id : null;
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
  res.status(200).json(getAllTasks());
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
