/**
 * Validation rules for the app's ads_* Remote Config parameters, shared by the admin portal's
 * Ads page (instant feedback) and its API (the real check before publishing).
 * Ranges keep the app inside AdMob's guidance; see the app's docs/admob.md.
 */

/** AdMob ad unit id: ca-app-pub-<16-digit publisher>/<10-digit unit>. */
export const AD_UNIT_ID_PATTERN = /^ca-app-pub-\d{16}\/\d{10}$/;

/** Inclusive [min, max] for every NUMBER parameter. */
export const ADS_NUMBER_RANGES: Readonly<Record<string, readonly [number, number]>> = {
  ads_interstitial_every_n_actions: [1, 20],
  ads_interstitial_min_interval_sec: [60, 3600],
  ads_interstitial_initial_delay_sec: [0, 900],
  ads_app_open_min_background_sec: [0, 3600],
  ads_app_open_min_interval_sec: [60, 86400],
  ads_rewarded_boost_hours: [1, 168],
  ads_rewarded_extra_listings_per_day: [0, 10],
};

/** Allowed values for STRING parameters that are really a choice. */
export const ADS_OPTIONS: Readonly<Record<string, readonly string[]>> = {
  ads_max_content_rating: ["G", "PG", "T", "MA"],
};

const DEVICE_ID = /^[A-Za-z0-9-]{8,64}$/;

/**
 * Returns an error message for a value, or null when it is fine. [valueType] is the parameter's
 * Remote Config type.
 */
export function validateAdsValue(key: string, valueType: "BOOLEAN" | "NUMBER" | "STRING", value: string): string | null {
  if (valueType === "BOOLEAN") {
    return value === "true" || value === "false" ? null : "Must be on or off.";
  }
  if (valueType === "NUMBER") {
    const n = Number(value);
    if (value.trim() === "" || !Number.isFinite(n) || !Number.isInteger(n)) return "Must be a whole number.";
    const range = ADS_NUMBER_RANGES[key];
    if (range && (n < range[0] || n > range[1])) return `Must be between ${range[0]} and ${range[1]}.`;
    return null;
  }
  if (/_id$/.test(key)) {
    const v = value.trim();
    return v === "" || AD_UNIT_ID_PATTERN.test(v) ? null : "Must look like ca-app-pub-1234567890123456/1234567890 (or be empty).";
  }
  const options = ADS_OPTIONS[key];
  if (options && !options.includes(value)) return `Must be one of ${options.join(", ")}.`;
  if (key === "ads_test_device_ids" && value.trim()) {
    const bad = value
      .split(",")
      .map((v) => v.trim())
      .filter((v) => v && !DEVICE_ID.test(v));
    if (bad.length > 0) return `Not a device id: ${bad[0]}`;
  }
  return null;
}
