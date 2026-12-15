import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { RemoteConfigParameter, RemoteConfigTemplate } from "firebase-admin/remote-config";

import { validateAdsValue } from "@/lib/ads-rules";
import { adminRemoteConfig } from "@/lib/firebase/admin";
import type { AdsConfigInfo, AdsParameter, AppUpdateConfig } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { ADS_PARAMETER_CATALOG } from "./ads-catalog";
import { col } from "../firestore";
import { ApiError } from "../http";

/* ── App update (app_config/android, read by the app's UpdateService) ─────── */

const DEFAULT_PLAY_URL = "https://play.google.com/store/apps/details?id=com.appvora.kitabmandi";

export async function getAppUpdateConfig(): Promise<AppUpdateConfig> {
  const snap = await col("appConfig").doc("android").get();
  const d = snap.data() ?? {};
  return {
    exists: snap.exists,
    latestVersion: typeof d.latest_version === "string" ? d.latest_version : "",
    minimumVersion: typeof d.minimum_version === "string" ? d.minimum_version : "",
    isMandatory: d.is_mandatory === true,
    updateMessage: typeof d.update_message === "string" ? d.update_message : "",
    playStoreUrl: typeof d.play_store_url === "string" ? d.play_store_url : DEFAULT_PLAY_URL,
  };
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function updateAppUpdateConfig(
  ctx: AuditContext,
  input: Omit<AppUpdateConfig, "exists">,
): Promise<AppUpdateConfig> {
  if (input.minimumVersion && compareVersions(input.minimumVersion, input.latestVersion) > 0) {
    throw new ApiError("VALIDATION_ERROR", "The minimum version cannot be newer than the latest version.");
  }
  const before = await getAppUpdateConfig();
  await col("appConfig")
    .doc("android")
    .set(
      {
        latest_version: input.latestVersion,
        minimum_version: input.minimumVersion,
        is_mandatory: input.isMandatory,
        update_message: input.updateMessage,
        play_store_url: input.playStoreUrl || DEFAULT_PLAY_URL,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: ctx.session.email ?? ctx.session.uid,
      },
      { merge: true },
    );
  await writeAuditLog(ctx, {
    action: "APP_CONFIG_UPDATED",
    targetType: "app_config",
    targetId: "android",
    metadata: { before, after: input },
  });
  return getAppUpdateConfig();
}

/* ── Ads (Firebase Remote Config, ads_* parameters — see the app's docs/admob.md) ── */

function allParameters(template: RemoteConfigTemplate): Record<string, RemoteConfigParameter> {
  const out: Record<string, RemoteConfigParameter> = { ...template.parameters };
  for (const group of Object.values(template.parameterGroups ?? {})) {
    Object.assign(out, group.parameters);
  }
  return out;
}

function toAdsParameter(key: string, param: RemoteConfigParameter): AdsParameter {
  const def = param.defaultValue;
  const value = def && "value" in def ? def.value : "";
  return {
    key,
    description: param.description ?? "",
    valueType: param.valueType === "BOOLEAN" || param.valueType === "NUMBER" ? param.valueType : "STRING",
    value,
    conditional:
      Object.keys(param.conditionalValues ?? {}).length > 0 || Boolean(def && "useInAppDefault" in def),
  };
}

function remoteConfigError(error: unknown): never {
  if (error instanceof ApiError) throw error;
  const message = error instanceof Error ? error.message : String(error);
  if (/permission|403/i.test(message)) {
    throw new ApiError(
      "NOT_CONFIGURED",
      "The service account cannot read Remote Config. Use the key from Firebase → Service accounts (Firebase Admin SDK role).",
    );
  }
  throw error;
}

export async function getAdsConfig(): Promise<AdsConfigInfo> {
  try {
    const template = await adminRemoteConfig().getTemplate();
    const all = allParameters(template);
    const parameters = Object.entries(all)
      .filter(([key]) => key.startsWith("ads_"))
      .map(([key, param]) => toAdsParameter(key, param))
      .sort((a, b) => a.key.localeCompare(b.key));
    const missing = ADS_PARAMETER_CATALOG.filter((entry) => !(entry.key in all)).map((entry) => ({
      key: entry.key,
      description: entry.description,
    }));
    return {
      etag: template.etag,
      versionNumber: template.version?.versionNumber ?? null,
      updateTime: template.version?.updateTime ? new Date(template.version.updateTime).toISOString() : null,
      updatedBy: template.version?.updateUser?.email ?? null,
      parameters,
      missing,
    };
  } catch (error) {
    remoteConfigError(error);
  }
}

function validateValue(param: AdsParameter, value: string): void {
  const problem = validateAdsValue(param.key, param.valueType, value);
  if (problem) throw new ApiError("VALIDATION_ERROR", `${param.key}: ${problem}`);
}

/**
 * Publishes new default values for existing ads_* parameters. Only plain default values are
 * changed; conditions, other parameters and groups are kept. The etag makes a concurrent
 * change in the Firebase console fail with 409 instead of being overwritten.
 */
export async function updateAdsConfig(
  ctx: AuditContext,
  input: { etag: string; values: Record<string, string> },
): Promise<AdsConfigInfo> {
  try {
    const rc = adminRemoteConfig();
    const template = await rc.getTemplate();
    if (template.etag !== input.etag) {
      throw new ApiError("CONFLICT", "Remote Config changed since you opened this page. Reload and try again.");
    }
    const params = allParameters(template);
    const changes: Record<string, { from: string; to: string }> = {};
    for (const [key, value] of Object.entries(input.values)) {
      const param = params[key];
      if (!param) throw new ApiError("VALIDATION_ERROR", `Unknown parameter ${key}.`);
      const current = toAdsParameter(key, param);
      if (current.conditional) {
        throw new ApiError("VALIDATION_ERROR", `${key} has conditions in the Firebase console; change it there.`);
      }
      // Unit ids are pasted from AdMob, often with stray spaces.
      const next = /_id$/.test(key) ? value.trim() : value;
      validateValue(current, next);
      if (current.value === next) continue;
      // Same object as in the template (top level or a group), so publishing picks it up.
      param.defaultValue = { value: next };
      changes[key] = { from: current.value, to: next };
    }
    if (Object.keys(changes).length === 0) return getAdsConfig();
    await rc.publishTemplate(template);
    await writeAuditLog(ctx, {
      action: "ADS_CONFIG_UPDATED",
      targetType: "remote_config",
      targetId: "ads",
      metadata: { changes },
    });
    return getAdsConfig();
  } catch (error) {
    remoteConfigError(error);
  }
}

/**
 * Adds the ads_* parameters the current app reads but Remote Config doesn't have yet (new
 * placements, rewarded ads…), with the app's defaults. Existing parameters, their values and
 * every other parameter are left exactly as they are. Etag-checked like updateAdsConfig.
 */
export async function addMissingAdsParameters(ctx: AuditContext, input: { etag: string }): Promise<AdsConfigInfo> {
  try {
    const rc = adminRemoteConfig();
    const template = await rc.getTemplate();
    if (template.etag !== input.etag) {
      throw new ApiError("CONFLICT", "Remote Config changed since you opened this page. Reload and try again.");
    }
    const existing = allParameters(template);
    const added: string[] = [];
    for (const entry of ADS_PARAMETER_CATALOG) {
      if (entry.key in existing) continue;
      template.parameters[entry.key] = {
        defaultValue: { value: entry.defaultValue },
        description: entry.description,
        valueType: entry.valueType,
      };
      added.push(entry.key);
    }
    if (added.length === 0) return getAdsConfig();
    await rc.publishTemplate(template);
    await writeAuditLog(ctx, {
      action: "ADS_CONFIG_UPDATED",
      targetType: "remote_config",
      targetId: "ads",
      metadata: { added },
    });
    return getAdsConfig();
  } catch (error) {
    remoteConfigError(error);
  }
}
