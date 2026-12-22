"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ChartNoAxesColumn, FolderGit2, LogOut, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { API_MOCK } from "@/lib/api";
import { Logo, ThemeToggle } from "./Brand";
import { Marker, SPRING } from "./Segmented";
import { Button, LoadingBlock, Select, cx } from "./ui";

const NAV = [
  { href: "/dashboard", label: "Projects", icon: FolderGit2 },
  { href: "/usage", label: "Usage and plan", icon: ChartNoAxesColumn },
  { href: "/members", label: "Members", icon: Users },
];

function Account({ onSignOut }: { onSignOut: () => void }) {
  const { user, workspaces, workspace, selectWorkspace } = useAuth();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const [at, setAt] = useState(path);
  if (at !== path) { setAt(path); setOpen(false); }
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", away); document.addEventListener("focusin", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open]);
  const name = user?.name ?? user?.email ?? "Account";
  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-controls="account-panel" aria-label="Account" onClick={() => setOpen((o) => !o)}
        className="press grid size-11 place-items-center rounded-[11px] hover:bg-surface-2">
        <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-ink" aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div id="account-panel" role="region" aria-label="Account" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.985, transition: { duration: 0.12 } }} transition={SPRING}
            style={{ transformOrigin: "calc(100% - 22px) 0" }} className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] space-y-4 rounded-[18px] border border-line bg-surface p-4 shadow-[var(--shadow)]">
            <div className="min-w-0"><p className="truncate font-semibold">{name}</p><p className="truncate text-sm text-muted">{user?.email}</p></div>
            <div className="lg:hidden">
              <label htmlFor="ws-m" className="label mb-1.5 block">Workspace</label>
              <Select id="ws-m" value={workspace?.id ?? ""} onChange={(e) => selectWorkspace(e.target.value)}>{workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</Select>
            </div>
            {API_MOCK && <p className="rounded-[11px] bg-surface-2 px-3 py-2 text-sm text-muted">Demo mode: sample data, no backend.</p>}
            <Button className="w-full" onClick={onSignOut}><LogOut size={16} aria-hidden />Sign out</Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, workspaces, workspace, selectWorkspace, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (status === "anon") router.replace("/login");
  }, [status, router]);

  if (status !== "authed") {
    return <div className="mx-auto max-w-3xl px-4 py-24"><LoadingBlock label="Checking your session" rows={4} /></div>;
  }
  const isActive = (href: string) => path === href || (href === "/dashboard" && path.startsWith("/projects"));

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-dvh">
        <div className="sky-band" aria-hidden="true" />
        <header className="app-bar sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-md">
          <div className="shell flex h-16 items-center gap-4">
            <Logo href="/dashboard" />
            <div className="hidden w-52 lg:block">
              <label htmlFor="ws" className="sr-only">Workspace</label>
              <Select id="ws" className="!min-h-10 !border-transparent !bg-transparent font-medium hover:!bg-surface-2" value={workspace?.id ?? ""} onChange={(e) => selectWorkspace(e.target.value)}>
                {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <nav aria-label="Workspace" className="ml-auto hidden self-stretch lg:flex">
              {NAV.map((n) => {
                const on = isActive(n.href);
                return (
                  <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cx("relative flex items-center px-4 text-sm font-semibold transition-colors", on ? "text-ink" : "text-muted hover:text-ink")}>
                    {n.label}
                    {on && <Marker id="nav-deck" className="absolute inset-x-4 -bottom-px h-[3px] rounded-full bg-span" />}
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto flex items-center gap-1 lg:ml-0">
              {API_MOCK && <span className="mr-2 hidden rounded-full border border-line-strong px-2.5 py-0.5 text-xs font-semibold text-muted sm:inline">Demo data</span>}
              <ThemeToggle />
              <Account onSignOut={() => { logout(); router.replace("/"); }} />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="shell pb-32 pt-8 outline-none lg:pb-24 lg:pt-12">{children}</main>
        <nav aria-label="Workspace" className="app-tabs fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
          {NAV.map((n) => {
            const on = isActive(n.href), I = n.icon;
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={cx("press relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold", on ? "text-ink" : "text-muted")}>
                {on && <Marker id="tab-deck" className="absolute -top-px h-[3px] w-14 rounded-full bg-span" />}
                <I size={21} strokeWidth={on ? 2.2 : 1.8} aria-hidden />{n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
}
