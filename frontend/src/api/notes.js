import axios from "axios";

export const makeNotesApi = (baseURL) => {
  const api = axios.create({
    baseURL: `${baseURL}/api/notes`,
    withCredentials: true, // cookies/session
  });

  return {
    list: (params = {}) => api.get("/", { params }).then(r => r.data),
    create: (payload) => api.post("/", payload).then(r => r.data),
    get: (id) => api.get(`/${id}`).then(r => r.data),
    update: (id, payload) => api.patch(`/${id}`, payload).then(r => r.data),
    remove: (id) => api.delete(`/${id}`).then(r => r.data),
  };
};
