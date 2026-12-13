let tasks = [];
let nextId = 1;

function createTask({ title, description, status }) {
  const task = {
    id: nextId,
    title: title.trim(),
    description: description.trim(),
    status: status || "pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  tasks.push(task);
  nextId++;
  return task;
}

function getAllTasks() {
  return [...tasks];
}

function getTaskById(id) {
  return tasks.find((t) => t.id === id) || null;
}

function updateTask(id, { title, description, status }) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return null;

  task.title = title.trim();
  task.description = description.trim();
  if (status !== undefined) task.status = status;

  return task;
}

function deleteTask(id) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  return tasks.splice(index, 1)[0];
}

function getTasksPage({ page, limit, status }) {
  let filtered = tasks;
  if(status){
    filtered = filtered.filter((t) => t.status === status)
  }
  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);

  return { items, total };
}
module.exports = {
  createTask,
  getAllTasks,
  getTaskById,
  deleteTask,
  updateTask,
  getTasksPage,
};
