/** URL builders for admin pages (ids are encoded; Firestore ids can contain spaces and symbols). */
export const adminLinks = {
  user: (uid: string) => `/admin/users/${encodeURIComponent(uid)}`,
  listing: (id: string) => `/admin/listings/${encodeURIComponent(id)}`,
  chat: (id: string) => `/admin/chats/${encodeURIComponent(id)}`,
  reportsAgainst: (uid: string) => `/admin/reports?user=${encodeURIComponent(uid)}`,
  notifyUser: (uid: string) => `/admin/notifications?to=${encodeURIComponent(uid)}`,
  notifyListing: (id: string) => `/admin/notifications?listing=${encodeURIComponent(id)}`,
} as const;
