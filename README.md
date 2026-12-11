# KitabMandi website

The marketing site for **KitabMandi**, the student marketplace app for buying and selling second-hand books, notes and study gear nearby.

It is built with Next.js 16 (App Router), React 19, TypeScript in strict mode and Tailwind CSS 4. The whole site is available in **English and Hindi** (`/en/…` and `/hi/…`) and in **light and dark** themes. Every public page is prerendered as static HTML. It also contains the **admin portal** at `/admin`, which manages the app's data in the shared `kitab-mandi` Firebase project (see [Admin portal](#admin-portal)).

## Quick start

You need Node.js 20.9 or later.

```bash
cd website
npm ci                       # install exact versions from package-lock.json
cp .env.example .env.local   # then set NEXT_PUBLIC_SITE_URL (and the admin values, see below)
npm run dev                  # http://localhost:3000 (opens /en or /hi)
```

> **Updating from an earlier copy?** Tailwind now runs through its PostCSS plugin (`postcss.config.mjs`). Stop the dev server, run `npm install`, then start it again. If styles still look stale, delete the `.next` folder once.

## Scripts

| Command             | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `npm run dev`       | Development server with Turbopack and hot reload                |
| `npm run build`     | Production build; every page is prerendered in both languages   |
| `npm run start`     | Serves the production build (`-p 8080` to change the port)      |
| `npm run lint`      | ESLint (Next.js core-web-vitals and TypeScript rules)           |
| `npm run typecheck` | Generates route types, then runs `tsc --noEmit`                 |
| `npm run check`     | Runs lint and typecheck                                         |

## Configuration

| Where                       | What                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`      | The public origin, e.g. `https://kitabmandi.in`. Used for canonical URLs, the sitemap, robots.txt, social previews and structured data. On Vercel it falls back to the production domain. |
| `src/config/site.ts`        | Brand name, Google Play link, publisher, support email, WhatsApp number, minimum Android version, legal "last updated" date, theme colours. Shared by both languages. |
| `src/i18n/dictionaries/`    | Every word on the site, one file per language (see [Languages](#languages-english-and-hindi)). |
| `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_ADMIN_*`, `ADMIN_SESSION_DAYS` | Admin portal only (see [Admin portal](#admin-portal)). The public site builds and runs without them. |

`src/config/site.ts` is the single source of truth for facts. For example, changing the support email there updates the footer, the FAQ, the legal pages and the structured data in both languages.

**WhatsApp.** `support.whatsapp` drives every chat entry point:

- the WhatsApp button in the header (tablet and desktop),
- **Chat on WhatsApp** in the mobile menu,
- the floating chat button in the bottom-right corner of every page,
- the closing call to action, the FAQ intro and the footer.

They all open `wa.me` with a greeting pre-filled in the page's language (`whatsapp.message` in each dictionary). Set `support.whatsapp` to `null` to remove all of them.

## Languages (English and Hindi)

- **URLs.** Every page exists twice: `/en`, `/en/privacy`, `/en/terms` and `/hi`, `/hi/privacy`, `/hi/terms`. Both are prerendered and linked to each other with `hreflang` tags and in the sitemap.
- **Switching.** The round button in the app bar (**हि** on English pages, **EN** on Hindi pages) opens the same page in the other language and keeps the section you were reading (for example `#faq`). The footer lists both languages too. The choice is saved for a year in the `km-lang` cookie.
- **Unprefixed URLs** such as `/` or `/privacy` are redirected by `src/proxy.ts` to the visitor's language: the one they last picked, otherwise their browser's language (Hindi browsers get Hindi), otherwise English. `/` is the `x-default` for search engines.
- **Hindi typography.** Hindi pages use Poppins Devanagari, the app's Hindi font, for headings and text (preloaded only on Hindi pages), with taller lines and no letter-spacing, which would break the joined Devanagari letters. The brand name stays "KitabMandi" in Latin letters, as in the app.
- **404.** A URL that matches no page shows one page in both languages, with links to both home pages (`src/app/global-not-found.tsx`).

### Editing or adding text

All copy lives in `src/i18n/dictionaries/`:

| File            | What                                                                 |
| --------------- | -------------------------------------------------------------------- |
| `en.ts`         | English: page titles, every section, FAQ, footer, phone mockup, 404 |
| `hi.ts`         | The same keys in Hindi                                               |
| `legal-en.ts`   | Privacy policy and terms of use (English, the version that prevails) |
| `legal-hi.ts`   | Their Hindi translation                                              |

The shape is defined in `src/i18n/types.ts`, so `npm run typecheck` fails if a key is missing from either language. A few conventions:

- Highlighted phrases in headings are written as `["Buy books ", { mark: "near you" }]`.
- `{name}` placeholders are filled in by the components: for example `{email}` and `{whatsapp}` become links, `{version}` becomes the minimum Android version.
- When you change something in `en.ts`, change the same key in `hi.ts`.

To add a third language, add its code to `locales` and `localeSettings` in `src/i18n/config.ts`, add a dictionary, register it in `src/i18n/server.ts`, and add the code to the `matcher` in `src/proxy.ts`.

## Project structure

```
src/
├── app/
│   ├── [lang]/               Everything under /en and /hi
│   │   ├── layout.tsx        Root layout: <html lang>, fonts, metadata, header, footer, skip link, JSON-LD
│   │   ├── page.tsx          Landing page (composes the sections)
│   │   ├── privacy/ · terms/ Legal pages
│   │   └── opengraph-image.tsx · twitter-image.tsx   Social share image
│   ├── global-not-found.tsx  404 page for unknown URLs, in both languages
│   ├── icons.svg/route.ts    Icon sprite, prerendered at build time
│   ├── sitemap.ts · robots.ts · manifest.ts
│   └── globals.css           Design tokens, Tailwind theme, Hindi typography, brand motifs, motion
├── app/admin/                Admin portal pages (login + portal), with their own root layout
├── app/api/admin/            Admin API routes (session, users, listings, chats, tickets, FAQs, notifications, settings, audit log)
├── features/admin/           Admin portal UI: shell, views, UI kit, hooks
├── server/admin/             Server-only admin logic: auth/session, roles, Firestore data access, FCM, audit log
├── lib/firebase/             Firebase Admin SDK (server) and client SDK (admin sign-in only)
├── proxy.ts                  Sends "/" and other unprefixed URLs to /en or /hi; guards /admin and /api/admin
├── i18n/
│   ├── config.ts             Languages, cookie name and URL helpers (safe in client components)
│   ├── server.ts             getLocale() / getDictionary() for Server Components
│   ├── types.ts              The dictionary shape
│   └── dictionaries/         en.ts, hi.ts, legal-en.ts, legal-hi.ts
├── components/
│   ├── layout/               Site header, mobile menu (client), footer
│   ├── sections/             One file per landing-page section
│   ├── mockup/               Phone frame and a coded copy of the app's Home screen
│   ├── legal/                Shared legal page layout
│   ├── brand/                Logo and wordmark
│   └── ui/                   Buttons, section heading, icons, Play badge, QR code, theme toggle, language switcher, WhatsApp buttons, reveal-on-scroll, JSON-LD
├── config/                   site.ts (brand, links, contacts), navigation.ts, categories.ts
├── lib/                      Theme, metadata, structured data, OG image, site URL, formatting and template helpers
├── styles/fonts.ts           Self-hosted Latin fonts (next/font/local) and the Devanagari font files
└── assets/                   Brand images, font files (with licences), OG image assets
public/icons/                 Web manifest icons
public/fonts/                 Poppins Devanagari (Hindi pages)
```

## Editing content

- **Words** (both languages): `src/i18n/dictionaries/`, see [Editing or adding text](#editing-or-adding-text). The FAQ structured data is built from the same lists.
- **Privacy policy and terms**: `legal-en.ts` and `legal-hi.ts`. Change `legal.lastUpdated` in `src/config/site.ts` whenever you edit them. Tokens such as `{email}` become links.
- **Navigation** (order and targets): `src/config/navigation.ts`. Category order and icons: `src/config/categories.ts`.
- **Phone mockup sample listings** (prices, distances, covers): `src/components/mockup/home-screen.tsx`; their titles are in the dictionaries.
- **Icons** (Material Icons, Round style, plus the WhatsApp glyph from Simple Icons): `src/components/ui/icon-paths.ts`. Use them as `<Icon name="…" />`. The `/icons.svg` sprite and its cache-busting version update automatically.
- **Google Play QR code**: `src/components/ui/play-store-qr.tsx`. The command to regenerate it is in the file header.

## Design system

- **Colours.** The app's green `#1B5E20` and saffron `#FF7A00` sit on warm "paper" in light mode and a deep green-black in dark mode. Semantic tokens live in `globals.css`, with Tailwind classes such as `bg-surface`, `text-muted` and `bg-primary-soft`.
- **Light and dark theme** (`src/lib/theme.ts`).
  - The app-bar toggle switches the whole site and saves the visitor's choice in `localStorage` (`km-theme`), shared by both languages. Until they choose, the site follows the system setting, including live changes.
  - A tiny inline script in the root layout sets `<html data-theme>` before the first paint, so there's no flash of the wrong theme. Tailwind's `dark:` variant and the colour tokens in `globals.css` follow that attribute.
  - Switching cross-fades with the View Transitions API where the browser supports it, and is instant otherwise or with reduced motion.
  - Without JavaScript, the site shows the light theme.
- **Typography.**
  - English headings use **Fraunces**, a serif that echoes the wordmark. It is variable weight with the optical size fixed at 72. The wordmark always uses it.
  - Text and the phone mockup use **Poppins**, the app's own font. Hindi pages use **Poppins Devanagari** throughout.
  - All are subset and self-hosted. A 1 KB face covers the ₹ sign. The few Hindi words on English pages use the device's Devanagari font, so English pages never download the Hindi font.
- **Motifs**: `marker` (highlighter stroke), `bg-dots` (notebook dot grid) and `awning` (the stall awning from the logo).
- **Motion** is CSS-only. Reveal-on-scroll uses a single IntersectionObserver. Everything respects `prefers-reduced-motion`, and content stays visible without JavaScript.

## SEO

- Metadata API with canonical URLs, `hreflang` alternates (`en`, `hi`, `x-default`), `og:locale`, Open Graph and X/Twitter tags, all in the page's language (`src/lib/metadata.ts`).
- Share image generated at build time by `next/og`.
- `sitemap.xml` lists every page in both languages with their alternates; `robots.txt`; a web manifest that points Android to the Play Store app.
- JSON-LD for Organization, WebSite, MobileApplication and FAQPage, in the page's language. There are no ratings or reviews, because none are claimed.
- One `h1` per page, landmark regions and descriptive link text.

## Performance

- Every page is prerendered. Only four small client components ship JavaScript: the mobile menu, the theme toggle, the language switcher and the reveal observer. Translations stay on the server.
- Fonts are subset, self-hosted and preloaded (the Devanagari font only on Hindi pages), with metric-matched fallbacks, so the layout doesn't shift (CLS 0 in both languages).
- Icons come from one cached SVG sprite instead of inline paths, which keeps the home page at about 40 KB gzipped.
- Images go through `next/image` (AVIF/WebP). The phone mockup is HTML/CSS, not a screenshot.
- Lighthouse on a local production build: desktop scored 99–100 in all four categories in both languages. On mobile (simulated slow 4G), Performance was about 87–94 and Accessibility, Best Practices and SEO scored 100.

## Security

`next.config.ts` sends strict headers on every response (and long-lived caching for `/fonts`):

- Content-Security-Policy, Strict-Transport-Security, X-Frame-Options and frame-ancestors (no embedding).
- nosniff, Referrer-Policy, Permissions-Policy and Cross-Origin-Opener-Policy.
- `X-Powered-By` is disabled.

The CSP is static, with no nonces, so pages stay static and cacheable on a CDN. If you add analytics or any third-party script, add its origin to the CSP first. The public pages use no secrets. The admin portal's `FIREBASE_ADMIN_*` service-account variables are server-only secrets: keep them in `.env.local` or the host's environment settings, never in git and never with a `NEXT_PUBLIC_` prefix.

## Admin portal

`/admin` is a staff-only portal for running KitabMandi from the browser:

- dashboard and analytics
- users (disable, enable, delete)
- listings (feature, edit, remove, restore)
- chats
- support tickets (reply)
- Help Centre FAQs
- push notifications
- the app-update prompt and AdMob ads
- an audit log

It uses the same Firebase project as the app.

Only accounts with a staff role can sign in:

- The role is a Firebase custom claim, set with `node scripts/set-admin-claim.mjs --email <staff email>`.
- Every page and API call re-checks the session and the role on the server.

Setup, roles, what each action changes in Firestore, and troubleshooting are in **[docs/ADMIN_PORTAL.md](docs/ADMIN_PORTAL.md)**.

## Deployment

- **Vercel**: import the repository (leave **Root Directory** at the repository root; this folder is the whole repo), then add `NEXT_PUBLIC_SITE_URL` (and, for the admin portal, the variables listed in `.env.example`).
- **Any Node host**: run `npm ci && npm run build && npm run start` behind HTTPS.
- The site uses the Next.js image optimiser, so it needs a Node runtime, not a static export.

## Before going live

1. Set `NEXT_PUBLIC_SITE_URL` to the real domain.
2. Have the owner or a lawyer review `src/i18n/dictionaries/legal-en.ts` (adapted from the app's in-app terms) and a fluent reader check the Hindi copy (`hi.ts`, `legal-hi.ts`).
3. Confirm the support email and WhatsApp number in `src/config/site.ts`.
4. In Play Console, add `/en/privacy` as the privacy policy URL and `/en/privacy#delete-account` as the account-deletion URL.
5. Submit `sitemap.xml` in Google Search Console.
6. Optional: for strict brand-guideline compliance, replace the drawn badge in `play-store-badge.tsx` with Google's official "Get it on Google Play" artwork.

## Credits and licences

- Fonts: Fraunces, Poppins and Poppins Devanagari, under the SIL Open Font License 1.1. Subset and instanced copies are used; the licences are in `src/assets/fonts/`.
- Icons: Google Material Icons, Apache License 2.0. The WhatsApp glyph is from Simple Icons, CC0 1.0.
- Logo and app icon: from the KitabMandi app.
- Google Play and the Google Play logo are trademarks of Google LLC. WhatsApp is a trademark of WhatsApp LLC.
