import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { getApiBaseUrl } from "./config";

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) return url;

  let baseOrigin: string;
  try {
    baseOrigin = new URL(baseUrl).origin;
  } catch {
    return url;
  }

  if (url.startsWith('/')) {
    return new URL(url, `${baseOrigin}/`).toString();
  }

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') {
      return `${baseOrigin}${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
    }
  } catch {
    return url;
  }
  return url;
}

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

type RawResponse = {
  ok: boolean;
  status: number;
  payload: Record<string, unknown> | null;
};

// Expo 58's global fetch rejects React Native `{ uri, name, type }` FormData parts;
// XMLHttpRequest delegates to RCTNetworking, which handles native multipart uploads directly.
function uploadFormDataNative(
  url: string,
  method: string,
  headers: Record<string, string>,
  formData: FormData,
): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = 120000;
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() !== "content-type") {
        xhr.setRequestHeader(key, value);
      }
    }
    xhr.onload = () => {
      let payload: Record<string, unknown> | null = null;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = null;
      }
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        payload,
      });
    };
    xhr.onerror = () => reject(new Error("XMLHttpRequest network error"));
    xhr.ontimeout = () => reject(new Error("XMLHttpRequest timeout"));
    xhr.onabort = () => reject(new Error("XMLHttpRequest aborted"));
    xhr.send(formData);
  });
}

// Returns the unwrapped `data` of the backend envelope, throws ApiError otherwise.
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, auth = true }: ApiOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) throw new ApiError(0, "API_URL_MISSING");

  const token = auth ? await SecureStore.getItemAsync(TOKEN_KEY) : null;
  const headers: Record<string, string> = {};
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let result: RawResponse;
  try {
    if (isFormData && Platform.OS !== "web") {
      result = await uploadFormDataNative(`${baseUrl}${path}`, method, headers, body as FormData);
    } else {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      result = { ok: response.ok, status: response.status, payload };
    }
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    if (__DEV__) console.warn(`[apiFetch] ${method} ${baseUrl}${path} failed:`, detail);
    throw new ApiError(0, "NETWORK_ERROR", detail);
  }

  if (!result.ok) {
    // An authenticated request got 401: the token is expired or invalid.
    if (result.status === 401 && token) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      unauthorizedListeners.forEach((listener) => listener());
    }
    throw new ApiError(
      result.status,
      normalizeMessage(result.payload?.message),
      result.payload,
    );
  }

  return result.payload?.data as T;
}
