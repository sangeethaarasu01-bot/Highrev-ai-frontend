import { apiGet, apiPost } from "@/lib/api/api-response";
import type { PublicUser, UserProfile } from "@/lib/api/types";

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
};

export function fetchMe(): Promise<UserProfile> {
  return apiGet<UserProfile>("/auth/me");
}

export function login(input: LoginInput): Promise<{ user: PublicUser }> {
  return apiPost<{ user: PublicUser }>("/auth/login", input);
}

export function register(input: RegisterInput): Promise<{ user: PublicUser }> {
  return apiPost<{ user: PublicUser }>("/auth/register", input);
}

export function logout(): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/auth/logout");
}