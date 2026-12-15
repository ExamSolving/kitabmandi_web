/**
 * Role and permission model for the KitabMandi admin portal.
 *
 * The ONLY source of truth for a staff member's role is the Firebase Auth custom claim `role`,
 * set with `scripts/set-admin-claim.mjs` (Admin SDK). Nothing in Firestore, localStorage or a
 * request body is trusted. Ordinary app users have no claim and can never get past sign-in.
 *
 * This module has no server-only imports so the client shell can reuse the labels and the
 * permission table for hiding buttons. The API enforces every permission independently.
 */

export const ADMIN_ROLES = ["owner", "admin", "support", "moderator"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const PERMISSIONS = [
  "portal:access",
  "stats:read",
  "analytics:read",
  "users:read",
  "users:write",
  "users:delete",
  "listings:read",
  "listings:write",
  "listings:delete",
  "chats:read",
  "chats:write",
  "tickets:read",
  "tickets:write",
  "reports:read",
  "reports:write",
  "content:read",
  "content:write",
  "notifications:send",
  "settings:read",
  "settings:write",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL: ReadonlySet<Permission> = new Set(PERMISSIONS);

/** OWNER has everything. The other roles exist for future staff; nobody holds them until a claim is set. */
export const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<Permission>> = {
  owner: ALL,
  admin: new Set<Permission>([
    "portal:access",
    "stats:read",
    "analytics:read",
    "users:read",
    "users:write",
    "listings:read",
    "listings:write",
    "listings:delete",
    "chats:read",
    "chats:write",
    "tickets:read",
    "tickets:write",
    "reports:read",
    "reports:write",
    "content:read",
    "content:write",
    "notifications:send",
    "settings:read",
    "audit:read",
  ]),
  moderator: new Set<Permission>([
    "portal:access",
    "stats:read",
    "users:read",
    "listings:read",
    "listings:write",
    "chats:read",
    "tickets:read",
    "tickets:write",
    "reports:read",
    "reports:write",
    "content:read",
  ]),
  support: new Set<Permission>([
    "portal:access",
    "stats:read",
    "users:read",
    "listings:read",
    "tickets:read",
    "tickets:write",
    "reports:read",
    "content:read",
    "content:write",
  ]),
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  owner: "Owner",
  admin: "Admin",
  support: "Support",
  moderator: "Moderator",
};

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === "string" && (ADMIN_ROLES as readonly string[]).includes(value);
}

/** Extracts a valid staff role from Firebase custom claims, or null. */
export function parseAdminRole(claims: unknown): AdminRole | null {
  if (!claims || typeof claims !== "object") return null;
  const role = (claims as { role?: unknown }).role;
  return isAdminRole(role) ? role : null;
}

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
