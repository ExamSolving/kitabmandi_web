import "server-only";

import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMessaging, type Messaging } from "firebase-admin/messaging";
import { getRemoteConfig, type RemoteConfig } from "firebase-admin/remote-config";
import { getStorage, type Storage } from "firebase-admin/storage";

import { getFirebaseAdminCredentials, serverEnv } from "@/lib/env.server";

/**
 * Firebase Admin SDK — SERVER ONLY. The same Firebase project as the KitabMandi app.
 *
 * - Initialised once per server instance (`getApps()` guards against repeated evaluation in dev).
 * - Credentials come from FIREBASE_ADMIN_* (see .env.example) or Application Default Credentials.
 * - Never import this from a Client Component: `server-only` turns that into a build error.
 */

const APP_NAME = "kitabmandi-admin";

function createApp(): App {
  const existing = getApps().find((app) => app.name === APP_NAME);
  if (existing) return existing;

  const credentials = getFirebaseAdminCredentials();
  const storageBucket = serverEnv.firebaseStorageBucket;

  if (credentials) {
    return initializeApp(
      {
        credential: cert({
          projectId: credentials.projectId,
          clientEmail: credentials.clientEmail,
          privateKey: credentials.privateKey,
        }),
        projectId: credentials.projectId,
        storageBucket,
      },
      APP_NAME,
    );
  }

  return initializeApp(
    { credential: applicationDefault(), projectId: serverEnv.firebaseProjectId, storageBucket },
    APP_NAME,
  );
}

let cachedApp: App | undefined;

export function adminApp(): App {
  cachedApp ??= createApp();
  return cachedApp;
}

export function adminAuth(): Auth {
  return getAuth(adminApp());
}

export function adminDb(): Firestore {
  return getFirestore(adminApp());
}

export function adminMessaging(): Messaging {
  return getMessaging(adminApp());
}

export function adminStorage(): Storage {
  return getStorage(adminApp());
}

export function adminRemoteConfig(): RemoteConfig {
  return getRemoteConfig(adminApp());
}
