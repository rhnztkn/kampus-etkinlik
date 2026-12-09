import { apiClient } from "./client";
import type { User } from "../types/user";

export interface LoginResponse {
  token: string;
  user: User;
}

/** POST /auth/register — 201 kullanıcı · aynı e-posta 409 */
export async function register(name: string, email: string, password: string): Promise<User> {
  const { data } = await apiClient.post<User>("/auth/register", { name, email, password });
  return data;
}

/** POST /auth/login — 200 { token, user } · yanlış bilgi 401 */
export async function login(email: string, password: string): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/auth/login", { email, password });
  return data;
}

/** GET /auth/me — token'ın sahibi (token'ı interceptor ekler) · geçersiz/süresi dolmuşsa 401 */
export async function getCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>("/auth/me");
  return data;
}
