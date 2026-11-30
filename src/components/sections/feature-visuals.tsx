import Image from "next/image";
import type { ReactNode } from "react";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { BookCover, type BookCoverProps } from "@/components/mockup/book-cover";
import { Icon } from "@/components/ui/icon";
import { interpolate } from "@/i18n/config";
import type { Dictionary, FeatureId } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { formatInr } from "@/lib/format";

type Visuals = Dictionary["features"]["visuals"];

/** Small decorative UI illustrations for the feature cards (hidden from assistive tech by the card). */
export function FeatureVisual({ feature, dict }: { feature: FeatureId; dict: Dictionary }) {
  const copy = dict.features.visuals;
  switch (feature) {
    case "nearby":
      return <RadiusVisual />;
    case "chat":
      return <ChatVisual copy={copy} />;
    case "listing":
      return <ListingVisual copy={copy} />;
    case "alerts":
      return <AlertVisual copy={copy} />;
    case "wishlist":
      return <WishlistVisual copy={copy} />;
    case "search":
      return <FiltersVisual copy={copy} />;
  }
}

const physicsCover: BookCoverProps = {
  kind: "book",
  title: "Physics",
  subtitle: "Class XII",
  cover: "linear-gradient(150deg, #1e3a8a, #2f6fe4)",
  back: "linear-gradient(150deg, #c2410c, #fb923c)",
  scene: "linear-gradient(160deg, #f4eee4, #e3d7c4)",
};

const biologyNotes: BookCoverProps = {
  kind: "notebook",
  title: "Biology",
  subtitle: "NEET notes",
  cover: "linear-gradient(150deg, #14532d, #2f9e58)",
  scene: "linear-gradient(160deg, #eef4ec, #d8e6d2)",
};

const radiusOptions = ["1 km", "2 km", "5 km", "10 km", "25 km", "50 km"] as const;

function RadiusVisual() {
  const pins = [
    { label: "1.2 km", className: "top-[30%] left-[58%]", tone: "text-primary" },
    { label: "2.8 km", className: "top-[62%] left-[18%]", tone: "text-accent-strong" },
    { label: "4.1 km", className: "top-[8%] left-[20%]", tone: "text-primary" },
  ];

  return (
    <div className="flex w-full flex-col items-center gap-6 sm:flex-row sm:justify-center sm:gap-10">
      <div className="relative grid size-48 shrink-0 place-items-center">
        <span className="absolute inset-0 rounded-full border border-dashed border-primary/35 bg-primary/[0.03]" />
        <span className="absolute inset-[18%] rounded-full border border-dashed border-primary/35 bg-primary/[0.04]" />
        <span className="absolute inset-[36%] rounded-full border border-primary/40 bg-primary/[0.07]" />
        <span className="relative grid size-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-float">
          <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping" />
          <Icon name="my_location" className="relative size-5" />
        </span>
        {pins.map((pin) => (
          <span
            key={pin.label}
            className={cn(
              "absolute inline-flex items-center gap-1 rounded-full border border-border bg-surface py-1 pr-2.5 pl-1.5 text-[11px] font-semibold shadow-card",
              pin.className,
            )}
          >
            <Icon name="location_on" className={cn("size-3.5", pin.tone)} />
            {pin.label}
          </span>
        ))}
      </div>
      <div className="flex max-w-[15rem] flex-wrap justify-center gap-2 sm:justify-start">
        {radiusOptions.map((option) => (
          <span
            key={option}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold",
              option === "5 km"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-muted",
            )}
          >
            {option}
          </span>
        ))}
      </div>
    </div>
  );
}

function Bubble({ side, children }: { side: "in" | "out"; children: ReactNode }) {
  return (
    <p
      className={cn(
        "w-fit max-w-[85%] rounded-2xl px-3.5 py-2",
        side === "out"
          ? "ml-auto rounded-br-md bg-primary text-primary-foreground"
          : "rounded-bl-md border border-border bg-surface text-foreground",
      )}
    >
      {children}
    </p>
  );
}

function ChatVisual({ copy }: { copy: Visuals }) {
  const { chat, conditions } = copy;
  const price = formatInr(350);

  return (
    <div className="w-full max-w-[20rem] overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <div className="relative size-10 shrink-0 overflow-hidden rounded-xl text-[3.4px]">
          <BookCover {...physicsCover} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">{chat.listingTitle}</p>
          <p className="text-[11.5px] font-semibold text-primary">
            {price} · {conditions.likeNew}
          </p>
        </div>
      </div>

      <div className="space-y-2.5 px-3.5 py-4 text-[13px] leading-snug">
        <Bubble side="out">{chat.messages.ask}</Bubble>
        <Bubble side="in">{interpolate(chat.messages.reply, { price })}</Bubble>
        <p className="ml-auto flex w-fit max-w-[85%] items-center gap-1.5 rounded-2xl rounded-br-md border border-dashed border-border-strong px-3.5 py-2 text-subtle">
          <Icon name="phone_disabled" className="size-3.5 shrink-0" />
          <span className="line-through decoration-[1.5px]">{chat.messages.blocked}</span>
        </p>
        <p className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-[12px] leading-relaxed text-accent-strong">
          <Icon name="verified_user" className="mt-0.5 size-4 shrink-0" />
          {chat.messages.warning}
        </p>
        <Bubble side="out">{chat.messages.meet}</Bubble>
        <Bubble side="in">{chat.messages.confirm}</Bubble>
      </div>

      <div className="flex items-center gap-2 border-t border-border px-3 py-2.5">
        <span className="flex-1 rounded-full bg-surface-muted px-3.5 py-2 text-[12px] text-subtle">{chat.placeholder}</span>
        <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
          <Icon name="send" className="size-4" />
        </span>
      </div>
    </div>
  );
}

function ListingVisual({ copy }: { copy: Visuals }) {
  const { listing, conditions } = copy;

  return (
    <div className="w-full max-w-[17rem] rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between text-xs font-semibold text-foreground">
        <span>{listing.photos}</span>
        <span className="text-subtle">2 / 3</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <div className="relative aspect-square overflow-hidden rounded-xl text-[4.6px]">
          <BookCover {...physicsCover} />
        </div>
        <div className="relative aspect-square overflow-hidden rounded-xl text-[4.6px]">
          <BookCover {...biologyNotes} />
        </div>
        <div className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-border-strong text-subtle">
          <Icon name="add_a_photo" className="size-5" />
        </div>
      </div>
      <p className="mt-4 text-xs font-semibold text-foreground">{listing.condition}</p>
      <div className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-surface-muted p-1 text-[11px] font-semibold">
        {(["new", "likeNew", "used"] as const).map((condition) => (
          <span
            key={condition}
            className={cn(
              "rounded-full px-1 py-1.5 text-center whitespace-nowrap",
              condition === "likeNew" ? "bg-primary text-primary-foreground shadow-card" : "text-muted",
            )}
          >
            {conditions[condition]}
          </span>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-xl border border-border px-3 py-2">
        <span className="text-xs text-subtle">{listing.price}</span>
        <span className="text-sm font-semibold text-foreground">{formatInr(350)}</span>
      </div>
    </div>
  );
}

function AlertVisual({ copy }: { copy: Visuals }) {
  const [calculator, drawingKit] = copy.alerts.items;
  const alerts = [
    { ...calculator, price: 450, distance: "3.4 km" },
    { ...drawingKit, price: 300, distance: "1.8 km" },
  ];

  return (
    <div className="w-full max-w-[17rem] space-y-2.5">
      {alerts.map((alert, index) => (
        <div
          key={alert.title}
          className={cn(
            "rounded-2xl border border-border bg-surface p-3.5",
            index === 0 ? "shadow-float" : "scale-[0.96] opacity-75 shadow-card",
          )}
        >
          <div className="flex items-center gap-2 text-[11px] text-subtle">
            <Image src={markImage} alt="" sizes="20px" className="size-5" />
            {interpolate(copy.alerts.meta, { time: alert.time })}
          </div>
          <p className="mt-1.5 text-sm font-semibold text-foreground">
            {interpolate(copy.alerts.title, { distance: alert.distance })}
          </p>
          <p className="text-[13px] text-muted">
            {alert.title} · {formatInr(alert.price)}
          </p>
        </div>
      ))}
    </div>
  );
}

function WishlistVisual({ copy }: { copy: Visuals }) {
  const [notes, physics] = copy.wishlist;
  const saved = [
    { title: notes, price: 180, distance: "2.8 km", cover: biologyNotes },
    { title: physics, price: 350, distance: "1.2 km", cover: physicsCover },
  ];

  return (
    <div className="w-full max-w-[17rem] space-y-2.5">
      {saved.map((item) => (
        <div
          key={item.title}
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-2.5 shadow-card"
        >
          <div className="relative size-12 shrink-0 overflow-hidden rounded-xl text-[3.2px]">
            <BookCover {...item.cover} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-foreground">{item.title}</p>
            <p className="text-xs text-muted">
              {formatInr(item.price)} · {item.distance}
            </p>
          </div>
          <Icon name="favorite" className="size-5 shrink-0 text-[#e53935]" />
        </div>
      ))}
    </div>
  );
}

function FiltersVisual({ copy }: { copy: Visuals }) {
  const { query, chips: chip } = copy.filters;
  const chips = [
    { ...chip.category, active: true },
    { ...chip.condition, active: true },
    { ...chip.distance, active: true },
    { label: chip.price.label, value: interpolate(chip.price.value, { price: formatInr(500) }), active: false },
    { ...chip.sort, active: false },
  ];

  return (
    <div className="w-full max-w-lg">
      <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface py-2.5 pr-2.5 pl-4 shadow-card">
        <Icon name="search" className="size-5 text-subtle" />
        <span className="flex-1 text-sm text-foreground">{query}</span>
        <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
          <Icon name="tune" className="size-[18px]" />
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <span
            key={chip.label}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium",
              chip.active
                ? "border-primary/50 bg-primary-soft text-primary-soft-foreground"
                : "border-border bg-surface text-muted",
            )}
          >
            <span className="opacity-70">{chip.label}:</span> {chip.value}
          </span>
        ))}
      </div>
    </div>
  );
}
