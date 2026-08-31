import axios from "axios";

export const api = axios.create({ baseURL: (import.meta as any).env.VITE_API_URL || "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  try {
    localStorage.setItem("lastActivity", Date.now().toString());
    sessionStorage.setItem("lastActivity", Date.now().toString());
  } catch {}
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("auth_user");
      if (location.pathname !== "/login") location.href = "/login";
    }
    return Promise.reject(err);
  }
);
