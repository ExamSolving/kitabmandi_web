import {
  BarChart3,
  BellRing,
  BookOpen,
  CircleHelp,
  LayoutDashboard,
  LifeBuoy,
  MessagesSquare,
  ScrollText,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/server/admin/auth/roles";

/** Admin portal routes and sidebar. Each entry is shown only to roles with its permission. */
export const adminRoutes = {
  login: "/admin/login",
  dashboard: "/admin",
  analytics: "/admin/analytics",
  users: "/admin/users",
  listings: "/admin/listings",
  chats: "/admin/chats",
  tickets: "/admin/tickets",
  faqs: "/admin/faqs",
  notifications: "/admin/notifications",
  settings: "/admin/settings",
  auditLogs: "/admin/audit-logs",
} as const;

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Mirrors the permission the API checks for this page. */
  permission: Permission;
  /** Match only this exact path (the dashboard), not nested routes. */
  exact?: boolean;
}

export const adminNavigation: ReadonlyArray<{ heading: string; items: AdminNavItem[] }> = [
  {
    heading: "Overview",
    items: [
      { label: "Dashboard", href: adminRoutes.dashboard, icon: LayoutDashboard, permission: "stats:read", exact: true },
      { label: "Analytics", href: adminRoutes.analytics, icon: BarChart3, permission: "analytics:read" },
    ],
  },
  {
    heading: "Marketplace",
    items: [
      { label: "Users", href: adminRoutes.users, icon: Users, permission: "users:read" },
      { label: "Listings", href: adminRoutes.listings, icon: BookOpen, permission: "listings:read" },
      { label: "Chats", href: adminRoutes.chats, icon: MessagesSquare, permission: "chats:read" },
    ],
  },
  {
    heading: "Support",
    items: [
      { label: "Support tickets", href: adminRoutes.tickets, icon: LifeBuoy, permission: "tickets:read" },
      { label: "Help Centre FAQs", href: adminRoutes.faqs, icon: CircleHelp, permission: "content:read" },
    ],
  },
  {
    heading: "App",
    items: [
      { label: "Notifications", href: adminRoutes.notifications, icon: BellRing, permission: "notifications:send" },
      { label: "App & ads", href: adminRoutes.settings, icon: SlidersHorizontal, permission: "settings:read" },
      { label: "Audit log", href: adminRoutes.auditLogs, icon: ScrollText, permission: "audit:read" },
    ],
  },
];
