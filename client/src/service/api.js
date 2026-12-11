import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

// Attach the saved login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("quickbite_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;