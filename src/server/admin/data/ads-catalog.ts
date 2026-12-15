import "server-only";

/**
 * Every ads_* Remote Config parameter the KitabMandi app reads, with its default and description.
 * Mirrors the app's remoteconfig.template.json and lib/core/ads/ads_config.dart (AdsKeys). The
 * Ads page uses it to add parameters that a newer app version introduced, so admins never
 * have to redeploy the template (which would reset unit ids already set).
 */
export interface AdsCatalogEntry {
  key: string;
  valueType: "BOOLEAN" | "NUMBER" | "STRING";
  defaultValue: string;
  description: string;
}

export const ADS_PARAMETER_CATALOG: readonly AdsCatalogEntry[] = [
  { key: "ads_enabled", valueType: "BOOLEAN", defaultValue: "false", description: "MASTER SWITCH. false = no ads anywhere, instantly. Turn on only after the unit ids below are filled in." },
  { key: "ads_test_mode", valueType: "BOOLEAN", defaultValue: "false", description: "true = every format uses Google's demo ad units (safe for testing on any device; earns nothing). Debug builds always use demo units regardless." },
  { key: "ads_test_device_ids", valueType: "STRING", defaultValue: "", description: "Comma-separated AdMob test device ids (printed in logcat/Xcode as 'Use RequestConfiguration.Builder().setTestDeviceIds'). These devices get test ads even in release builds." },
  { key: "ads_max_content_rating", valueType: "STRING", defaultValue: "PG", description: "Maximum ad content rating: G, PG, T or MA. PG is recommended for a student audience." },
  { key: "ads_tag_for_under_age_of_consent", valueType: "BOOLEAN", defaultValue: "false", description: "true = requests are tagged for users under the age of consent (restricts personalised ads)." },
  { key: "ads_banner_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Banner ads on/off (every placement)." },
  { key: "ads_banner_home_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Bottom banner on the Home tab." },
  { key: "ads_banner_tabs_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Bottom banner on the Chats, Saved and Profile tabs (the same ad stays while switching tabs)." },
  { key: "ads_banner_browse_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Bottom banner on All listings / search results and Categories." },
  { key: "ads_banner_pages_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Bottom banner on My ads, Notifications, Help & Support, Saved (opened from Profile) and Blocked users." },
  { key: "ads_banner_feed_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Labelled 300x250 banner inside the Home feed, between Popular and Latest listings." },
  { key: "ads_banner_listing_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Labelled 300x250 banner inside a listing, under its description (well away from the Chat / Call buttons)." },
  { key: "ads_banner_android_id", valueType: "STRING", defaultValue: "", description: "Android banner ad unit id, e.g. ca-app-pub-1234567890123456/1234567890. Empty = banners off on Android." },
  { key: "ads_banner_ios_id", valueType: "STRING", defaultValue: "", description: "iOS banner ad unit id. Empty = banners off on iOS." },
  { key: "ads_interstitial_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Full-screen interstitials on/off. Shown when a user closes a listing, subject to the caps below." },
  { key: "ads_interstitial_android_id", valueType: "STRING", defaultValue: "", description: "Android interstitial ad unit id. Empty = interstitials off on Android." },
  { key: "ads_interstitial_ios_id", valueType: "STRING", defaultValue: "", description: "iOS interstitial ad unit id. Empty = interstitials off on iOS." },
  { key: "ads_interstitial_every_n_actions", valueType: "NUMBER", defaultValue: "3", description: "Show an interstitial at most every N listing closes (3 = every third listing a user closes)." },
  { key: "ads_interstitial_min_interval_sec", valueType: "NUMBER", defaultValue: "180", description: "Minimum seconds between two interstitials." },
  { key: "ads_interstitial_initial_delay_sec", valueType: "NUMBER", defaultValue: "60", description: "No interstitial during the first N seconds after the app starts." },
  { key: "ads_app_open_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "App-open ad when the user returns to the app from the background. Off by default; enable deliberately." },
  { key: "ads_app_open_cold_start_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Also show one app-open ad right after the app is launched, for returning users only (from their 3rd launch), within 10 seconds of launch and never over a dialog." },
  { key: "ads_app_open_android_id", valueType: "STRING", defaultValue: "", description: "Android app-open ad unit id. Empty = off on Android." },
  { key: "ads_app_open_ios_id", valueType: "STRING", defaultValue: "", description: "iOS app-open ad unit id. Empty = off on iOS." },
  { key: "ads_app_open_min_background_sec", valueType: "NUMBER", defaultValue: "30", description: "Only show an app-open ad if the app was in the background for at least N seconds." },
  { key: "ads_app_open_min_interval_sec", valueType: "NUMBER", defaultValue: "300", description: "Minimum seconds between two app-open ads." },
  { key: "ads_rewarded_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Rewarded ads: only ever played when a student taps a reward button (boost a listing, post an extra listing)." },
  { key: "ads_rewarded_android_id", valueType: "STRING", defaultValue: "", description: "Rewarded ad unit id for Android (AdMob > Apps > Ad units > Rewarded)." },
  { key: "ads_rewarded_ios_id", valueType: "STRING", defaultValue: "", description: "Rewarded ad unit id for iOS." },
  { key: "ads_rewarded_boost_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "My ads > \"Boost to top\": watch an ad and the listing is shown first in every feed." },
  { key: "ads_rewarded_boost_hours", valueType: "NUMBER", defaultValue: "24", description: "How many hours a rewarded boost lasts." },
  { key: "ads_rewarded_extra_listing_enabled", valueType: "BOOLEAN", defaultValue: "true", description: "Weekly listing limit dialog > \"Watch an ad to post now\": one more listing without waiting." },
  { key: "ads_rewarded_extra_listings_per_day", valueType: "NUMBER", defaultValue: "2", description: "How many extra listings a student can unlock with rewarded ads per day." },
];
