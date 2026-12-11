#!/usr/bin/env node
/**
 * Grants (or removes) a staff role for the KitabMandi admin portal.
 *
 * Sets the Firebase Auth custom claim `{ role: "owner" | "admin" | "moderator" | "support" }`
 * on an existing user with the Firebase Admin SDK. This script is the ONLY way a staff role is
 * granted: there is no HTTP endpoint for it, the portal cannot promote anyone, and nothing in
 * Firestore is trusted for roles.
 *
 * Usage (from the website folder, after `npm install`):
 *
 *   node scripts/set-admin-claim.mjs --email you@example.com                 # owner (default)
 *   node scripts/set-admin-claim.mjs --email helper@example.com --role moderator
 *   node scripts/set-admin-claim.mjs --uid <firebase-uid> --role support
 *   node scripts/set-admin-claim.mjs --email helper@example.com --remove     # take the role away
 *   node scripts/set-admin-claim.mjs --email you@example.com --service-account ~/Downloads/key.json
 *
 * Credentials (either):
 *   • FIREBASE_ADMIN_PROJECT_ID / FIREBASE_ADMIN_CLIENT_EMAIL / FIREBASE_ADMIN_PRIVATE_KEY
 *     in the environment or in .env.local (read automatically, never committed), or
 *   • --service-account <file.json>, or
 *   • GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
 *
 * Before running: create the staff account in Firebase console → Authentication → Users →
 * "Add user" (the Email/Password provider must be enabled). KitabMandi's app and website share
 * the `kitab-mandi` Firebase project, so a dedicated staff email (not your everyday app login)
 * keeps admin access separate from your marketplace profile.
 *
 * The script revokes the user's refresh tokens so the new claim applies at once. That also
 * signs the account out of the KitabMandi app if it is used there.
 */

import { createPrivateKey } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const ALLOWED_ROLES = ["owner", "admin", "moderator", "support"];
const EXPECTED_PROJECT = "kitab-mandi";

function loadDotEnvLocal() {
  const file = resolve(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  const lines = readFileSync(file, "utf8").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (value.startsWith('"')) {
      // Double-quoted value, possibly spanning several lines (a key pasted with real newlines).
      while (!(value.length > 1 && value.endsWith('"')) && i + 1 < lines.length) {
        i++;
        value += "\n" + lines[i].trimEnd();
      }
      value = value.slice(1, value.endsWith('"') ? -1 : undefined);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

function parseArgs(argv) {
  const args = { role: "owner", remove: false, yes: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--email") args.email = argv[++i];
    else if (a === "--uid") args.uid = argv[++i];
    else if (a === "--role") args.role = argv[++i];
    else if (a === "--service-account") args.serviceAccount = argv[++i];
    else if (a === "--remove") args.remove = true;
    else if (a === "--yes" || a === "-y") args.yes = true;
    else if (a === "--help" || a === "-h") args.help = true;
    else {
      console.error(`Unknown argument: ${a}`);
      process.exit(2);
    }
  }
  return args;
}

function credential(args) {
  if (args.serviceAccount) {
    const path = resolve(args.serviceAccount.replace(/^~(?=$|\/)/, process.env.HOME ?? "~"));
    if (!existsSync(path)) {
      console.error(`Service-account file not found: ${path}`);
      process.exit(2);
    }
    const json = JSON.parse(readFileSync(path, "utf8"));
    return { credential: cert(json), projectId: json.project_id };
  }
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
  let privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim();
  if (projectId && clientEmail && privateKey) {
    if (privateKey.includes("...") || clientEmail.includes("xxxxx")) {
      console.error(
        "FIREBASE_ADMIN_* in .env.local still hold the placeholder values from .env.example.\n" +
          "Download the service-account key (Firebase console → Project settings → Service accounts → Generate new private key) and run:\n" +
          "  node scripts/import-service-account.mjs ~/Downloads/<downloaded-file>.json\n" +
          "or pass it directly:  node scripts/set-admin-claim.mjs --email <email> --service-account ~/Downloads/<file>.json",
      );
      process.exit(2);
    }
    privateKey = privateKey.replace(/\\n/g, "\n");
    try {
      createPrivateKey(privateKey);
    } catch (err) {
      console.error(
        `FIREBASE_ADMIN_PRIVATE_KEY in .env.local is not a valid PEM key (${err?.message ?? err}).\n` +
          "Re-import it from the service-account JSON:  node scripts/import-service-account.mjs <file.json>",
      );
      process.exit(2);
    }
    return { credential: cert({ projectId, clientEmail, privateKey }), projectId };
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return {
      credential: applicationDefault(),
      projectId: projectId || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    };
  }
  console.error(
    "No credentials found. Set FIREBASE_ADMIN_PROJECT_ID / FIREBASE_ADMIN_CLIENT_EMAIL / FIREBASE_ADMIN_PRIVATE_KEY in .env.local,\n" +
      "pass --service-account <file.json>, or set GOOGLE_APPLICATION_CREDENTIALS.",
  );
  process.exit(2);
}

async function main() {
  loadDotEnvLocal();
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.email && !args.uid)) {
    console.log(
      "Usage: node scripts/set-admin-claim.mjs (--email <email> | --uid <uid>) [--role owner|admin|moderator|support] [--service-account <file.json>] [--remove] [--yes]",
    );
    process.exit(args.help ? 0 : 2);
  }
  if (!ALLOWED_ROLES.includes(args.role)) {
    console.error(`Invalid role "${args.role}". Allowed: ${ALLOWED_ROLES.join(", ")}`);
    process.exit(2);
  }

  const { credential: cred, projectId } = credential(args);
  initializeApp({ credential: cred, projectId });
  const auth = getAuth();

  const user = args.uid ? await auth.getUser(args.uid) : await auth.getUserByEmail(args.email);
  const currentClaims = user.customClaims ?? {};
  console.log(`Project:        ${projectId}`);
  if (projectId && projectId !== EXPECTED_PROJECT) {
    console.warn(`⚠ This is not the KitabMandi project (${EXPECTED_PROJECT}). Check your credentials.`);
  }
  console.log(`User:           ${user.uid} (${user.email ?? "no email"})`);
  console.log(`Disabled:       ${user.disabled}`);
  console.log(`Providers:      ${user.providerData.map((p) => p.providerId).join(", ") || "none"}`);
  console.log(`Current claims: ${JSON.stringify(currentClaims)}`);

  const nextClaims = { ...currentClaims };
  if (args.remove) delete nextClaims.role;
  else nextClaims.role = args.role;

  if (!args.remove && !user.providerData.some((p) => p.providerId === "password")) {
    console.warn(
      "\n⚠ This account has no Email/Password sign-in. The admin portal signs in with email + password:\n" +
        "  add a password in Firebase console → Authentication → Users (⋮ → Reset password), or create a separate staff account there.",
    );
  }

  console.log(`\nWill set claims: ${JSON.stringify(nextClaims)}`);
  console.log("This also signs the account out everywhere (portal and app) so the change applies at once.");
  if (!args.yes) {
    const rl = createInterface({ input, output });
    const answer = (await rl.question("Continue? [y/N] ")).trim().toLowerCase();
    rl.close();
    if (answer !== "y" && answer !== "yes") {
      console.log("Aborted.");
      process.exit(0);
    }
  }

  await auth.setCustomUserClaims(user.uid, nextClaims);
  // Every existing session cookie and ID token must pick up the new claims.
  await auth.revokeRefreshTokens(user.uid);
  const updated = await auth.getUser(user.uid);
  console.log(`\n✓ Claims now: ${JSON.stringify(updated.customClaims ?? {})}`);
  console.log("✓ Refresh tokens revoked: the user signs in again (portal and app).");
  if (!args.remove) {
    console.log(`\nNext: open /admin/login and sign in as ${user.email ?? user.uid}.`);
  }
}

main().catch((err) => {
  console.error(err?.message ?? err);
  process.exit(1);
});
