import type { CSSProperties, ReactNode } from "react";

/*
 * The viaduct in elevation, the app's own drawing of the landing page's bridge. One arch is one of the five steps:
 * granite is the old app, orange is a step that is done. `Arch` draws a single bay, 100 x 58 units, so bays can be laid
 * side by side in a grid and still read as one deck.
 */
const RIB = "M11 58V46a39 39 0 0 1 78 0v12";
const COLUMNS = [18, 30, 70, 82].map((x) => { const d = Math.abs(x - 50); return `M${x} 7V${(46 - Math.sqrt(39 * 39 - d * d)).toFixed(1)}`; }).join("");

export function Arch({ state = "old", i = 0 }: { state?: "old" | "new" | "planned"; i?: number }) {
  return (
    <svg viewBox="0 0 100 58" className="block w-full overflow-visible" aria-hidden="true" style={{ "--i": i } as CSSProperties}>
      {state !== "planned" && <><path className="via-old" d="M-.3 5h100.6v53H92V46a42 42 0 0 0-84 0v12H-.3z" /><path className="via-old-ring" d="M9.5 58V46a40.5 40.5 0 0 1 81 0v12" /><path className="via-old-cap" d="M-.3 2.5h100.6v3H-.3z" /></>}
      {state === "planned" && <path d={`M0 4h100${RIB}`} fill="none" stroke="var(--line-strong)" strokeWidth="1.5" strokeDasharray="4 4" />}
      {state === "new" && <><path pathLength={1} className="via-new via-draw" d={RIB} /><path pathLength={1} className="via-new via-draw" style={{ strokeWidth: 1.8 }} d={COLUMNS} /><rect className="via-new-deck" x="-.3" y="1" width="100.6" height="6" /></>}
    </svg>
  );
}

/** Five small bays: how far one project has come. */
export function MiniSpan({ done = 0, planned = false, className }: { done?: number; planned?: boolean; className?: string }) {
  return <span className={`grid grid-cols-5 ${className ?? ""}`} aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <Arch key={i} i={i} state={planned ? "planned" : i < done ? "new" : "old"} />)}</span>;
}

/** Banks of fog. `clear` (0 to 1) sweeps them off from left to right; the sweep eases between values (globals.css). */
export function Fog({ clear = 0, className }: { clear?: number; className?: string }) {
  return (
    <span className={`fog ${className ?? ""}`} aria-hidden="true" style={{ "--clear": clear } as CSSProperties}>
      {[[-6, 34, 60, 70], [22, 48, 50, 58], [48, 30, 58, 74], [70, 46, 46, 60], [8, 66, 90, 46], [30, 20, 60, 50]].map(([x, y, w, h], i) => (
        <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, animationDelay: `${-i * 4}s`, animationDuration: `${15 + i * 4}s` }} />
      ))}
    </span>
  );
}

/** A panel of sky and water with the viaduct standing in it. `clear` puts fog over it (0 thick, 1 gone), `rider` a
    surveyor on the deck, `bay` captions each arch on the water, and `children` sit in the sky above. */
export function ViaductScene({ states, clear, rider, bay, children, className }: { states: ("old" | "new")[]; clear?: number; rider?: number; bay?: (i: number) => ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`scene ${className ?? ""}`}>
      {children}
      <div className="relative">
        <div className="relative grid px-0" style={{ gridTemplateColumns: `repeat(${states.length}, minmax(0, 1fr))` }}>{states.map((s, i) => <Arch key={`${i}-${s}`} state={s} i={i} />)}</div>
        <div className="relative overflow-hidden" style={{ background: "var(--water)" }}>
          <div aria-hidden="true" className="absolute inset-x-0 top-0 grid opacity-35 blur-[2px]" style={{ gridTemplateColumns: `repeat(${states.length}, minmax(0, 1fr))`, transform: "scaleY(-1)", maskImage: "linear-gradient(0deg, #000, transparent 90%)" }}>{states.map((s, i) => <Arch key={`${i}-${s}`} state={s} i={i} />)}</div>
          {bay ? <div className="relative grid" style={{ gridTemplateColumns: `repeat(${states.length}, minmax(0, 1fr))` }}>{states.map((_, i) => <div key={i} className="min-w-0">{bay(i)}</div>)}</div> : <div className="h-10" />}
        </div>
        {clear !== undefined && <Fog clear={clear} />}
        {rider !== undefined && <span aria-hidden="true" className="rider" style={{ transform: `translateX(${3 + rider * 94}%)` }}><i /></span>}
      </div>
    </div>
  );
}
