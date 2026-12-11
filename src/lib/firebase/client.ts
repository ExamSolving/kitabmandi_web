"use client";

import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { browserSessionPersistence, getAuth, setPersistence, type Auth } from "firebase/auth";

/**
 * Firebase CLIENT SDK — browser only, used by /admin/login and nothing else.
 *
 * It signs the admin in, gets a fresh ID token and hands it to POST /api/admin/session, which
 * swaps it for an httpOnly session cookie; then the browser signs out again. The portal never
 * reads Firestore or Storage from the browser — every data operation goes through /api/admin/*,
 * which runs the Admin SDK on the server after checking the session.
 *
 * NEXT_PUBLIC_FIREBASE_* is the *web app* config from the Firebase console (Project settings →
 * Your apps → Web app). It identifies the project and is safe to ship; it is not a secret.
 */

function readClientConfig(): FirebaseOptions | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  };
}

/** True when the public Firebase web configuration is present. */
export function isFirebaseClientConfigured(): boolean {
  return readClientConfig() !== null;
}

function getFirebaseClientApp(): FirebaseApp {
  const config = readClientConfig();
  if (!config) {
    throw new Error(
      "Firebase web configuration is missing (NEXT_PUBLIC_FIREBASE_API_KEY, _AUTH_DOMAIN, _PROJECT_ID, _APP_ID).",
    );
  }
  return getApps().length > 0 ? getApp() : initializeApp(config);
}

let persistenceReady: Promise<void> | undefined;

/** Auth with *session* persistence: the Firebase user lives only in this tab, and only briefly. */
export async function getFirebaseClientAuth(): Promise<Auth> {
  const auth = getAuth(getFirebaseClientApp());
  persistenceReady ??= setPersistence(auth, browserSessionPersistence).catch(() => undefined);
  await persistenceReady;
  return auth;
}
