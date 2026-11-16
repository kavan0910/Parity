import type { CSSProperties } from "react";
import { CountUp } from "./CountUp";

const v = (o: Record<string, string | number>) => o as CSSProperties;
const pt = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

/** A ring of n segments, one per recorded case. Each segment lights in turn when the card scrolls into view. Decorative; the card text carries the figure. */
export function SegmentRing({ n, label }: { n: number; label: string }) {
  const span = 360 / n, gap = 9;
  return (
    <div className="gring" aria-hidden="true">
      <i className="gring-glow" />
      <svg viewBox="0 0 120 120">
        {Array.from({ length: n }, (_, k) => {
          const a0 = k * span + gap / 2, a1 = (k + 1) * span - gap / 2;
          const [x0, y0] = pt(60, 60, 50, a0), [x1, y1] = pt(60, 60, 50, a1);
          return <path key={k} className="seg" style={v({ "--k": k })} d={`M${x0.toFixed(2)} ${y0.toFixed(2)} A50 50 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`} />;
        })}
      </svg>
      <div className="gring-val"><b><CountUp to={n} /></b><span>{label}</span></div>
    </div>
  );
}

/** A thin arc with a tick scale and a slow scanner dot. `value` is a percentage. Decorative. */
export function ArcRing({ value, label }: { value: number; label: string }) {
  const C = 2 * Math.PI * 48, lit = Math.round((value / 100) * 60);
  return (
    <div className="gring" aria-hidden="true">
      <i className="gring-glow" />
      <svg viewBox="0 0 120 120">
        <defs>
          <linearGradient id="arcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3ffd0" /><stop offset="1" stopColor="#c2f542" /></linearGradient>
        </defs>
        {Array.from({ length: 60 }, (_, k) => {
          const major = k % 5 === 0, [x0, y0] = pt(60, 60, major ? 53 : 55, k * 6), [x1, y1] = pt(60, 60, 58.5, k * 6);
          return <line key={k} className={`tick ${k < lit ? "lit" : ""}`} style={v({ "--k": k })} x1={x0} y1={y0} x2={x1} y2={y1} />;
        })}
        <circle className="arc-bg" cx="60" cy="60" r="48" />
        <circle className="arc-fg" cx="60" cy="60" r="48" strokeDasharray={`${(C * value) / 100} ${C}`} transform="rotate(-90 60 60)" />
        <g className="scan"><circle cx="60" cy="12" r="3" /></g>
      </svg>
      <div className="gring-val"><b><CountUp to={value} post="%" /></b><span>{label}</span></div>
    </div>
  );
}
