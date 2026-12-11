import "server-only";

import type { NextRequest } from "next/server";

import { ApiError } from "@/server/admin/http";

import type { Permission } from "./roles";
import { getAdminSessionFromRequest, sessionHasPermission, type AdminSession } from "./session";

/**
 * Authentication + authorisation + CSRF guard for /api/admin/* handlers. Every handler calls it:
 *
 *   const session = await requireAdminApi(request, "listings:write");
 *
 * The proxy only checks that a cookie exists and must never be relied on for authorisation.
 */
export async function requireAdminApi(request: NextRequest, permission: Permission): Promise<AdminSession> {
  if (request.method !== "GET" && request.method !== "HEAD") assertSameOrigin(request);
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    const hadCookie = request.cookies.size > 0;
    throw new ApiError(
      hadCookie ? "SESSION_EXPIRED" : "UNAUTHORIZED",
      hadCookie ? "Your admin session has expired. Please sign in again." : "Sign in to continue.",
    );
  }
  if (!sessionHasPermission(session, permission)) {
    throw new ApiError("FORBIDDEN", "Your role does not allow this action.");
  }
  return session;
}

/**
 * CSRF defence for state-changing requests, on top of the SameSite=Strict cookie: the request
 * must come from our own origin (Fetch Metadata, Origin header) and carry a JSON body.
 */
export function assertSameOrigin(request: NextRequest): void {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new ApiError("FORBIDDEN", "Cross-site requests are not allowed.");
  }
  const origin = request.headers.get("origin");
  if (origin) {
    const expectedHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    let originHost: string | null = null;
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = null;
    }
    if (!expectedHost || originHost !== expectedHost) {
      throw new ApiError("FORBIDDEN", "Cross-site requests are not allowed.");
    }
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (request.method !== "DELETE" && !contentType.toLowerCase().includes("application/json")) {
    throw new ApiError("BAD_REQUEST", "Expected application/json.");
  }
}
