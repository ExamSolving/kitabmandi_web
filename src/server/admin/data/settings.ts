import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { RemoteConfigParameter, RemoteConfigTemplate } from "firebase-admin/remote-config";

import { adminRemoteConfig } from "@/lib/firebase/admin";
import type { AdsConfigInfo, AdsParameter, AppUpdateConfig } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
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
    const parameters = Object.entries(allParameters(template))
      .filter(([key]) => key.startsWith("ads_"))
      .map(([key, param]) => toAdsParameter(key, param))
      .sort((a, b) => a.key.localeCompare(b.key));
    return {
      etag: template.etag,
      versionNumber: template.version?.versionNumber ?? null,
      updateTime: template.version?.updateTime ? new Date(template.version.updateTime).toISOString() : null,
      updatedBy: template.version?.updateUser?.email ?? null,
      parameters,
    };
  } catch (error) {
    remoteConfigError(error);
  }
}

function validateValue(param: AdsParameter, value: string): void {
  if (param.valueType === "BOOLEAN" && value !== "true" && value !== "false") {
    throw new ApiError("VALIDATION_ERROR", `${param.key} must be true or false.`);
  }
  if (param.valueType === "NUMBER" && (value.trim() === "" || !Number.isFinite(Number(value)))) {
    throw new ApiError("VALIDATION_ERROR", `${param.key} must be a number.`);
  }
  if (/_id$/.test(param.key) && value && !/^ca-app-pub-\d{16}\/\d{10}$/.test(value)) {
    throw new ApiError("VALIDATION_ERROR", `${param.key} must look like ca-app-pub-1234567890123456/1234567890, or be empty.`);
  }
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
      validateValue(current, value);
      if (current.value === value) continue;
      // Same object as in the template (top level or a group), so publishing picks it up.
      param.defaultValue = { value };
      changes[key] = { from: current.value, to: value };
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
