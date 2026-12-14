import * as SecureStore from "expo-secure-store";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");

// Same key that the login screen already uses.
export const TOKEN_KEY = "ktutor_access_token";

export class ApiError extends Error {
  status: number; // 0 = network error (server unreachable)
  details: unknown; // full error body

  constructor(status: number, message: string, details: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
};

// Mobile equivalent of the web "auth:unauthorized" window event.
type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function subscribeUnauthorized(listener: UnauthorizedListener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function normalizeMessage(message: unknown): string {
  if (Array.isArray(message)) return message.join(", ");
  return typeof message === "string" && message ? message : "Unknown error";
}

// Returns the unwrapped `data` of the backend envelope, throws ApiError otherwise.
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, auth = true }: ApiOptions = {},
): Promise<T> {
  if (!BASE_URL) throw new ApiError(0, "API_URL_MISSING");

  const token = auth ? await SecureStore.getItemAsync(TOKEN_KEY) : null;
  const headers: Record<string, string> = {};
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body as FormData
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR");
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    // An authenticated request got 401: the token is expired or invalid.
    if (response.status === 401 && token) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      unauthorizedListeners.forEach((listener) => listener());
    }
    throw new ApiError(
      response.status,
      normalizeMessage(payload?.message),
      payload,
    );
  }

  return payload?.data as T;
}
