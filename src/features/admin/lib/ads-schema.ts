import { ADS_NUMBER_RANGES } from "@/lib/ads-rules";

/**
 * How the Ads page presents each ads_* Remote Config parameter the app reads (keys mirror the
 * app's lib/core/ads/ads_config.dart). Parameters not listed here still appear, under "Other".
 */

export interface AdFormat {
  id: "banner" | "interstitial" | "app_open" | "rewarded";
  label: string;
  description: string;
  switchKey: string;
  androidKey: string;
  iosKey: string;
  /** The ad unit type to create in AdMob. */
  admobType: string;
}

export const AD_FORMATS: readonly AdFormat[] = [
  {
    id: "banner",
    label: "Banner",
    description: "Bottom banners on every main screen, and the labelled 300×250 ads in the Home feed and on listings. One unit serves them all.",
    switchKey: "ads_banner_enabled",
    androidKey: "ads_banner_android_id",
    iosKey: "ads_banner_ios_id",
    admobType: "Banner",
  },
  {
    id: "interstitial",
    label: "Interstitial",
    description: "Full-screen ad at natural breaks: leaving a listing, a chat, a search, My ads, Notifications…",
    switchKey: "ads_interstitial_enabled",
    androidKey: "ads_interstitial_android_id",
    iosKey: "ads_interstitial_ios_id",
    admobType: "Interstitial",
  },
  {
    id: "app_open",
    label: "App open",
    description: "Full-screen ad when a student comes back to the app, and once at launch for returning users.",
    switchKey: "ads_app_open_enabled",
    androidKey: "ads_app_open_android_id",
    iosKey: "ads_app_open_ios_id",
    admobType: "App open",
  },
  {
    id: "rewarded",
    label: "Rewarded",
    description: "Plays only when a student taps a reward: Boost to top (My ads) or post an extra listing (weekly limit).",
    switchKey: "ads_rewarded_enabled",
    androidKey: "ads_rewarded_android_id",
    iosKey: "ads_rewarded_ios_id",
    admobType: "Rewarded",
  },
];

export type AdsFieldKind = "switch" | "number" | "select" | "devices" | "text";

export interface AdsField {
  key: string;
  label: string;
  help: string;
  kind: AdsFieldKind;
  unit?: string;
  min?: number;
  max?: number;
  /** Shown as "Recommended: …". */
  recommended?: string;
  /** Show a caution when a number is below this (too aggressive for AdMob). */
  cautionBelow?: number;
  caution?: string;
  options?: ReadonlyArray<{ value: string; label: string }>;
}

function num(key: string, field: Omit<AdsField, "key" | "kind" | "min" | "max">): AdsField {
  const range = ADS_NUMBER_RANGES[key];
  return { key, kind: "number", min: range?.[0], max: range?.[1], ...field };
}

export interface AdsSection {
  id: string;
  title: string;
  description: string;
  /** The format switch that must be on for this section to matter. */
  dependsOn?: string;
  fields: AdsField[];
}

export const ADS_SECTIONS: readonly AdsSection[] = [
  {
    id: "placements",
    title: "Banner placements",
    description: "Where banners appear. Each placement can be switched off on its own.",
    dependsOn: "ads_banner_enabled",
    fields: [
      { key: "ads_banner_home_enabled", kind: "switch", label: "Home tab", help: "Bottom banner on the Home tab, above the navigation bar." },
      { key: "ads_banner_tabs_enabled", kind: "switch", label: "Chats, Saved and Profile tabs", help: "Bottom banner on the other tabs. The same ad stays while switching tabs." },
      { key: "ads_banner_browse_enabled", kind: "switch", label: "Browse and search", help: "Bottom banner on All listings / search results and Categories." },
      { key: "ads_banner_pages_enabled", kind: "switch", label: "Other pages", help: "Bottom banner on My ads, Notifications, Help & Support, Saved and Blocked users." },
      { key: "ads_banner_feed_enabled", kind: "switch", label: "Inside the Home feed (300×250)", help: "Labelled \"Advertisement\", between Popular and Latest listings. Usually the best-paying banner." },
      { key: "ads_banner_listing_enabled", kind: "switch", label: "Inside a listing (300×250)", help: "Labelled \"Advertisement\", under the description, away from the Chat / Call buttons." },
    ],
  },
  {
    id: "interstitial",
    title: "Interstitial frequency",
    description: "How often a full-screen ad may appear at a natural break. More often earns more per session but annoys students and can get the app flagged by AdMob.",
    dependsOn: "ads_interstitial_enabled",
    fields: [
      num("ads_interstitial_every_n_actions", {
        label: "Show at every Nth break",
        help: "A break is leaving a listing, a chat, a search, My ads, Notifications…",
        unit: "breaks",
        recommended: "3",
        cautionBelow: 2,
        caution: "Every single break is aggressive; AdMob may limit your ads.",
      }),
      num("ads_interstitial_min_interval_sec", {
        label: "Minimum gap between interstitials",
        help: "Never two full-screen ads closer than this.",
        unit: "seconds",
        recommended: "180",
        cautionBelow: 120,
        caution: "Under 2 minutes is aggressive for a browsing app.",
      }),
      num("ads_interstitial_initial_delay_sec", {
        label: "Quiet start",
        help: "No interstitial in the first seconds after the app opens.",
        unit: "seconds",
        recommended: "60",
      }),
    ],
  },
  {
    id: "app_open",
    title: "App-open ads",
    description: "Shown when a student returns to the app. They skip returns from the camera, gallery, dialer and share sheet, and never show before sign-in.",
    dependsOn: "ads_app_open_enabled",
    fields: [
      {
        key: "ads_app_open_cold_start_enabled",
        kind: "switch",
        label: "Also at launch",
        help: "One app-open ad right after the app starts, for returning users only (from their 3rd launch), within 10 seconds, never over a dialog.",
      },
      num("ads_app_open_min_background_sec", {
        label: "Only after being away for",
        help: "A quick switch to another app and back shows nothing.",
        unit: "seconds",
        recommended: "30",
      }),
      num("ads_app_open_min_interval_sec", {
        label: "Minimum gap between app-open ads",
        help: "",
        unit: "seconds",
        recommended: "300",
        cautionBelow: 180,
        caution: "Under 3 minutes shows the ad on almost every return.",
      }),
    ],
  },
  {
    id: "rewarded",
    title: "Rewarded ads",
    description: "Opt-in only: a student taps a button, confirms, and gets the reward after watching. The best-paying format.",
    dependsOn: "ads_rewarded_enabled",
    fields: [
      { key: "ads_rewarded_boost_enabled", kind: "switch", label: "Boost to top", help: "My ads › \"Boost to top\": the listing is shown first in every feed." },
      num("ads_rewarded_boost_hours", { label: "Boost lasts", help: "", unit: "hours", recommended: "24" }),
      { key: "ads_rewarded_extra_listing_enabled", kind: "switch", label: "Extra listing", help: "Weekly-limit dialog › \"Watch an ad to post now\": one more listing without waiting." },
      num("ads_rewarded_extra_listings_per_day", { label: "Extra listings per day", help: "How many a student can unlock each day. 0 hides the button.", unit: "per day", recommended: "2" }),
    ],
  },
  {
    id: "safety",
    title: "Safety and testing",
    description: "Who sees which ads, and test devices for checking real ad units without earning invalid clicks.",
    fields: [
      {
        key: "ads_max_content_rating",
        kind: "select",
        label: "Maximum ad content rating",
        help: "PG is recommended for students.",
        options: [
          { value: "G", label: "G — general audiences" },
          { value: "PG", label: "PG — parental guidance" },
          { value: "T", label: "T — teens" },
          { value: "MA", label: "MA — mature audiences" },
        ],
      },
      { key: "ads_tag_for_under_age_of_consent", kind: "switch", label: "Treat users as under the age of consent", help: "Turns off personalised ads for everyone. Lower earnings; only if your audience requires it." },
      {
        key: "ads_test_device_ids",
        kind: "devices",
        label: "Test devices",
        help: "One per line. These phones get test ads even in the released app. Find the id in the app's log (\"Use RequestConfiguration… setTestDeviceIds\").",
      },
    ],
  },
];

/** Keys the page lays out itself (formats, master switches, sections); everything else is "Other". */
export const LAID_OUT_KEYS: ReadonlySet<string> = new Set([
  "ads_enabled",
  "ads_test_mode",
  ...AD_FORMATS.flatMap((f) => [f.switchKey, f.androidKey, f.iosKey]),
  ...ADS_SECTIONS.flatMap((s) => s.fields.map((f) => f.key)),
]);
