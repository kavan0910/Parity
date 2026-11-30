"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Logo, ThemeToggle } from "./Brand";
import { Button, LoadingBlock, Select, cx } from "./ui";
import { API_MOCK } from "@/lib/api";

const NAV = [
  { href: "/dashboard", label: "Projects", icon: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
  { href: "/usage", label: "Usage and plan", icon: "M4 19V9m6 10V5m6 14v-7m4 7H2" },
  { href: "/members", label: "Members", icon: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM21 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, user, workspaces, workspace, selectWorkspace, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
  }, [status, router]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  if (status !== "authed") {
    return <div className="mx-auto max-w-3xl p-10"><LoadingBlock label="Checking your session" rows={4} /></div>;
  }

  const renderNav = (big = false) => (
    <nav aria-label="Workspace" className="flex flex-col gap-0.5">
      {NAV.map((n) => {
        const active = path === n.href || (n.href === "/dashboard" && path.startsWith("/projects"));
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
            className={cx("flex items-center gap-3 rounded-lg px-3", big ? "min-h-12 text-base" : "min-h-9 text-sm", active ? "bg-surface-2 font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)]" : "text-muted hover:bg-surface-2 hover:text-ink")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n.icon} /></svg>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
  const nav = renderNav();

  const account = (
    <div className="space-y-3 border-t border-line pt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0"><p className="truncate text-sm font-medium">{user?.name ?? user?.email}</p><p className="truncate text-xs text-muted">{user?.email}</p></div>
        <ThemeToggle />
      </div>
      <Button className="w-full" onClick={() => { logout(); router.replace("/"); }}>Sign out</Button>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[268px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-line bg-surface p-5 lg:flex">
        <Logo href="/dashboard" mono={false} />
        <div>
          <label htmlFor="ws" className="eyebrow mb-1.5 block">Workspace</label>
          <Select id="ws" value={workspace?.id ?? ""} onChange={(e) => selectWorkspace(e.target.value)}>
            {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </Select>
        </div>
        {nav}
        <div className="mt-auto space-y-3">
          {API_MOCK && <p className="rounded-lg border border-line px-3 py-2 text-xs text-muted">Demo mode: sample data, no backend.</p>}
          {account}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg px-4 lg:hidden">
          <Logo href="/dashboard" mono={false} />
          <button type="button" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)} className="grid size-10 place-items-center rounded-lg hover:bg-surface-2">
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          </button>
        </div>
        {open && (
          <>
            <div className="fixed inset-x-0 bottom-0 top-14 z-10 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />
            <div id="mobile-menu" className="fixed inset-x-0 top-14 z-20 max-h-[calc(100dvh-3.5rem)] space-y-5 overflow-y-auto overscroll-contain rounded-b-2xl border-b border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[var(--shadow)] lg:hidden">
              <div>
                <label htmlFor="ws-m" className="eyebrow mb-1.5 block">Workspace</label>
                <Select id="ws-m" className="min-h-12 text-base" value={workspace?.id ?? ""} onChange={(e) => selectWorkspace(e.target.value)}>
                  {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </Select>
              </div>
              {renderNav(true)}
              {API_MOCK && <p className="rounded-lg border border-line px-3 py-2 text-xs text-muted">Demo mode: sample data, no backend.</p>}
              <div className="space-y-3 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{user?.name ?? user?.email}</p><p className="truncate text-xs text-muted">{user?.email}</p></div>
                  <ThemeToggle />
                </div>
                <Button className="min-h-12 w-full text-base" onClick={() => { logout(); router.replace("/"); }}>Sign out</Button>
              </div>
            </div>
          </>
        )}
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
