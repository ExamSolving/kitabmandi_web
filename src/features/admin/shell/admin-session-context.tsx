"use client";

import { createContext, useContext, type ReactNode } from "react";

import { hasPermission, type Permission } from "@/server/admin/auth/roles";
import type { AdminSessionInfo } from "@/types/admin";

const AdminSessionContext = createContext<AdminSessionInfo | null>(null);

/**
 * The server-verified session, for display and hiding buttons only. Every API route checks
 * permissions again; nothing here grants access.
 */
export function AdminSessionProvider({ session, children }: { session: AdminSessionInfo; children: ReactNode }) {
  return <AdminSessionContext value={session}>{children}</AdminSessionContext>;
}

export function useAdminSession(): AdminSessionInfo {
  const session = useContext(AdminSessionContext);
  if (!session) throw new Error("useAdminSession must be used inside <AdminSessionProvider>");
  return session;
}

export function useCan(permission: Permission): boolean {
  return hasPermission(useAdminSession().role, permission);
}
