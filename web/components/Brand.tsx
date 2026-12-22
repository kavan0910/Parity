"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/** Two decks seen from above: the old one in granite, the new one in orange. Together they read as an equals sign. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="mark shrink-0">
      <rect className="mark-old" x="2" y="6" width="24" height="6.5" rx="1.6" fill="var(--legacy)" />
      <rect className="mark-new" x="2" y="15.5" width="24" height="6.5" rx="1.6" fill="var(--span)" />
    </svg>
  );
}
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} prefetch={href === "/" ? false : undefined} className={`logo inline-flex min-h-11 items-center gap-2.5 text-[20px] font-semibold leading-none tracking-[-.03em] [font-stretch:114%] ${className ?? ""}`} aria-label="Parity home">
      <Mark />Parity
    </Link>
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => {
    const read = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button" aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}
      onClick={(e) => {
        const apply = () => { document.documentElement.setAttribute("data-theme", next); };
        try { localStorage.setItem("ma-theme", next); } catch { /* ignore */ }
        // night falls (or lifts) from the button outward; an instant switch where that isn't supported or wanted
        const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
        const d = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.documentElement.dataset.vt = "theme";
        const t = document.startViewTransition(apply);
        t.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${d}px at ${x}px ${y}px)`] }, { duration: 520, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
        t.finished.finally(() => { delete document.documentElement.dataset.vt; });
      }}
      className="press grid size-11 place-items-center overflow-hidden rounded-[11px] text-ink hover:bg-surface-2"
    >
      <span key={theme} className="rise">{theme === "dark" ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}</span>
    </button>
  );
}
