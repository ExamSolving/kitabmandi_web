#!/usr/bin/env node
/**
 * Writes the Firebase Admin credentials into .env.local from the service-account JSON
 * downloaded from the Firebase console (Project settings → Service accounts → Generate new
 * private key). This avoids hand-copying the multi-line private key, the usual cause of
 * "DECODER routines::unsupported" errors.
 *
 *   node scripts/import-service-account.mjs ~/Downloads/kitab-mandi-firebase-adminsdk-xxxxx.json
 *
 * Only FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY
 * are touched; every other line in .env.local is kept. The key is validated with Node's crypto
 * module before anything is written and is never printed. Delete the JSON file afterwards (or
 * keep it outside the repository): it grants full access to the KitabMandi Firebase project.
 */

import { createPrivateKey } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const EXPECTED_PROJECT = "kitab-mandi";

const jsonPath = process.argv[2];
if (!jsonPath) {
  console.error("Usage: node scripts/import-service-account.mjs /path/to/service-account.json");
  process.exit(2);
}

const resolvedJson = resolve(jsonPath.replace(/^~(?=$|\/)/, process.env.HOME ?? "~"));
if (!existsSync(resolvedJson)) {
  console.error(`File not found: ${resolvedJson}`);
  process.exit(2);
}

let account;
try {
  account = JSON.parse(readFileSync(resolvedJson, "utf8"));
} catch (err) {
  console.error(`Could not parse JSON: ${err?.message ?? err}`);
  process.exit(2);
}

const { type, project_id: projectId, client_email: clientEmail, private_key: privateKey } = account;
if (type !== "service_account" || !projectId || !clientEmail || !privateKey) {
  console.error(
    "This does not look like a Firebase service-account key (expected type, project_id, client_email, private_key).",
  );
  process.exit(2);
}
if (!privateKey.includes("-----BEGIN PRIVATE KEY-----")) {
  console.error("private_key does not contain a PEM private key.");
  process.exit(2);
}
try {
  createPrivateKey(privateKey);
} catch (err) {
  console.error(`The private key in the JSON could not be parsed: ${err?.message ?? err}`);
  process.exit(2);
}
if (projectId !== EXPECTED_PROJECT) {
  console.warn(`⚠ This key belongs to "${projectId}", not the KitabMandi project "${EXPECTED_PROJECT}".`);
}

const envPath = resolve(process.cwd(), ".env.local");
if (!existsSync(envPath)) {
  const example = resolve(process.cwd(), ".env.example");
  if (existsSync(example)) copyFileSync(example, envPath);
  else writeFileSync(envPath, "", "utf8");
}

const updates = {
  FIREBASE_ADMIN_PROJECT_ID: projectId,
  FIREBASE_ADMIN_CLIENT_EMAIL: clientEmail,
  // One line, real newlines escaped as \n, wrapped in double quotes (dotenv format).
  FIREBASE_ADMIN_PRIVATE_KEY: `"${privateKey.replace(/\r?\n/g, "\\n")}"`,
};

const lines = readFileSync(envPath, "utf8").split("\n");
const out = [];
const seen = new Set();
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const match = /^\s*(FIREBASE_ADMIN_PROJECT_ID|FIREBASE_ADMIN_CLIENT_EMAIL|FIREBASE_ADMIN_PRIVATE_KEY)\s*=/.exec(line);
  if (!match) {
    out.push(line);
    continue;
  }
  const key = match[1];
  // Skip a multi-line quoted value that was pasted with real newlines.
  const value = line.slice(line.indexOf("=") + 1).trim();
  if (value.startsWith('"') && !(value.length > 1 && value.endsWith('"'))) {
    while (i + 1 < lines.length && !lines[i].trimEnd().endsWith('"')) i++;
  }
  if (!seen.has(key)) {
    out.push(`${key}=${updates[key]}`);
    seen.add(key);
  }
}
for (const key of Object.keys(updates)) {
  if (!seen.has(key)) out.push(`${key}=${updates[key]}`);
}
writeFileSync(envPath, out.join("\n").replace(/\n*$/, "\n"), "utf8");

console.log(`✓ .env.local updated (${envPath})`);
console.log(`  FIREBASE_ADMIN_PROJECT_ID   = ${projectId}`);
console.log(`  FIREBASE_ADMIN_CLIENT_EMAIL = ${clientEmail}`);
console.log("  FIREBASE_ADMIN_PRIVATE_KEY  = (valid PEM key, not shown)");
console.log("\nNext: restart `npm run dev`, then run");
console.log("  node scripts/set-admin-claim.mjs --email you@example.com");
console.log(`\nRemember to delete ${resolvedJson} or keep it outside the repository.`);
