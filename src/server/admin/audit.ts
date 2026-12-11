import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";

import type { AuditAction } from "@/types/admin";

import type { AdminSession } from "./auth/session";
import { col } from "./firestore";

/**
 * Audit trail for sensitive admin actions → `adminAuditLogs/{autoId}`.
 * Written only by the Admin SDK; the app's Firestore rules have no match for it, so every client
 * read or write is denied. Never put passwords, tokens, cookies or keys into `metadata`.
 */

export interface AuditContext {
  session: AdminSession;
  request?: NextRequest;
}

export interface AuditEntry {
  action: AuditAction;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}

const SECRET_KEY_PATTERN = /(password|token|secret|cookie|private[_-]?key|authorization)/i;

function scrub(metadata: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!metadata) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SECRET_KEY_PATTERN.test(key) || value === undefined) continue;
    out[key] = typeof value === "string" && value.length > 2000 ? `${value.slice(0, 2000)}…` : value;
  }
  return out;
}

function clientIp(request: NextRequest | undefined): string | null {
  if (!request) return null;
  const first = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip") || null;
}

export async function writeAuditLog(ctx: AuditContext, entry: AuditEntry): Promise<string> {
  const ref = col("adminAuditLogs").doc();
  await ref.set({
    actorUid: ctx.session.uid,
    actorEmail: ctx.session.email,
    actorRole: ctx.session.role,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    metadata: scrub(entry.metadata),
    ip: clientIp(ctx.request),
    userAgent: ctx.request?.headers.get("user-agent")?.slice(0, 300) ?? null,
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}
