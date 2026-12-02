import { queryOptions } from "@tanstack/react-query";
import { ApiError, apiRequest } from "../../lib/api";

export interface SessionUser {
  id: string;
  email: string;
  timezone: string;
  createdAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  timezone: string;
}

export const sessionQueryOptions = queryOptions({
  queryKey: ["auth", "session"],
  queryFn: async ({ signal }): Promise<SessionUser | null> => {
    try {
      return await apiRequest<SessionUser>("/auth/me", { signal });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }

      throw error;
    }
  },
  staleTime: 0,
  retry: false,
});

export function login(input: LoginInput): Promise<SessionUser> {
  return apiRequest<SessionUser>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function register(input: RegisterInput): Promise<SessionUser> {
  return apiRequest<SessionUser>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function logout(): Promise<void> {
  return apiRequest<void>("/auth/logout", {
    method: "POST",
  });
}
