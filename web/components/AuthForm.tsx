"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/hooks";
import { ThemeToggle, Logo } from "./Brand";
import { Button, Field, Input, Notice, at } from "./ui";
import { API_MOCK } from "@/lib/api";
import { BayPicture } from "./BayPicture";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { status, login, signup } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState(API_MOCK && mode === "login" ? "demo@example.com" : "");
  const [password, setPassword] = useState(API_MOCK && mode === "login" ? "demo-password" : "");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
  }, [status, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fe: typeof fieldErr = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) fe.email = "Enter a valid email address.";
    if (password.length < (mode === "signup" ? 10 : 1)) fe.password = mode === "signup" ? "Use at least 10 characters." : "Enter your password.";
    setFieldErr(fe);
    if (fe.email || fe.password) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "login") await login(email.trim(), password);
      else await signup(email.trim(), password, name.trim() || undefined);
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const isLogin = mode === "login";
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <div className="relative flex flex-col px-5 py-4 sm:px-10 sm:py-6">
        <header className="flex items-center justify-between"><Logo /><ThemeToggle /></header>
        <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center py-10 outline-none">
          <h1 className="display rise text-[clamp(2.4rem,1.9rem+1.8vw,3.4rem)]">{isLogin ? "Log in" : "Start with the app you have"}</h1>
          <p className="rise mt-3 text-muted" style={at(1)}>{isLogin ? "Pick up your migrations where you left them." : "Create a workspace, connect the legacy app and get the cited map."}</p>
          <form onSubmit={submit} noValidate className="rise mt-9 space-y-5" style={at(2)}>
            {!isLogin && (
              <Field label="Name (optional)" htmlFor="name"><Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            )}
            <Field label="Work email" htmlFor="email" error={fieldErr.email}>
              <Input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!fieldErr.email} />
            </Field>
            <Field label="Password" htmlFor="password" error={fieldErr.password} hint={isLogin ? undefined : "At least 10 characters."}>
              <Input id="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fieldErr.password} />
            </Field>
            {error && <Notice tone="danger">{error}</Notice>}
            <Button type="submit" variant="primary" loading={busy} className="w-full !min-h-12 !text-base">{isLogin ? "Log in" : "Create workspace"}</Button>
          </form>
          {API_MOCK && <p className="rise mt-4 text-sm text-muted" style={at(3)}>Demo mode, on built-in sample data. {isLogin ? "Any password works for the demo account." : "Nothing leaves this browser."}</p>}
          <p className="rise mt-7 text-sm" style={at(4)}>
            {isLogin ? "New here? " : "Already have an account? "}
            <Link href={isLogin ? "/signup" : "/login"} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{isLogin ? "Create a workspace" : "Log in"}</Link>
          </p>
        </main>
      </div>
      <aside aria-hidden="true" className="relative m-3 hidden overflow-hidden rounded-[28px] lg:block">
        <BayPicture className="auth-bay" />
        <p className="title absolute left-10 top-9 max-w-[19ch] text-[clamp(1.6rem,1rem+1.5vw,2.6rem)] leading-[1.08]">The new one opens when it answers like the old one.</p>
      </aside>
    </div>
  );
}
