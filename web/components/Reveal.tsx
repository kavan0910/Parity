"use client";

import { useEffect } from "react";

/*
 * Section reveals below the hero (ui-master techniques/scroll.md §1). Blocks marked data-reveal fade and rise once as
 * they enter the viewport; children of a data-stagger group cascade. Fail-safe: nothing is hidden until this effect
 * runs, so the page is complete without JS, and reduced motion skips it entirely.
 */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    document.querySelectorAll<HTMLElement>("[data-stagger]").forEach((group) => {
      const step = Number(group.dataset.stagger) || 100;
      const base = Number(group.dataset.staggerBase) || 0;
      group.querySelectorAll<HTMLElement>(":scope > [data-reveal]").forEach((el, i) => el.style.setProperty("--d", `${base + i * step}ms`));
    });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    // anything already on screen (a deep link, a reload mid-page) shows at once instead of fading in
    const vh = window.innerHeight;
    els.forEach((el) => { if (el.getBoundingClientRect().top < vh) el.classList.add("is-in"); else io.observe(el); });
    root.dataset.revealReady = "";
    return () => { io.disconnect(); delete root.dataset.revealReady; };
  }, []);
  return null;
}
