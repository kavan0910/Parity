"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Blueprint reveal (ui-master signature effect 2). The legacy controller is the blueprint on top; the pointer paints a
 * liquid mask that shows the migrated controller underneath, in the same place. Both layers are real DOM (rendered on
 * the server, readable without JS); WebGL only rasterises them into textures and composites them through the mask.
 * Slow devices, reduced motion and no-WebGL keep the still: a fixed blob already showing the new code.
 */

const OLD = [
  "import javax.validation.Valid;",
  "import java.util.Optional;",
  "",
  "@RestController",
  '@RequestMapping("/orders")',
  "public class OrderController {",
  "  @Autowired",
  "  private OrderService orders;",
  "",
  '  @GetMapping("/{id}")',
  "  public Order get(@PathVariable Long id) {",
  "    Optional<Order> o = orders.find(id);",
  "    if (!o.isPresent()) throw new NotFound(id);",
  "    return o.get();",
  "  }",
  "",
  '  @PostMapping("/{id}/pay")',
  "  public Receipt pay(@PathVariable Long id,",
  "                     @Valid @RequestBody Payment p) {",
  "    return orders.pay(id, p);",
  "  }",
  "}",
];

const NEW = [
  "import jakarta.validation.Valid;",
  "",
  "",
  "@RestController",
  '@RequestMapping("/orders")',
  "class OrderController {",
  "  private final OrderService orders;",
  "  OrderController(OrderService o) { orders = o; }",
  "",
  '  @GetMapping("/{id}")',
  "  Order get(@PathVariable long id) {",
  "    return orders.find(id)",
  "        .orElseThrow(() ->",
  "            new NotFound(id));",
  "  }",
  "",
  '  @PostMapping("/{id}/pay")',
  "  Receipt pay(@PathVariable long id,",
  "              @Valid @RequestBody Payment p) {",
  "    return orders.pay(id, p);",
  "  }",
  "}",
];

const CASES = [
  ["GET /orders/1042", "200"],
  ["POST /orders/1042/pay", "200"],
] as const;

function Sheet({ v }: { v: "old" | "new" }) {
  const lines = v === "old" ? OLD : NEW;
  return (
    <div className="bp-sheet" data-box data-sheet>
      {v === "old" && ["tl", "tr", "bl", "br"].map((c) => <span key={c} className={`bp-cross ${c}`} data-t>+</span>)}
      <div className="bp-head" data-box>
        <span className="bp-file" data-t>OrderController.java</span>
        <span className="bp-ver" data-t>{v === "old" ? "Java 8, Spring Boot 2" : "Java 21, Spring Boot 3"}</span>
      </div>
      <div className="bp-code">
        {lines.map((l, i) => (
          <div key={i} className={v === "new" && l !== OLD[i] ? "bp-line chg" : "bp-line"} data-box={v === "new" && l !== OLD[i] ? "" : undefined}>
            <span className="bp-ln"><span data-t>{i + 1}</span></span>
            <span className="bp-src" data-t>{l}</span>
          </div>
        ))}
      </div>
      <div className="bp-cases" data-box>
        {CASES.map(([c, s]) => (
          <div key={c} className="bp-case">
            <span className="bp-c" data-t>{c}</span>
            <span className="bp-s" data-t>{s}</span>
            <span className={v === "old" ? "bp-v" : "bp-v ok"} data-t>{v === "old" ? "recorded" : "= match"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

type Api = { setFull: (on: boolean) => void };

export function BlueprintReveal({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const oldL = useRef<HTMLDivElement>(null);
  const newL = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const [mode, setMode] = useState<"still" | "gl">("still");
  const [full, setFull] = useState(false);

  useEffect(() => {
    const sec = root.current, st = stage.current, cv = canvas.current, lo = oldL.current, ln = newL.current;
    if (!sec || !st || !cv || !lo || !ln) return;

    const mq = (q: string) => window.matchMedia(q).matches;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const slowPhone = mq("(pointer: coarse)") && ((nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4);
    if (mq("(prefers-reduced-motion: reduce)") || nav.connection?.saveData || slowPhone) return;
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      await document.fonts.ready;
      const THREE = await import("three");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: "high-performance" });
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.PlaneGeometry(2, 2);

      const texOld = new THREE.CanvasTexture(document.createElement("canvas"));
      const texNew = new THREE.CanvasTexture(document.createElement("canvas"));
      for (const t of [texOld, texNew]) { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }

      const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
      let rtA = new THREE.WebGLRenderTarget(2, 2, rtOpts);
      let rtB = new THREE.WebGLRenderTarget(2, 2, rtOpts);

      const vert = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
      const mu = { uPrev: { value: null as unknown }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uR: { value: 100 }, uRes: { value: new THREE.Vector2(1, 1) }, uDecay: { value: 0.98 }, uOn: { value: 0 } };
      const cu = { uMask: { value: null as unknown }, uOld: { value: texOld }, uNew: { value: texNew }, uTime: { value: 0 }, uFull: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uC: { value: new THREE.Vector2() } };
      const maskMat = new THREE.ShaderMaterial({
        vertexShader: vert,
        uniforms: mu,
        fragmentShader: `
          uniform sampler2D uPrev; uniform vec2 uA, uB, uRes; uniform float uR, uDecay, uOn; varying vec2 vUv;
          float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0); return length(pa - ba * h); }
          void main(){
            float m = texture2D(uPrev, vUv).r * uDecay;
            float d = seg(vUv * uRes, uA, uB);
            m = max(m, (1.0 - smoothstep(uR * 0.15, uR, d)) * uOn);
            gl_FragColor = vec4(m, 0.0, 0.0, 1.0);
          }`,
      });
      const compMat = new THREE.ShaderMaterial({
        vertexShader: vert,
        uniforms: cu,
        fragmentShader: `
          uniform sampler2D uMask, uOld, uNew; uniform float uTime, uFull; uniform vec2 uRes, uC; varying vec2 vUv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          float fbm(vec2 p){ return 0.5 * n(p) + 0.3 * n(p * 2.1 + 7.3) + 0.2 * n(p * 4.3 - 3.1); }
          void main(){
            vec2 p = vUv * uRes;
            float m = texture2D(uMask, vUv).r;
            m = max(m, uFull * 2.2 - length(p - uC) / max(uRes.x, uRes.y) * 1.4);
            float e = smoothstep(0.42, 0.47, m + (fbm(p / 150.0 + uTime * 0.18) - 0.5) * 0.36);
            gl_FragColor = mix(texture2D(uOld, vUv), texture2D(uNew, vUv), e);
          }`,
      });
      const maskScene = new THREE.Scene(); maskScene.add(new THREE.Mesh(quad, maskMat));
      const compScene = new THREE.Scene(); compScene.add(new THREE.Mesh(quad, compMat));

      let W = 1, H = 1;
      const paint = (layer: HTMLElement, tex: InstanceType<typeof THREE.CanvasTexture>, bg: string, grid: string) => {
        const c = tex.image as HTMLCanvasElement;
        c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
        const g = c.getContext("2d")!;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        g.fillStyle = grid;
        for (let x = 0; x <= W; x += 32) g.fillRect(x, 0, 1, H);
        for (let y = 0; y <= H; y += 32) g.fillRect(0, y, W, 1);
        const o = st.getBoundingClientRect();
        layer.querySelectorAll<HTMLElement>("[data-box]").forEach((el) => {
          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
          const x = r.left - o.left, y = r.top - o.top;
          const rad = parseFloat(cs.borderTopLeftRadius) || 0;
          if (cs.backgroundColor !== "rgba(0, 0, 0, 0)") { g.fillStyle = cs.backgroundColor; g.beginPath(); g.roundRect(x, y, r.width, r.height, rad); g.fill(); }
          const sides = [["Top", x, y, x + r.width, y], ["Bottom", x, y + r.height, x + r.width, y + r.height], ["Left", x, y, x, y + r.height], ["Right", x + r.width, y, x + r.width, y + r.height]] as const;
          const all = sides.every(([s]) => parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0);
          const dash = cs.borderTopStyle === "dashed" || cs.borderBottomStyle === "dashed" ? [4, 4] : [];
          g.setLineDash(dash);
          if (all) {
            g.strokeStyle = cs.borderTopColor; g.lineWidth = parseFloat(cs.borderTopWidth);
            g.beginPath(); g.roundRect(x + 0.5, y + 0.5, r.width - 1, r.height - 1, rad); g.stroke();
          } else {
            for (const [s, x1, y1, x2, y2] of sides) {
              const w = parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`));
              if (!w || cs.getPropertyValue(`border-${s.toLowerCase()}-style`) === "none") continue;
              const inset = s === "Bottom" || s === "Right" ? -0.5 : 0.5;
              g.strokeStyle = cs.getPropertyValue(`border-${s.toLowerCase()}-color`); g.lineWidth = w;
              g.beginPath();
              if (s === "Top" || s === "Bottom") { g.moveTo(x1, y1 + inset); g.lineTo(x2, y2 + inset); } else { g.moveTo(x1 + inset, y1); g.lineTo(x2 + inset, y2); }
              g.stroke();
            }
          }
          g.setLineDash([]);
        });
        layer.querySelectorAll<HTMLElement>("[data-t]").forEach((el) => {
          const t = el.textContent ?? "";
          if (!t.trim()) return;
          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
          g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          g.fillStyle = cs.color;
          g.textBaseline = "alphabetic";
          const m = g.measureText(t);
          const asc = m.fontBoundingBoxAscent, des = m.fontBoundingBoxDescent;
          // honour the sheet's overflow clipping, which canvas text would otherwise ignore
          const box = el.closest<HTMLElement>(".bp-line, .bp-head, .bp-cases")?.getBoundingClientRect();
          g.save();
          if (box) { g.beginPath(); g.rect(box.left - o.left, box.top - o.top, box.width, box.height); g.clip(); }
          g.fillText(t, r.left - o.left, r.top - o.top + (r.height - (asc + des)) / 2 + asc);
          g.restore();
        });
        tex.needsUpdate = true;
      };

      let sheet = { x: 0, y: 0, w: 0, h: 0 };
      const layout = () => {
        const r = st.getBoundingClientRect();
        W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
        renderer.setSize(W, H, false);
        rtA.dispose(); rtB.dispose();
        rtA = new THREE.WebGLRenderTarget(Math.ceil(W / 2), Math.ceil(H / 2), rtOpts);
        rtB = new THREE.WebGLRenderTarget(Math.ceil(W / 2), Math.ceil(H / 2), rtOpts);
        const csV = getComputedStyle(sec);
        paint(lo, texOld, csV.getPropertyValue("--bp-blue").trim() || "#2a4a9b", "rgba(255,255,255,0.1)");
        paint(ln, texNew, csV.getPropertyValue("--bg").trim() || "#121315", "rgba(255,255,255,0.035)");
        const s = lo.querySelector<HTMLElement>("[data-sheet]")!.getBoundingClientRect();
        sheet = { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height };
        mu.uRes.value.set(W, H);
        cu.uRes.value.set(W, H);
        cu.uC.value.set(sheet.x + sheet.w / 2, H - (sheet.y + sheet.h / 2));
        mu.uR.value = Math.min(150, Math.max(72, Math.min(W, H) * 0.11));
      };

      // brush state, in stage pixels with y up (GL convention)
      let last: [number, number] | null = null, cur: [number, number] | null = null;
      let full = 0, fullTarget = 0, time = 0, running = false, raf = 0, prev = 0, lastActive = 0, visible = true;
      let frames = 0, slowSum = 0, intro = -1, touched = false, shown = false;

      const brushTo = (x: number, y: number) => { cur = [x, H - y]; if (!last) last = cur; };

      const frame = (t: number) => {
        const dt = Math.min(0.05, (t - prev) / 1000 || 0.016); prev = t; time += dt;
        if (intro >= 0) {
          intro += dt / 1.6;
          if (intro >= 1 || touched) intro = -1;
          else { const k = intro; brushTo(sheet.x + sheet.w * (0.08 + 0.84 * k), sheet.y + sheet.h * (0.42 + 0.14 * Math.sin(k * Math.PI * 2))); lastActive = t; }
        }
        full += (fullTarget - full) * (1 - Math.exp(-dt * 2.6));
        if (Math.abs(fullTarget - full) < 0.002) full = fullTarget;

        mu.uPrev.value = rtA.texture;
        mu.uDecay.value = Math.pow(0.982, dt * 60);
        if (cur && last) { mu.uA.value.set(last[0], last[1]); mu.uB.value.set(cur[0], cur[1]); mu.uOn.value = 1; last = cur; cur = null; } else mu.uOn.value = 0;
        renderer.setRenderTarget(rtB); renderer.render(maskScene, cam);
        [rtA, rtB] = [rtB, rtA];
        cu.uMask.value = rtA.texture;
        cu.uTime.value = time;
        cu.uFull.value = full;
        renderer.setRenderTarget(null); renderer.render(compScene, cam);

        if (!shown) { shown = true; setMode("gl"); }
        // run-time check: if the first frames are slow, go back to the still
        frames++;
        if (frames > 8 && frames <= 38) { slowSum += dt; if (frames === 38 && slowSum / 30 > 0.026) { fallback(); return; } }

        const settling = full !== fullTarget || intro >= 0;
        if (!settling && t - lastActive > 2800) { running = false; return; }
        raf = requestAnimationFrame(frame);
      };
      const kick = () => {
        lastActive = performance.now();
        if (running || !visible || document.hidden) return;
        running = true; prev = performance.now(); raf = requestAnimationFrame(frame);
      };

      const onMove = (e: PointerEvent) => {
        const r = st.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > r.width || y > r.height) { last = null; return; }
        touched = true; brushTo(x, y); kick();
      };
      const onLeave = () => { last = null; };
      sec.addEventListener("pointermove", onMove, { passive: true });
      sec.addEventListener("pointerdown", onMove, { passive: true });
      sec.addEventListener("pointerleave", onLeave);

      const io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) kick(); });
      io.observe(st);
      const onVis = () => { if (!document.hidden) kick(); };
      document.addEventListener("visibilitychange", onVis);
      let rt = 0;
      const ro = new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(() => { layout(); kick(); }, 150); });
      ro.observe(st);

      layout();
      api.current = { setFull: (on) => { fullTarget = on ? 1 : 0; kick(); } };
      kick();
      const introT = window.setTimeout(() => { if (!touched) { intro = 0; kick(); } }, 1500);

      function teardown() {
        cancelAnimationFrame(raf); clearTimeout(rt); clearTimeout(introT);
        sec!.removeEventListener("pointermove", onMove); sec!.removeEventListener("pointerdown", onMove); sec!.removeEventListener("pointerleave", onLeave);
        document.removeEventListener("visibilitychange", onVis);
        io.disconnect(); ro.disconnect();
        rtA.dispose(); rtB.dispose(); texOld.dispose(); texNew.dispose(); maskMat.dispose(); compMat.dispose(); quad.dispose(); renderer.dispose();
        api.current = null;
      }
      function fallback() { teardown(); cleanup = () => {}; setMode("still"); }
      cleanup = teardown;
    })();

    return () => { disposed = true; cleanup(); };
  }, []);

  const toggle = () => {
    const next = !full;
    setFull(next);
    api.current?.setFull(next);
  };

  return (
    <section ref={root} className="bp" data-mode={mode} data-full={full ? "" : undefined} aria-labelledby="hero-h">
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <clipPath id="bp-blob" clipPathUnits="objectBoundingBox">
          <path d="M.30,.38 C.38,.27 .52,.30 .61,.33 C.72,.37 .80,.44 .76,.53 C.72,.62 .60,.60 .51,.64 C.41,.68 .29,.64 .25,.55 C.22,.48 .24,.44 .30,.38 Z" />
        </clipPath>
      </svg>
      <div className="bp-content">{children}</div>
      {footer && <div className="bp-foot">{footer}</div>}
      <div ref={stage} className="bp-stage">
        <div ref={oldL} className="bp-layer bp-old" aria-hidden="true"><div className="bp-pos"><Sheet v="old" /></div></div>
        <div ref={newL} className="bp-layer bp-new" aria-hidden="true"><div className="bp-pos"><div className="bp-clip"><Sheet v="new" /></div></div></div>
        <canvas ref={canvas} className="bp-canvas" aria-hidden="true" />
        <div className="bp-pos bp-anchor">
          <p className="bp-hint">Move across the legacy code to see it migrated</p>
          <button type="button" className="bp-toggle" aria-pressed={full} onClick={toggle}>
            {full ? "Show the legacy code" : "Show the migrated code"}
          </button>
        </div>
        <p className="sr-only">
          Illustration: a Java 8, Spring Boot 2 order controller drawn as a blueprint, with its Java 21, Spring Boot 3
          migration underneath. Both answer the two recorded cases, GET /orders/1042 and POST /orders/1042/pay, with 200.
        </p>
      </div>
    </section>
  );
}
