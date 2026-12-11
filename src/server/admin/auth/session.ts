import "server-only";

import type { Auth, UserRecord } from "firebase-admin/auth";
import { cookies } from "next/headers";
import { connection, type NextRequest } from "next/server";
import { cache } from "react";

import { serverEnv } from "@/lib/env.server";
import { adminAuth } from "@/lib/firebase/admin";
import { ApiError } from "@/server/admin/http";

import { hasPermission, parseAdminRole, type AdminRole, type Permission } from "./roles";

/**
 * Admin session = Firebase session cookie.
 *
 * 1. /admin/login signs in with the Firebase client SDK and gets an ID token.
 * 2. POST /api/admin/session verifies it (signature, revocation, sign-in within 5 minutes) and
 *    checks the account's CURRENT custom claim `role`. No staff role → 403 and no cookie.
 * 3. The server mints an httpOnly, Secure, SameSite=Strict session cookie.
 * 4. Every portal render and every /api/admin call verifies the cookie again and re-reads the
 *    Auth user: disabled accounts, revoked sessions and removed roles are rejected immediately.
 */

export interface AdminSession {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: AdminRole;
  /** Seconds since epoch when the user signed in. */
  authTime: number;
  /** Seconds since epoch when the session expires. */
  expiresAt: number;
}

/** `__Host-` (Secure, Path=/, no Domain) in production; plain name for local HTTP development. */
export function adminSessionCookieName(): string {
  return serverEnv.isProduction ? "__Host-km_admin_session" : "km_admin_session";
}

export function adminSessionMaxAgeSeconds(): number {
  return serverEnv.adminSessionDays * 24 * 60 * 60;
}

export function adminSessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: serverEnv.isProduction,
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}

let configWarningLogged = false;

function authClient(): Auth {
  try {
    return adminAuth();
  } catch (error) {
    if (!configWarningLogged) {
      configWarningLogged = true;
      console.error("[admin] Firebase Admin SDK is not configured:", error instanceof Error ? error.message : error);
    }
    throw new ApiError(
      "NOT_CONFIGURED",
      "The admin portal is not configured on this server (Firebase Admin credentials are missing).",
    );
  }
}

function isRevoked(authTime: number, user: UserRecord): boolean {
  if (!user.tokensValidAfterTime) return false;
  const validAfter = Math.floor(Date.parse(user.tokensValidAfterTime) / 1000);
  return Number.isFinite(validAfter) && authTime < validAfter;
}

/** Builds a session from the CURRENT Auth record; null if disabled, revoked or without a staff role. */
function sessionFromUser(user: UserRecord, authTime: number, expiresAt: number): AdminSession | null {
  if (user.disabled) return null;
  if (isRevoked(authTime, user)) return null;
  const role = parseAdminRole(user.customClaims);
  if (!role) return null;
  return {
    uid: user.uid,
    email: user.email ?? null,
    displayName: user.displayName ?? null,
    role,
    authTime,
    expiresAt,
  };
}

/**
 * Server misconfiguration (missing or mangled service-account key, token from another project)
 * is reported as such instead of looking like a wrong password.
 */
function describeConfigFailure(error: unknown): string | null {
  const code = (error as { code?: unknown } | null)?.code;
  const message = error instanceof Error ? error.message : String(error);
  if (
    (typeof code === "string" && code.startsWith("app/")) ||
    /default credentials|private key|PEM|DECODER|invalid_grant|unauthorized_client|determine project id/i.test(message)
  ) {
    return "Firebase Admin credentials are missing or invalid on this server. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY in the hosting environment and redeploy.";
  }
  if (/incorrect "(aud|iss)"/i.test(message)) {
    return "The sign-in token belongs to a different Firebase project than this server checks. NEXT_PUBLIC_FIREBASE_PROJECT_ID and FIREBASE_ADMIN_PROJECT_ID must both be kitab-mandi.";
  }
  return null;
}

function rejectIfMisconfigured(stage: string, error: unknown): void {
  const explanation = describeConfigFailure(error);
  const detail = error instanceof Error ? error.message : String(error);
  if (explanation) {
    const ref = Math.random().toString(36).slice(2, 10);
    console.error(`[admin] ${ref} ${stage} failed because of server configuration: ${detail}`);
    throw new ApiError("NOT_CONFIGURED", `${explanation} (ref ${ref})`);
  }
  console.warn(`[admin] ${stage} rejected a token: ${detail}`);
}

/** Verifies a raw session cookie. Never throws for an invalid or expired cookie. */
export async function verifyAdminSessionCookie(cookieValue: string): Promise<AdminSession | null> {
  if (!cookieValue || cookieValue.length > 4096) return null;
  try {
    const auth = authClient();
    const decoded = await auth.verifySessionCookie(cookieValue, false);
    // Always re-read the user: disabled flag, current role claim, revocation time.
    const user = await auth.getUser(decoded.uid);
    return sessionFromUser(user, decoded.auth_time, decoded.exp);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const explanation = describeConfigFailure(error);
    if (explanation && !configWarningLogged) {
      configWarningLogged = true;
      console.error(
        "[admin] session verification failed because of server configuration:",
        error instanceof Error ? error.message : error,
      );
    }
    return null;
  }
}

/** Verifies the ID token sent by the sign-in page. */
export async function verifyLoginIdToken(
  idToken: string,
): Promise<{ ok: true; session: AdminSession } | { ok: false; reason: "INVALID_TOKEN" | "STALE_LOGIN" | "NOT_AUTHORIZED" }> {
  const auth = authClient();

  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch (error) {
    rejectIfMisconfigured("ID token verification", error);
    return { ok: false, reason: "INVALID_TOKEN" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  // A session is only minted from a sign-in that happened in the last 5 minutes.
  if (nowSeconds - decoded.auth_time > 5 * 60) return { ok: false, reason: "STALE_LOGIN" };

  let user: UserRecord;
  try {
    user = await auth.getUser(decoded.uid);
  } catch (error) {
    rejectIfMisconfigured("Loading the signed-in user", error);
    return { ok: false, reason: "INVALID_TOKEN" };
  }

  const session = sessionFromUser(user, decoded.auth_time, nowSeconds + adminSessionMaxAgeSeconds());
  if (!session || !hasPermission(session.role, "portal:access")) return { ok: false, reason: "NOT_AUTHORIZED" };
  return { ok: true, session };
}

/**
 * Current admin session for Server Components. `connection()` marks everything below as
 * request-time work, so Cache Components never tries to prerender a session check.
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  await connection();
  const store = await cookies();
  const value = store.get(adminSessionCookieName())?.value;
  if (!value) return null;
  return verifyAdminSessionCookie(value);
});

/** Current admin session for a Route Handler request. */
export async function getAdminSessionFromRequest(request: NextRequest): Promise<AdminSession | null> {
  const value = request.cookies.get(adminSessionCookieName())?.value;
  if (!value) return null;
  return verifyAdminSessionCookie(value);
}

export function sessionHasPermission(session: AdminSession, permission: Permission): boolean {
  return hasPermission(session.role, permission);
}
