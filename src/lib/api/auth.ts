import { apiGet, apiPatch, apiPost } from "@/lib/api/api-response";
import type { PublicUser, UserProfile } from "@/lib/api/types";

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  next?: string;
};

export function fetchMe(): Promise<UserProfile> {
  return apiGet<UserProfile>("/auth/me");
}

export function login(input: LoginInput): Promise<{ user: PublicUser }> {
  return apiPost<{ user: PublicUser }>("/auth/login", input);
}

export function register(
  input: RegisterInput,
): Promise<{ user: PublicUser; verificationToken?: string }> {
  return apiPost<{ user: PublicUser; verificationToken?: string }>(
    "/auth/register",
    input,
  );
}

export function logout(): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/auth/logout");
}

export function logoutAllDevices(): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/auth/logout-all");
}

export function forgotPassword(
  email: string,
): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/auth/forgot-password", { email });
}

export function resetPassword(input: {
  token: string;
  password: string;
}): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/auth/reset-password", input);
}

export function verifyEmail(
  token: string,
): Promise<{ user: PublicUser }> {
  return apiPost<{ user: PublicUser }>("/auth/verify-email", { token });
}

export function resendVerificationEmail(input?: {
  next?: string;
}): Promise<{ token?: string }> {
  return apiPost<{ token?: string }>("/auth/resend-verification", input ?? {});
}

export function updateProfile(input: {
  fullName?: string;
}): Promise<{ user: PublicUser }> {
  return apiPatch<{ user: PublicUser }>("/auth/me", input);
}

export function changeEmail(
  email: string,
): Promise<{ token?: string }> {
  return apiPost<{ token?: string }>("/auth/me/change-email", { email });
}

export function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<Record<string, never>> {
  return apiPost<Record<string, never>>("/auth/me/change-password", input);
}