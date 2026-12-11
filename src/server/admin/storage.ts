import "server-only";

import { adminStorage } from "@/lib/firebase/admin";

/**
 * Cloud Storage helpers. The app stores Firebase download URLs in Firestore:
 * https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encoded path>?alt=media&token=…
 */

function locationFromUrl(url: string): { bucket: string; path: string } | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "firebasestorage.googleapis.com") return null;
    const match = /^\/v0\/b\/([^/]+)\/o\/(.+)$/.exec(parsed.pathname);
    if (!match?.[1] || !match[2]) return null;
    return { bucket: match[1], path: decodeURIComponent(match[2]) };
  } catch {
    return null;
  }
}

/** Deletes the files behind download URLs. Missing files and foreign URLs are skipped. Returns how many were deleted. */
export async function deleteFilesByUrl(urls: Iterable<string>): Promise<number> {
  const storage = adminStorage();
  const results = await Promise.all(
    [...new Set(urls)].map(async (url) => {
      const location = locationFromUrl(url);
      if (!location) return false;
      try {
        await storage.bucket(location.bucket).file(location.path).delete({ ignoreNotFound: true });
        return true;
      } catch (error) {
        console.warn("[admin] could not delete", location.path, error instanceof Error ? error.message : error);
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
}

/** Deletes every file under a prefix in the default bucket (e.g. "chats/<chatId>/"). */
export async function deleteFilesByPrefix(prefix: string): Promise<void> {
  try {
    await adminStorage().bucket().deleteFiles({ prefix, force: true });
  } catch (error) {
    console.warn("[admin] could not delete prefix", prefix, error instanceof Error ? error.message : error);
  }
}
