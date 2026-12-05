import { API_URL } from "@/lib/config";
import { clearToken, getToken } from "@/lib/auth/token-storage";
import type { ApiErrorBody } from "@/lib/types/api";

type ApiFetchOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
};

type AuthExpiredHandler = () => void;
let authExpiredHandler: AuthExpiredHandler | null = null;

export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages[0] ?? "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.messages = messages;
  }
}

export function registerAuthExpiredHandler(handler: AuthExpiredHandler | null): () => void {
  authExpiredHandler = handler;
  return () => {
    if (authExpiredHandler === handler) authExpiredHandler = null;
  };
}

function errorMessages(body: Partial<ApiErrorBody> | null, fallback: string): string[] {
  if (Array.isArray(body?.message)) return body.message.filter((message): message is string => typeof message === "string");
  if (typeof body?.message === "string") return [body.message];
  return [fallback];
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T | undefined> {
  const token = options.auth === false ? null : getToken();
  const headers = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, ["Cannot reach the server. Please try again."]);
  }

  if (response.status === 204) return undefined;
  const body = (await response.json().catch(() => null)) as Partial<ApiErrorBody> | T | null;
  if (!response.ok) {
    const parsedBody = body && typeof body === "object" ? body as Partial<ApiErrorBody> : null;
    if (response.status === 401 && token) {
      clearToken();
      authExpiredHandler?.();
    }
    throw new ApiError(response.status, errorMessages(parsedBody, `Request failed (${response.status})`));
  }
  return body as T;
}
