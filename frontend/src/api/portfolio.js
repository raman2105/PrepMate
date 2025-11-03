import axios from "axios";
import { AppContent } from "../context/AppContext.jsx"; // or however you read backendUrl

// If you already have a shared axios with baseURL/withCredentials, reuse that.
export const makePortfolioApi = (backendUrl) => {
  const api = axios.create({
    baseURL: `${backendUrl}/api/portfolio`,
    withCredentials: true,
  });

  return {
    async list() {
      const { data } = await api.get("/list");
      return data.data;
    },
    async addUrl({ title, url }) {
      const { data } = await api.post("/add-url", { title, url });
      return data.data;
    },
    async uploadFile({ title, file }) {
      const form = new FormData();
      form.append("title", title);
      form.append("file", file);
      const { data } = await api.post("/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data.data;
    },
    async remove(id) {
      await api.delete(`/${id}`);
    }
  };
};
