"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Step = { n: string; t: string; d: string; where: "app" | "cli" };

/**
 * Scroll-driven story: on wide screens the stage on the right stays pinned and swaps scene as each step text passes the middle
 * of the viewport. On small screens (and without JavaScript) every step shows its own scene inline. All text is in the HTML.
 */
export function ScrollStory({ steps, stage, inline }: { steps: readonly Step[]; stage: ReactNode[]; inline: ReactNode[] }) {
  const [active, setActive] = useState(0);
  const [pct, setPct] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-step]") ?? []);
    if (!items.length) return;
    let raf = 0;
    const update = () => {
      const mid = innerHeight * 0.5;
      let best = 0, bestD = Infinity;
      items.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      setActive(best);
      const box = root.current!.getBoundingClientRect();
      setPct(Math.max(0, Math.min(1, (mid - box.top) / box.height)));
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={root} className="story" data-active={active}>
      <ol className="story-steps">
        <span className="story-rail" aria-hidden="true"><i style={{ transform: `scaleY(${pct})` }} /></span>
        {steps.map((s, i) => (
          <li key={s.n} data-step={i} className={`story-step ${i === active ? "is-on" : ""}`}>
            <div className="story-copy">
              <div className="flex items-center gap-3">
                <span className="story-n">{s.n}</span>
                <span className={`story-tag ${s.where === "app" ? "app" : ""}`}>{s.where === "app" ? "in this app" : "CLI beta"}</span>
              </div>
              <h3 className="display mt-4 text-3xl sm:text-4xl">{s.t}</h3>
              <p className="mt-3 max-w-md text-muted">{s.d}</p>
            </div>
            <div className="story-inline in">{inline[i]}</div>
          </li>
        ))}
      </ol>
      <div className="story-stage" aria-hidden="true">
        <div className="stage-frame glass">
          {stage.map((p, i) => <div key={i} className={`stage-slot ${i === active ? "on" : ""}`}>{p}</div>)}
          <div className="stage-dots">{steps.map((s, i) => <i key={s.n} className={i === active ? "on" : ""} />)}</div>
        </div>
      </div>
    </div>
  );
}
