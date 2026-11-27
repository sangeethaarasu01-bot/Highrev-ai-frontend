import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { getPublicEnv } from "@/lib/env";

export type ApiErrorBody = {
  message?: string;
  error?: string;
  statusCode?: number;
  details?: unknown;
};

export class ApiClientError extends Error {
  readonly status: number | undefined;
  readonly body: ApiErrorBody | undefined;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      body?: ApiErrorBody;
      isNetworkError?: boolean;
      cause?: unknown;
    },
  ) {
    super(message, { cause: options?.cause });
    this.name = "ApiClientError";
    this.status = options?.status;
    this.body = options?.body;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

function normalizeApiError(error: AxiosError<ApiErrorBody>): ApiClientError {
  if (!error.response) {
    return new ApiClientError(
      error.message || "Network error. Check your connection and API URL.",
      { isNetworkError: true, cause: error },
    );
  }

  const { status, data } = error.response;
  const message =
    data?.message ||
    data?.error ||
    error.message ||
  "The request failed. Please try again.";

  return new ApiClientError(message, {
    status,
    body: data,
    cause: error,
  });
}

const onRequest = (config: InternalAxiosRequestConfig) => config;

const onRequestError = (error: AxiosError) => Promise.reject(error);

const onResponse = (response: AxiosResponse) => response;

const onResponseError = (error: AxiosError<ApiErrorBody>) =>
  Promise.reject(normalizeApiError(error));

function createApiClient(): AxiosInstance {
  const { NEXT_PUBLIC_API_URL } = getPublicEnv();

  const client = axios.create({
    baseURL: NEXT_PUBLIC_API_URL,
    withCredentials: true,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    timeout: 30_000,
  });

  client.interceptors.request.use(onRequest, onRequestError);
  client.interceptors.response.use(onResponse, onResponseError);

  return client;
}

export const apiClient = createApiClient();