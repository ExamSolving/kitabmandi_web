import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "inverse";
type Size = "md" | "lg";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98]";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground shadow-card hover:bg-primary-hover",
  secondary: "border border-border-strong bg-surface text-foreground hover:border-primary hover:text-primary",
  ghost: "text-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
  inverse: "bg-deep-foreground text-deep hover:bg-white",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-base",
};

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  /** Opens in a new tab with rel="noopener noreferrer". */
  external?: boolean;
  /** Screen-reader notice for external links, in the page language (dictionary common.opensInNewTab). */
  newTabHint?: string;
  className?: string;
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  external = false,
  newTabHint,
  className,
}: ButtonLinkProps) {
  const classes = cn(base, variants[variant], sizes[size], className);

  // mailto:/tel: links are plain anchors in the same tab.
  if (/^(mailto|tel):/.test(href)) {
    return (
      <a href={href} className={classes}>
        {children}
      </a>
    );
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
        {newTabHint ? <span className="sr-only">{newTabHint}</span> : null}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
