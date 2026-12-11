import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { adminAuth } from "@/lib/firebase/admin";
import { writeAuditLog } from "@/server/admin/audit";
import { assertSameOrigin } from "@/server/admin/auth/api-guard";
import {
  adminSessionCookieName,
  adminSessionCookieOptions,
  adminSessionMaxAgeSeconds,
  getAdminSessionFromRequest,
  verifyAdminSessionCookie,
  verifyLoginIdToken,
  type AdminSession,
} from "@/server/admin/auth/session";
import { ApiError, handleApi, jsonError, jsonOk, parseJsonBody } from "@/server/admin/http";
import { sessionLoginBody } from "@/server/admin/schemas";
import type { AdminSessionInfo } from "@/types/admin";

function toInfo(session: AdminSession): AdminSessionInfo {
  return {
    uid: session.uid,
    email: session.email,
    displayName: session.displayName,
    role: session.role,
    expiresAt: new Date(session.expiresAt * 1000).toISOString(),
  };
}

/** Current session. */
export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const session = await getAdminSessionFromRequest(request);
    if (!session) throw new ApiError("UNAUTHORIZED", "Not signed in.");
    return jsonOk({ user: toInfo(session) });
  });
}

/**
 * Sign-in: exchanges a fresh Firebase ID token for an httpOnly session cookie. Only accounts
 * with a staff `role` claim get a cookie; ordinary KitabMandi users receive 403.
 */
export async function POST(request: NextRequest) {
  return handleApi(async () => {
    assertSameOrigin(request);
    const { idToken } = await parseJsonBody(request, sessionLoginBody);
    const verified = await verifyLoginIdToken(idToken);
    if (!verified.ok) {
      if (verified.reason === "NOT_AUTHORIZED") {
        return jsonError("FORBIDDEN", "This account is not authorised to use the admin portal.");
      }
      if (verified.reason === "STALE_LOGIN") return jsonError("UNAUTHORIZED", "Please sign in again.");
      return jsonError("UNAUTHORIZED", "Invalid credentials.");
    }

    const maxAge = adminSessionMaxAgeSeconds();
    const cookieValue = await adminAuth().createSessionCookie(idToken, { expiresIn: maxAge * 1000 });
    const store = await cookies();
    store.set(adminSessionCookieName(), cookieValue, adminSessionCookieOptions(maxAge));

    await writeAuditLog(
      { session: verified.session, request },
      { action: "ADMIN_LOGIN", targetType: "session", targetId: verified.session.uid },
    );
    return jsonOk({ user: toInfo(verified.session) });
  });
}

/** Sign-out: revokes the admin's refresh tokens (every session cookie dies) and clears ours. */
export async function DELETE(request: NextRequest) {
  return handleApi(async () => {
    assertSameOrigin(request);
    const name = adminSessionCookieName();
    const value = request.cookies.get(name)?.value;
    const store = await cookies();
    store.set(name, "", adminSessionCookieOptions(0));

    if (value) {
      const session = await verifyAdminSessionCookie(value).catch(() => null);
      if (session) {
        await adminAuth()
          .revokeRefreshTokens(session.uid)
          .catch(() => undefined);
        await writeAuditLog(
          { session, request },
          { action: "ADMIN_LOGOUT", targetType: "session", targetId: session.uid },
        ).catch(() => undefined);
      }
    }
    return jsonOk({ ok: true });
  });
}
