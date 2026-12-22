"use client";
import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { cx } from "./ui";

/** One spring for everything that slides: quick, no overshoot, and it picks up from wherever it is when interrupted. */
export const SPRING = { type: "spring", stiffness: 520, damping: 44, mass: 0.9 } as const;

/** The orange deck under the current item. Shared by the navigation, the project tabs and the switches. */
export function Marker({ id, className }: { id: string; className?: string }) {
  return <motion.span layoutId={id} transition={SPRING} className={className} aria-hidden="true" />;
}

export interface Option<T extends string> { id: T; label: ReactNode }
/** A switch between a few views. `kind="toggle"` is a set of pressed buttons, `kind="tabs"` a tab list with arrow keys. */
export function Segmented<T extends string>({ options, value, onChange, label, kind = "toggle", className }: { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string; kind?: "toggle" | "tabs"; className?: string }) {
  const uid = useId();
  const tabs = kind === "tabs";
  return (
    <div role={tabs ? "tablist" : "group"} aria-label={label} className={cx("inline-flex max-w-full gap-1 overflow-x-auto rounded-[13px] bg-surface-2 p-1", className)}>
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <button key={o.id} type="button" onClick={() => onChange(o.id)}
            {...(tabs ? { role: "tab", id: `tab-${o.id}`, "aria-selected": on, "aria-controls": `panel-${o.id}`, tabIndex: on ? 0 : -1 } : { "aria-pressed": on })}
            onKeyDown={tabs ? (e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              const next = options[(i + d + options.length) % options.length]!;
              onChange(next.id); document.getElementById(`tab-${next.id}`)?.focus();
            } : undefined}
            className={cx("relative isolate min-h-9 whitespace-nowrap rounded-[10px] px-4 text-sm font-semibold transition-colors", on ? "text-ink" : "text-muted hover:text-ink")}>
            {on && <Marker id={`seg-${uid}`} className="absolute inset-0 -z-10 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_38_43/.08)]" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
