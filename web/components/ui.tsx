"use client";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { AlertTriangle, Ban, Check, CircleDashed, Clock3, Info, OctagonAlert, X, type LucideIcon } from "lucide-react";
import type { Confidence, RunStatus, Severity } from "@/lib/types";
import { typeLabel } from "@/lib/format";
import { MiniSpan } from "./Viaduct";

export const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(" ");
/** Stagger index for `.rise` and the viaduct's drawing. */
export const at = (i: number) => ({ "--i": i }) as CSSProperties;

/* ------------------------------------------------------------------ buttons */
type Variant = "primary" | "secondary" | "ghost" | "danger";
const BASE = "press inline-flex items-center justify-center gap-2 rounded-[11px] font-semibold whitespace-nowrap select-none disabled:opacity-50 disabled:cursor-not-allowed min-h-11 px-5 text-sm";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-primary-ink enabled:hover:opacity-90 [a]:hover:opacity-90",
  secondary: "bg-surface border border-line-strong text-ink hover:bg-surface-2",
  ghost: "text-ink hover:bg-surface-2",
  danger: "bg-danger text-danger-ink hover:opacity-90",
};
export function Button({ variant = "secondary", loading, className, children, disabled, ...p }: ComponentProps<"button"> & { variant?: Variant; loading?: boolean }) {
  return (
    <button type="button" {...p} disabled={disabled || loading} aria-busy={loading || undefined} className={cx(BASE, VARIANTS[variant], className)}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}
export function LinkButton({ variant = "secondary", className, ...p }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...p} className={cx(BASE, VARIANTS[variant], className)} />;
}

/** Something is crossing: one request goes over the arch and comes round again. */
export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx("h-4 w-6", className)} viewBox="0 0 24 16" fill="none" aria-hidden="true">
      <path d="M3 14a9 9 0 0 1 18 0" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
      <circle r="2.6" fill="currentColor" style={{ offsetPath: "path('M3 14a9 9 0 0 1 18 0')", animation: "crossing .9s cubic-bezier(.45,0,.55,1) infinite alternate" }} />
    </svg>
  );
}

/* ------------------------------------------------------------------ forms */
export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <p className="text-[13px] text-muted">{hint}</p>}
      {error && <p role="alert" className="rise flex items-center gap-1.5 text-[13px] font-medium text-danger"><OctagonAlert size={14} aria-hidden />{error}</p>}
    </div>
  );
}
const INPUT = "w-full min-h-11 rounded-[11px] border border-line-strong bg-surface px-3.5 text-sm transition-[border-color,box-shadow] placeholder:text-muted hover:border-muted focus-visible:border-accent focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--span)_28%,transparent)] focus-visible:outline-none disabled:opacity-60 aria-invalid:border-danger";
export function Input({ className, ...p }: ComponentProps<"input">) {
  return <input {...p} className={cx(INPUT, className)} />;
}
export function Select({ className, children, ...p }: ComponentProps<"select">) {
  return (
    <span className={cx("relative block", className?.includes("w-auto") && "inline-block")}>
      <select {...p} className={cx(INPUT, "appearance-none truncate pr-9", className)}>{children}</select>
      <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
    </span>
  );
}
export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return <textarea {...p} className={cx(INPUT, "py-2.5 min-h-20", className)} />;
}

/* ------------------------------------------------------------------ surfaces */
export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div {...p} className={cx("card", className)} />;
}
export function PageHeader({ eyebrow, title, actions, children }: { eyebrow?: string; title: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="min-w-0">
        {eyebrow && <p className="label mb-2">{eyebrow}</p>}
        <h1 className="display text-[clamp(2.1rem,1.5rem+2.2vw,3.5rem)] break-words">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-pretty text-muted">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("skeleton", className)} />;
}
export function LoadingBlock({ label = "Loading", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="rise" style={at(i)}><Skeleton className="h-16" /></div>)}
    </div>
  );
}
/** Nothing here yet: one span, still only dashed in, waiting to be built. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rise rounded-[24px] border border-dashed border-line-strong px-6 py-14 text-center">
      <MiniSpan className="mx-auto mb-6 w-40" planned />
      <h3 className="title text-2xl">{title}</h3>
      {children && <p className="mx-auto mt-2 max-w-md text-pretty text-muted">{children}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
export function ErrorState({ error, onRetry, title = "Could not load this" }: { error: Error; onRetry?: () => void; title?: string }) {
  return (
    <div role="alert" className="rise flex flex-wrap items-center gap-4 rounded-[18px] border border-danger/40 bg-danger-soft px-5 py-5">
      <OctagonAlert className="shrink-0 text-danger" size={22} aria-hidden />
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold text-danger">{title}</p>
        <p className="mt-0.5 break-words text-sm">{error.message}</p>
      </div>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}
const NOTICE = {
  info: { c: "bg-surface-2 border-line", i: Info, t: "text-muted" }, warn: { c: "bg-warn-soft border-warn/35", i: AlertTriangle, t: "text-warn" },
  danger: { c: "bg-danger-soft border-danger/35", i: OctagonAlert, t: "text-danger" }, ok: { c: "bg-ok-soft border-ok/35", i: Check, t: "text-ok" },
};
export function Notice({ tone = "info", title, children }: { tone?: "info" | "warn" | "danger" | "ok"; title?: string; children: ReactNode }) {
  const { c, i: I, t } = NOTICE[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("rise flex gap-3 rounded-[13px] border px-4 py-3 text-sm", c)}>
      <I size={17} className={cx("mt-0.5 shrink-0", t)} aria-hidden />
      <div className="min-w-0">{title && <p className="font-semibold">{title}</p>}<div>{children}</div></div>
    </div>
  );
}

/* ------------------------------------------------------------------ status, confidence, glyphs */
const STATUS: Record<RunStatus, { label: string; cls: string; i: LucideIcon | null }> = {
  queued: { label: "Queued", cls: "text-muted", i: Clock3 },
  running: { label: "Running", cls: "text-accent", i: null },
  succeeded: { label: "Succeeded", cls: "text-ok", i: Check },
  failed: { label: "Failed", cls: "text-danger", i: X },
  stopped_budget: { label: "Stopped at budget", cls: "text-warn", i: Ban },
  cancelled: { label: "Cancelled", cls: "text-muted", i: CircleDashed },
};
export function StatusPill({ status }: { status: RunStatus | null | undefined }) {
  if (!status) return <span className="text-sm text-muted">No runs</span>;
  const { label, cls, i: I } = STATUS[status];
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold", cls)}>
      {I ? <I size={15} strokeWidth={2.4} aria-hidden /> : <span className="live-dot mx-[3px] size-2.5 rounded-full bg-span" aria-hidden="true" />}
      {label}
    </span>
  );
}
export function SeverityTag({ severity }: { severity: Severity }) {
  const n = { high: 3, medium: 2, low: 1 }[severity], c = { high: "text-danger", medium: "text-warn", low: "text-muted" }[severity];
  return (
    <span className={cx("inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold", c)}>
      <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">{[1, 2, 3].map((i) => <span key={i} className={cx("w-[3px] rounded-[1px] bg-current", i > n && "opacity-25")} style={{ height: 3 + i * 3 }} />)}</span>
      {severity[0]!.toUpperCase() + severity.slice(1)}
    </span>
  );
}

/** Three piers: confidence is derived from evidence, so it is shown as a reading, not a score. */
export function ConfidenceMeter({ value, showLabel = true }: { value: Confidence; showLabel?: boolean }) {
  const n = { low: 1, medium: 2, high: 3 }[value];
  return (
    <span className="inline-flex shrink-0 items-center gap-2" title={`Confidence ${value}, derived from evidence`}>
      <span className="inline-flex gap-[3px]" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} className={cx("h-3 w-1.5 rounded-[2px]", i <= n ? "bg-ink" : "bg-line")} />)}
      </span>
      {showLabel ? <span className="text-sm font-semibold capitalize">{value}</span> : <span className="sr-only">Confidence {value}</span>}
    </span>
  );
}

const SHAPES: Record<string, string> = {
  component: "M3 3h10v10H3z",
  endpoint: "M8 1.5 14.5 8 8 14.5 1.5 8z",
  data_entity: "M8 2c3.3 0 6 1 6 2.2v7.6C14 13 11.3 14 8 14s-6-1-6-2.2V4.2C2 3 4.7 2 8 2zM2 4.2C2 5.4 4.7 6.4 8 6.4s6-1 6-2.2",
  business_rule: "M8 2 14.5 13.5h-13z",
  external_dependency: "M8 1.5 14 5v6l-6 3.5L2 11V5z",
  config: "M3 8h10M8 3v10",
};
export function TypeGlyph({ type, size = 14 }: { type: string; size?: number }) {
  const d = SHAPES[type] ?? "M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3z";
  const stroke = type === "config" || type === "data_entity";
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0" style={{ color: `var(--t-${type}, var(--t-config))` }}>
      <path d={d} fill={stroke ? "none" : "currentColor"} stroke="currentColor" strokeWidth={stroke ? 1.8 : 0} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
export function TypeTag({ type }: { type: string }) {
  return <span className="inline-flex items-center gap-1.5 text-sm font-medium first-letter:uppercase"><TypeGlyph type={type} />{typeLabel(type)}</span>;
}

/* ------------------------------------------------------------------ dialog (native <dialog>: focus trap + Esc for free) */
export function Dialog({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref} aria-labelledby={id} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[24px] border border-line bg-surface p-0 text-ink shadow-[var(--shadow)]"
    >
      {open && (
        <div className="p-6 sm:p-7">
          <h2 id={id} className="title text-2xl">{title}</h2>
          <div className="mt-3">{children}</div>
          {footer && <div className="mt-7 flex flex-wrap justify-end gap-2">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
