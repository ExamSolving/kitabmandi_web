# KitabMandi admin portal

The admin portal lives at **`/admin`** on the website. Staff use it to run the marketplace: users, listings, chats, support tickets, Help Centre FAQs, push notifications, the app-update prompt and AdMob ads. It reads and writes the **same Firebase project as the app (`kitab-mandi`)**, so a change made here is what students see in the app.

It uses the website's own design (Fraunces and Poppins, brand green and saffron, the awning stripe, light and dark themes) and works on phones as well as desktops.

---

## 1. How access is restricted

Only accounts that hold a **staff role** can get in. Everyone else, including every ordinary app user, is refused.

| Layer | What it does |
| --- | --- |
| **Staff role** | A Firebase Auth custom claim `role` = `owner`, `admin`, `moderator` or `support`. It can only be set with `scripts/set-admin-claim.mjs` (Admin SDK). There is no endpoint or screen that grants roles, and nothing in Firestore is trusted for roles. |
| **Sign-in** | Email + password on `/admin/login` (Firebase client SDK). The ID token is sent once to `POST /api/admin/session`, which checks it with `verifyIdToken(token, checkRevoked)`, requires a sign-in from the last 5 minutes, re-reads the user from Firebase Auth and checks the role. |
| **Session cookie** | An httpOnly, `SameSite=Strict` Firebase session cookie, `Secure` with the `__Host-` prefix in production (`__Host-km_admin_session`). JavaScript cannot read it. Lifetime: `ADMIN_SESSION_DAYS` (default 5). |
| **Every request** | Every page and every `/api/admin/*` call re-verifies the cookie (revocation included) and re-reads the Auth user, so a **disabled account, a removed role or a revoked session is locked out at once**. Each API route also checks the permission it needs (table below). |
| **Edge gate** | `src/proxy.ts` sends visitors without a session cookie to `/admin/login` and answers `/api/admin/*` with 401 before any page code runs. |
| **CSRF** | Changes are accepted only as JSON from the same origin (Fetch Metadata + Origin checks). |
| **Server-only data access** | The browser never talks to Firestore or Storage. All reads and writes go through `/api/admin/*`, which uses the Admin SDK on the server. Service-account credentials never reach the browser. |
| **Hardening** | `/admin` and `/api/admin` send `noindex`, `Referrer-Policy: no-referrer` and a CSP that allows only Firebase sign-in and Storage images. `robots.txt` disallows `/admin` and `/api/`. |
| **Audit log** | Every sign-in, sign-out and change (and every time someone opens a private chat) is written to `adminAuditLogs` with who, what, when and the IP address. |

Signing out revokes the staff account's refresh tokens. **That also signs the same account out of the KitabMandi app**, which is one more reason to use a dedicated staff email.

---

## 2. One-time setup

You need Node.js 20.9 or later and access to the `kitab-mandi` Firebase project.

### Step 1: Install dependencies

```bash
npm install
```

The portal added `firebase`, `firebase-admin`, `zod`, `recharts`, `lucide-react` and `server-only`.

### Step 2: Enable Email/Password sign-in

Firebase console → **Authentication → Sign-in method → Email/Password → Enable**. If the app already offers email sign-in, this is already on.

### Step 3: Create the staff account

Firebase console → **Authentication → Users → Add user**. Use a dedicated email (for example `admin@yourdomain`) with a strong password.

### Step 4: Register a web app and copy its config

Firebase console → **Project settings → Your apps**. If there is no web app yet, click **Add app → Web**; you can skip Hosting. Then copy the config values into `.env.local`:

```bash
cp .env.example .env.local
```

`.env.example` already holds the project id, auth domain, storage bucket and sender id for `kitab-mandi`. You only need to fill in:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

These values are public identifiers, not secrets.

### Step 5: Add the service-account key

Firebase console → **Project settings → Service accounts → Generate new private key**. Then run:

```bash
node scripts/import-service-account.mjs ~/Downloads/kitab-mandi-firebase-adminsdk-xxxxx.json
```

This writes `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL` and `FIREBASE_ADMIN_PRIVATE_KEY` into `.env.local`. The script validates the key and never prints it.

After that, **delete the JSON file or move it outside the repository.** It grants full access to the project.

### Step 6: Give the account the owner role

```bash
node scripts/set-admin-claim.mjs --email admin@yourdomain
```

The role defaults to `owner`. To add other staff later:

```bash
node scripts/set-admin-claim.mjs --email helper@yourdomain --role moderator
node scripts/set-admin-claim.mjs --email helper@yourdomain --remove     # take access away
```

### Step 7: Start the site and sign in

```bash
npm run dev
```

Open http://localhost:3000/admin and sign in.

### Deploying (for example on Vercel)

Add the same variables to the hosting environment:

- `NEXT_PUBLIC_FIREBASE_*`
- `FIREBASE_ADMIN_PROJECT_ID`
- `FIREBASE_ADMIN_CLIENT_EMAIL`
- `FIREBASE_ADMIN_PRIVATE_KEY`, pasted exactly as it appears in `.env.local`, with the `\n` sequences
- optionally `ADMIN_SESSION_DAYS`

Never give the `FIREBASE_ADMIN_*` variables a `NEXT_PUBLIC_` prefix. Without them, the public website still builds and works, and `/admin` shows a "not configured" page.

If the Firebase **web** API key has HTTP-referrer restrictions in Google Cloud console, add your website's domain to them.

---

## 3. Roles and permissions

| Page / action | Owner | Admin | Moderator | Support |
| --- | :-: | :-: | :-: | :-: |
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| Analytics | ✓ | ✓ | | |
| Users: view | ✓ | ✓ | ✓ | ✓ |
| Users: disable / enable, sign out everywhere, reset listing limit, notify | ✓ | ✓ | | |
| Users: **delete account and all data** | ✓ | | | |
| Listings: view | ✓ | ✓ | ✓ | ✓ |
| Listings: feature, edit, remove / restore, mark sold | ✓ | ✓ | ✓ | |
| Listings: delete permanently | ✓ | ✓ | | |
| Book requests: view (with their offers) | ✓ | ✓ | ✓ | ✓ |
| Book requests: remove / restore | ✓ | ✓ | ✓ | |
| Chats: read | ✓ | ✓ | ✓ | |
| Chats: delete | ✓ | ✓ | | |
| Support tickets: view, reply, change status | ✓ | ✓ | ✓ | ✓ |
| Reports: view | ✓ | ✓ | ✓ | ✓ |
| Reports: change status, add a staff note | ✓ | ✓ | ✓ | |
| Help Centre FAQs: view | ✓ | ✓ | ✓ | ✓ |
| Help Centre FAQs: add / edit / delete | ✓ | ✓ | | ✓ |
| Exam calendar: view (with follower counts) | ✓ | ✓ | ✓ | ✓ |
| Exam calendar: add / edit / hide / delete, add default exams | ✓ | ✓ | | ✓ |
| Book sets: view (lists, live sets, book season) | ✓ | ✓ | ✓ | ✓ |
| Book sets: add / edit / hide / delete lists, add default lists, change book season | ✓ | ✓ | | ✓ |
| Notifications: send to everyone, an exam's followers, a class or course, or one student | ✓ | ✓ | | |
| Ads and App update: view | ✓ | ✓ | | |
| Ads: publish ad settings and unit ids; App update: change the prompt | ✓ | | | |
| Audit log | ✓ | ✓ | | |

The sidebar only shows the pages a role can open. The API enforces the same rules, so hiding a button is never the only protection. Staff accounts cannot be disabled or deleted from the portal; manage them with the claim script.

---

## 4. What each page does, and what it changes

| Page | Reads | Writes |
| --- | --- | --- |
| **Dashboard** | Count queries on `users`, `listings`, `chats`, tickets and open reports (a banner appears when reports are waiting); a 30-day sign-up/listing chart; live listings per category; the latest listings, users and tickets. Cached for 60 seconds. | — |
| **Analytics** | Sign-ups, new listings and listings marked sold per day, week or month (IST) for 7 days, 30 days, 90 days, this year or a custom range of up to 400 days. Cached for 5 minutes. | — |
| **Users** | `users` (search by name, email, phone or uid; the user page also shows **Studies**: what the student set in the app's My Class / My Exam, and the exams they count down to; sort by newest, recently active, oldest or name; filter by activity), live last-active times, Firebase Auth record, the user's listings, chats and tickets. | **Disable**: Auth `disabled`, refresh tokens revoked, `users/{uid}.adminDisabled` + `moderation`, `fcmToken` removed, live listings hidden (`status: "removed"`, `moderation.auto: "seller_disabled"`). **Enable** lifts the block and brings back the listings that were hidden by it (the app saves a fresh push token the next time the student uses it). **Reset listing limit** clears `lastListingAt`. **Delete** removes listings and their photos, chats and their photos, tickets, the profile (with `wishlist` and `notifications`), avatar files and the Auth account. |
| **Listings** | `listings` by status (Live, Sold, Removed, Deleted by seller, All), category, featured and **Complete sets only** (`isSet == true`, newest 500, filtered in memory, so no extra index). Set listings show a “Complete set · 9” or “Set · 7 books” badge, and the listing page lists the books in the set and the standard books that are missing. | **Feature / unfeature** (`isFeatured`). **Remove** (`status: "removed"` plus `moderation.previousStatus` and a reason; optional notification to the seller). **Restore**. **Mark sold**. **Edit** title, description, price and condition (also updates the title and price shown in its chats). **Delete** the document and its photos. |
| **Book requests** | `book_requests` (newest 1,000, cached for 20 seconds) with tabs Open, Found, Expired, Closed, Removed and All, and search by title, author, student or city. An open request past its `expiresAt` shows as Expired even before the nightly function marks it. Opening one (`?open=<id>`, also linked from user pages and reports) shows the student's details and every offer in `book_requests/{id}/offers`: **Offered** by a seller, or **Matched** by the function when a similar book was listed. | **Remove** (`status: "removed"` plus `moderation.previousStatus`, a required reason and who did it; optional notification to the student). The student then can't edit or renew it. **Restore** puts back the previous status. |
| **Chats** | `chats` and the latest 300 messages. Opening a chat is recorded in the audit log. | **Delete** the chat, its messages and its photos. |
| **Support tickets** | `help_support/tickets/items`. | `status`, `adminReply`, `repliedAt`, `repliedByEmail`. A reply on an open ticket moves it to In progress and, if chosen, notifies the student. |
| **Reports** | `reports` (what students reported from the app with Report & Block: listings, chats, profiles and book requests), with the reporter, the reported student, how many reports that student has in total, and the listing as it is now. Filter by status, by type, or by one student (`?user=<uid>`, also linked from each user page). | `status` (`open` → `reviewing` → `resolved` / `dismissed`), `adminNote`, `resolvedAt`, `resolvedByEmail`. Nobody is notified. To act on a report, remove the listing or disable the account from its own page. |
| **Help Centre FAQs** | `help_support/faq/categories/{name}/items`. | Add, edit and delete categories and questions (`question`, `answer`, `order`). Saving an item also cleans up the misspelt `uestion` / `nswer` keys some old items have. |
| **Exam calendar** | `exams` (all entries), with how many students follow each one (a count query on `users.study.examIds`). Tabs: Upcoming, Finished, Hidden, All. | Add, edit, hide/show and delete entries. Each entry has a name, a Hindi name and a short name, the first and last day (`"YYYY-MM-DD"`), a tentative flag, notes, the official website, the app category (`category`), `active` and `order`. **Add default exams** creates the researched 2026–27 calendar from `src/server/admin/data/exam-defaults.ts`. It only ever creates missing ids and never overwrites them. Every change refreshes the public `/exams` page at once (cache tag `exams`). |
| **Book sets** | `set_templates` (every book list, with how many live set listings use it: a count on `set.templateId`) and `app_config/sets`. Tabs: In the app, Hidden, All. | Add, edit, hide/show and delete **book lists**: name (+ Hindi), stream (+ Hindi), class from the app's categories, session, a notice shown to sellers and buyers (+ Hindi), the books (title, subject, core or optional; up to 40; paste “Title \| Subject \| optional” lines), `active`, `order`. **Add default lists** creates the researched CBSE (NCERT) lists for Classes 1–12 (one per stream for 11 and 12) from `src/server/admin/data/set-template-defaults.ts`; it never overwrites. **Book season** (`app_config/sets`: `mode` auto/on/off, `start`/`end` as MM-DD, India time): while it is on, the app shows the “New session, new books” card on Home and moves sets up. Every change refreshes the public `/book-sets` page at once (cache tag `set-templates`). |
| **Notifications** | `adminBroadcasts` (history). Before an exam or class send, it shows the audience size: students, and those with push on. | Writes a document to each recipient's `users/{uid}/notifications` (what the app's Notifications screen shows) and sends an FCM push on the app's `kitabmandi_high` channel. **Audiences:** everyone with a push token; **Exam followers** (`users.study.examIds` contains the exam; linked from the Exam calendar's bell icon); **Class or course** (`users.study.focus.childId`, or `subId` for a whole board or stream); one student. With a listing id, tapping it opens that listing. Tokens that FCM reports as unregistered are removed from `users`. |
| **Ads** | Remote Config parameters starting with `ads_`, laid out by format: the master and test-ads switches; banner, interstitial, app-open and rewarded on/off with their Android and iOS ad unit ids (status per platform: Live, Test ads, No unit id, Off); banner placements; interstitial and app-open frequency caps; rewarded rewards; content rating, under-age tag and test devices. | Publishes a new Remote Config version (etag-checked, so it refuses to overwrite someone else's newer publish). Every value is validated on the server: unit ids must look like `ca-app-pub-…/…`, and numbers stay in safe ranges (`src/lib/ads-rules.ts`). **Add new settings** adds the `ads_*` parameters a newer app version reads, with the app's defaults, without touching existing values. Parameters with conditions in the console are read-only. The AdMob **App ID** is built into the app and can't be changed here. |
| **App update** | `app_config/android`. | Update prompt: `latest_version`, `minimum_version`, `is_mandatory`, `update_message`, `play_store_url`. |
| **Audit log** | `adminAuditLogs`, newest first, filterable by action. | — |

### Live activity ("Last active")

The app (version with `lib/core/services/presence_service.dart`) writes two fields on `users/{uid}`:

- `lastSeen`: server time. It is written when the app opens or comes back to the foreground, every 2 minutes while it stays open, and when it goes to the background. The chat screen also writes it, as before.
- `appOpen`: `true` while the app is in the foreground, and `false` once it leaves.

**"Active now"** means `appOpen` is true and `lastSeen` is less than 5 minutes old. The 5-minute limit clears phones that died or lost signal.

**Older app versions** only report activity when a chat is opened. For those students, "Last active" is the last chat they opened.

The Users list and user pages fetch fresh activity every 30 seconds while they are open. The time labels ("12 min ago") also tick on their own between fetches. Every sort and activity filter uses a single-field order, so none of them needs a composite index.

Cost: one small Firestore write every 2 minutes per student with the app open. The portal adds about one read per visible row every 30 seconds.

### Fields and collections the portal adds

| Where | What |
| --- | --- |
| `users/{uid}.adminDisabled`, `users/{uid}.moderation` | Set when an account is disabled. |
| `listings/{id}.status = "removed"`, `listings/{id}.moderation` | A listing taken down by staff. Restorable. |
| `help_support/tickets/items/{id}.adminReply`, `repliedAt`, `repliedByEmail` | Staff replies. |
| `reports/{id}.status`, `adminNote`, `resolvedAt`, `resolvedByEmail` | Staff review of a report. The app creates reports; the rules let students create them but never read them. |
| `adminAuditLogs` (new) | Audit trail. Server-only. |
| `adminBroadcasts` (new) | Notification history. Server-only. Exam and class sends also store `segmentKey`. |
| `book_requests/{id}.status = "removed"`, `book_requests/{id}.moderation` | A book request taken down by staff. Restorable. The app and the Cloud Functions create and update everything else in `book_requests` (see the app repository's `docs/book_requests.md`). |
| `set_templates` (new) | Complete Sets book lists. The app reads active ones; the website shows them at `/book-sets`. Only the portal writes it. **Rule:** `match /set_templates/{id} { allow read: if true; allow write: if false; }` |
| `app_config/sets` (new) | Book season. **Rule:** `match /app_config/{docId} { allow read: if true; allow write: if false; }` (also covers `app_config/android`, which the app already reads). See the app repository's `docs/complete_sets.md`. |
| `exams` (new) | The exam calendar. The app reads active entries for its countdown and reminders, and the website shows them at `/exams`. Only the portal writes it. **Rule:** `match /exams/{examId} { allow read: if true; allow write: if false; }` (see the app repository's `docs/study_profile.md`). |

The portal itself needs no rule changes: it uses the Admin SDK, which bypasses rules. Report & Block in the app does need new rules (`reports`, `users/{uid}/blocked`, and block checks on chats and messages); see the app repository's `docs/report_and_block.md`. Keep `adminAuditLogs` and `adminBroadcasts` unmatched in the rules, so the app can never read or write them.

---

## 5. Firestore indexes for filtered views

The **Listings** page needs composite indexes, starting with the default Live tab (`status` + `createdAt`). The app itself avoids composite indexes (it filters in Dart), so the live project may not have any of them, even though the app repository's `firestore.indexes.json` lists `status` + `createdAt`. Without one, the page shows a message with a **one-click link** that creates it (it takes a few minutes to build). To create them all at once, add these to `firestore.indexes.json` in the app repository and deploy with `firebase deploy --only firestore:indexes`:

```json
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "status", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] },
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "category.main", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] },
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "isFeatured", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] },
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "status", "order": "ASCENDING" }, { "fieldPath": "category.main", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] },
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "status", "order": "ASCENDING" }, { "fieldPath": "isFeatured", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] },
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "category.main", "order": "ASCENDING" }, { "fieldPath": "isFeatured", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] },
{ "collectionGroup": "listings", "queryScope": "COLLECTION", "fields": [
  { "fieldPath": "status", "order": "ASCENDING" }, { "fieldPath": "category.main", "order": "ASCENDING" }, { "fieldPath": "isFeatured", "order": "ASCENDING" }, { "fieldPath": "createdAt", "order": "DESCENDING" } ] }
```

The first one (`status + createdAt`) is already in the app's index file, so deploying that file creates it. The Users "Disabled" filter, ticket status filters and the audit-log action filter are filtered in memory, so they need no index.

---

## 6. Things to know

- **Cost and scale.**
  - Dashboard and analytics use Firestore *count* queries, which are cheap, and are cached briefly.
  - "Send to everyone" writes one notification document per student and sends pushes in batches of 500. With many thousands of students it takes a while and counts as that many writes. The portal asks for confirmation first.
- **Sold listings disappear.** The app's cleanup function deletes listings 7 days after they are marked sold, so "sold" counts over long ranges are lower than the real total.
- **Users missing `createdAt`** do not appear in the default user list, which is sorted by sign-up date. Search still finds them.
- **Remote Config.** Publishing replaces the whole template with your edits applied. If someone published from the Firebase console after you opened the page, the portal refuses to overwrite it and asks you to reload.
- **Permissions.** The default `firebase-adminsdk` service account can do everything the portal needs. If publishing ads fails with a permission error, give that account the *Firebase Remote Config Admin* role in Google Cloud IAM.

### Suggested app follow-ups (not changed by the portal)

These are optional improvements in the Flutter app that would make some portal actions visible to students:

1. A listing removed by staff (`status: "removed"`) can still appear in the seller's **My Ads**. A "Removed by KitabMandi" label showing `moderation.reason` would explain it.
2. The app's ticket screen does not show `adminReply` yet. Students get the reply as a notification, but showing it on the ticket would help.
3. The app keeps `fcmToken` after logout, so a shared phone can receive the previous user's pushes. Clearing the token on logout fixes this.
4. A disabled account cannot sign in again. The app could show a clear "account suspended, contact support" message when sign-in fails with `user-disabled`.

---

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `/admin` says **"not configured on this server"** | `FIREBASE_ADMIN_*` are missing or still hold the placeholders. Run `node scripts/import-service-account.mjs <key.json>` and restart the server (redeploy in production). |
| Sign-in form says Firebase web config is missing | Fill in `NEXT_PUBLIC_FIREBASE_API_KEY` and `NEXT_PUBLIC_FIREBASE_APP_ID`, then restart. `NEXT_PUBLIC_` values are built into the page, so production needs a redeploy. |
| "This account is not authorised" | The account has no staff role. Run `scripts/set-admin-claim.mjs`, then sign in again. |
| "Please sign in again" right after signing in | Your computer's clock is off, or the sign-in is older than 5 minutes. Sign in again. |
| "Needs a Firestore composite index" | Click the link in the message, or add the indexes from section 5. |
| `DECODER routines::unsupported` / invalid PEM | The private key was mangled while pasting. Re-import it with the script. |
| Signed out of the app after using the portal | Expected: signing out of the portal (or a role change) revokes that account's sessions everywhere. Use a dedicated staff email. |

---

## 8. Exam calendar and "My Class / My Exam"

- **The app** lets students pick their class, course or exam, and up to 3 exams to follow (`users/{uid}.study`). Home then shows a countdown and books that fit them, and the app sends local reminders 30, 7 and 1 day before each exam. Details: `docs/study_profile.md` in the app repository.
- **Categories** come from the app's `assets/data/categories.json`. The portal and the website use a generated copy, `src/config/study-taxonomy.ts`. When the app's categories change, regenerate it:

  ```bash
  node scripts/generate-study-taxonomy.mjs ../KitabMandi/assets/data/categories.json
  ```

- **Dates** are calendar days (`"2027-01-22"`). Mark a date **tentative** until the exam body announces it. The app then labels it, words its reminders as expected dates, and skips the day-before and same-day reminders. When the official date comes out, edit the entry and switch tentative off.
- **Public page:** `/en/exams` and `/hi/exams`. Exams are grouped as board exams, entrance exams, government jobs & teaching, and college. Each card counts down in the visitor's browser, so the cached page never shows a stale number. The page is in the sitemap and linked from the footer. Without Firebase Admin credentials (local builds) it shows its "being updated" state instead of failing.
- **Indexes:** none needed. Every query filters on a single field.
