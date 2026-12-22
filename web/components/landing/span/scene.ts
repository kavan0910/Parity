import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { NOISE, SKY_FN, SKY_UNIFORMS } from "./glsl";

/*
 * The second span. A granite viaduct (the legacy app) stands in the fog and keeps carrying requests while an orange one
 * (the migrated app) is built beside it, span by span. Seen from above, the two decks are an equals sign.
 *
 * Everything is a pure function of the beat `b`, so scrolling back works and a still can be captured at any point:
 *   0 hero · 1 understand (the fog lifts) · 2 approve · 3 migrate (spans are built) · 4 prove (overhead, the "=") · 5 cut over
 * Only three things run on time: the requests, the water and the drift of the fog.
 */
export const SPANS = 5, CASES = 24;
const PITCH = 10, LEN = SPANS * PITCH, X0 = -LEN / 2, W = 6, ZO = -6, ZN = 6;
const R = 4.1, SPRING = 2.1, DECK = 7.6, THICK = 0.5;

export type At = [number, number, number];
/** Points the HTML labels hang from: the crowns of three old arches, the end of each deck, and the head of the build. */
export const CROWNS: At[] = [-20, -10, 0].map((x) => [x, SPRING + R, ZO + W / 2]);
export const DECK_END = { old: [X0, DECK, ZO - W / 2] as At, new: [X0, DECK, ZN + W / 2] as At };
export const headAt = (spans: number): At => [X0 + PITCH * spans, DECK + 1.2, ZN + W / 2];
/** How many of the five spans stand, how many of the 24 pairs have arrived, and how many groups have moved, at beat `b`. */
export const told = (b: number) => ({ spans: clamp((b - 2.86) / 1.0) * SPANS, pairs: Math.round(ss(4.12, 4.62, b) * CASES), moved: Math.floor(clamp((b - 5.05) / 0.62) * SPANS + 0.02) });

const clamp = (v: number, a = 0, z = 1) => Math.max(a, Math.min(z, v));
const ss = (a: number, z: number, v: number) => { const t = clamp((v - a) / (z - a)); return t * t * (3 - 2 * t); };
const outExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-9 * t));
const rnd = (seed: number) => { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

type Key = { b: number; p: [number, number, number]; t: [number, number, number]; f: number };
/* Camera keys. A pair of equal keys is a hold, so the copy can be read. */
const WIDE: Key[] = [
  { b: 0.0, p: [36, 4.4, 27], t: [4, 9.2, -6], f: 30 },
  { b: 1.15, p: [17, 6.4, 33], t: [-5.5, 6.4, -4], f: 30 },
  { b: 1.8, p: [14, 6.6, 33], t: [-6, 6.4, -4], f: 30 },
  { b: 2.2, p: [-4, 7.4, 31], t: [-10.6, 6.2, -4], f: 32 },
  { b: 2.75, p: [-7, 7.6, 31], t: [-10.6, 6.2, -4], f: 32 },
  { b: 3.2, p: [30, 13.5, 38], t: [-5, 4.6, 0], f: 30 },
  { b: 3.75, p: [24, 14.5, 41], t: [-6, 4.4, 0], f: 30 },
  { b: 4.3, p: [0, 150, -0.4], t: [0, 0, -0.5], f: 16.6 },
  { b: 4.8, p: [0, 150, -0.4], t: [0, 0, -0.5], f: 16.6 },
  { b: 5.35, p: [-33, 4.2, 30], t: [-6, 8.0, 2], f: 32 },
  { b: 6.0, p: [-36, 4.0, 27], t: [-5, 8.2, 2], f: 32 },
];
const TALL: Key[] = [
  { b: 0.0, p: [37, 4.6, 36], t: [8, 4.2, -5], f: 36 },
  { b: 1.2, p: [9, 6.5, 40], t: [0, 4.6, -5], f: 34 },
  { b: 1.8, p: [6, 6.5, 40], t: [0, 4.6, -5], f: 34 },
  { b: 2.2, p: [-5, 7.5, 36], t: [-2, 4.6, -5], f: 34 },
  { b: 2.75, p: [-8, 7.5, 36], t: [-2, 4.6, -5], f: 34 },
  { b: 3.2, p: [34, 17, 48], t: [2, 3.4, 0], f: 34 },
  { b: 3.75, p: [30, 18, 52], t: [1, 3.4, 0], f: 34 },
  { b: 4.3, p: [0, 150, 0.1], t: [0, 0, 0], f: 45 },
  { b: 4.8, p: [0, 150, 0.1], t: [0, 0, 0], f: 45 },
  { b: 5.35, p: [-32, 4.4, 36], t: [-7, 4.6, 2], f: 38 },
  { b: 6.0, p: [-34, 4.2, 34], t: [-7, 4.8, 2], f: 38 },
];

const DAY = {
  zenith: "#a9c6d0", horizon: "#eef1ee", glow: "#ffdcc2", sun: new THREE.Vector3(0.75, 0.42, -0.5), hemiSky: "#dcebf0", hemiGround: "#8fa3a3",
  sunColor: "#fff0dd", sunI: 2.9, hemiI: 1.15, water: "#5d8288", bead: "#10262b", beadGlow: 0,
};
const NIGHT = {
  zenith: "#071318", horizon: "#1b3a42", glow: "#4a4038", sun: new THREE.Vector3(-0.7, 0.16, -0.6), hemiSky: "#6f98a5", hemiGround: "#0b1a1e",
  sunColor: "#a9c9d6", sunI: 2.7, hemiI: 1.5, water: "#0a1d22", bead: "#ffe9cf", beadGlow: 2.6,
};
/** The story at night: moonlight instead of the finale's last warmth, so the stone stays grey and the "=" reads from above. */
const MOON: typeof NIGHT = { ...NIGHT, glow: "#2c5663", horizon: "#1a3840", sunColor: "#dbe4e4", sunI: 4.6, hemiSky: "#8aa9b1", hemiI: 1.6 };

function masonry() {
  const w = 1024, h = 512, c = document.createElement("canvas"), b = document.createElement("canvas");
  c.width = b.width = w; c.height = b.height = h;
  const g = c.getContext("2d")!, k = b.getContext("2d")!, r = rnd(11), rows = 10, rh = h / rows;
  g.fillStyle = "#3f4b4a"; g.fillRect(0, 0, w, h); k.fillStyle = "#1c1c1c"; k.fillRect(0, 0, w, h);
  for (let y = 0; y < rows; y++) {
    let x = -r() * 90;
    while (x < w) {
      const bw = 92 + r() * 78, l = 43 + r() * 11, warm = r();
      g.fillStyle = `hsl(${warm > 0.8 ? 45 : 168} ${warm > 0.8 ? 5 : 6}% ${l}%)`;
      g.fillRect(x + 2, y * rh + 2, bw - 4, rh - 4);
      const v = 150 + r() * 90; k.fillStyle = `rgb(${v},${v},${v})`; k.fillRect(x + 3, y * rh + 3, bw - 6, rh - 6);
      x += bw;
    }
  }
  for (let i = 0; i < 9000; i++) {
    const x = r() * w, y = r() * h, s = 1 + r() * 3, a = r() * 0.13, d = r() > 0.5;
    g.fillStyle = `rgba(${d ? "20,34,34" : "255,255,250"},${a})`; g.fillRect(x, y, s, s);
    k.fillStyle = `rgba(${d ? "0,0,0" : "255,255,255"},${a * 1.6})`; k.fillRect(x, y, s, s);
  }
  const tex = (el: HTMLCanvasElement, i: number): THREE.Texture => {
    const t = new THREE.CanvasTexture(el); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 8, 1 / 4); t.anisotropy = 8;
    if (i === 0) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return [tex(c, 0), tex(b, 1)] as const;
}

interface Piece { m: THREE.Matrix4; order: number; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; from: number }

export interface SpanScene { set(b: number): void; pointer(x: number, y: number): void; resize(): void; start(): void; stop(): void; frame(t?: number): void; project(at: [number, number, number]): { x: number; y: number }; dispose(): void }

/** `night` is the light (the dark theme). `finale` is the closing picture: everything built, all traffic on the new deck. */
export function createSpan(canvas: HTMLCanvasElement, opts: { night?: boolean; finale?: boolean; dpr?: number; onFrame?: () => void } = {}): SpanScene {
  const look = opts.night ? (opts.finale ? NIGHT : MOON) : DAY;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  let dpr = Math.min(opts.dpr ?? window.devicePixelRatio, 1.75);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);

  /* ---- light and air ---- */
  const U = {
    uZenith: { value: new THREE.Color(look.zenith) }, uHorizon: { value: new THREE.Color(look.horizon) }, uGlow: { value: new THREE.Color(look.glow) },
    uSun: { value: look.sun.clone().normalize() }, uDensity: { value: 0.01 }, uBank: { value: 0.02 }, uTime: { value: 0 },
  };
  scene.add(new THREE.HemisphereLight(look.hemiSky, look.hemiGround, look.hemiI));
  const sun = new THREE.DirectionalLight(look.sunColor, look.sunI);
  sun.position.set(26, 34, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 24, bottom: -24, near: 1, far: 110 });
  scene.add(sun);
  if (!opts.night) { const rim = new THREE.DirectionalLight(look.glow, 1.1); rim.position.set(30, 14, -30); scene.add(rim); }
  // at night lamps under the arches warm the water and the ribs; those of the new span come on as it is built (see build)
  const lamps: THREE.PointLight[] = [];
  if (opts.night) for (let i = 0; i < SPANS; i++) for (const z of [ZO, ZN]) { const l = new THREE.PointLight(z === ZN ? "#ffb27a" : "#ffd9ae", z === ZN ? 90 : 60, 22, 1.8); l.position.set(X0 + PITCH * (i + 0.5), 1.6, z); scene.add(l); if (z === ZN) lamps.push(l); }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `${SKY_UNIFORMS}${SKY_FN} varying vec3 vD; void main(){ gl_FragColor = vec4(skyAt(normalize(vD)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0; }`,
  }));
  scene.add(sky);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); const envSky = sky.clone(); envScene.add(envSky);
  const env = pmrem.fromScene(envScene, 0.02, 1, 400);
  scene.environment = env.texture; scene.environmentIntensity = opts.night ? 0.8 : 0.55;

  const air = (m: THREE.Material, wet = 0, haze = 1) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 wpA = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wpA = instanceMatrix * wpA;
          #endif
          vWP = (modelMatrix * wpA).xyz;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWP;\n${SKY_UNIFORMS}${SKY_FN}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n diffuseColor.rgb *= mix(${(1 - wet).toFixed(2)}, 1.0, smoothstep(0.1, 2.4, vWP.y));`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(normalize(vWP - cameraPosition)), fogAt(vWP, cameraPosition) * ${haze.toFixed(2)});`);
    };
    return m;
  };

  /* ---- the old viaduct: one masonry wall with five arches, a ring of voussoirs round each, piers and a parapet ---- */
  const [mapTex, bumpTex] = masonry();
  const stone = air(new THREE.MeshStandardMaterial({ map: mapTex, bumpMap: bumpTex, bumpScale: 2.2, roughness: 0.96, color: opts.night && opts.finale ? "#aab8b8" : "#ffffff" }), 0.45) as THREE.MeshStandardMaterial;
  const plain = air(new THREE.MeshStandardMaterial({ color: opts.night && opts.finale ? "#6f7d7d" : "#8d9896", roughness: 0.95, bumpMap: bumpTex, bumpScale: 1.4 }), 0.45) as THREE.MeshStandardMaterial;
  const old = new THREE.Group(); old.position.z = ZO; scene.add(old);
  const wall = new THREE.Shape();
  wall.moveTo(X0, -1); wall.lineTo(X0 + LEN, -1); wall.lineTo(X0 + LEN, DECK); wall.lineTo(X0, DECK); wall.closePath();
  for (let i = 0; i < SPANS; i++) {
    const cx = X0 + PITCH * (i + 0.5), h = new THREE.Path();
    h.moveTo(cx - R, -0.9); h.lineTo(cx - R, SPRING); h.absarc(cx, SPRING, R, Math.PI, 0, true); h.lineTo(cx + R, -0.9); h.closePath();
    wall.holes.push(h);
  }
  const wallG = new THREE.ExtrudeGeometry(wall, { depth: W, bevelEnabled: false, curveSegments: 40 }); wallG.translate(0, 0, -W / 2);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  add(wallG, stone, old);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, ms: THREE.Matrix4[], parent: THREE.Object3D) => {
    const o = new THREE.InstancedMesh(g, m, ms.length); ms.forEach((x, i) => o.setMatrixAt(i, x)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o;
  };
  const M = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
  const r = rnd(5), blocks: THREE.Matrix4[] = [];
  const N = 15;
  for (let i = 0; i < SPANS; i++) {
    const cx = X0 + PITCH * (i + 0.5);
    for (let k = 0; k < N; k++) {
      const a = Math.PI * ((k + 0.5) / N), key = k === (N - 1) / 2, d = key ? 1.05 : 0.78 + r() * 0.06, rr = R + d / 2 - 0.04;
      const wv = (Math.PI * (R + 0.35)) / N - 0.05;
      blocks.push(M(cx + Math.cos(a) * rr, SPRING + Math.sin(a) * rr, (r() - 0.5) * 0.06, wv, d, W + 0.3 + r() * 0.1 + (key ? 0.14 : 0), a - Math.PI / 2));
    }
  }
  for (let i = 0; i <= SPANS; i++) {
    const x = X0 + PITCH * i, edge = i === 0 || i === SPANS;
    if (!edge) { blocks.push(M(x, 0.3, 0, PITCH - 2 * R + 0.5, 2.4, W + 1.0)); blocks.push(M(x, SPRING - 0.12, 0, PITCH - 2 * R + 0.34, 0.34, W + 0.44)); }
    else blocks.push(M(x + (i ? -0.45 : 0.45), 0.3, 0, 1.3, 2.4, W + 1.0));
  }
  for (let j = 0; j < 40; j++) for (const s of [-1, 1]) {
    if (r() < 0.035) continue;
    blocks.push(M(X0 + (LEN / 40) * (j + 0.5), DECK + 0.32 + r() * 0.05, s * (W / 2 - 0.12 + r() * 0.05), LEN / 40 - 0.06, 0.72, 0.42));
  }
  blocks.push(M(0, DECK - 0.22, 0, LEN + 0.3, 0.36, W + 0.5));
  inst(box, plain, blocks, old);

  /* ---- the new viaduct: ribs, columns, deck, rail. Each piece knows its place in the build ---- */
  const paint = air(new THREE.MeshStandardMaterial({ color: "#f4481a", roughness: 0.42, metalness: 0.05 }), 0.12, opts.finale ? 1 : 0.4) as THREE.MeshStandardMaterial;
  const pieces: Piece[] = [];
  const put = (m: THREE.Matrix4, order: number, from: number) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); pieces.push({ m, order, p, q, s, from }); };
  const SEG = 18, rib = W / 2 - 0.55, RM = R + 0.3;
  for (let i = 0; i < SPANS; i++) {
    const cx = X0 + PITCH * (i + 0.5), at = (o: number) => i + o;
    for (const s of [-1, 1]) {
      for (let k = 0; k < SEG; k++) {
        const a = Math.PI * ((k + 0.5) / SEG), up = 1 - Math.abs((k + 0.5) / SEG - 0.5) * 2;
        put(M(cx + Math.cos(a) * RM, SPRING + Math.sin(a) * RM, s * rib, (Math.PI * RM) / SEG + 0.05, 0.5, 0.62, a - Math.PI / 2), at(0.18 + up * 0.3), 7);
      }
      for (let c = 0; c < 9; c++) {
        const x = cx - PITCH / 2 + (PITCH / 8) * c; if (c === 8 && i < SPANS - 1) continue;
        const dx = Math.abs(x - cx), y0 = dx < RM ? SPRING + Math.sqrt(RM * RM - dx * dx) : 0.6, top = DECK - THICK;
        if (top - y0 < 0.3) continue;
        put(M(x, (y0 + top) / 2, s * rib, dx >= RM ? 0.62 : 0.24, top - y0, dx >= RM ? 0.7 : 0.3), at(dx >= RM ? 0.04 : 0.5 + c * 0.012), dx >= RM ? -7 : 5);
      }
    }
    for (const a of [0.12, 0.3, 0.5, 0.7, 0.88]) put(M(cx + Math.cos(Math.PI * a) * RM, SPRING + Math.sin(Math.PI * a) * RM, 0, 0.26, 0.26, rib * 2), at(0.5), 6);
    put(M(cx - PITCH / 2, 0.5, 0, 1.5, 1.2, W + 0.5), at(0), -4); if (i === SPANS - 1) put(M(cx + PITCH / 2, 0.5, 0, 1.5, 1.2, W + 0.5), at(0.02), -4);
    for (let d = 0; d < 5; d++) {
      const x = cx - PITCH / 2 + (PITCH / 5) * (d + 0.5), o = 0.62 + d * 0.045;
      put(M(x, DECK - THICK / 2, 0, PITCH / 5 + 0.02, THICK, W), at(o), 8);
      for (const s of [-1, 1]) {
        put(M(x, DECK + 0.72, s * (W / 2 - 0.12), PITCH / 5, 0.09, 0.09), at(o + 0.1), 8);
        put(M(x, DECK + 0.4, s * (W / 2 - 0.12), PITCH / 5, 0.05, 0.05), at(o + 0.1), 8);
        for (const e of [-0.5, 0.5]) put(M(x + e, DECK + 0.36, s * (W / 2 - 0.12), 0.08, 0.74, 0.08), at(o + 0.08), 8);
      }
    }
  }
  const fresh = new THREE.Group(); fresh.position.z = ZN; scene.add(fresh);
  const newMesh = inst(box, paint, pieces.map((p) => p.m), fresh);
  newMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  /* ---- requests: the same 24 on both decks ---- */
  const beadM = air(new THREE.MeshStandardMaterial({ color: look.bead, roughness: 0.3, emissive: look.bead, emissiveIntensity: look.beadGlow }), 0);
  const beadG = new THREE.CapsuleGeometry(0.36, 0.62, 6, 14); beadG.rotateZ(Math.PI / 2);
  const beads = new THREE.InstancedMesh(beadG, beadM, CASES * 2); beads.castShadow = true; beads.frustumCulled = false; scene.add(beads);

  /* ---- water: a mirror with ripples, sinking into the same fog ---- */
  const water = new Reflector(new THREE.PlaneGeometry(700, 700), {
    textureWidth: 1024, textureHeight: 640, clipBias: 0.002, multisample: 0,
    shader: {
      name: "SpanWater",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uDeep: { value: new THREE.Color(look.water) }, uZenith: { value: null }, uHorizon: { value: null }, uGlow: { value: null }, uSun: { value: null }, uDensity: { value: 0 }, uBank: { value: 0 }, uTime: { value: 0 }, uTop: { value: 0 } },
      vertexShader: "uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWP; void main(){ vUv = textureMatrix * vec4(position,1.0); vWP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `${SKY_UNIFORMS} uniform sampler2D tDiffuse; uniform vec3 uDeep; uniform float uTime; uniform float uTop; varying vec4 vUv; varying vec3 vWP; ${SKY_FN} ${NOISE}
        void main(){
          vec2 p = vWP.xz; float t = uTime;
          float n1 = fbm(p * vec2(0.16, 0.5) + vec2(t * 0.10, t * 0.05)), n2 = fbm(p * vec2(0.5, 1.3) - vec2(t * 0.16, t * 0.03));
          vec2 n = vec2(n1 - 0.47, n2 - 0.47);
          vec3 v = normalize(cameraPosition - vWP);
          float near = 1.0 / (1.0 + 0.012 * length(cameraPosition - vWP));
          vec4 uv = vUv; uv.xy += n * vec2(0.035, 0.09) * uv.w * near;
          vec3 refl = texture2DProj(tDiffuse, uv).rgb;
          float f = mix(0.22, 1.0, pow(clamp(1.0 - v.y - n.x * 0.12, 0.0, 1.0), 3.2));
          vec3 col = mix(uDeep * (0.92 + 0.5 * n2 * (1.0 - uTop * 0.6)), refl, f);
          col = mix(col, uHorizon * (0.93 + 0.12 * n1), 0.8 * uTop);
          gl_FragColor = vec4(mix(col, skyAt(normalize(vWP - cameraPosition)), fogAt(vWP, cameraPosition) * (1.0 - 0.75 * uTop)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  water.rotation.x = -Math.PI / 2; scene.add(water);
  const wu = (water.material as THREE.ShaderMaterial).uniforms;
  for (const k of ["uZenith", "uHorizon", "uGlow", "uSun", "uDensity", "uBank", "uTime"] as const) wu[k] = U[k];

  /* ---- fog banks that drift between the spans ---- */
  const bankU = { ...U, uAlpha: { value: 1 } };
  const bankMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: bankU,
    vertexShader: "attribute float aSeed; varying vec2 vUv2; varying vec3 vWP; varying float vS; void main(){ vUv2 = uv; vS = aSeed; vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${SKY_UNIFORMS} uniform float uTime; uniform float uAlpha; varying vec2 vUv2; varying vec3 vWP; varying float vS; ${SKY_FN} ${NOISE}
      void main(){ vec2 q = vUv2 * vec2(5.0, 1.6) + vec2(uTime * (0.02 + 0.012 * fract(vS * 1.7)) + vS * 9.0, vS * 3.0);
        float d = fbm(q + fbm(q * 1.7) * 0.7); float e = smoothstep(0.0, 0.28, vUv2.x) * smoothstep(1.0, 0.72, vUv2.x) * smoothstep(1.0, 0.35, vUv2.y) * smoothstep(0.0, 0.2, vUv2.y);
        float nearFade = smoothstep(6.0, 20.0, length(vWP - cameraPosition));
        gl_FragColor = vec4(mix(skyAt(normalize(vWP - cameraPosition)), vec3(1.0), 0.18), smoothstep(0.28, 0.72, d) * e * uAlpha * nearFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  if (opts.night) bankMat.fragmentShader = bankMat.fragmentShader.replace("vec3(1.0), 0.18", "vec3(0.5, 0.62, 0.66), 0.10");
  const bankG = new THREE.PlaneGeometry(1, 1);
  const bankAt: [number, number, number, number, number][] = [[-16, 4.6, -14, 60, 10], [8, 4, -1, 48, 8], [-14, 3.6, 0, 40, 7], [18, 3.4, 10, 44, 7], [-22, 5.8, 3, 40, 12], [0, 2.4, 13, 60, 5.4]];
  bankG.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(bankAt.map((_, i) => 0.37 * (i + 1))), 1));
  const banks = new THREE.InstancedMesh(bankG, bankMat, bankAt.length); bankAt.forEach(([x, y, z, sx, sy], i) => banks.setMatrixAt(i, M(x, y, z, sx, sy, 1)));
  banks.frustumCulled = false; banks.renderOrder = 5; scene.add(banks);

  /* ---- state ---- */
  let b = 0, built = -1, flow = 0, px = 0, py = 0, sx = 0, sy = 0, raf = 0, last = 0, w = 1, h = 1, slow = 0, seen = 0;
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), I = new THREE.Quaternion(), look3 = new THREE.Vector3();

  const build = (q: number) => {
    if (Math.abs(q - built) < 1e-4) return; built = q;
    const head = q * (SPANS + 0.35);
    pieces.forEach((p, i) => {
      const t = outExpo(clamp((head - p.order) / 0.36));
      v3.copy(p.p); v3.y += p.from * (1 - t); sc.copy(p.s).multiplyScalar(t < 0.002 ? 0 : Math.min(1, 0.25 + t));
      newMesh.setMatrixAt(i, m4.compose(v3, p.q, sc));
    });
    newMesh.instanceMatrix.needsUpdate = true; newMesh.visible = q > 0;
    lamps.forEach((l, i) => { l.intensity = 90 * ss(0.7, 1.1, head - i); });
  };
  const GAP = LEN / CASES;
  const requests = (dt: number) => {
    const park = ss(3.7, 4.05, b) * (1 - ss(4.86, 5.05, b));
    flow += dt * 2.1 * (1 - park);
    if (park > 0) flow += (Math.round(flow / GAP) * GAP - flow) * Math.min(1, park * (dt ? dt * 6 : 1));
    const q = ss(4.12, 4.62, b) * CASES, over = clamp((b - 5.05) / 0.62) * SPANS;
    for (let i = 0; i < CASES; i++) {
      const u = ((((i + 0.5) * GAP + flow) % LEN) + LEN) % LEN, x = X0 + u, end = Math.min(ss(0, 1.1, u), ss(0, 1.1, LEN - u));
      const group = Math.floor((i / CASES) * SPANS), hop = ss(0, 1, over - group);
      const y = DECK + 0.46, zz = ZO + (ZN - ZO) * hop;
      beads.setMatrixAt(i, m4.compose(v3.set(x, y + Math.sin(hop * Math.PI) * 4.2, zz), I, sc.setScalar(opts.finale ? 0 : end)));
      const slot = Math.min(CASES - 1, Math.floor(u / GAP)), on = opts.finale ? 1 : ss(0, 1.4, q - slot) * (1 - ss(4.86, 5.02, b));
      beads.setMatrixAt(CASES + i, m4.compose(v3.set(x, y + (1 - on) * 2.2, ZN), I, sc.setScalar(on * end)));
    }
    beads.instanceMatrix.needsUpdate = true;
  };
  const aim = () => {
    const keys = w / h < 0.95 ? TALL : WIDE;
    let i = 0; while (i < keys.length - 2 && b > keys[i + 1]!.b) i++;
    const A = keys[i]!, Z = keys[i + 1]!, t = ss(0, 1, (b - A.b) / (Z.b - A.b)), L = (a: number, z: number) => a + (z - a) * t;
    const top = ss(3.75, 4.3, b) * (1 - ss(4.8, 5.35, b));
    // travel on an arc when climbing to or leaving the overhead view, narrowing the lens on the way so the decks flatten into two bars
    camera.position.set(L(A.p[0], Z.p[0]), L(A.p[1], Z.p[1]), L(A.p[2], Z.p[2]));
    look3.set(L(A.t[0], Z.t[0]), L(A.t[1], Z.t[1]), L(A.t[2], Z.t[2]));
    const dist = camera.position.distanceTo(look3), k = 0.012 * dist * (1 - top);
    camera.position.x += sx * k * 2; camera.position.y += -sy * k;
    camera.up.set(0, 1, 0); if (camera.position.y > 100) camera.up.set(0, 0.2, -1).normalize();
    camera.fov = L(A.f, Z.f); camera.lookAt(look3);
    // the copy speaks from the sky, so the bridge stands a little lower
    // on a short phone the copy takes a larger share of the screen, so it stands lower still: its top clears 232px in every chapter
    const room = keys === WIDE ? 0 : Math.max(0, 232 / h - 0.36 + 0.06 * ss(2.8, 3.2, b) * (1 - ss(3.75, 4.1, b))) * ss(0.3, 1.2, b);
    camera.setViewOffset(w, h, 0, -h * (opts.finale ? 0.2 : keys === WIDE ? 0.1 * ss(0.3, 1.2, b) : 0.09 * ss(4.85, 5.2, b) + room), w, h);
    camera.updateProjectionMatrix();
    wu.uTop!.value = top;
    return top;
  };
  const weather = (top: number) => {
    const lift = ss(0.35, 1.35, b), clear = ss(4.9, 5.6, b);
    U.uDensity.value = (opts.finale ? 0.006 : 0.0105 - 0.0084 * lift - 0.0008 * clear) * (1 - 0.94 * top);
    U.uBank.value = (opts.finale ? 0.008 : 0.03 * (1 - lift) + 0.0035 * (1 - clear)) * (1 - top);
    bankU.uAlpha.value = (opts.finale ? 0.5 : 0.9 * (1 - lift) + 0.16 * (1 - clear * 0.6)) * (1 - ss(0, 0.35, top));
  };
  const frame = (t = 0, dt = 0) => {
    U.uTime.value = t;
    sx += (px - sx) * (dt ? Math.min(1, dt * 3.2) : 1); sy += (py - sy) * (dt ? Math.min(1, dt * 3.2) : 1);
    build(opts.finale ? 1 : clamp((b - 2.86) / 1.0)); weather(aim()); requests(dt);
    renderer.render(scene, camera); opts.onFrame?.();
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    // a slow machine gets fewer pixels before it gets fewer frames
    if (seen < 90) { seen++; if (seen > 20 && dt > 0.026) slow++; if (seen === 90 && slow > 35 && dpr > 1) { dpr = 1; resize(); } }
    frame(now / 1000, dt);
  };
  const resize = () => {
    const el = canvas.parentElement!; w = el.clientWidth || 1; h = el.clientHeight || 1;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    water.getRenderTarget().setSize(Math.round(w * 0.6), Math.round(h * 0.6));
  };
  resize();
  return {
    set: (v) => { b = clamp(v, 0, 6); },
    pointer: (x, y) => { px = x; py = y; },
    resize,
    start: () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } },
    stop: () => { cancelAnimationFrame(raf); raf = 0; },
    frame: (t = 12) => { flow = 0.9; frame(t, 0); },
    project: (at) => { v3.set(...at).project(camera); return { x: (v3.x * 0.5 + 0.5) * w, y: (-v3.y * 0.5 + 0.5) * h }; },
    dispose: () => {
      cancelAnimationFrame(raf); raf = 0; water.dispose(); env.dispose(); pmrem.dispose(); mapTex.dispose(); bumpTex.dispose(); sun.dispose();
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => m.dispose()); if (o instanceof THREE.InstancedMesh) o.dispose(); } });
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
