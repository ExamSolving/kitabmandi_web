import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { AdminShell } from "@/features/admin/shell/admin-shell";
import { AdminShellSkeleton } from "@/features/admin/shell/admin-shell-skeleton";
import { hasPermission } from "@/server/admin/auth/roles";
import { getAdminSession, type AdminSession } from "@/server/admin/auth/session";
import { ApiError } from "@/server/admin/http";
import type { AdminSessionInfo } from "@/types/admin";

/**
 * Server-side gate for every portal page. The session cookie is verified with the Firebase
 * Admin SDK (signature, expiry, revocation, disabled flag, current role claim) on each request,
 * and nobody without a staff role sees a single byte of admin UI. Reading cookies is request-time
 * work, so with Cache Components it sits behind a Suspense boundary.
 */
export const instant = false;

export default function AdminPortalLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <SessionGate>{children}</SessionGate>
    </Suspense>
  );
}

async function SessionGate({ children }: { children: ReactNode }) {
  let session: AdminSession | null;
  try {
    session = await getAdminSession();
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_CONFIGURED") return <NotConfigured message={error.message} />;
    throw error;
  }
  if (!session || !hasPermission(session.role, "portal:access")) redirect("/admin/login?reason=expired");
  const info: AdminSessionInfo = {
    uid: session.uid,
    email: session.email,
    displayName: session.displayName,
    role: session.role,
    expiresAt: new Date(session.expiresAt * 1000).toISOString(),
  };
  return <AdminShell session={info}>{children}</AdminShell>;
}

function NotConfigured({ message }: { message: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6">
      <div className="max-w-lg rounded-2xl border border-warning/40 bg-warning-soft p-6 text-sm text-foreground">
        <p className="font-display text-lg font-semibold">The admin portal is not configured on this server</p>
        <p className="mt-2 leading-relaxed text-muted">{message}</p>
        <p className="mt-2 leading-relaxed text-muted">Setup steps: docs/ADMIN_PORTAL.md in the website repository.</p>
      </div>
    </main>
  );
}
