import { create } from "zustand";
import { api } from "../api/client";

type User = { id: number; username: string; full_name: string; role: "admin" | "editor" | "viewer" };

type AuthState = {
  token: string | null;
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem("token"),
  user: JSON.parse(localStorage.getItem("auth_user") || "null"),
  login: async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("auth_user", JSON.stringify(data.user));
    set({ token: data.token, user: data.user });
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("auth_user");
    set({ token: null, user: null });
  },
  fetchMe: async () => {
    const { data } = await api.get("/auth/me");
    localStorage.setItem("auth_user", JSON.stringify(data));
    set({ user: data });
  },
}));
