let tasks = [];
let nextId = 1;

function createTask({title, description, status}) {
    const task = {
        id : nextId,
        title: title.trim(),
        description: description.trim(),
        status: status || 'pending',
        createdAt : new Date().toISOString()

    }
    tasks.push(task);
    nextId++;
    return task;
}

module.exports = {tasks, createTask };