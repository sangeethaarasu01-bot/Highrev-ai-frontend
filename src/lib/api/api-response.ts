import type { AxiosResponse } from "axios";
import { apiClient } from "@/lib/api-client";

export type ApiSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
};

function unwrap<T>(response: AxiosResponse<ApiSuccessEnvelope<T>>): T {
  return response.data.data;
}

function cleanParams(
  params?: Record<string, string | number | boolean | undefined>,
): Record<string, string | number | boolean> | undefined {
  if (!params) {
    return undefined;
  }
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string | number | boolean] => entry[1] !== undefined,
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const response = await apiClient.get<ApiSuccessEnvelope<T>>(path, {
    params: cleanParams(params),
  });
  return unwrap(response);
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const response = await apiClient.post<ApiSuccessEnvelope<T>>(path, body ?? {}, {
    params: cleanParams(params),
  });
  return unwrap(response);
}

export async function apiDelete<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const response = await apiClient.delete<ApiSuccessEnvelope<T>>(path, {
    params: cleanParams(params),
  });
  return unwrap(response);
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<T> {
  const response = await apiClient.patch<ApiSuccessEnvelope<T>>(path, body ?? {}, {
    params: cleanParams(params),
  });
  return unwrap(response);
}