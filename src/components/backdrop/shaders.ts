/**
 * Pneuma backdrop shaders (WebGL1-compatible GLSL).
 * One full-screen pass draws: a swirling tunnel vortex (home hero), flowing aurora ribbons
 * (every other page), and a glossy reflective floor that mirrors whichever sky is showing.
 */
export const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uVortex;
uniform vec2 uCenter;
uniform float uHorizon;
uniform float uZoom;
varying vec2 vUv;

const vec3 BLUE = vec3(0.145, 0.388, 0.922);
const vec3 CYAN = vec3(0.133, 0.827, 0.933);
const vec3 VIOLET = vec3(0.545, 0.361, 0.965);
const vec3 PEACH = vec3(0.992, 0.729, 0.455);
const vec3 NAVY = vec3(0.020, 0.039, 0.122);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// 0..1 : blue -> cyan -> violet -> peach
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c = mix(BLUE, CYAN, smoothstep(0.0, 0.3, t));
  c = mix(c, VIOLET, smoothstep(0.28, 0.62, t));
  c = mix(c, PEACH, smoothstep(0.7, 1.0, t) * 0.75);
  return c;
}

vec3 vortex(vec2 p, float t) {
  float r = length(p) + 0.0001;
  float a = atan(p.y, p.x);
  float z = 1.0 / (r * 1.5 + 0.06);
  float tw = a + z * 0.5 - t * 0.2;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    // integer angular multipliers keep the pattern seamless around the full circle
    float s = sin(tw * (3.0 + fi * 2.0) + z * (1.6 + fi * 0.8) + fi * 2.1 - t * (0.3 + fi * 0.06));
    float streak = pow(smoothstep(0.78, 1.0, s), 3.0);
    float hue = 0.18 + 0.5 * (0.5 + 0.5 * sin(fi * 1.7 + z * 0.3 + cos(a) * 0.9));
    if (i == 3) hue = 0.92;
    col += streak * ramp(hue) * (0.8 - fi * 0.1);
  }
  float rings = pow(smoothstep(0.7, 1.0, sin(z * 4.0 - t * 0.8)), 8.0);
  col += rings * 0.3 * ramp(0.35 + 0.25 * sin(z * 0.4));
  col += mix(CYAN, vec3(1.0), 0.5) * (0.6 / (1.0 + r * r * 90.0));
  col += VIOLET * (0.3 / (1.0 + r * r * 8.0));
  col += BLUE * 0.18 * smoothstep(1.2, 0.0, r);
  return col * smoothstep(1.5, 0.1, r);
}

vec3 aurora(vec2 uv, float t, float aspect) {
  vec3 col = vec3(0.0);
  float x = uv.x * aspect;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float wave = 0.16 * sin(x * 1.3 + t * 0.18 + fk * 1.9) + 0.07 * sin(x * 2.9 - t * 0.14 + fk * 0.7);
    float yc = 0.55 + fk * 0.07 + wave - uv.x * 0.2;
    float d = uv.y - yc;
    float core = exp(-d * d * (900.0 - fk * 120.0));
    float halo = exp(-d * d * 55.0) * 0.28;
    vec3 c = ramp(0.12 + fk * 0.22 + 0.2 * sin(x * 0.8 + t * 0.1));
    col += (core * 0.9 + halo) * c * (0.6 - fk * 0.07);
  }
  return col;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  float hz = uHorizon;
  bool onFloor = uv.y < hz;

  vec2 suv = uv;
  float fl = 0.0;
  if (onFloor) {
    suv.y = 2.0 * hz - uv.y;
    float n = noise(vec2(uv.x * aspect * 3.0, uv.y * 90.0 + t * 0.1));
    fl = (hz - uv.y) / max(hz, 0.001);
    suv.x += (n - 0.5) * 0.004 * fl;
    suv.y += (n - 0.5) * 0.01 * fl;
  }

  vec2 p = (suv - uCenter) * vec2(aspect, 1.0) * 2.0 * uZoom;
  vec3 sky = vortex(p, t) * uVortex + aurora(suv, t, aspect) * (1.0 - uVortex * 0.9);

  float star = step(0.9988, hash21(floor(suv * uRes * 0.5)));
  sky += star * 0.5 * (0.6 + 0.4 * sin(t * 2.0 + hash21(floor(suv * uRes * 0.5)) * 40.0));

  vec3 col = sky;
  if (onFloor) {
    float refl = mix(0.8, 0.16, pow(fl, 0.7));
    col *= refl;
    float sheen = pow(noise(vec2(uv.x * aspect * 1.5 - t * 0.02, uv.y * 18.0)), 3.0) * 0.14 * (1.0 - fl);
    col += mix(CYAN, VIOLET, 0.5) * sheen;
    col += BLUE * 0.04 * (1.0 - fl);
  }
  col += CYAN * 0.22 * exp(-pow((uv.y - hz) * 70.0, 2.0));

  col = NAVY + col;
  float vig = smoothstep(1.25, 0.35, length((uv - 0.5) * vec2(aspect * 0.8, 1.0)));
  col *= mix(0.55, 1.0, vig);
  col = 1.0 - exp(-col * 1.25);
  col = pow(col, vec3(0.95));
  gl_FragColor = vec4(col, 1.0);
}
`;
