"use client";

import { useEffect, useRef } from "react";
import type { SpanScene } from "./span/scene";

/*
 * Drives the landing stage (`#run` in app/page.tsx). Scroll position becomes a beat from 0 to 6; the scene, the chapter copy
 * and the labels hanging in the scene are all read from that one number, so scrolling back plays it backwards.
 * Nothing here runs unless boot.ts marked the page `live`; otherwise the page stays a sequence of stills.
 */
const BEATS = 6;
/** When each chapter's copy is on screen, in beats. */
const SHOW = [[0.95, 1.92], [2.05, 2.88], [2.98, 3.92], [4.05, 4.92], [5.1, 9]] as const;
/** Where a jump to a chapter lands. */
export const LAND = [1.45, 2.5, 3.55, 4.72, 5.85] as const;

const live = () => document.documentElement.dataset.stage === "live";
const isNight = () => document.documentElement.dataset.theme === "dark";
/** Give up on WebGL and show the stills: the story is complete either way. */
const fallBack = () => { document.documentElement.dataset.stage = "still"; dispatchEvent(new Event("resize")); };

export function Stage() {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = mount.current, sec = document.getElementById("run");
    if (!host || !sec || !live()) return;
    const $ = <T extends HTMLElement>(q: string) => [...sec.querySelectorAll<T>(q)];
    const chapters = $("[data-ch]"), tags = $("[data-tag]"), ticks = $("[data-go]"), hero = $("[data-hero]")[0]!, cta = $(".hero-row")[0]!, rail = $("[data-rail]")[0]!;
    const slice = $("[data-slice]")[0]!, pairs = $("[data-pairs]")[0]!, moved = $("[data-moved]")[0]!, ends = $("[data-end]");
    let scene: SpanScene | null = null, mod: typeof import("./span/scene") | null = null, alive = true, seen = true, shown = -1, night = isNight();

    const beat = () => { const r = sec.getBoundingClientRect(); return Math.max(0, Math.min(BEATS, (-r.top / Math.max(1, r.height - innerHeight)) * BEATS)); };
    const text = (el: HTMLElement, v: string) => { if (el.textContent !== v) el.textContent = v; };
    const state = (el: HTMLElement, v: string) => { if (el.dataset.state !== v) el.dataset.state = v; };
    const pin = (el: HTMLElement, at: [number, number, number]) => { const p = scene!.project(at); el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`; };

    const sync = () => {
      const b = beat();
      if (Math.abs(b - shown) > 0.0005) {
        shown = b;
        hero.style.setProperty("--out", Math.min(1, b / 0.62).toFixed(3)); cta.inert = b > 0.5;
        chapters.forEach((c, i) => state(c, b < SHOW[i]![0] ? "before" : b > SHOW[i]![1] ? "after" : "on"));
        state(rail, b > 0.7 ? "on" : "off"); rail.inert = b <= 0.7;
        ticks.forEach((t, i) => {
          const from = i + 0.7 + (i ? 0.3 : 0), to = i + 2, on = b >= from && (b < to || i === 4);
          t.style.setProperty("--p", Math.max(0, Math.min(1, (b - from) / (i === 4 ? 0.85 : to - from))).toFixed(3));
          if (on) t.setAttribute("aria-current", "step"); else t.removeAttribute("aria-current");
        });
        tags.forEach((t, i) => { state(t, b < 1.02 + i * 0.1 || b > 2.86 ? "off" : b < 2.16 + i * 0.16 ? "on" : "signed"); });
        if (mod) {
          const now = mod.told(b);
          state(slice, b > 3.02 && b < 3.95 ? "on" : "off"); text(slice.firstElementChild as HTMLElement, `Slice ${Math.max(1, Math.min(5, Math.ceil(now.spans)))} of 5`);
          ends.forEach((e) => state(e, b > 4.12 && b < 4.9 ? "on" : "off"));
          text(pairs, String(now.pairs)); text(moved, String(now.moved));
        }
      }
      if (scene && mod) {
        scene.set(b);
        if (b > 0.9 && b < 3) tags.forEach((t, i) => pin(t, mod!.CROWNS[i]!));
        if (b > 2.9 && b < 4.1) pin(slice, mod.headAt(Math.min(5, mod.told(b).spans)));
        if (b > 4 && b < 5) ends.forEach((e) => pin(e, e.dataset.end === "old" ? mod!.DECK_END.old : mod!.DECK_END.new));
      }
    };
    sync();
    addEventListener("scroll", sync, { passive: true });

    const onMove = (e: PointerEvent) => scene?.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const lost = (e: Event) => { e.preventDefault(); fallBack(); teardown(); };
    let canvas: HTMLCanvasElement | null = null, ro: ResizeObserver | null = null, io: IntersectionObserver | null = null;
    const strike = () => { canvas?.removeEventListener("webglcontextlost", lost); scene?.dispose(); scene = null; canvas?.remove(); canvas = null; };
    const play = () => { if (seen && !document.hidden) scene?.start(); else scene?.stop(); };
    const teardown = () => { ro?.disconnect(); io?.disconnect(); themes.disconnect(); removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", play); strike(); };
    /** Put up the scene in the light of the current theme. False when WebGL gave up. */
    const raise = () => {
      night = isNight(); canvas = document.createElement("canvas"); host.append(canvas);
      try { scene = mod!.createSpan(canvas, { night, onFrame: sync }); } catch { teardown(); fallBack(); return false; }
      shown = -1; sync(); scene.frame(performance.now() / 1000);
      canvas.addEventListener("webglcontextlost", lost);
      return true;
    };
    // The theme changed: swap the scene before the next paint, so the theme button's reveal shows the new light. If it is off screen, wait.
    const relight = () => { if (!mod || !scene || !seen || night === isNight()) return; strike(); if (raise()) { canvas!.style.transition = "none"; canvas!.setAttribute("data-ready", ""); play(); } };
    const themes = new MutationObserver(relight); themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    import("./span/scene").then((m) => {
      if (!alive) return;
      mod = m; if (!raise()) return;
      requestAnimationFrame(() => canvas?.setAttribute("data-ready", ""));
      if (matchMedia("(hover: hover) and (pointer: fine)").matches) addEventListener("pointermove", onMove, { passive: true });
      ro = new ResizeObserver(() => scene?.resize()); ro.observe(host);
      io = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; relight(); play(); }, { rootMargin: "80px" }); io.observe(sec);
      document.addEventListener("visibilitychange", play);
    }).catch(fallBack);

    const go = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-go]"); if (!t) return;
      const r = sec.getBoundingClientRect(), y = scrollY + r.top + (LAND[Number(t.dataset.go)]! / BEATS) * (r.height - innerHeight);
      dispatchEvent(new CustomEvent("lp:to", { detail: y }));
    };
    rail.addEventListener("click", go);
    return () => { alive = false; removeEventListener("scroll", sync); rail.removeEventListener("click", go); teardown(); };
  }, []);
  return <div ref={mount} className="gl" aria-hidden="true" />;
}

/** The closing scene: the finished span at night. Built when it is close, so only one scene draws at a time. */
export function NightBay() {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = mount.current;
    if (!host || !live()) return;
    let scene: SpanScene | null = null, canvas: HTMLCanvasElement | null = null, alive = true, seen = false, asked = false;
    const onMove = (e: PointerEvent) => scene?.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const lost = () => { canvas?.remove(); scene?.stop(); scene = null; };  // the still underneath takes over
    const ro = new ResizeObserver(() => scene?.resize());
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      if (!seen) return scene?.stop();
      if (scene) return scene.start();
      if (asked) return;
      asked = true;
      import("./span/scene").then((m) => {
        if (!alive) return;
        canvas = document.createElement("canvas"); host.append(canvas);
        try { scene = m.createSpan(canvas, { night: true, finale: true }); } catch { canvas.remove(); return; }
        canvas.addEventListener("webglcontextlost", lost);
        scene.set(5.9); scene.frame(performance.now() / 1000);
        requestAnimationFrame(() => canvas?.setAttribute("data-ready", ""));
        ro.observe(host); if (seen) scene.start();
      }).catch(() => {});
    }, { rootMargin: "500px" });
    io.observe(host);
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) addEventListener("pointermove", onMove, { passive: true });
    return () => { alive = false; io.disconnect(); ro.disconnect(); removeEventListener("pointermove", onMove); canvas?.removeEventListener("webglcontextlost", lost); scene?.dispose(); canvas?.remove(); };
  }, []);
  return <div ref={mount} className="gl" aria-hidden="true" />;
}
