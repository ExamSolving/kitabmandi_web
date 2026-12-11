"use client";

import { CloudUpload, Megaphone, RefreshCw, Smartphone } from "lucide-react";
import { useId, useState } from "react";

import type { AdsConfigInfo, AdsParameter, AppUpdateConfig } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { formatDateTime } from "../lib/format";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/modal";
import { ErrorState, FieldRow, InlineSpinner, PageHeader, Panel, Skeleton, Switch, TextArea, TextInput } from "../ui/primitives";
import { useToast } from "../ui/toast";

export function SettingsView() {
  return (
    <>
      <PageHeader
        eyebrow="App"
        title="App & ads"
        description="Controls the Android app reads live: the update prompt (Firestore app_config/android) and AdMob ads (Firebase Remote Config)."
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <AppUpdatePanel />
        <AdsPanel />
      </div>
    </>
  );
}

/* ── App update ─────────────────────────────────────────────────────────── */

function AppUpdatePanel() {
  const { data, error, isLoading, refetch } = useAdminQuery<AppUpdateConfig>("/api/admin/settings/app-update");
  if (isLoading && !data) return <Skeleton className="h-[460px]" />;
  if (error && !data) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!data) return null;
  return <AppUpdateForm key={JSON.stringify(data)} initial={data} onSaved={refetch} />;
}

function AppUpdateForm({ initial, onSaved }: { initial: AppUpdateConfig; onSaved: () => void }) {
  const { toast } = useToast();
  const canWrite = useCan("settings:write");
  const ids = { latest: useId(), minimum: useId(), message: useId(), url: useId() };
  const [form, setForm] = useState(initial);
  const save = useAdminMutation((body: Omit<AppUpdateConfig, "exists">) =>
    adminFetch<AppUpdateConfig>("/api/admin/settings/app-update", { method: "PUT", body }),
  );
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const submit = async () => {
    try {
      await save.mutate({
        latestVersion: form.latestVersion.trim(),
        minimumVersion: form.minimumVersion.trim(),
        isMandatory: form.isMandatory,
        updateMessage: form.updateMessage.trim(),
        playStoreUrl: form.playStoreUrl.trim(),
      });
      toast({ title: "Update settings saved", description: "Apps pick them up the next time the dashboard opens.", tone: "success" });
      onSaved();
    } catch (err) {
      toast({ title: "Not saved", description: (err as Error).message, tone: "error" });
    }
  };

  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          <Smartphone aria-hidden="true" className="size-4 text-primary" /> App update prompt
        </span>
      }
      description="Students on an older version see an update dialog. Below the minimum version it cannot be dismissed."
      actions={!initial.exists ? <Badge tone="warning">Not set up yet</Badge> : null}
    >
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldRow label="Latest version" htmlFor={ids.latest} hint="The version on Google Play, e.g. 1.0.6">
            <TextInput id={ids.latest} value={form.latestVersion} disabled={!canWrite} onChange={(e) => setForm({ ...form, latestVersion: e.target.value })} />
          </FieldRow>
          <FieldRow label="Minimum version" htmlFor={ids.minimum} hint="Older apps must update. Leave empty for none.">
            <TextInput id={ids.minimum} value={form.minimumVersion} disabled={!canWrite} onChange={(e) => setForm({ ...form, minimumVersion: e.target.value })} />
          </FieldRow>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 text-sm text-foreground">
          <span>
            <span className="block font-medium">Always require the update</span>
            <span className="block text-xs text-subtle">Even above the minimum version, the dialog cannot be dismissed.</span>
          </span>
          <Switch checked={form.isMandatory} disabled={!canWrite} onChange={(v) => setForm({ ...form, isMandatory: v })} label="Always require the update" />
        </label>
        <FieldRow label="Message" htmlFor={ids.message}>
          <TextArea id={ids.message} value={form.updateMessage} rows={3} maxLength={500} disabled={!canWrite} onChange={(e) => setForm({ ...form, updateMessage: e.target.value })} placeholder="We've added new features and improvements…" />
        </FieldRow>
        <FieldRow label="Google Play link" htmlFor={ids.url}>
          <TextInput id={ids.url} value={form.playStoreUrl} disabled={!canWrite} onChange={(e) => setForm({ ...form, playStoreUrl: e.target.value })} />
        </FieldRow>
        {canWrite ? (
          <div className="flex justify-end">
            <Button onClick={submit} disabled={!dirty || save.isPending || !form.latestVersion.trim()}>
              {save.isPending ? <InlineSpinner /> : null}
              Save
            </Button>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}

/* ── Ads (Remote Config) ────────────────────────────────────────────────── */

const GROUPS: Array<{ title: string; test: (key: string) => boolean }> = [
  { title: "Master switches", test: (k) => ["ads_enabled", "ads_test_mode", "ads_test_device_ids", "ads_max_content_rating", "ads_tag_for_under_age_of_consent"].includes(k) },
  { title: "Banners", test: (k) => k.startsWith("ads_banner_") },
  { title: "Interstitials", test: (k) => k.startsWith("ads_interstitial_") },
  { title: "App-open ads", test: (k) => k.startsWith("ads_app_open_") },
];

function label(key: string): string {
  const text = key.replace(/^ads_/, "").replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function AdsPanel() {
  const { data, error, isLoading, refetch } = useAdminQuery<AdsConfigInfo>("/api/admin/settings/ads");
  if (isLoading && !data) return <Skeleton className="h-[640px]" />;
  if (error && !data) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!data) return null;
  return <AdsForm key={data.etag} initial={data} onReload={refetch} />;
}

function AdsForm({ initial, onReload }: { initial: AdsConfigInfo; onReload: () => void }) {
  const { toast } = useToast();
  const canWrite = useCan("settings:write");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(initial.parameters.map((p) => [p.key, p.value])));
  const [confirm, setConfirm] = useState(false);
  const changed = initial.parameters.filter((p) => values[p.key] !== p.value);
  const save = useAdminMutation((body: { etag: string; values: Record<string, string> }) =>
    adminFetch<AdsConfigInfo>("/api/admin/settings/ads", { method: "PUT", body }),
  );

  const publish = async () => {
    try {
      await save.mutate({ etag: initial.etag, values: Object.fromEntries(changed.map((p) => [p.key, values[p.key] ?? ""])) });
      toast({ title: "Published to Remote Config", description: "Running apps apply it within seconds.", tone: "success" });
      setConfirm(false);
      onReload();
    } catch (err) {
      toast({ title: "Not published", description: (err as Error).message, tone: "error" });
      setConfirm(false);
    }
  };

  if (initial.parameters.length === 0) {
    return (
      <Panel title="Ads">
        <p className="text-sm leading-relaxed text-muted">
          No ads_* parameters exist in Remote Config yet. Publish the template from the app repository once
          (<code>firebase deploy --only remoteconfig</code>, see the app&apos;s docs/admob.md), then reload this page.
        </p>
      </Panel>
    );
  }

  const enabled = values.ads_enabled === "true";

  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          <Megaphone aria-hidden="true" className="size-4 text-accent" /> AdMob ads
        </span>
      }
      description={`Remote Config version ${initial.versionNumber ?? "—"} · published ${formatDateTime(initial.updateTime)}${initial.updatedBy ? ` by ${initial.updatedBy}` : ""}`}
      actions={
        <>
          <Badge tone={enabled ? "success" : "neutral"} dot>
            {enabled ? "Ads on" : "Ads off"}
          </Badge>
          <Button variant="ghost" size="icon" onClick={onReload} aria-label="Reload from Remote Config">
            <RefreshCw aria-hidden="true" />
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {GROUPS.map((group) => {
          const params = initial.parameters.filter((p) => group.test(p.key));
          if (params.length === 0) return null;
          return (
            <fieldset key={group.title}>
              <legend className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-subtle uppercase">{group.title}</legend>
              <div className="divide-y divide-border rounded-xl border border-border">
                {params.map((param) => (
                  <ParamRow
                    key={param.key}
                    param={param}
                    value={values[param.key] ?? ""}
                    disabled={!canWrite || param.conditional}
                    onChange={(value) => setValues((prev) => ({ ...prev, [param.key]: value }))}
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
        {canWrite ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-subtle">{changed.length > 0 ? `${changed.length} unpublished change${changed.length > 1 ? "s" : ""}` : "No changes"}</p>
            <Button variant="accent" onClick={() => setConfirm(true)} disabled={changed.length === 0 || save.isPending}>
              <CloudUpload aria-hidden="true" /> Publish
            </Button>
          </div>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={publish}
        title="Publish to Remote Config?"
        description="Every running app applies these values within seconds."
        confirmLabel="Publish"
        isPending={save.isPending}
      >
        <ul className="space-y-1 rounded-xl bg-surface-muted p-3 font-mono text-xs text-foreground">
          {changed.map((p) => (
            <li key={p.key}>
              {p.key}: <span className="text-error line-through">{p.value || "∅"}</span> → <span className="text-success">{values[p.key] || "∅"}</span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </Panel>
  );
}

function ParamRow({
  param,
  value,
  disabled,
  onChange,
}: {
  param: AdsParameter;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label(param.key)}
        </label>
        {param.description ? <p className="mt-0.5 text-xs leading-relaxed text-subtle">{param.description}</p> : null}
        {param.conditional ? <p className="mt-0.5 text-xs text-warning">Has conditions — edit it in the Firebase console.</p> : null}
      </div>
      <div className="shrink-0 sm:w-64">
        {param.valueType === "BOOLEAN" ? (
          <div className="flex sm:justify-end">
            <Switch checked={value === "true"} disabled={disabled} onChange={(v) => onChange(v ? "true" : "false")} label={label(param.key)} />
          </div>
        ) : (
          <TextInput
            id={id}
            value={value}
            disabled={disabled}
            inputMode={param.valueType === "NUMBER" ? "numeric" : undefined}
            onChange={(e) => onChange(e.target.value)}
            placeholder={param.key.endsWith("_id") ? "ca-app-pub-…/…" : undefined}
            className="font-mono text-xs"
          />
        )}
      </div>
    </div>
  );
}
