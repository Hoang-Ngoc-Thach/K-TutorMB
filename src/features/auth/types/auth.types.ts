export type ApiEnvelope<T> = { data: T; message?: string };
export type AuthResult = { accessToken: string; user: { id: string; email: string; role: string; goal?: string | null } };
