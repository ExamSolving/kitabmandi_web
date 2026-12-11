import "server-only";

import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import type { ZodType } from "zod";

/**
 * HTTP toolkit shared by every /api/admin/* route handler: typed JSON responses, an error type
 * mapped to status codes, zod body/query parsing, and a wrapper that keeps stack traces and
 * Firebase internals away from the browser.
 */

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "SESSION_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "NOT_CONFIGURED"
  | "INTERNAL";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  SESSION_EXPIRED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  NOT_CONFIGURED: 503,
  INTERNAL: 500,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.details = details;
  }
}

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string; details?: unknown };
}

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse<T> {
  return NextResponse.json(data, {
    ...init,
    headers: { "Cache-Control": "no-store", ...(init?.headers ?? {}) },
  });
}

export function jsonError(code: ApiErrorCode, message: string, details?: unknown): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code, message, ...(details === undefined ? {} : { details }) } },
    { status: STATUS_BY_CODE[code], headers: { "Cache-Control": "no-store" } },
  );
}

/** Runs a handler and converts anything it throws into a safe JSON error with a correlation id. */
export async function handleApi(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    // Never swallow Next.js control-flow errors (redirect, notFound, prerender bail-out).
    unstable_rethrow(error);
    if (error instanceof ApiError) return jsonError(error.code, error.message, error.details);
    const mapped = mapFirebaseError(error);
    if (mapped) return jsonError(mapped.code, mapped.message);
    const ref = Math.random().toString(36).slice(2, 10);
    console.error(`[admin-api] ${ref}`, error);
    return jsonError("INTERNAL", `Something went wrong on the server (ref ${ref}).`);
  }
}

/**
 * Failures the owner can fix themselves get a precise message: a missing composite index (with
 * the one-click console link Firestore provides) or a service account without the right IAM role.
 */
function mapFirebaseError(error: unknown): { code: ApiErrorCode; message: string } | null {
  if (!error || typeof error !== "object") return null;
  const { code, message } = error as { code?: unknown; message?: unknown };
  const text = typeof message === "string" ? message : "";
  if (code === 9 || /FAILED_PRECONDITION/.test(text) || /requires an index/i.test(text)) {
    const link = /https:\/\/console\.firebase\.google\.com\S+/.exec(text)?.[0];
    return {
      code: "NOT_CONFIGURED",
      message:
        "This view needs a Firestore composite index that does not exist yet" +
        (link ? `. Create it with one click here: ${link}` : "") +
        " — it takes a few minutes to build (see docs/ADMIN_PORTAL.md for the full list).",
    };
  }
  if (code === 7 || /PERMISSION_DENIED/.test(text)) {
    return {
      code: "NOT_CONFIGURED",
      message:
        "The server's service account is not allowed to do this. Use a key generated from Firebase console → Project settings → Service accounts (it has the Firebase Admin SDK role).",
    };
  }
  return null;
}

const MAX_BODY_BYTES = 64 * 1024;

/** Parses and validates a JSON request body. */
export async function parseJsonBody<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new ApiError("BAD_REQUEST", "Expected a JSON body.");
  }
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    throw new ApiError("BAD_REQUEST", "Request body is too large.");
  }
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError("BAD_REQUEST", "Malformed JSON body.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", firstIssueMessage(parsed.error), formatZodIssues(parsed.error));
  }
  return parsed.data;
}

/** Parses and validates URL search params (each param as a string). */
export function parseQuery<T>(request: NextRequest, schema: ZodType<T>): T {
  const raw: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    if (!(key in raw)) raw[key] = value;
  });
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", "Invalid query parameters.", formatZodIssues(parsed.error));
  }
  return parsed.data;
}

type ZodIssues = { issues: Array<{ path: PropertyKey[]; message: string }> };

function formatZodIssues(error: ZodIssues) {
  return error.issues.slice(0, 10).map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));
}

function firstIssueMessage(error: ZodIssues): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid request.";
  const path = issue.path.map(String).join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

/** Opaque, URL-safe cursor for keyset pagination. */
export interface PageCursor {
  /** Sort value of the last item (encoded timestamp, number or string). */
  v: string | number;
  /** Document id of the last item (tie-breaker). */
  id: string;
}

export function encodeCursor(cursor: PageCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeCursor(raw: string | undefined): PageCursor | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof (parsed as PageCursor).id === "string" &&
      (typeof (parsed as PageCursor).v === "string" || typeof (parsed as PageCursor).v === "number")
    ) {
      return parsed as PageCursor;
    }
  } catch {
    /* fall through */
  }
  throw new ApiError("BAD_REQUEST", "Invalid pagination cursor.");
}
