import "server-only";

/**
 * Server-only environment variables for the admin portal.
 *
 * Nothing here may be imported from a Client Component — the `server-only` import makes that a
 * build error. Values are read lazily, so the public website keeps building without any of them;
 * only the admin portal reports a clear "not configured" error when they are missing.
 */

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local and fill in the Firebase Admin credentials (never prefix them with NEXT_PUBLIC_).`,
    );
  }
  return value;
}

function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/**
 * Private keys pasted into .env files usually arrive with literal "\n" sequences (Vercel, dotenv)
 * or wrapped in quotes. Normalise both forms.
 */
function normalizePrivateKey(raw: string): string {
  let key = raw.trim();
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n");
}

export interface FirebaseAdminCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

/**
 * Service-account credentials for the Firebase Admin SDK, or `null` when none of the three
 * variables is set (then Application Default Credentials are used).
 */
export function getFirebaseAdminCredentials(): FirebaseAdminCredentials | null {
  const projectId = optional("FIREBASE_ADMIN_PROJECT_ID");
  const clientEmail = optional("FIREBASE_ADMIN_CLIENT_EMAIL");
  const privateKey = optional("FIREBASE_ADMIN_PRIVATE_KEY");
  if (!projectId && !clientEmail && !privateKey) return null;
  return {
    projectId: required("FIREBASE_ADMIN_PROJECT_ID"),
    clientEmail: required("FIREBASE_ADMIN_CLIENT_EMAIL"),
    privateKey: normalizePrivateKey(required("FIREBASE_ADMIN_PRIVATE_KEY")),
  };
}

export const serverEnv = {
  /** Firebase project id (falls back to the public one used by the sign-in page). */
  get firebaseProjectId(): string {
    return (
      optional("FIREBASE_ADMIN_PROJECT_ID") ??
      optional("NEXT_PUBLIC_FIREBASE_PROJECT_ID") ??
      required("FIREBASE_ADMIN_PROJECT_ID")
    );
  },
  /** Default Cloud Storage bucket (listing photos, chat photos, avatars). */
  get firebaseStorageBucket(): string | undefined {
    return optional("FIREBASE_ADMIN_STORAGE_BUCKET") ?? optional("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET");
  },
  /** Lifetime of the admin session cookie in days (Firebase allows 5 minutes to 14 days). */
  get adminSessionDays(): number {
    const raw = Number(optional("ADMIN_SESSION_DAYS") ?? "5");
    if (!Number.isFinite(raw) || raw < 1) return 1;
    return Math.min(raw, 14);
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
} as const;
