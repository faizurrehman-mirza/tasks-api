require("dotenv").config();
const express = require("express");
const { createTask } = require("./taskStore");
const { validateTask } = require("./validation");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "task api is running" });
});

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

app.listen(process.env.PORT || 3000, () => {
  console.log(`server running on port ${process.env.PORT || 3000}`);
});
