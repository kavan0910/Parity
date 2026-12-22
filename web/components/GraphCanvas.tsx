"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import { layoutGraph, type Point } from "@/lib/graphLayout";
import { degrees } from "@/lib/graphFilter";
import type { GraphEdge, GraphNode } from "@/lib/types";
import { typeLabel } from "@/lib/format";
import { TypeGlyph } from "./ui";

interface View { x: number; y: number; k: number }
/** What is on screen for one node right now. Every frame moves it a little towards its target, so nothing ever restarts. */
interface Body { x: number; y: number; r: number; a: number }
const W = 1000, H = 700, KMIN = 0.2, KMAX = 8;
const COLOURS = ["ink", "surface", "span", "line-strong", "legacy", "t-component", "t-endpoint", "t-data_entity", "t-business_rule", "t-external_dependency", "t-config"];

function drawShape(ctx: CanvasRenderingContext2D, type: string, x: number, y: number, r: number) {
  ctx.beginPath();
  switch (type) {
    case "component": ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35); break;
    case "endpoint": ctx.moveTo(x, y - r * 1.25); ctx.lineTo(x + r * 1.25, y); ctx.lineTo(x, y + r * 1.25); ctx.lineTo(x - r * 1.25, y); ctx.closePath(); break;
    case "business_rule": ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.15, y + r * 0.9); ctx.lineTo(x - r * 1.15, y + r * 0.9); ctx.closePath(); break;
    case "external_dependency": for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i; ctx.lineTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15); } ctx.closePath(); break;
    default: ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Edges are shallow arches; this is the control point of the curve. */
const crown = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2 - (b.y - a.y) * 0.12, y: (a.y + b.y) / 2 + (b.x - a.x) * 0.12 });

export interface GraphCanvasProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Canvas renderer with pan, zoom and pinch. The layout is computed once per node set (capped by the caller). The camera and
 * the nodes live in refs and ease towards their targets in one frame loop, which sleeps when nothing moves; a drag, pinch
 * or wheel takes over from wherever the camera is.
 */
export function GraphCanvas({ nodes, edges, selectedId, onSelect }: GraphCanvasProps) {
  const wrap = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const view = useRef<View>({ x: 0, y: 0, k: 1 }), goal = useRef<View>({ x: 0, y: 0, k: 1 }), size = useRef({ w: 0, h: 0 });
  const bodies = useRef(new Map<string, Body>()), colours = useRef<Record<string, string>>({}), raf = useRef(0), wake = useRef(() => {});
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  // two-finger pinch: active pointers, the pinch start (distance, zoom, world point under the fingers) and whether this gesture pinched
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number; k0: number; wx: number; wy: number } | null>(null);
  const pinched = useRef(false);

  const key = useMemo(() => nodes.map((n) => n.id).join("|") + "#" + edges.length, [nodes, edges]);
  const pos = useMemo<Map<string, Point>>(() => layoutGraph(nodes, edges, { width: W, height: H, focusId: selectedId }),
    // Recompute only when the node/edge set changes, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]);
  const degree = useMemo(() => degrees(edges), [edges]);
  const hubs = useMemo(() => new Set([...nodes].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0)).slice(0, 7).map((n) => n.id)), [nodes, degree]);
  const neighbours = useMemo(() => {
    const s = new Set<string>();
    if (selectedId) for (const e of edges) { if (e.source === selectedId) s.add(e.target); if (e.target === selectedId) s.add(e.source); }
    return s;
  }, [edges, selectedId]);
  const radius = useCallback((id: string) => (nodes.length > 250 ? 4 : 5.5) + Math.min(9, Math.sqrt(degree.get(id) ?? 0) * 1.5), [nodes.length, degree]);

  /** The view that frames these points, leaving a margin and room for names on the right and a card at the foot. */
  const framing = useCallback((ids: Iterable<string>, most = 2.2, foot = 0): View => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const id of ids) { const p = pos.get(id); if (!p) continue; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const { w, h } = size.current;
    if (!Number.isFinite(x0) || !w) return { x: 0, y: 0, k: 1 };
    const pad = Math.min(90, w * 0.12), names = w > 560 ? 110 : 40, k = Math.max(KMIN, Math.min(most, (w - pad * 2 - names) / Math.max(1, x1 - x0), (h - foot - pad * 1.7) / Math.max(1, y1 - y0)));
    return { k, x: (w - names) / 2 - ((x0 + x1) / 2) * k, y: (h - foot) / 2 - ((y0 + y1) / 2) * k };
  }, [pos]);
  const fit = useCallback(() => framing(pos.keys()), [framing, pos]);

  const fitRef = useRef(fit);
  useEffect(() => { fitRef.current = fit; }, [fit]);

  /* ---- one frame: ease everything towards its target, then draw ---- */
  const scene = useRef({ nodes, edges, pos, selectedId, hover, neighbours, hubs, radius });
  useEffect(() => { scene.current = { nodes, edges, pos, selectedId, hover, neighbours, hubs, radius }; wake.current(); }, [nodes, edges, pos, selectedId, hover, neighbours, hubs, radius]);

  useEffect(() => {
    const el = wrap.current, c = canvas.current;
    if (!el || !c) return;
    let last = 0, visible = true;
    const paint = (now: number) => {
      raf.current = 0;
      const ctx = c.getContext("2d");
      if (!ctx || !size.current.w) return;
      const s = scene.current, still = calm(), dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      const f = still ? 1 : 1 - Math.exp(-dt * 11), v = view.current, g = goal.current, col = colours.current;
      let moving = false;
      const ease = (a: number, b: number, eps: number) => { if (Math.abs(b - a) < eps) return b; moving = true; return a + (b - a) * f; };
      v.x = ease(v.x, g.x, 0.2); v.y = ease(v.y, g.y, 0.2); v.k = ease(v.k, g.k, 0.0008);

      const focus = s.selectedId && s.pos.has(s.selectedId) ? s.selectedId : s.hover, lit = (id: string) => !focus || id === focus || id === s.hover || (focus === s.selectedId ? s.neighbours.has(id) : false);
      const seed = (s.selectedId && bodies.current.get(s.selectedId)) || null;
      for (const n of s.nodes) {
        const p = s.pos.get(n.id); if (!p) continue;
        let b = bodies.current.get(n.id);
        // a node that was not here before grows out of the selected one
        if (!b) { b = { x: seed?.x ?? W / 2 + (p.x - W / 2) * 0.7, y: seed?.y ?? H / 2 + (p.y - H / 2) * 0.7, r: 0, a: 0 }; bodies.current.set(n.id, b); }
        b.x = ease(b.x, p.x, 0.15); b.y = ease(b.y, p.y, 0.15); b.r = ease(b.r, s.radius(n.id), 0.05); b.a = ease(b.a, lit(n.id) ? 1 : 0.2, 0.01);
      }
      if (bodies.current.size > s.nodes.length) for (const id of bodies.current.keys()) if (!s.pos.has(id)) bodies.current.delete(id);

      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size.current.w, size.current.h);
      ctx.translate(v.x, v.y); ctx.scale(v.k, v.k);
      const hot: [Body, Body][] = [];
      ctx.strokeStyle = col["legacy"]!; ctx.lineWidth = 1 / v.k; ctx.globalAlpha = focus ? 0.16 : 0.5; ctx.beginPath();
      for (const e of s.edges) {
        const a = bodies.current.get(e.source), b = bodies.current.get(e.target);
        if (!a || !b) continue;
        if (focus && (e.source === focus || e.target === focus)) { hot.push([a, b]); continue; }
        const q = crown(a, b); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(q.x, q.y, b.x, b.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = col["ink"]!; ctx.lineWidth = 1.5 / v.k; ctx.beginPath();
      for (const [a, b] of hot) { const q = crown(a, b); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(q.x, q.y, b.x, b.y); }
      ctx.stroke();
      // requests travel the way the relationship points, source to target
      if (s.selectedId && focus === s.selectedId && hot.length && !still) {
        ctx.fillStyle = col["span"]!;
        hot.slice(0, 60).forEach(([a, b], i) => {
          const t = (now / 1700 + i * 0.37) % 1, q = crown(a, b), u = 1 - t;
          ctx.beginPath(); ctx.arc(u * u * a.x + 2 * u * t * q.x + t * t * b.x, u * u * a.y + 2 * u * t * q.y + t * t * b.y, 3.2 / v.k, 0, 7); ctx.fill();
        });
        moving = true;
      }
      const labelAll = v.k > 1.7 || s.nodes.length < 40;
      ctx.font = `560 ${12.5 / v.k}px ${col["font"]}`; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      for (const n of s.nodes) {
        const b = bodies.current.get(n.id); if (!b) continue;
        ctx.globalAlpha = b.a; ctx.fillStyle = col[`t-${n.type}`] ?? col["t-config"]!;
        const chosen = n.id === s.selectedId, over = n.id === s.hover;
        if (chosen) { ctx.globalAlpha = 0.3; ctx.fillStyle = col["span"]!; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 11 / v.k, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = col[`t-${n.type}`] ?? col["t-config"]!; }
        drawShape(ctx, n.type, b.x, b.y, b.r); ctx.fill();
        if (chosen || over) { ctx.lineWidth = 2 / v.k; ctx.strokeStyle = col["ink"]!; drawShape(ctx, n.type, b.x, b.y, b.r + 3.5 / v.k); ctx.stroke(); }
      }
      // Names: the chosen node first, then the biggest. Each takes the first free side, and one that fits nowhere waits for more zoom.
      const named = s.nodes.flatMap((n) => {
        const b = bodies.current.get(n.id), near = s.neighbours.has(n.id) && s.neighbours.size < 26, must = n.id === s.selectedId || n.id === s.hover;
        return b && b.a >= 0.5 && (labelAll || must || near || (!focus && s.hubs.has(n.id))) ? [{ n, b, must, rank: (must ? 1e4 : 0) + (near ? 1e3 : 0) + b.r }] : [];
      }).sort((p, q) => q.rank - p.rank);
      const taken: [number, number, number, number][] = [], h = 17 / v.k;
      for (const { n, b, must } of named) {
        const label = n.name.length > 34 ? n.name.slice(0, 33) + "…" : n.name, tw = ctx.measureText(label).width, gap = b.r + 6 / v.k;
        const spots = [[b.x + gap, b.y], [b.x - gap - tw, b.y], [b.x - tw / 2, b.y + gap + h / 2], [b.x - tw / 2, b.y - gap - h / 2]] as const;
        const free = spots.find(([x, y]) => {
          const l = x * v.k + v.x, r = l + tw * v.k, t = y * v.k + v.y;
          if (l < 4 || r > size.current.w - 4 || (r > size.current.w - 64 && t < 160)) return false;   // the edge, and the zoom buttons
          return !taken.some(([a, c, d, e]) => x < d && x + tw > a && y - h / 2 < e && y + h / 2 > c);
        }) ?? (must ? spots[0] : undefined);
        if (!free) continue;
        const [x, y] = free; taken.push([x, y - h / 2, x + tw, y + h / 2]);
        ctx.globalAlpha = b.a; ctx.lineWidth = 4 / v.k; ctx.strokeStyle = col["surface"]!; ctx.strokeText(label, x, y); ctx.fillStyle = col["ink"]!; ctx.fillText(label, x, y);
      }
      ctx.globalAlpha = 1;
      if (moving && visible) raf.current = requestAnimationFrame(paint); else last = 0;
    };
    wake.current = () => { if (!raf.current && visible) raf.current = requestAnimationFrame(paint); };

    const readColours = () => {
      const cs = getComputedStyle(document.documentElement);
      colours.current = Object.fromEntries(COLOURS.map((n) => [n, cs.getPropertyValue(`--${n}`).trim() || "#888"]));
      colours.current["font"] = getComputedStyle(document.body).fontFamily; wake.current();
    };
    const measure = () => {
      const had = size.current.w > 0, dpr = window.devicePixelRatio || 1;
      size.current = { w: el.clientWidth, h: el.clientHeight };
      c.width = Math.round(el.clientWidth * dpr); c.height = Math.round(el.clientHeight * dpr);
      if (!had && size.current.w) { goal.current = fitRef.current(); view.current = { ...goal.current }; }
      wake.current();
    };
    readColours(); measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    const mo = new MutationObserver(readColours); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; wake.current(); }); io.observe(el);
    // needs a non-passive listener to preventDefault
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const r = c.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, v = view.current;
      const k = Math.max(KMIN, Math.min(KMAX, v.k * Math.exp(-ev.deltaY * 0.0015)));
      view.current = { k, x: px - ((px - v.x) / v.k) * k, y: py - ((py - v.y) / v.k) * k }; goal.current = { ...view.current }; wake.current();
    };
    c.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro.disconnect(); mo.disconnect(); io.disconnect(); c.removeEventListener("wheel", onWheel); cancelAnimationFrame(raf.current); raf.current = 0; };
  }, []);

  // the camera follows the work: frame a new node set, and close in on a chosen node with what it touches
  useEffect(() => {
    if (!size.current.w) return;
    goal.current = selectedId && pos.has(selectedId) && nodes.length > 40 ? framing([selectedId, ...neighbours], 1.6, size.current.w < 560 ? 170 : 0) : fit();
    wake.current();
  }, [fit, framing, pos, selectedId, neighbours, nodes.length]);

  /** Direct manipulation: camera and target move together, so there is no lag and any easing in flight stops. */
  const take = (v: View) => { view.current = v; goal.current = { ...v }; wake.current(); };
  const zoom = (f: number) => {
    const g = goal.current, k = Math.max(KMIN, Math.min(KMAX, g.k * f)), cx = size.current.w / 2, cy = size.current.h / 2;
    goal.current = { k, x: cx - ((cx - g.x) / g.k) * k, y: cy - ((cy - g.y) / g.k) * k }; wake.current();
  };
  const reset = () => { goal.current = fit(); wake.current(); };
  const pan = (dx: number, dy: number) => { goal.current = { ...goal.current, x: goal.current.x + dx, y: goal.current.y + dy }; wake.current(); };
  const hit = (px: number, py: number): string | null => {
    const v = view.current, wx = (px - v.x) / v.k, wy = (py - v.y) / v.k;
    let best: string | null = null, bd = Infinity;
    for (const n of nodes) { const b = bodies.current.get(n.id); if (!b) continue; const d = Math.hypot(b.x - wx, b.y - wy) - b.r; if (d < 9 / v.k && d < bd) { bd = d; best = n.id; } }
    return best;
  };
  const hovered = hover ? nodes.find((n) => n.id === hover) : null;
  const types = [...new Set(nodes.map((n) => n.type))].sort();

  return (
    <div ref={wrap} className="relative h-full min-h-[380px] overflow-hidden rounded-[24px] border border-line bg-surface">
      <canvas
        ref={canvas} tabIndex={0} role="img"
        aria-label={`Relationship graph with ${nodes.length} nodes and ${edges.length} edges. This view is a visual aid; use the node list for full keyboard and screen reader access. Plus and minus zoom, arrow keys pan.`}
        className="absolute inset-0 size-full !rounded-[24px] !outline-offset-[-3px]" style={{ touchAction: "none", cursor: panning ? "grabbing" : hover ? "pointer" : "grab" }}
        onPointerDown={(e) => {
          const el = e.currentTarget, v = view.current; el.setPointerCapture(e.pointerId);
          goal.current = { ...v };  // a touch stops the camera where it is
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pts.current.size === 2) {
            const [a, b] = [...pts.current.values()] as [Point, Point];
            const r = el.getBoundingClientRect(), cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
            pinch.current = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: v.k, wx: (cx - v.x) / v.k, wy: (cy - v.y) / v.k };
            drag.current = null; pinched.current = true; setPanning(false); setHover(null);
          } else if (pts.current.size === 1) {
            pinched.current = false;
            drag.current = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: false };
          }
        }}
        onPointerMove={(e) => {
          if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const r = e.currentTarget.getBoundingClientRect(), pn = pinch.current;
          if (pn && pts.current.size >= 2) {
            const [a, b] = [...pts.current.values()] as [Point, Point];
            const cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
            const k = Math.max(KMIN, Math.min(KMAX, (pn.k0 * Math.hypot(a.x - b.x, a.y - b.y)) / pn.d0));
            take({ k, x: cx - pn.wx * k, y: cy - pn.wy * k });  // keeps the point under your fingers fixed, so two-finger drag pans too
            return;
          }
          const d = drag.current;
          if (d) {
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            if (Math.abs(dx) + Math.abs(dy) > 3 && !d.moved) { d.moved = true; setPanning(true); }
            if (d.moved) take({ k: view.current.k, x: d.vx + dx, y: d.vy + dy });
          } else setHover(hit(e.clientX - r.left, e.clientY - r.top));
        }}
        onPointerUp={(e) => {
          pts.current.delete(e.pointerId);
          if (pinch.current && pts.current.size < 2) {
            pinch.current = null;
            const left = [...pts.current.values()][0];
            if (left) { drag.current = { x: left.x, y: left.y, vx: view.current.x, vy: view.current.y, moved: true }; setPanning(true); } else { drag.current = null; setPanning(false); }
            return;
          }
          const d = drag.current; drag.current = null; setPanning(false);
          if (d && !d.moved && !pinched.current) { const r = e.currentTarget.getBoundingClientRect(); const id = hit(e.clientX - r.left, e.clientY - r.top); if (id) onSelect(id); }
        }}
        onPointerCancel={(e) => { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = null; if (pts.current.size === 0) { drag.current = null; setPanning(false); } }}
        onPointerLeave={() => setHover(null)}
        onKeyDown={(e) => {
          const step = 60;
          if (e.key === "+" || e.key === "=") zoom(1.25);
          else if (e.key === "-") zoom(0.8);
          else if (e.key === "0") reset();
          else if (e.key === "ArrowLeft") pan(step, 0);
          else if (e.key === "ArrowRight") pan(-step, 0);
          else if (e.key === "ArrowUp") pan(0, step);
          else if (e.key === "ArrowDown") pan(0, -step);
          else return;
          e.preventDefault();
        }}
      />
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-[13px] border border-line bg-surface shadow-[var(--shadow)]">
        {([["Zoom in", Plus, 1.35], ["Zoom out", Minus, 0.74], ["Reset view", Scan, 0]] as const).map(([l, I, f]) => (
          <button key={l} type="button" aria-label={l} title={l} onClick={() => (f ? zoom(f) : reset())} className="grid size-11 place-items-center transition-colors hover:bg-surface-2 active:bg-line focus-visible:outline-offset-[-2px]"><I size={17} aria-hidden /></button>
        ))}
      </div>
      <ul className="pointer-events-none absolute left-3 top-3 hidden max-w-[70%] flex-wrap gap-x-4 gap-y-1 rounded-[11px] bg-surface/85 px-2 py-1.5 text-[13px] sm:flex" aria-label="Legend">
        {types.map((t) => <li key={t} className="flex items-center gap-1.5 first-letter:uppercase"><TypeGlyph type={t} size={12} />{typeLabel(t)}</li>)}
      </ul>
      {hovered && hovered.id !== selectedId && <div className="pointer-events-none absolute left-4 top-4 max-w-[70%] rounded-[11px] bg-primary px-3 py-2 text-[13px] text-primary-ink sm:top-[4.25rem]"><span className="font-semibold">{hovered.name}</span> <span className="font-mono text-xs opacity-80">{hovered.id}</span></div>}
      {nodes.length === 0 && <p className="absolute inset-0 grid place-items-center text-sm text-muted">No nodes to draw.</p>}
    </div>
  );
}
