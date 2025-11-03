// frontend/src/api/tasks.js
// Use the shared axios instance from AppContext where possible.
// Each helper accepts an `api` (axios instance) so it's easy to test or swap.

export const getTasks = (api, { from, to } = {}) => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  return api.get("/api/tasks", { params }).then((r) => r.data);
};

export const createTask = (api, payload) => {
  // payload: { title, date: 'YYYY-MM-DD' }
  return api.post("/api/tasks", payload).then((r) => r.data);
};

export const updateTask = (api, id, patch) => {
  // patch: { title?, done? }
  return api.patch(`/api/tasks/${id}`, patch).then((r) => r.data);
};

export const deleteTaskApi = (api, id) => {
  return api.delete(`/api/tasks/${id}`).then((r) => r.data);
};
