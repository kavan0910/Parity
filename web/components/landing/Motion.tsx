"use client";

import { useEffect } from "react";

/*
 * Scroll motion for everything below the stage, on one clock: Lenis is driven by the GSAP ticker and feeds ScrollTrigger.
 *   [data-split]  a heading's lines rise out of the deck
 *   [data-rise]   the children of a group arrive one after the other
 *   [data-deck]   a bar is laid from left to right (the two decks over the comparison, rules, rails)
 *   [data-arch]   an orange arch is drawn between two stacks, then the new name settles
 *   [data-count]  a measured figure counts to its value once
 *   [data-pairs-run] the 24 recorded cases light up in pairs as you scroll past
 *   [data-mist]   fog parallax at the foot of the stage
 * The page is complete without JavaScript: start states are only set once this runs, and never under reduced motion.
 */
export function Motion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp"), bar = document.querySelector<HTMLElement>(".lp-bar");
    if (!root || !bar) return;
    // the bar gets a background once it leaves the scene; this is state, not decoration, so it runs for everyone
    // (live: as soon as the pinned picture starts to move away, or the bridge slides under the menu; still: once the hero has passed)
    const live = document.documentElement.dataset.stage === "live";
    const stage = live ? document.getElementById("run")! : root.querySelector("[data-hero]")!;
    const io = new IntersectionObserver(([e]) => { bar.dataset.over = e?.isIntersecting ? "scene" : "page"; }, { rootMargin: live ? "-100% 0px 0px 0px" : "0px 0px -100% 0px" });
    io.observe(stage);
    const jump = (y: number) => scrollTo({ top: y, behavior: "auto" });
    let to = jump;
    const onTo = (e: Event) => to((e as CustomEvent<number>).detail);
    addEventListener("lp:to", onTo);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => { io.disconnect(); removeEventListener("lp:to", onTo); };

    let alive = true, undo = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }, { SplitText }, { default: Lenis }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("gsap/SplitText"), import("lenis")]);
      await document.fonts?.ready;
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const lenis = new Lenis({ autoRaf: false, anchors: { offset: 0 }, lerp: 0.12 });
      const tick = (t: number) => lenis.raf(t * 1000);
      lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      to = (y) => lenis.scrollTo(y, { duration: 1.6, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });

      const all = (q: string) => [...root.querySelectorAll<HTMLElement>(q)], ease = "expo.out";
      const ctx = gsap.context(() => {
        all("[data-split]").forEach((el) => SplitText.create(el, {
          type: "lines", mask: "lines", autoSplit: true, linesClass: "lp-line",
          onSplit: (s) => gsap.from(s.lines, { yPercent: 108, duration: 1.1, ease, stagger: 0.09, scrollTrigger: { trigger: el, start: "top 88%", once: true } }),
        }));
        all("[data-rise]").forEach((g) => gsap.from(g.children, { y: 34, autoAlpha: 0, duration: 0.9, ease, stagger: 0.07, clearProps: "all", scrollTrigger: { trigger: g, start: "top 86%", once: true } }));
        all("[data-deck]").forEach((el, i) => gsap.from(el, { scaleX: 0, transformOrigin: "0 50%", duration: 1.3, ease: "power3.inOut", delay: (i % 2) * 0.12, scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
        all("[data-arch]").forEach((row) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 80%", once: true } });
          tl.from(row.querySelectorAll("path"), { strokeDashoffset: 1, duration: 0.9, ease: "power2.inOut", stagger: 0.08 })
            .from(row.querySelectorAll("[data-new]"), { x: -26, autoAlpha: 0, duration: 0.7, ease, clearProps: "all" }, 0.5);
        });
        all("[data-count]").forEach((el) => {
          const end = Number(el.dataset.count), dec = Number(el.dataset.dec ?? 0), pre = el.dataset.pre ?? "", suf = el.dataset.suf ?? "", o = { v: 0 };
          gsap.to(o, { v: end, duration: 1.3, ease: "power2.out", onUpdate: () => { el.textContent = pre + o.v.toFixed(dec) + suf; }, scrollTrigger: { trigger: el, start: "top 90%", once: true } });
        });
        all("[data-pairs-run]").forEach((g) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: g, start: "top 78%", end: "top 32%", scrub: 0.4 } });
          tl.from(g.querySelectorAll(".new"), { y: -26, autoAlpha: 0, ease: "power2.out", duration: 0.5, stagger: 0.12 });
        });
        all("[data-dots]").forEach((g) => gsap.from(g.children, { scale: 0, duration: 0.5, ease: "power3.out", stagger: { amount: 0.9, from: "start" }, scrollTrigger: { trigger: g, start: "top 88%", once: true } }));
        all("[data-spans]").forEach((g) => gsap.from(g.querySelectorAll(".via-new"), { strokeDashoffset: 1, ease: "none", stagger: 0.5, scrollTrigger: { trigger: g, start: "top 82%", end: "top 38%", scrub: 0.3 } }));
      }, root);
      undo = () => { gsap.ticker.remove(tick); lenis.destroy(); ctx.revert(); };
      ScrollTrigger.refresh();
    })().catch(() => {});
    return () => { alive = false; io.disconnect(); removeEventListener("lp:to", onTo); undo(); };
  }, []);
  return null;
}
