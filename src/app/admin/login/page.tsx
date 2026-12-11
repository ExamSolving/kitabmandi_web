import { BellRing, BookOpen, LifeBuoy, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { Wordmark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { LoginForm } from "@/features/admin/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

const highlights = [
  { icon: BookOpen, text: "Moderate listings, feature the best ones" },
  { icon: LifeBuoy, text: "Answer support tickets and manage FAQs" },
  { icon: BellRing, text: "Send announcements to every student" },
];

/** /admin/login — the only public page of the portal. */
export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel */}
      <section className="relative isolate hidden flex-col overflow-hidden bg-deep text-deep-foreground lg:flex">
        <div aria-hidden="true" className="awning h-6 shrink-0" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-60 [background-image:radial-gradient(rgb(255_255_255/0.08)_1.1px,transparent_1.2px)] [background-size:22px_22px]"
        />
        <div
          aria-hidden="true"
          className="absolute -right-32 -bottom-40 -z-10 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(255_160_64/0.22),transparent_65%)]"
        />
        <div className="flex flex-1 flex-col justify-between px-12 py-12 xl:px-16">
          <div className="flex items-center gap-3">
            <Image src={markImage} alt="" sizes="44px" className="size-11" priority />
            <Wordmark tone="deep" className="text-[1.7rem]" />
          </div>
          <div className="max-w-md">
            <p className="text-sm font-semibold tracking-[0.18em] text-[#ffb35e] uppercase">Admin portal</p>
            <h1 className="mt-4 font-display text-[2.6rem] leading-[1.1] font-semibold tracking-[-0.02em]">
              Keep the mandi fair, friendly and full of books.
            </h1>
            <p lang="hi" className="mt-4 text-lg text-deep-muted">
              {siteConfig.taglineHindi}
            </p>
            <ul className="mt-10 space-y-4">
              {highlights.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[15px] text-deep-foreground/90">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                    <Icon aria-hidden="true" className="size-[18px] text-[#ffb35e]" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="flex items-center gap-2 text-xs text-deep-muted">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Restricted to KitabMandi staff. Every sign-in and action is recorded.
          </p>
        </div>
      </section>

      {/* Sign-in */}
      <section className="relative flex items-center justify-center px-5 py-12 sm:px-8">
        <div aria-hidden="true" className="bg-dots absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,#000_10%,transparent_70%)]" />
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Image src={markImage} alt="" sizes="40px" className="size-10" priority />
            <Wordmark className="text-[1.5rem]" />
          </div>
          <h2 className="font-display text-[1.9rem] leading-tight font-semibold tracking-[-0.02em] text-foreground">Welcome back</h2>
          <p className="mt-1.5 text-sm text-muted">Sign in with your KitabMandi staff account.</p>
          <div className="mt-7 rounded-2xl border border-border bg-surface p-6 shadow-elevated">
            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>
          </div>
          <p className="mt-5 text-center text-[11px] leading-relaxed text-subtle">
            Only accounts with a staff role can sign in. Ordinary app accounts are refused.
          </p>
        </div>
      </section>
    </main>
  );
}
