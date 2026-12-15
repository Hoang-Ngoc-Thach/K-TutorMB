import { getApiBaseUrl } from "@/api/config";
import type { ApiEnvelope } from "../types/auth.types";

export async function request<T>(
  path: string,
  body?: unknown,
  token?: string,
): Promise<ApiEnvelope<T>> {
  const apiUrl = getApiBaseUrl();
  if (!apiUrl)
    throw new Error("Chưa cấu hình EXPO_PUBLIC_API_URL trong file .env.");
  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    if (__DEV__) console.warn(`[auth] ${apiUrl}${path} failed:`, detail);
    throw new Error(
      __DEV__
        ? `Không kết nối được backend (${apiUrl}). Kiểm tra IP máy tính, Wi-Fi và backend đang chạy.`
        : "Không kết nối được backend. Kiểm tra IP máy tính, Wi-Fi và backend đang chạy.",
    );
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = json.message;
    const text = Array.isArray(message) ? message.join("\n") : message;
    if (text === "EMAIL_NOT_VERIFIED")
      throw new Error(
        "Email chưa được xác minh. Hãy xác minh email rồi đăng nhập.",
      );
    if (response.status === 401)
      throw new Error("Email hoặc mật khẩu chưa đúng.");
    if (response.status === 409) throw new Error("Email này đã được đăng ký.");
    throw new Error(text || `Có lỗi xảy ra (HTTP ${response.status}).`);
  }
  return json as ApiEnvelope<T>;
}

export function verifyEmailRequest(token: string) {
  return request<{ email: string }>("/auth/verify-email", { token });
}

export function resendVerificationRequest(email: string) {
  return request<{ requested: true }>("/auth/resend-verification", { email });
}

export function unsubscribeRequest(token: string) {
  return request<{ unsubscribed: true }>("/reminders/unsubscribe", { token });
}

export function getAuthErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "INVALID_OR_EXPIRED_TOKEN")
    return "Liên kết xác nhận không hợp lệ hoặc đã hết hạn.";
  if (message === "INVALID_UNSUBSCRIBE_TOKEN")
    return "Liên kết hủy nhận email không hợp lệ.";
  if (message === "EMAIL_NOT_VERIFIED")
    return "Email chưa được xác minh. Hãy xác minh email rồi đăng nhập.";
  return message || "Đã có lỗi xảy ra. Vui lòng thử lại.";
}
