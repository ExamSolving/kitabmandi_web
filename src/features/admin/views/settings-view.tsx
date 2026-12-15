"use client";

import { Megaphone, Smartphone } from "lucide-react";
import { useId, useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import type { AppUpdateConfig } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button, ButtonLink } from "../ui/button";
import { ErrorState, FieldRow, InlineSpinner, PageHeader, Panel, Skeleton, Switch, TextArea, TextInput } from "../ui/primitives";
import { useToast } from "../ui/toast";

export function SettingsView() {
  return (
    <>
      <PageHeader
        eyebrow="App"
        title="App update"
        description="The update prompt the Android app reads live from Firestore (app_config/android)."
        actions={
          <ButtonLink href={adminRoutes.ads}>
            <Megaphone aria-hidden="true" /> Ads settings
          </ButtonLink>
        }
      />
      <div className="max-w-3xl">
        <AppUpdatePanel />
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
