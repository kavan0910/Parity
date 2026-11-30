"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

const DURATION = 5000;
type Step = { n: string; t: string; d: string; where: "app" | "cli" };

/**
 * How it works: on wide screens the scene plays by itself, one step every few seconds, with a progress line under the active title.
 * Hover pauses it, a click jumps to a step. On small screens (and without JavaScript) every step shows its own scene inline.
 */
export function ScrollStory({ steps, stage, inline }: { steps: readonly Step[]; stage: ReactNode[]; inline: ReactNode[] }) {
  const [active, setActive] = useState(0);
  const [pct, setPct] = useState(0);
  const [sub, setSub] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const hover = useRef(false);
  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>(".story-steps [data-step]") ?? []);
    let raf = 0, last = 0, inView = true, hidden = false;
    // wide screens: the scene plays by itself, like a video, and pauses while off screen, hovered or in a background tab
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - (last || now)); last = now;
      if (!wide.matches || reduce || !inView || hidden || hover.current) return;
      elapsed.current += dt;
      if (elapsed.current >= DURATION) { elapsed.current = 0; setActive((a) => (a + 1) % steps.length); }
      setSub(elapsed.current / DURATION);
    };
    // small screens: every step is inline, follow the scroll position
    const update = () => {
      if (wide.matches) return;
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
    const onScroll = () => requestAnimationFrame(update);
    const io = new IntersectionObserver(([e]) => { inView = !!e?.isIntersecting; }, { threshold: 0.35 });
    if (root.current) io.observe(root.current);
    const onVis = () => { hidden = document.hidden; };
    update();
    raf = requestAnimationFrame(tick);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); document.removeEventListener("visibilitychange", onVis); };
  }, [steps.length]);
  const goTo = (i: number) => { elapsed.current = 0; setSub(0); setActive(i); };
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
      <div className="pin-track">
        <div className="pin" onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}>
          <ol className="pin-list">
            {steps.map((s, i) => (
              <li key={s.n} className={`pin-item ${i === active ? "on" : ""}`}>
                <button type="button" className="pin-btn" aria-current={i === active ? "step" : undefined} onClick={() => goTo(i)}>
                  <span className="pin-meta">
                    <span className="story-n">{s.n}</span>
                    <span className={`story-tag ${s.where === "app" ? "app" : ""}`}>{s.where === "app" ? "in this app" : "CLI beta"}</span>
                  </span>
                  <h3 className="pin-title">{s.t}</h3>
                </button>
                <div className="pin-more"><p>{s.d}</p></div>
                <span className="pin-bar" aria-hidden="true"><i style={{ transform: `scaleX(${i === active ? sub : 0})` }} /></span>
              </li>
            ))}
          </ol>
          <div className="pin-stage" aria-hidden="true">
            <div className="stage-frame">
              {stage.map((p, i) => <div key={i} className={`stage-slot ${i === active ? "on" : ""}`}>{p}</div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
