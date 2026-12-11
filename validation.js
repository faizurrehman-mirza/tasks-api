const VALID_STATUSES = ["pending", "in progress", "completed"];

function validateTask(body) {
  if (!body || typeof body !== "object") {
    return "request body must be json object";
  }

  if (typeof body.title !== "string" || body.title.trim() === "") {
    return "title is required and must be non empty string";
  }

  if (typeof body.description !== "string" || body.description.trim() === "") {
    return "description is required and must be non empty string";
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return `status must be one from ${VALID_STATUSES.join(", ")}`;
  }

  return null; 
}


module.exports = { validateTask, VALID_STATUSES };