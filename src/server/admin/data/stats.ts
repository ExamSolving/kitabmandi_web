import "server-only";

import { Timestamp, type Query } from "firebase-admin/firestore";

import type { DashboardStats, TimeSeriesPoint } from "@/types/admin";
import { LISTING_CATEGORIES } from "@/types/admin";

import { cached } from "../cache";
import { DAY_MS, col, countQuery, daysAgo, startOfTodayIst, ticketsCol } from "../firestore";
import { mapListing, mapTicket, mapUser } from "./mappers";

/**
 * Dashboard numbers, all from Firestore count() aggregations (no documents loaded except the
 * three "recent" lists). Cached for 60 seconds per server instance.
 */
export function getDashboardStats(): Promise<DashboardStats> {
  return cached("stats:dashboard", 60_000, computeDashboardStats);
}

async function dailySeries(base: Query, field: string, days: number, today: Date): Promise<TimeSeriesPoint[]> {
  const starts = Array.from({ length: days }, (_, i) => new Date(today.getTime() - (days - 1 - i) * DAY_MS));
  return Promise.all(
    starts.map(async (start) => ({
      date: start.toISOString(),
      value: await countQuery(
        base
          .where(field, ">=", Timestamp.fromDate(start))
          .where(field, "<", Timestamp.fromDate(new Date(start.getTime() + DAY_MS))),
      ),
    })),
  );
}

async function computeDashboardStats(): Promise<DashboardStats> {
  const now = new Date();
  const today = startOfTodayIst(now);
  const week = Timestamp.fromDate(daysAgo(7, now));
  const month = Timestamp.fromDate(daysAgo(30, now));
  const todayTs = Timestamp.fromDate(today);
  const users = col("users");
  const listings = col("listings");

  const [
    usersTotal,
    usersToday,
    usersWeek,
    usersMonth,
    pushEnabled,
    disabled,
    active,
    sold,
    removed,
    deleted,
    featured,
    listingsToday,
    listingsWeek,
    chatsTotal,
    chatsWeek,
    ticketsOpen,
    ticketsInProgress,
    reportsOpen,
    categories,
    signups,
    newListings,
    recentListings,
    recentUsers,
    recentTickets,
  ] = await Promise.all([
    countQuery(users),
    countQuery(users.where("createdAt", ">=", todayTs)),
    countQuery(users.where("createdAt", ">=", week)),
    countQuery(users.where("createdAt", ">=", month)),
    countQuery(users.where("fcmToken", ">", "")),
    countQuery(users.where("adminDisabled", "==", true)),
    countQuery(listings.where("status", "==", "active")),
    countQuery(listings.where("status", "==", "sold")),
    countQuery(listings.where("status", "==", "removed")),
    countQuery(listings.where("status", "==", "deleted")),
    countQuery(listings.where("isFeatured", "==", true).where("status", "==", "active")),
    countQuery(listings.where("createdAt", ">=", todayTs)),
    countQuery(listings.where("createdAt", ">=", week)),
    countQuery(col("chats")),
    countQuery(col("chats").where("lastMessageTime", ">=", week)),
    countQuery(ticketsCol().where("status", "==", "open")),
    countQuery(ticketsCol().where("status", "==", "in_progress")),
    countQuery(col("reports").where("status", "==", "open")),
    Promise.all(
      LISTING_CATEGORIES.map(async (name) => ({
        name,
        // Equality filters only, so Firestore merges single-field indexes (no composite needed).
        active: await countQuery(listings.where("status", "==", "active").where("category.main", "==", name)),
      })),
    ),
    dailySeries(users, "createdAt", 30, today),
    dailySeries(listings, "createdAt", 30, today),
    listings.orderBy("createdAt", "desc").limit(6).get(),
    users.orderBy("createdAt", "desc").limit(6).get(),
    ticketsCol().orderBy("createdAt", "desc").limit(5).get(),
  ]);

  return {
    generatedAt: now.toISOString(),
    users: {
      total: usersTotal,
      newToday: usersToday,
      newThisWeek: usersWeek,
      newThisMonth: usersMonth,
      pushEnabled,
      disabled,
    },
    listings: {
      active,
      sold,
      removed,
      deleted,
      featured,
      newToday: listingsToday,
      newThisWeek: listingsWeek,
    },
    chats: { total: chatsTotal, activeThisWeek: chatsWeek },
    tickets: { open: ticketsOpen, inProgress: ticketsInProgress },
    reports: { open: reportsOpen },
    categories,
    series: { signups, listings: newListings },
    recent: {
      listings: recentListings.docs.map(mapListing),
      users: recentUsers.docs.map(mapUser),
      tickets: recentTickets.docs.map(mapTicket),
    },
  };
}
