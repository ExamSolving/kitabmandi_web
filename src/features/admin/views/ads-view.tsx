"use client";

import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FlaskConical,
  ListPlus,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";

import { validateAdsValue } from "@/lib/ads-rules";
import { cn } from "@/lib/cn";
import type { AdsConfigInfo, AdsParameter } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { AD_FORMATS, ADS_SECTIONS, LAID_OUT_KEYS, type AdFormat, type AdsField, type AdsSection } from "../lib/ads-schema";
import { formatDateTime } from "../lib/format";
import { useCan } from "../shell/admin-session-context";
import { Badge, type BadgeTone } from "../ui/badge";
import { Button, ButtonLink } from "../ui/button";
import { ConfirmDialog } from "../ui/modal";
import { ErrorState, InlineSpinner, PageHeader, Panel, Select, Skeleton, Switch, TextArea, TextInput } from "../ui/primitives";
import { useToast } from "../ui/toast";

const ADMOB_URL = "https://admob.google.com/";

export function AdsView() {
  const { data, error, isLoading, refetch } = useAdminQuery<AdsConfigInfo>("/api/admin/settings/ads");
  return (
    <>
      <PageHeader
        eyebrow="App"
        title="Ads"
        description="Every AdMob switch, ad unit id, placement and frequency cap the app reads from Firebase Remote Config. Published changes reach phones within seconds, with no app update."
        actions={
          <ButtonLink href={ADMOB_URL} external>
            <ExternalLink aria-hidden="true" /> Open AdMob
          </ButtonLink>
        }
      />
      {isLoading && !data ? <Skeleton className="h-[760px]" /> : null}
      {error && !data ? <ErrorState message={error.message} onRetry={refetch} /> : null}
      {data ? <AdsManager key={data.etag} initial={data} onReload={refetch} /> : null}
    </>
  );
}

/* ── State ──────────────────────────────────────────────────────────────── */

type Values = Record<string, string>;

/** Unit ids are pasted from AdMob, often with stray spaces. */
function clean(key: string, value: string): string {
  return /_id$/.test(key) ? value.trim() : value;
}

interface Ctl {
  param: AdsParameter | undefined;
  value: string;
  error: string | undefined;
  disabled: boolean;
  onChange: (value: string) => void;
}

function AdsManager({ initial, onReload }: { initial: AdsConfigInfo; onReload: () => void }) {
  const { toast } = useToast();
  const canWrite = useCan("settings:write");
  const params = useMemo(() => new Map(initial.parameters.map((p) => [p.key, p])), [initial]);
  const original = useMemo<Values>(() => Object.fromEntries(initial.parameters.map((p) => [p.key, p.value])), [initial]);
  const [values, setValues] = useState<Values>(original);
  const [confirm, setConfirm] = useState(false);
  const save = useAdminMutation((body: { etag: string; values: Values }) =>
    adminFetch<AdsConfigInfo>("/api/admin/settings/ads", { method: "PUT", body }),
  );

  const changed = initial.parameters.filter((p) => clean(p.key, values[p.key] ?? "") !== p.value);
  const errors: Record<string, string> = {};
  for (const p of initial.parameters) {
    const problem = validateAdsValue(p.key, p.valueType, clean(p.key, values[p.key] ?? ""));
    if (problem) errors[p.key] = problem;
  }
  const errorCount = Object.keys(errors).length;

  const ctl = (key: string): Ctl => {
    const param = params.get(key);
    return {
      param,
      value: values[key] ?? "",
      error: errors[key],
      disabled: !canWrite || !param || param.conditional,
      onChange: (value) => setValues((prev) => ({ ...prev, [key]: value })),
    };
  };
  const on = (key: string) => values[key] === "true";

  const publish = async () => {
    try {
      await save.mutate({
        etag: initial.etag,
        values: Object.fromEntries(changed.map((p) => [p.key, clean(p.key, values[p.key] ?? "")])),
      });
      toast({ title: "Published to Remote Config", description: "Phones apply it within seconds.", tone: "success" });
      setConfirm(false);
      onReload();
    } catch (err) {
      toast({ title: "Not published", description: (err as Error).message, tone: "error" });
      setConfirm(false);
    }
  };

  const others = initial.parameters.filter((p) => !LAID_OUT_KEYS.has(p.key));

  return (
    <div className="space-y-6 pb-28">
      <MissingParameters info={initial} onAdded={onReload} />

      <MasterPanel info={initial} enabled={ctl("ads_enabled")} testMode={ctl("ads_test_mode")} on={on} />

      <Panel
        title="Ad formats and unit ids"
        description="Paste the ad unit ids from AdMob › Apps › your app › Ad units. An empty id switches that format off on that platform."
        padding={false}
      >
        <ul className="divide-y divide-border">
          {AD_FORMATS.map((format) => (
            <FormatRow key={format.id} format={format} ctl={ctl} on={on} />
          ))}
        </ul>
      </Panel>

      {ADS_SECTIONS.map((section) => (
        <SectionPanel key={section.id} section={section} ctl={ctl} on={on} />
      ))}

      {others.length > 0 ? (
        <Panel title="Other parameters" description="ads_* parameters this page doesn't know about." padding={false}>
          <ul className="divide-y divide-border">
            {others.map((p) => (
              <FieldRow
                key={p.key}
                field={{
                  key: p.key,
                  label: p.key,
                  help: p.description,
                  kind: p.valueType === "BOOLEAN" ? "switch" : p.valueType === "NUMBER" ? "number" : "text",
                }}
                ctl={ctl(p.key)}
                generic
              />
            ))}
          </ul>
        </Panel>
      ) : null}

      {canWrite ? (
        <PublishBar
          changes={changed.length}
          errors={errorCount}
          busy={save.isPending}
          onDiscard={() => setValues(original)}
          onPublish={() => setConfirm(true)}
        />
      ) : null}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={publish}
        title="Publish to Remote Config?"
        description="Every phone with the app applies these values within seconds."
        confirmLabel="Publish"
        isPending={save.isPending}
      >
        <ul className="max-h-72 space-y-1 overflow-y-auto rounded-xl bg-surface-muted p-3 font-mono text-xs text-foreground">
          {changed.map((p) => (
            <li key={p.key} className="break-all">
              {p.key}: <span className="text-error line-through">{p.value || "∅"}</span> →{" "}
              <span className="text-success">{clean(p.key, values[p.key] ?? "") || "∅"}</span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </div>
  );
}

/* ── Master switches ────────────────────────────────────────────────────── */

type Live = { tone: BadgeTone; label: string };

function platformStatus(on: (k: string) => boolean, format: AdFormat, unitId: string): Live {
  if (!on("ads_enabled")) return { tone: "neutral", label: "Ads off" };
  if (!on(format.switchKey)) return { tone: "neutral", label: "Off" };
  if (on("ads_test_mode")) return { tone: "info", label: "Test ads" };
  if (!unitId.trim()) return { tone: "warning", label: "No unit id" };
  return { tone: "success", label: "Live" };
}

function MasterPanel({
  info,
  enabled,
  testMode,
  on,
}: {
  info: AdsConfigInfo;
  enabled: Ctl;
  testMode: Ctl;
  on: (k: string) => boolean;
}) {
  const adsOn = on("ads_enabled");
  const live = AD_FORMATS.filter((f) => adsOn && on(f.switchKey));
  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          <Megaphone aria-hidden="true" className="size-4 text-accent" /> Ads in the app
        </span>
      }
      description={`Remote Config version ${info.versionNumber ?? "—"} · published ${formatDateTime(info.updateTime)}${
        info.updatedBy ? ` by ${info.updatedBy}` : ""
      }`}
      actions={
        <Badge tone={adsOn ? (on("ads_test_mode") ? "info" : "success") : "neutral"} dot>
          {adsOn ? (on("ads_test_mode") ? "Test ads only" : "Ads on") : "Ads off"}
        </Badge>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <BigSwitch
          icon={<Megaphone aria-hidden="true" className="size-5" />}
          title="Show ads"
          text="Master switch. Off removes every ad from every phone within seconds."
          ctl={enabled}
          tone="primary"
        />
        <BigSwitch
          icon={<FlaskConical aria-hidden="true" className="size-5" />}
          title="Test ads only"
          text="Every format shows Google's demo ads. Safe for checking on any phone; earns nothing. Debug builds always use demo ads."
          ctl={testMode}
          tone="info"
        />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        {adsOn
          ? live.length > 0
            ? `Switched on: ${live.map((f) => f.label).join(", ")}.`
            : "Every format is switched off below."
          : "Ads are off, so nothing below shows until this is switched on."}{" "}
        The AdMob <span className="font-medium text-foreground">App ID</span> (ca-app-pub-…~…) is built into the app
        (AndroidManifest.xml / Info.plist) and can only change with an app update.
      </p>
    </Panel>
  );
}

function BigSwitch({
  icon,
  title,
  text,
  ctl,
  tone,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  ctl: Ctl;
  tone: "primary" | "info";
}) {
  const checked = ctl.value === "true";
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 transition-colors",
        checked ? (tone === "primary" ? "border-primary/40 bg-primary-soft" : "border-info/40 bg-info-soft") : "border-border",
      )}
    >
      <span className={cn("mt-0.5 shrink-0", checked ? (tone === "primary" ? "text-primary" : "text-info") : "text-subtle")}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{text}</p>
        {!ctl.param ? <p className="mt-1 text-xs text-warning">Not in Remote Config yet — add the new settings above.</p> : null}
      </div>
      <Switch checked={checked} disabled={ctl.disabled} onChange={(v) => ctl.onChange(v ? "true" : "false")} label={title} />
    </div>
  );
}

/* ── Formats + unit ids ─────────────────────────────────────────────────── */

function FormatRow({ format, ctl, on }: { format: AdFormat; ctl: (k: string) => Ctl; on: (k: string) => boolean }) {
  const toggle = ctl(format.switchKey);
  const android = ctl(format.androidKey);
  const ios = ctl(format.iosKey);
  return (
    <li className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] lg:gap-6">
      <div className="flex items-start gap-3">
        <Switch
          checked={toggle.value === "true"}
          disabled={toggle.disabled}
          onChange={(v) => toggle.onChange(v ? "true" : "false")}
          label={`${format.label} ads`}
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{format.label}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{format.description}</p>
          <p className="mt-1 text-[11px] text-subtle">AdMob ad unit type: {format.admobType}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <UnitIdInput platform="Android" ctl={android} status={platformStatus(on, format, android.value)} />
        <UnitIdInput platform="iOS" ctl={ios} status={platformStatus(on, format, ios.value)} />
      </div>
    </li>
  );
}

function UnitIdInput({ platform, ctl, status }: { platform: string; ctl: Ctl; status: Live }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
          <Smartphone aria-hidden="true" className="size-3.5 text-subtle" /> {platform}
        </label>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <TextInput
        id={id}
        value={ctl.value}
        disabled={ctl.disabled}
        onChange={(e) => ctl.onChange(e.target.value)}
        placeholder={ctl.param ? "ca-app-pub-…/…" : "Not in Remote Config yet"}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={Boolean(ctl.error)}
        className={cn("font-mono text-xs", ctl.error && "border-error focus:border-error focus:ring-error/20")}
      />
      {ctl.error ? <p className="mt-1 text-[11px] text-error">{ctl.error}</p> : null}
    </div>
  );
}

/* ── Sections ───────────────────────────────────────────────────────────── */

function SectionPanel({ section, ctl, on }: { section: AdsSection; ctl: (k: string) => Ctl; on: (k: string) => boolean }) {
  const parentOff = section.dependsOn ? !on(section.dependsOn) || !on("ads_enabled") : false;
  const parentLabel = AD_FORMATS.find((f) => f.switchKey === section.dependsOn)?.label;
  return (
    <Panel
      title={section.title}
      description={section.description}
      padding={false}
      actions={
        parentOff ? (
          <Badge tone="neutral">{on("ads_enabled") ? `${parentLabel ?? "This format"} is off` : "Ads are off"}</Badge>
        ) : null
      }
    >
      <ul className={cn("divide-y divide-border", parentOff && "opacity-70")}>
        {section.fields.map((field) => (
          <FieldRow key={field.key} field={field} ctl={ctl(field.key)} />
        ))}
      </ul>
    </Panel>
  );
}

function FieldRow({ field, ctl, generic = false }: { field: AdsField; ctl: Ctl; generic?: boolean }) {
  const id = useId();
  const n = Number(ctl.value);
  const showCaution =
    field.kind === "number" && field.cautionBelow !== undefined && ctl.value.trim() !== "" && Number.isFinite(n) && n < field.cautionBelow;

  return (
    <li className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <label htmlFor={id} className={cn("text-sm font-medium text-foreground", generic && "font-mono text-xs")}>
          {field.label}
        </label>
        {field.help ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{field.help}</p> : null}
        {field.recommended ? (
          <p className="mt-0.5 text-[11px] text-subtle">
            Recommended: {field.recommended}
            {field.unit ? ` ${field.unit}` : ""}
            {field.min !== undefined && field.max !== undefined ? ` · allowed ${field.min}–${field.max}` : ""}
          </p>
        ) : null}
        {!ctl.param ? <p className="mt-1 text-xs text-warning">Not in Remote Config yet — add the new settings above.</p> : null}
        {ctl.param?.conditional ? <p className="mt-1 text-xs text-warning">Has conditions — edit it in the Firebase console.</p> : null}
        {showCaution ? (
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-warning">
            <AlertTriangle aria-hidden="true" className="size-3.5" /> {field.caution}
          </p>
        ) : null}
        {ctl.error ? <p className="mt-1 text-xs text-error">{ctl.error}</p> : null}
      </div>
      <div className="shrink-0 sm:w-64">
        <FieldControl id={id} field={field} ctl={ctl} generic={generic} />
      </div>
    </li>
  );
}

function FieldControl({ id, field, ctl, generic }: { id: string; field: AdsField; ctl: Ctl; generic: boolean }) {
  if (field.kind === "switch") {
    return (
      <div className="flex sm:justify-end">
        <Switch checked={ctl.value === "true"} disabled={ctl.disabled} onChange={(v) => ctl.onChange(v ? "true" : "false")} label={field.label} />
      </div>
    );
  }
  if (field.kind === "number") {
    return (
      <div className="flex items-center gap-2">
        <TextInput
          id={id}
          type="number"
          inputMode="numeric"
          min={field.min}
          max={field.max}
          step={1}
          value={ctl.value}
          disabled={ctl.disabled}
          onChange={(e) => ctl.onChange(e.target.value)}
          aria-invalid={Boolean(ctl.error)}
          className={cn("text-right tabular-nums", ctl.error && "border-error")}
        />
        {field.unit ? <span className="w-14 shrink-0 text-xs text-subtle">{field.unit}</span> : null}
      </div>
    );
  }
  if (field.kind === "select" && field.options) {
    return (
      <Select id={id} value={ctl.value} disabled={ctl.disabled} onChange={(e) => ctl.onChange(e.target.value)} className="w-full">
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    );
  }
  if (field.kind === "devices") {
    // Stored comma-separated; edited one per line.
    return (
      <TextArea
        id={id}
        rows={3}
        value={ctl.value.split(",").map((v) => v.trim()).filter(Boolean).join("\n")}
        disabled={ctl.disabled}
        spellCheck={false}
        onChange={(e) =>
          ctl.onChange(
            e.target.value
              .split(/[\n,]/)
              .map((v) => v.trim())
              .filter(Boolean)
              .join(","),
          )
        }
        placeholder="33BE2250B43518CCDA7DE426D04EE231"
        className={cn("font-mono text-xs", ctl.error && "border-error")}
      />
    );
  }
  // Unknown parameter: plain text.
  return (
    <TextInput
      id={id}
      value={ctl.value}
      disabled={ctl.disabled}
      onChange={(e) => ctl.onChange(e.target.value)}
      className={cn(generic && "font-mono text-xs")}
    />
  );
}

/* ── Publish bar ────────────────────────────────────────────────────────── */

function PublishBar({
  changes,
  errors,
  busy,
  onDiscard,
  onPublish,
}: {
  changes: number;
  errors: number;
  busy: boolean;
  onDiscard: () => void;
  onPublish: () => void;
}) {
  // Only when there is something to publish (or fix).
  if (changes === 0 && errors === 0) return null;
  return (
    <div className="sticky bottom-4 z-20">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 px-4 py-3 shadow-card backdrop-blur">
        <p className="inline-flex items-center gap-2 text-sm text-foreground">
          {errors > 0 ? (
            <>
              <AlertTriangle aria-hidden="true" className="size-4 text-error" />
              {errors} value{errors > 1 ? "s need" : " needs"} fixing
            </>
          ) : changes > 0 ? (
            <>
              <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
              {changes} unpublished change{changes > 1 ? "s" : ""}
            </>
          ) : (
            <>
              <CheckCircle2 aria-hidden="true" className="size-4 text-success" /> Everything is published
            </>
          )}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onDiscard} disabled={changes === 0 || busy}>
            <RotateCcw aria-hidden="true" /> Discard
          </Button>
          <Button variant="accent" size="sm" onClick={onPublish} disabled={changes === 0 || errors > 0 || busy}>
            {busy ? <InlineSpinner /> : <CloudUpload aria-hidden="true" />} Publish
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ── New parameters from a newer app version ────────────────────────────── */

function MissingParameters({ info, onAdded }: { info: AdsConfigInfo; onAdded: () => void }) {
  const { toast } = useToast();
  const canWrite = useCan("settings:write");
  const add = useAdminMutation((body: { etag: string }) =>
    adminFetch<AdsConfigInfo>("/api/admin/settings/ads", { method: "POST", body }),
  );
  if (info.missing.length === 0) return null;
  const count = info.missing.length;

  const run = async () => {
    try {
      await add.mutate({ etag: info.etag });
      toast({
        title: `${count} setting${count > 1 ? "s" : ""} added`,
        description: "Published with the app's defaults. Now fill in any new unit ids.",
        tone: "success",
      });
      onAdded();
    } catch (err) {
      toast({ title: "Not added", description: (err as Error).message, tone: "error" });
    }
  };

  return (
    <div className="rounded-2xl border border-accent/30 bg-accent-soft p-5">
      <p className="text-sm font-semibold text-foreground">
        {count} ad setting{count > 1 ? "s" : ""} from the latest app {count > 1 ? "are" : "is"} not in Remote Config yet
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Until then the app uses its built-in defaults for {count > 1 ? "them" : "it"}, and {count > 1 ? "they" : "it"} can&apos;t
        be edited here. Adding publishes only these parameters, with the app&apos;s defaults; values you already set are
        not touched.
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {info.missing.map((m) => (
          <li key={m.key} title={m.description}>
            <code className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground">{m.key}</code>
          </li>
        ))}
      </ul>
      {canWrite ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="accent" onClick={run} disabled={add.isPending}>
            {add.isPending ? <InlineSpinner /> : <ListPlus aria-hidden="true" />}
            Add {count} new setting{count > 1 ? "s" : ""}
          </Button>
          <Button size="sm" variant="ghost" onClick={onAdded} disabled={add.isPending}>
            <RefreshCw aria-hidden="true" /> Reload
          </Button>
        </div>
      ) : null}
    </div>
  );
}
