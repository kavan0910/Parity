import type { CSSProperties } from "react";

const v = (o: Record<string, string | number>) => o as CSSProperties;

/** One small animated icon per audience. Decorative: the card heading says who it is for. */
export function PersonaIcon({ kind }: { kind: "stack" | "report" | "map" }) {
  return (
    <span className={`pi pi-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {kind === "stack" && (
          <>
            {[2, 1, 0].map((i) => (
              <path key={i} className={`pl ${i === 0 ? "top" : ""}`} style={v({ "--i": i })} d="M32 12 L54 22 L32 32 L10 22 Z" transform={`translate(0 ${i * 11})`} />
            ))}
            <path className="up" d="M32 6 V1.5 M29 4.5 L32 1.5 L35 4.5" />
          </>
        )}
        {kind === "report" && (
          <>
            <rect className="back" x="20" y="10" width="30" height="40" rx="5" />
            <rect className="front" x="12" y="6" width="32" height="42" rx="5" />
            {[19, 27, 35].map((y, i) => <path key={y} className="ln" style={v({ "--i": i })} d={`M19 ${y} H${i === 2 ? 30 : 37}`} />)}
            <circle className="badge" cx="44" cy="46" r="10" />
            <path className="chk" d="M39.5 46 L43 49.5 L49 42.5" />
          </>
        )}
        {kind === "map" && (
          <>
            <path className="ed" d="M14 46 L30 24 M30 24 L50 40 M30 24 L47 14" />
            {[[14, 46], [30, 24], [50, 40], [47, 14]].map(([x, y], i) => <circle key={i} className="nd" style={v({ "--i": i })} cx={x} cy={y} r="4" />)}
            <g className="lens"><circle cx="30" cy="24" r="11" /><path d="M38 32 L45 39" /></g>
          </>
        )}
      </svg>
    </span>
  );
}
