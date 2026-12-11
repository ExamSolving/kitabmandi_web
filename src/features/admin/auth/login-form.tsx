"use client";

import { FirebaseError } from "firebase/app";
import { getIdToken, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { Eye, EyeOff, LogIn, ShieldAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import { getFirebaseClientAuth, isFirebaseClientConfigured } from "@/lib/firebase/client";
import type { AdminSessionInfo } from "@/types/admin";

import { AdminApiError, adminFetch } from "../lib/admin-fetch";
import { Button } from "../ui/button";
import { FieldRow, InlineSpinner, TextInput } from "../ui/primitives";

function safeNext(raw: string | null): string {
  // Only relative admin paths — never an absolute URL (no open redirect).
  return raw && raw.startsWith("/admin") && !raw.startsWith("//") && raw !== adminRoutes.login ? raw : adminRoutes.dashboard;
}

function describeFirebaseError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
      case "auth/invalid-email":
        return "Wrong email or password.";
      case "auth/user-disabled":
        return "This account has been disabled.";
      case "auth/too-many-requests":
        return "Too many attempts. Wait a few minutes and try again.";
      case "auth/network-request-failed":
        return "Network error. Check your connection and try again.";
      case "auth/operation-not-allowed":
        return "Email/password sign-in is not enabled in this Firebase project.";
      default:
        return "Sign-in failed. Please try again.";
    }
  }
  return "Sign-in failed. Please try again.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const configured = isFirebaseClientConfigured();
  const expired = searchParams.get("reason") === "expired";

  // A stale cookie (revoked, disabled, role removed) is cleared so the portal stops bouncing here.
  useEffect(() => {
    if (expired) void adminFetch("/api/admin/session", { method: "DELETE", noRedirect: true }).catch(() => undefined);
  }, [expired]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const auth = await getFirebaseClientAuth();
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      // A fresh token, so the server's "signed in within 5 minutes" check passes.
      const idToken = await getIdToken(credential.user, true);
      try {
        await adminFetch<{ user: AdminSessionInfo }>("/api/admin/session", {
          method: "POST",
          body: { idToken },
          noRedirect: true,
        });
      } finally {
        // The browser keeps no Firebase session; only the httpOnly cookie remains.
        await signOut(auth).catch(() => undefined);
      }
      router.replace(safeNext(searchParams.get("next")));
      router.refresh();
    } catch (err) {
      setError(
        err instanceof AdminApiError
          ? err.code === "FORBIDDEN"
            ? "This account is not authorised to use the admin portal."
            : err.message
          : describeFirebaseError(err),
      );
      setPending(false);
    }
  };

  if (!configured) {
    return (
      <div className="rounded-2xl border border-warning/40 bg-warning-soft p-5 text-sm text-foreground">
        <p className="font-semibold">Admin sign-in is not configured yet.</p>
        <p className="mt-1 leading-relaxed text-muted">
          Add the Firebase web app config (NEXT_PUBLIC_FIREBASE_API_KEY, _AUTH_DOMAIN, _PROJECT_ID, _APP_ID) to
          <code className="mx-1 rounded bg-surface px-1">.env.local</code>and restart the server. See docs/ADMIN_PORTAL.md.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {expired ? (
        <p className="rounded-xl bg-info-soft px-3.5 py-2.5 text-xs leading-relaxed text-info">
          Your session ended or you were signed out. Please sign in again.
        </p>
      ) : null}
      <FieldRow label="Email" htmlFor={emailId}>
        <TextInput
          id={emailId}
          type="email"
          name="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={pending}
          className="h-11"
        />
      </FieldRow>
      <FieldRow label="Password" htmlFor={passwordId}>
        <div className="relative">
          <TextInput
            id={passwordId}
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={pending}
            className="h-11 pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1.5 text-subtle hover:text-foreground"
          >
            {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </FieldRow>
      {error ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-error-soft px-3.5 py-2.5 text-xs leading-relaxed text-error">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending || !email || !password} className="mt-1 h-11 w-full">
        {pending ? <InlineSpinner /> : <LogIn aria-hidden="true" />}
        Sign in
      </Button>
    </form>
  );
}
