import { api, clearToken, setToken } from "./api";
import type { User } from "./types";

export async function login(email: string, password: string) {
  const { data } = await api.post("/api/auth/login", { email, password });
  setToken(data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data as { token: string; user: User };
}

export function logout() {
  clearToken();
  localStorage.removeItem("user");
}

export function getUser(): User | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}
