"use client";

/**
 * Browser-side client for /api/admin/*.
 *
 * - Always same-origin with the httpOnly session cookie; no tokens are ever
 *   stored in localStorage or sent as headers.
 * - JSON bodies only (the server's CSRF check requires it).
 * - A 401 means the session is gone (expired, revoked, disabled account):
 *   the user is sent to the login page with a `next` parameter.
 */

export type AdminApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "SESSION_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "NOT_CONFIGURED"
  | "INTERNAL"
  | "NETWORK";

export class AdminApiError extends Error {
  readonly code: AdminApiErrorCode;
  readonly status: number;
  readonly details: unknown;

  constructor(code: AdminApiErrorCode, message: string, status: number, details?: unknown) {
    super(message);
    this.name = "AdminApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  /** Skip the automatic redirect on 401 (used by the login page itself). */
  noRedirect?: boolean;
}

let redirecting = false;

function redirectToLogin(): void {
  if (redirecting || typeof window === "undefined") return;
  redirecting = true;
  const next = `${window.location.pathname}${window.location.search}`;
  const url = new URL("/admin/login", window.location.origin);
  if (next.startsWith("/admin") && next !== "/admin/login") url.searchParams.set("next", next);
  url.searchParams.set("reason", "expired");
  window.location.assign(url.toString());
}

export async function adminFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal, noRedirect } = options;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new AdminApiError("NETWORK", "Could not reach the server. Check your connection.", 0);
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const err = (
      payload as {
        error?: { code?: AdminApiErrorCode; message?: string; details?: unknown };
      } | null
    )?.error;
    const code: AdminApiErrorCode =
      err?.code ?? (response.status === 401 ? "UNAUTHORIZED" : "INTERNAL");
    if (response.status === 401 && !noRedirect) redirectToLogin();
    throw new AdminApiError(
      code,
      err?.message ?? `Request failed (${response.status}).`,
      response.status,
      err?.details,
    );
  }
  return payload as T;
}

/** Builds a query string, skipping empty values. */
export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}
