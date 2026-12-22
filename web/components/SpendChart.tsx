"use client";
import { useRef, useState } from "react";
import { usd } from "@/lib/format";

const day = (d: Date) => d.toISOString().slice(0, 10);
const nice = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Spend per day, one bar for every day of the period. Hover, touch or use the arrow keys to read a day. */
export function SpendChart({ days, byDay }: { days: number; byDay: Map<string, number> }) {
  const [now] = useState(() => Date.now());
  const [pick, setPick] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const all = Array.from({ length: days }, (_, i) => { const d = day(new Date(now - (days - 1 - i) * 86_400_000)); return { d, v: byDay.get(d) ?? 0 }; });
  const max = Math.max(...all.map((x) => x.v)), active = all.filter((x) => x.v > 0).length;
  const read = (e: React.PointerEvent) => { const r = plot.current!.getBoundingClientRect(); setPick(Math.max(0, Math.min(days - 1, Math.floor(((e.clientX - r.left) / r.width) * days)))); };
  const p = pick === null ? null : all[pick] ?? null;
  return (
    <figure className="flex min-w-0 flex-col p-6 lg:p-8">
      <figcaption className="flex min-h-6 items-baseline justify-between gap-4 text-sm"><span className="font-semibold">Spend per day</span><span className="tnum" aria-live="polite">{p ? <><span className="text-muted">{nice(p.d)}</span> <span className="font-semibold">{usd(p.v)}</span></> : <span className="text-muted">{max > 0 ? `Highest ${usd(max)}` : "No spend in this period"}</span>}</span></figcaption>
      <div
        ref={plot} tabIndex={0} role="img" aria-label={`Daily spend over ${days} days: ${active} days with activity, highest ${usd(max)}. The table below lists every run.`}
        onPointerMove={read} onPointerDown={read} onPointerLeave={() => setPick(null)} onBlur={() => setPick(null)}
        onKeyDown={(e) => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!s) return; e.preventDefault(); setPick((i) => Math.max(0, Math.min(days - 1, i === null ? (s > 0 ? 0 : days - 1) : i + s))); }}
        className="mt-6 flex h-44 touch-pan-y items-end border-b border-line-strong lg:h-auto lg:min-h-60 lg:flex-1"
      >
        {all.map(({ d, v }, i) => (
          <span key={d} className="flex h-full flex-1 items-end justify-center px-px">
            <span className="grow-in w-full max-w-6 origin-bottom rounded-t-[4px] transition-colors" style={{ "--i": i / days, height: v ? `${Math.max(2, (v / max) * 100)}%` : 2, background: pick === i ? "var(--span)" : v ? "var(--ink)" : "var(--line)" } as React.CSSProperties} />
          </span>
        ))}
      </div>
      <p className="tnum mt-2 flex justify-between text-[13px] text-muted" aria-hidden="true"><span>{nice(all[0]!.d)}</span><span>{nice(all[Math.floor(days / 2)]!.d)}</span><span>Today</span></p>
    </figure>
  );
}
