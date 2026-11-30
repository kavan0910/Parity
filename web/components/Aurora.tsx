"use client";
import { useEffect, useRef } from "react";

/**
 * Decorative neon ribbons behind the landing page: a few twisting bundles of thin lines drawn with additive blending on a canvas.
 * It drifts with time, shifts a little with scroll and pointer, pauses when the tab is hidden, and renders one still frame for
 * visitors who prefer reduced motion. It carries no information, so it is hidden from assistive technology.
 */
export function Aurora() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const RIBBONS = [
      { hue: 74, amp: 0.13, f: 1.6, s: 0.22, y: 0.62, w: 0.1, a: 0.34 },
      { hue: 96, amp: 0.1, f: 2.3, s: -0.17, y: 0.5, w: 0.07, a: 0.26 },
      { hue: 150, amp: 0.15, f: 1.2, s: 0.13, y: 0.72, w: 0.12, a: 0.2 },
      { hue: 190, amp: 0.09, f: 2.9, s: -0.25, y: 0.42, w: 0.06, a: 0.18 },
      { hue: 62, amp: 0.12, f: 1.9, s: 0.19, y: 0.34, w: 0.08, a: 0.2 },
    ];
    const STRANDS = 26, STEPS = 70;
    let W = 0, H = 0, dpr = 1, raf = 0, px = 0, py = 0, tx = 0, ty = 0, visible = true;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.15;
      const sy = Math.min(window.scrollY, 1400) * 0.18;
      const dim = 1 - Math.min(window.scrollY, 1000) / 1000 * 0.62;
      RIBBONS.forEach((r, k) => {
        for (let j = 0; j < STRANDS; j++) {
          const o = j / (STRANDS - 1) * 2 - 1;
          ctx.beginPath();
          for (let i = 0; i <= STEPS; i++) {
            const u = i / STEPS, x = u * (W + 160) - 80 + px * (10 + k * 5);
            const twist = 0.5 + 0.5 * Math.sin(u * 3.1 + t * 0.35 * r.s * 4 + k * 1.7);
            const y = H * r.y - sy * (0.6 + k * 0.12) + py * (8 + k * 4)
              + H * r.amp * Math.sin(u * r.f * 3 + t * r.s + k)
              + H * r.amp * 0.55 * Math.sin(u * r.f * 5.3 - t * r.s * 1.4 + k * 2.3)
              + o * H * r.w * (0.15 + twist);
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
          const edge = 1 - Math.abs(o) * 0.75;
          ctx.strokeStyle = `hsla(${r.hue + o * 14}, 92%, ${58 + edge * 10}%, ${Math.min(1, r.a * edge * 1.5 * dim)})`;
          ctx.stroke();
        }
      });
      ctx.globalCompositeOperation = "source-over";
    };
    resize();
    if (reduce) { draw(4); } else {
      const start = performance.now();
      const loop = (now: number) => {
        px += (tx - px) * 0.04; py += (ty - py) * 0.04;
        if (visible) draw((now - start) / 1000);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    const onMove = (e: PointerEvent) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; };
    const onVis = () => { visible = !document.hidden; };
    const onResize = () => { resize(); if (reduce) draw(4); };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return <canvas ref={ref} className="lp-aurora h-dvh w-full" aria-hidden="true" />;
}
