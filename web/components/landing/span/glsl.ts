/** Shared GLSL. The sky colour is one function, so the fog can fade every surface into exactly the sky behind it. */
export const SKY_UNIFORMS = /* glsl */ `
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uSun; uniform float uDensity; uniform float uBank;
`;
export const SKY_FN = /* glsl */ `
vec3 skyAt(vec3 d) {
  float h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uZenith, 1.0 - pow(1.0 - h, 2.6));
  float s = max(dot(normalize(vec3(d.x, max(d.y, 0.0) * 0.8, d.z)), normalize(uSun)), 0.0);
  return mix(c, uGlow, 0.85 * pow(s, 5.0) + 0.12 * pow(s, 90.0));
}
/* distance fog plus a bank that lies on the water: thick at y = 0, thin above the deck */
float fogAt(vec3 wp, vec3 cam) {
  float dist = length(wp - cam);
  float low = exp(-max(wp.y, 0.0) * 0.32);
  return 1.0 - exp(-dist * (uDensity + uBank * low));
}
`;
export const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
