"use client";
import { animate, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef } from "react";
import { cx } from "./ui";

/** A number that settles on its value, and moves from the old value to a new one when the data changes. */
export function Count({ n, f }: { n: number; f: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null), from = useRef(0), fmt = useRef(f);
  const calm = useReducedMotion();
  useEffect(() => { fmt.current = f; });
  useEffect(() => {
    const whole = Number.isInteger(n) && Number.isInteger(from.current);
    const c = animate(from.current, n, {
      duration: calm ? 0 : 0.9, ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { from.current = v; if (ref.current) ref.current.textContent = fmt.current(whole ? Math.round(v) : v); },
      onComplete: () => { from.current = n; if (ref.current) ref.current.textContent = fmt.current(n); },
    });
    return () => c.stop();
  }, [n, calm]);
  return <span ref={ref}>{f(n)}</span>;
}

/** A labelled figure for the top of a page. Shows a dash of the same height while it loads, so nothing jumps. */
export function Figure({ k, n, f = String, text, small, className }: { k: string; n?: number; f?: (n: number) => string; text?: string; small?: boolean; className?: string }) {
  const ready = n !== undefined || text !== undefined;
  return (
    <div className={cx("min-w-0", className)}>
      <dt className="text-[13px] font-medium">{k}</dt>
      <dd className={cx("figure mt-2 capitalize", small ? "text-[clamp(1.5rem,1.2rem+.9vw,2.1rem)]" : "text-[clamp(2rem,1.4rem+2.1vw,3.5rem)]")}>{!ready ? <span className="opacity-40">–</span> : n !== undefined ? <Count n={n} f={f} /> : text}</dd>
    </div>
  );
}

/** A file reference that wraps after a slash or before the line number. It stays one run of text, so search and copy work. */
export function FileRef({ value }: { value: string }) {
  return <>{value.split(/(?<=\/)|(?=:\d)/).map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{p}</Fragment>)}</>;
}
