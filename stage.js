/* The stage: the Blender village drawn live with its own paint shader. Z is up, 1 unit = 1 m, the night loops every 10 s.
   The game talks to it through the object exported at the bottom. */
import * as T from './three.module.js';
const canvas = document.querySelector('#c'), Q = new URLSearchParams(location.search);
const hex = h => { const c = new T.Color('#' + h); return new T.Vector3(c.r, c.g, c.b); };      // linear
async function load(url) {      // the village is packed small (about 15 MB) and unpacked here, with the progress shown on the button
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status); const all = +res.headers.get('content-length') || 0, go = document.querySelector('#go'); let got = 0;
  const count = new TransformStream({ transform(chunk, c) { got += chunk.length; if (all && go) go.textContent = `Lighting the lamps… ${Math.min(99, Math.round(got / all * 100))}%`; c.enqueue(chunk); } });
  return new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const [J, BYTES] = await Promise.all([fetch('village.json').then(r => r.json()), load('village.bin.gz').then(b => [b])]);
J.mats.push({ name: 'cat', kind: 'paint', col: [.045, .03, .06], blotch: .6, dust: 0, scale: 1, rough: .75, metal: 0 }, { name: 'cateye', kind: 'glow', col: [1, .62, .12], blotch: 1.9, dust: 0, scale: 1, rough: 1, metal: 0 });
let BIN = BYTES.pop();
/* Phones and tablets have little memory to spare, so they get a lighter village: 0 = computer, 1 = touch device, 2 = one that ran out of puff last time. */
const LITE = (() => {
  const ask = Q.get('lite'); if (ask) return +ask; if (!matchMedia('(hover: none) and (pointer: coarse)').matches && !(navigator.maxTouchPoints > 2 && /Mac|iPad|iPhone|Android/.test(navigator.userAgent))) return 0;
  try {      // the flag is only still up at the start if the page was cut off while someone was playing
    const S = sessionStorage, up = () => S.setItem('kleinwick-awake', 1), down = () => S.removeItem('kleinwick-awake'); if (S.getItem('kleinwick-awake')) S.setItem('kleinwick-lite', 2); up(); addEventListener('pagehide', down); addEventListener('pageshow', up); document.addEventListener('visibilitychange', () => document.hidden ? down() : up()); return +S.getItem('kleinwick-lite') || 1;
  } catch { return 1; }
})();
if (LITE) canvas.addEventListener('webglcontextlost', () => {      // the graphics gave out: come back lighter, clues are kept
  if (LITE < 2) { try { sessionStorage.setItem('kleinwick-lite', 2); sessionStorage.removeItem('kleinwick-awake'); location.reload(); return; } catch { /* say so instead */ } }
  const n = document.querySelector('#note'); n.textContent = 'This device ran out of puff. Reload to carry on; your clues are safe.'; n.classList.add('on');
});
const once = a => LITE ? a.onUpload(function () { this.array = null; }) : a;      // once the graphics chip has it, let go of our copy
const sec = (n, A) => new A(BIN, J.sec[n][0], J.sec[n][1] / A.BYTES_PER_ELEMENT);
const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace;

/* ---------- textures ---------- */
const [nx, ny, nz] = J.vol.dim, vol = (n, A, type) => { const t = new T.Data3DTexture(sec(n, A), nx, ny, nz); t.type = type; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; if (LITE) t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
const lightTex = vol('light', Uint16Array, T.HalfFloatType), dirTex = vol('dir', Uint8Array, T.UnsignedByteType);
function noiseTex() {      // tileable cloud noise, three flavours: big blotches, mid blotches, strokes
  const N = 64, out = new Uint8Array(N ** 3 * 4), P = new Uint8Array(512); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const G = Array.from({ length: 256 }, () => { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z]; }), f = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
  const n3 = (x, y, z, m) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = x - X, b = y - Y, c = z - Z, u = f(a), v = f(b), w = f(c), g = (i, j, k) => { const q = G[P[P[P[(X + i) % m] + (Y + j) % m] + (Z + k) % m]]; return q[0] * (a - i) + q[1] * (b - j) + q[2] * (c - k); }; return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let l = 0; l < N; l++, i += 4) { const x = l / N * 8, y = j / N * 8, z = k / N * 8, a = n3(x, y, z, 8), b = n3(x * 2, y * 2, z * 2, 16), c = n3(x * 4, y * 4, z * 4, 32), e = v => Math.max(0, Math.min(255, 127.5 + v * 127.5 * 1.15)); out[i] = e(a + b * .5 + c * .25); out[i + 1] = e(n3(x + 3, y + 5, z + 1, 8) + n3(x * 2 + 3, y * 2, z * 2, 16) * .5 + n3(x * 4, y * 4 + 7, z * 4, 32) * .25); out[i + 2] = e(n3(x + 6, y + 2, z + 4, 8) + n3(x * 2, y * 2 + 5, z * 2, 16) * .5); out[i + 3] = e(b); }
  const t = new T.Data3DTexture(out, N, N, N); t.format = T.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
const nodeData = new Float32Array(J.nodes.length * 16), nodeTex = new T.DataTexture(nodeData, 4, J.nodes.length, T.RGBAFormat, T.FloatType);
const S0 = LITE ? 2048 : 4096, S1 = LITE ? 1024 : 3072, shadowRT = n => { const d = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; return new T.WebGLRenderTarget(n, n, { depthTexture: d, format: T.RedFormat }); }, shStatic = shadowRT(S0), shAnim = shadowRT(S1);

const A_ = n => J.assets.indexOf(n);
/* ---------- light ---------- */
const sun = new T.Vector3(...J.sun).normalize(), sunCam = new T.OrthographicCamera(-58, 58, 52, -40, 1, 230); sunCam.up.set(0, 0, 1); sunCam.position.copy(sun).multiplyScalar(110).add(new T.Vector3(3, 12, 0)); sunCam.lookAt(3, 12, 0); sunCam.updateMatrixWorld(); sunCam.updateProjectionMatrix();
const U = {
  uM0: { value: J.mats.map(m => new T.Vector4(...m.col, m.blotch)) }, uM1: { value: J.mats.map(m => new T.Vector4(m.dust, m.scale, m.emit ? -m.rough : m.rough, m.metal)) },
  uNodes: { value: nodeTex }, uNoise: { value: noiseTex() }, uLight: { value: lightTex }, uDir: { value: dirTex }, uLo: { value: new T.Vector3(...J.vol.lo) }, uSpan: { value: new T.Vector3(nx, ny, nz).multiplyScalar(J.vol.cell) },
  uSh0: { value: shStatic.depthTexture }, uSh1: { value: shAnim.depthTexture }, uSunM: { value: new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse) }, uSun: { value: sun }, uMoon: { value: new T.Vector3(...J.moon) },
  uT: { value: 0 }, uSec: { value: 0 }, uEye: { value: new T.Vector3() }, uHover: { value: -1 }, uRoot: { value: -1 }, uAlso: { value: -9 }, uPulse: { value: 1 }, uPop: { value: new T.Vector4(0, 0, 0, 1) }, uDawn: { value: 0 }, uGlass: { value: A_('clockglass') }, uSplat: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, -99, 0)) }, uClip: { value: -99 }, uRefl: { value: null }, uRes: { value: new T.Vector2() }, uTune: { value: new T.Vector4(.55, .55, .8, 1) }, uGain: { value: new T.Vector4(.78, .46, .58, 1.63) }      // moon, lamps, night air, bounce: fitted to the film,
};
const VERT = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
#define NM ${J.mats.length}
uniform mat4 projectionMatrix, viewMatrix; uniform vec4 uM0[NM], uM1[NM]; uniform sampler2D uNodes; uniform float uHover, uAlso, uRoot; uniform vec4 uPop;
in vec3 position; in vec4 aN; in vec4 a1; in vec4 aEx; in vec2 aId;
#ifdef INST
in vec4 i0, i1, i2, i3; in float iRnd;
#endif
out vec3 vW, vNo, vO; out float vAO; out vec2 vPath; flat out vec4 fA, fB, fEx, fK;
void main() {
  mat4 M = mat4(1.); float root = 0., rnd = a1.z / 255.;
#ifdef INST
  M = mat4(i0, i1, i2, i3); rnd = iRnd;
#endif
#ifdef ANIM
  int n = int(aId.x + .5); M = mat4(texelFetch(uNodes, ivec2(0, n), 0), texelFetch(uNodes, ivec2(1, n), 0), texelFetch(uNodes, ivec2(2, n), 0), texelFetch(uNodes, ivec2(3, n), 0)); root = M[0][3]; M[0][3] = 0.;
#endif
  int m = int(a1.y + .5); fA = uM0[m]; fB = uM1[m]; fEx = aEx / 255.; vPath = fEx.xy; fK = vec4(a1.w, rnd, aId.y, root); vAO = a1.x / 255.; vO = position; vec4 w = M * vec4(position, 1.); if (uPop.w > 1.0001 && (abs(aId.y - uHover) < .5 || abs(aId.y - uAlso) < .5) && (uRoot < 0. || abs(root - uRoot) < .5)) w.xyz = uPop.xyz + (w.xyz - uPop.xyz) * uPop.w; vW = w.xyz;
  mat3 L = mat3(M); vNo = mat3(cross(L[1], L[2]), cross(L[2], L[0]), cross(L[0], L[1])) * aN.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const COMMON = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
uniform sampler3D uNoise, uLight, uDir; uniform sampler2DShadow uSh0, uSh1; uniform sampler2D uRefl; uniform mat4 uSunM; uniform vec3 uLo, uSpan, uSun, uMoon, uEye; uniform vec4 uGain, uTune; uniform vec2 uRes; uniform float uT, uSec, uHover, uAlso, uRoot, uClip, uDawn, uGlass; uniform vec4 uSplat[8];
#define SUNC mix(vec3(.381, .604, 1.), vec3(2.1, 1.12, .52), uDawn)
#define AMB mix(vec3(.0497, .1878, .6308), vec3(.62, .52, .95), uDawn)
#define FILL mix(vec3(.2747, .4342, .8714), vec3(1.6, .95, .8), uDawn)
const float PI = 3.14159265;
float sat(float x) { return clamp(x, 0., 1.); }
vec3 lin(int h) { vec3 c = vec3(float(h >> 16), float((h >> 8) & 255), float(h & 255)) / 255.; return pow((c + .055) / 1.055, vec3(2.4)); }
float shade(vec3 p, vec3 n) { vec4 s = uSunM * vec4(p + n * .07 + uSun * .05, 1.); vec3 q = s.xyz * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; q.z -= .0006; float r = 0., a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283; mat2 M = mat2(cos(a), sin(a), -sin(a), cos(a)); 
  for (int i = 0; i < 8; i++) { float g = float(i) * 2.39996; vec2 o = M * vec2(cos(g), sin(g)) * sqrt((float(i) + .5) / 8.) * (${LITE ? 2.2 : 3.4} / ${S0}.); r += min(texture(uSh0, vec3(q.xy + o, q.z)), texture(uSh1, vec3(q.xy + o, q.z))); } vec2 e2 = abs(q.xy - .5); return mix(r * .125, 1., smoothstep(.36, .49, max(e2.x, e2.y))); }
vec3 moonsky(vec3 d) { vec3 c = mix(mix(lin(0x3A5296) * .85, lin(0x0E1A48), smoothstep(-.02, .5, d.z)), mix(lin(0xFFC98A), lin(0x7C93D8), smoothstep(-.02, .55, d.z)), uDawn); vec3 g = floor(d * 190.), f = fract(d * 190.) - .5; float h = fract(sin(dot(g, vec3(12.99, 78.23, 37.7))) * 43758.5); c += step(.9965, h) * smoothstep(.32, .0, length(f)) * smoothstep(.02, .2, d.z) * (1.2 + .8 * sin(uSec * 2. + h * 9000.)) * (1. - uDawn); return c; }`;
const FRAG = COMMON + `
in vec3 vW, vNo, vO; in float vAO; in vec2 vPath; flat in vec4 fA, fB, fEx, fK; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec3 lit(vec3 col, vec3 N, float ao, float rough, float metal, float wrap, vec3 V) {
  vec3 q = (vW + N * .32 - uLo) / uSpan, b = min(q, 1. - q); float inb = sat(min(b.x, min(b.y, b.z)) * 30.); q = clamp(q, .003, .997); vec4 E = texture(uLight, q); vec3 D = texture(uDir, q).xyz * 2. - 1.; float dl = length(D); D /= max(dl, .001); dl = min(dl, 1.);
  vec3 lamp = E.rgb * inb * uGain.y; float sky = mix(1., E.a, inb), sh = shade(vW, N), nl = sat((dot(N, uSun) + wrap) / (1. + wrap)), up = N.z * .5 + .5;
  vec3 I = SUNC * 2.7 * nl * sh * uGain.x + FILL * .10 * sat(dot(N, normalize(vec3(.25, -1., .28)))) + AMB * .30 * PI * mix(.25, 1., up) * mix(.35, 1., sky) * ao * uGain.z;
  I += lamp * mix(.25, sat((dot(N, D) + wrap * .6) / (1. + wrap * .6)), dl) * mix(ao, 1., .5); I += (lamp * .30 + SUNC * .12) * ao * uGain.w + vec3(.62, .60, .78) * uTune.y * (1. - abs(N.z)) * mix(ao, 1., .5);      // light thrown back off the snow onto walls and faces
  vec3 c = col * I / PI * (1. - metal * .75); vec3 Rf = reflect(-V, N); float gl = mix(4., 70., pow(1. - rough, 1.5)), rim = pow(1. - sat(dot(N, V)), 4.);
  vec3 S = SUNC * 2.7 * sh * pow(sat(dot(Rf, uSun)), gl) * .5 + lamp * pow(sat(dot(Rf, D)), gl * .5) * .55 + AMB * .35 * (Rf.z * .5 + .5) + lamp * .10; return c + S * (mix(vec3(.035 * (1. - rough)), col * 1.3, metal) + rim * .05);
}
void main() {
  if (vW.z < uClip) discard;
  vec3 N = normalize(vNo), V = normalize(uEye - vW); if (dot(N, V) < -.25) N = -N; float kind = fK.x, dist = distance(uEye, vW); vec3 c; o1 = vec4(N * .5 + .5, dist); if ((abs(fK.z - uHover) < .5 || abs(fK.z - uAlso) < .5) && (uRoot < 0. || abs(fK.w - uRoot) < .5)) o1.w = -dist;
  if (uDawn > .01 && abs(fK.z - uGlass) < .5) { o0 = vec4(mix(fA.rgb, vec3(1.25, .62, .2), uDawn), 1.); return; }
  if (kind > 4.5) {      // windows, lamps, embers, star
    float n = texture(uNoise, vO * 1.3 / 8. + fK.y).x; c = fA.rgb * mix(vec3(.92, .62, .42), vec3(1.), sat(n * 2.4 - .7)) * fA.w * (1. + fB.x * sin(6.2832 * (uT * fB.y + fK.y))); o0 = vec4(c, 1.); return; }
  if (kind > 3.5) { float p = fEx.w, r = 3. + floor(p * 4.); c = fEx.rgb * fEx.rgb * (3.8 + 1.9 * sin(6.2832 * (r * uT + p * 13.7))); o0 = vec4(c, 1.); return; }
  float cr = pow(clamp(vAO, .004, 1.), uTune.x); vec3 P = vO * fB.y + fK.y * 37.; float big = texture(uNoise, P * .55 / 8.).x, mid = texture(uNoise, P * 1.7 / 8.).y, st = texture(uNoise, P * vec3(1.5, 1.5, 2.6) * 1.1 / 8.).z;
  if (kind > 2.5) {      // the pond
    vec3 q = vO; float a = texture(uNoise, q * .16 / 8. + .3).x; c = mix(lin(0x6FA9BC), lin(0xB4D8DF), sat(a * 3. - 1.)); c = mix(c, lin(0xE6EFF4), sat(texture(uNoise, q * .5 / 8.).y * 4. - 2.15));
    for (int i = 0; i < 3; i++) { vec2 o = i == 0 ? vec2(1., 9.) : i == 1 ? vec2(-6., 7.) : vec2(7., 11.); float s = i == 0 ? .26 : i == 1 ? .2 : .31, w = .5 + .5 * sin(length(q.xy + o) * s * 20. + (texture(uNoise, q * s * .25 / 2.).x - .5) * 14.); c = mix(c, lin(0xF2F7FA), sat(w * 40. - 39.2) * sat(texture(uNoise, q * (.33 + s * .4) / 8. + .6).x * 7. - 3.6) * .55); }
    c = lit(c * .9, vec3(0., 0., 1.), 1., .9, 0., 0., V); vec2 uv = gl_FragCoord.xy / uRes; float fr = .19 + .85 * pow(1. - sat(V.z), 5.), fz = sat(texture(uNoise, q * .45 / 8.).x * 3. - 1.35) * .012; vec3 r = vec3(0.);
    for (int i = 0; i < 5; i++) r += min(texture(uRefl, uv + vec2(float(i) - 2., (float(i * 2 % 5) - 2.) * 1.6) * (.0007 + fz * .35)).rgb, 6.); vec3 rd = reflect(-V, vec3(0., 0., 1.)); float md = acos(min(dot(rd, uMoon), 1.)); r = r / 5. + vec3(.86, .92, 1.) * (smoothstep(.0185, .009, md) * 1.7 + exp(-md * 60.) * .45); o0 = vec4(c + r * fr, 1.); return; }
  c = fA.rgb;
  if (kind > 1.5) {      // trodden snow and cobbles
    float n = texture(uNoise, vO * .8 / 8.).y; vec3 snow = mix(lin(0xDDE6F2), lin(0xF3F3F3), n); c = mix(snow, lin(0xC3C6D3), sat((vPath.x + (n - .5) * .9 - .35) / .27) * .8); float k = sat((vPath.y + (n - .5) * 1.3 - .45) / .35) * .72;
    if (k > .01) { vec2 g = vO.xy * 1.5, i = floor(g), f = fract(g); float d1 = 9., d2 = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), h = fract(sin(vec2(dot(i + o, vec2(127.1, 311.7)), dot(i + o, vec2(269.5, 183.3)))) * 43758.5); float d = length(o + h - f); if (d < d1) { d2 = d1; d1 = d; id = h.x; } else if (d < d2) d2 = d; } c = mix(c, mix(lin(0xE9EFF5), mix(lin(0x8F8D98), lin(0xB5A9A2), id), sat((d2 - d1) * .5 / .09)), k); } }
  float val = ((big - .5) * .85 + (mid - .5) * .55 + (st - .5) * .35) * fA.w + fK.y * .12 + .94; float mx = max(c.r, max(c.g, c.b)); c = max(mx - (mx - c) * (1.84 - val), 0.) * max(val, 0.);
  c = mix(c, c * vec3(.38, .38, .62), sat((1. - cr) * .95)); float fm = smoothstep(-.45, .55, dot(N, uSun) + (mid - .5) * .5); c *= mix(vec3(.74, .80, .94), vec3(1.12, 1.04, .95), fm);
  c = mix(c, mix(lin(0xB4C2E4), lin(0xE9EFF5), fm), smoothstep(.45, .8, N.z + (mid - .5) * .9) * fB.x);
  for (int i = 0; i < 8; i++) if (uSplat[i].w > 0.) { float d = length(vW - uSplat[i].xyz) + (mid - .5) * .5 + (st - .5) * .3; c = mix(c, lin(0xF3F6FC), smoothstep(.42, .3, d) * uSplat[i].w); }      // snowballs leave a mark
  vec3 h = dFdx(vW), g = dFdy(vW), r1 = cross(g, N), r2 = cross(N, h); float ht = (mid + st * .6) * .06, dt = dot(h, r1); vec3 gr = sign(dt) * (dFdx(ht) * r1 + dFdy(ht) * r2); vec3 Nb = normalize(abs(dt) * N - gr * smoothstep(60., 20., dist) * .8 + N * 1e-9);
  vec3 L = lit(c, Nb, mix(cr, 1., .3), abs(fB.z), fB.w, kind > .5 ? .22 : .06, V); if (fB.z < 0.) L += c * .32; o0 = vec4(L, 1.);
}`;
const SMOKE = COMMON + `in vec3 vW, vNo, vO; in float vAO; flat in vec4 fA, fB, fEx, fK; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main() { if (vW.z < uClip) discard; float a = pow(sat(abs(dot(normalize(vNo), normalize(uEye - vW)))), 1.15) * .10; o0 = vec4(lin(0xA9BCEA) * .5 * a, a); o1 = vec4(0.); }`;
const PICK = COMMON + `in vec3 vW, vNo, vO; in float vAO; flat in vec4 fA, fB, fEx, fK; out vec4 o; void main() { o = vec4(vW, (fK.x > 2.5 && fK.x < 3.5 ? 250. : fK.z) + 1. + fK.w * 256.); }`, DEPTH = `precision mediump float; out vec4 o; void main() { o = vec4(1.); }`;
const mat = (f, d, x = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: f, uniforms: U, defines: d, side: T.DoubleSide, ...x });

/* ---------- meshes ---------- */
const scene = new T.Scene(), sceneFx = new T.Scene(), meshes = []; scene.matrixWorldAutoUpdate = sceneFx.matrixWorldAutoUpdate = false;
const A = J.assets, CAT = A.push('cat') - 1, POND = 250;
const SHADE = J.mats.findIndex(m => m.name === 'snowshade');
const setOf = p => new Set(J.mats.map((m, i) => m.name.startsWith(p) ? i : -1).filter(i => i >= 0)), GLASS = setOf('bk_glassdark'), HOT = setOf('windowhot'), SHOP = A_('clockshop'), PANE = A_('clockglass'), BOT = A_('robot'), BELLY = A_('tummy');
function geometry(n) {
  const d = new DataView(BIN, ...J.sec[n + '_v']), N = J.sec[n + '_v'][1] / 28, p = new Float32Array(N * 3), nr = new Int8Array(N * 4), a = new Uint8Array(N * 4), e = new Uint8Array(N * 4), id = new Uint16Array(N * 2);
  for (let i = 0, o = 0; i < N; i++, o += 28) { p[i * 3] = d.getFloat32(o, true); p[i * 3 + 1] = d.getFloat32(o + 4, true); p[i * 3 + 2] = d.getFloat32(o + 8, true); for (let j = 0; j < 3; j++) nr[i * 4 + j] = d.getInt8(o + 12 + j); a[i * 4] = d.getUint8(o + 16) === SHADE ? 235 : d.getUint8(o + 15); a[i * 4 + 1] = d.getUint8(o + 16); a[i * 4 + 2] = d.getUint8(o + 17); id[i * 2] = d.getUint16(o + 18, true); for (let j = 0; j < 4; j++) e[i * 4 + j] = d.getUint8(o + 20 + j); id[i * 2 + 1] = d.getUint8(o + 24); if (GLASS.has(a[i * 4 + 1]) && id[i * 2 + 1] === SHOP) id[i * 2 + 1] = PANE; if (HOT.has(a[i * 4 + 1]) && id[i * 2 + 1] === BOT) id[i * 2 + 1] = BELLY; a[i * 4 + 3] = d.getUint8(o + 25); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(nr, 4, true)); g.setAttribute('a1', new T.BufferAttribute(a, 4)); g.setAttribute('aEx', new T.BufferAttribute(e, 4)); g.setAttribute('aId', new T.BufferAttribute(id, 2)); g.setIndex(new T.BufferAttribute(sec(n + '_f', Uint32Array), 1)); for (const k in g.attributes) once(g.attributes[k]); once(g.index); return g;
}
const MADE = {}; function addMesh(g, d, moving) { const M = { main: mat(FRAG, d), depth: mat(DEPTH, d, { colorWrite: false }), pick: mat(PICK, d) }, m = new T.Mesh(g, M.main); m.frustumCulled = false; m.userData = { M, moving }; scene.add(m); meshes.push(m); return m; }
addMesh(MADE.static = geometry('static'), {}, false); addMesh(MADE.anim = geometry('anim'), { ANIM: 1 }, true);
{ const g0 = MADE.inst = geometry('inst'), im = sec('ims', Float32Array); for (const I of J.inst) { const g = new T.InstancedBufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(new T.BufferAttribute(g0.index.array.slice(I.start, I.start + I.count), 1)); const b = new T.InstancedInterleavedBuffer(im.slice(I.first * 17, (I.first + I.n) * 17), 17); for (let i = 0; i < 4; i++) g.setAttribute('i' + i, new T.InterleavedBufferAttribute(b, 4, i * 4)); g.setAttribute('iRnd', new T.InterleavedBufferAttribute(b, 1, 16)); g.instanceCount = I.n; addMesh(g, { INST: 1 }, false); } }
const OVER = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
{ const m = new T.Mesh(geometry('smoke'), mat(SMOKE, { ANIM: 1 }, { ...OVER, side: T.FrontSide })); m.frustumCulled = false; sceneFx.add(m); }
{ const n = 5200, p = new Float32Array(n * 4).map(() => Math.random()), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('q', new T.BufferAttribute(p, 4));      // falling snow, a box that follows the camera's gaze
  const m = new T.Points(g, new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: Object.assign(U, { uAim: { value: new T.Vector3() }, uBox: { value: 60 } }), ...OVER, vertexShader: `precision highp float; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uAim; uniform float uSec, uBox; uniform vec2 uRes; in vec4 q; out float a; void main() { vec3 B = vec3(uBox, uBox, uBox * .5), p = q.xyz * B; p.z -= uSec * (.8 + q.w * .7); p.xy += vec2(sin(uSec * .6 + q.w * 40.), cos(uSec * .5 + q.w * 70.)) * .5 + uSec * .15; p = uAim + mod(p - uAim, B) - B * vec3(.5, .5, .25); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float s = (.05 + .05 * q.w) * projectionMatrix[1][1] * uRes.y / -v.z; gl_PointSize = clamp(s, 1.4, 14.); a = min(1., s / 1.4) * smoothstep(1.5, 7., -v.z); }`, fragmentShader: `precision highp float; in float a; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main() { float d = smoothstep(.5, .15, length(gl_PointCoord - .5)) * a * .85; o0 = vec4(vec3(.72, .81, 1.) * .8 * d, d); o1 = vec4(0.); }` })); m.frustumCulled = false; sceneFx.add(m); window.FLAKES = g; }

/* ---------- full-screen passes ---------- */
const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const flat = new T.Camera(), quad = new T.Mesh(tri), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
const pass = (f, u, x = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'in vec3 position; out vec2 uv; void main() { uv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: f, ...x });
const run = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(qs, flat); };
const H = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, gbuf = new T.WebGLRenderTarget(4, 4, { ...H, count: 2, samples: [4, 2, 0][LITE], depthBuffer: true }), refl = new T.WebGLRenderTarget(4, 4, { ...H, count: 2, depthBuffer: true }), inked = new T.WebGLRenderTarget(4, 4, H), painted = new T.WebGLRenderTarget(4, 4, H), blooms = Array.from({ length: 5 }, () => [new T.WebGLRenderTarget(4, 4, H), new T.WebGLRenderTarget(4, 4, H)]), pickRT = new T.WebGLRenderTarget(1, 1, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
U.uRefl.value = refl.textures[0]; const X = { t0: { value: gbuf.textures[0] }, t1: { value: gbuf.textures[1] }, px: { value: new T.Vector2() }, uFog: { value: 88 }, uRay: { value: new T.Matrix4() } };
const sky = pass(COMMON + `uniform mat4 uRay; in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main() { vec4 p = uRay * vec4(uv * 2. - 1., 1., 1.); vec3 d = normalize(p.xyz / p.w - uEye); float m = acos(min(dot(d, uMoon), 1.)); o0 = vec4(moonsky(d) + vec3(.86, .92, 1.) * (smoothstep(.022, .019, m) * 1.6 + exp(-m * 22.) * .35), 1.); o1 = vec4(.5, .5, .5, 9999.); }`, Object.assign(U, { uRay: X.uRay }));
const HEAD = COMMON + `uniform sampler2D t0, t1; uniform vec2 px; uniform float uFog; uniform float uPulse; in vec2 uv; out vec4 o; float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }`;
const ink = pass(HEAD + `vec3 n(float x, float y) { return texture(t1, uv + px * vec2(x, y)).xyz * 2.; }
void main() { vec3 c = texture(t0, uv).rgb; float d = abs(texture(t1, uv).w); vec3 a = n(-1., 1.), b = n(1., 1.), e = n(-1., -1.), f = n(1., -1.), gx = b + 2. * n(1., 0.) + f - a - 2. * n(-1., 0.) - e, gy = a + 2. * n(0., 1.) + b - e - 2. * n(0., -1.) - f; float mist = d > 9000. ? 0. : sat((d - uFog) / 95.), ln = smoothstep(.25, 1.5, lum(sqrt(gx * gx + gy * gy)) * .75) * (1. - mist * 1.1); if (d > 9000.) ln = 0.;
  c = mix(c, c * lin(0x6A5F92), sat(ln * .55)); c = mix(c, mix(mix(lin(0x5470B4), lin(0x3A5296), smoothstep(.05, .95, uv.x - (uv.y - .5) * .5)), mix(lin(0xFFC493), lin(0xB9A9DC), smoothstep(.05, .95, uv.x - (uv.y - .5) * .5)), uDawn), mist * .62); o = vec4(c, 1.); }`, { ...U, ...X });
const brush = pass(HEAD + `uniform sampler2D ti; void main() { vec3 best = vec3(0.); float w = 0.; vec3 c0 = texture(ti, uv).rgb; const int N = 3;      // brushwork: average the calmest neighbouring dabs
  for (int k = 0; k < 8; k++) { float a = float(k) * .7854; mat2 M = mat2(cos(a), sin(a), -sin(a), cos(a)); vec3 m = vec3(0.), s = vec3(0.); for (int i = 0; i < 7; i++) { vec2 q = i == 0 ? vec2(0.) : i < 3 ? vec2(1.3, (float(i) - 1.5) * 1.1) : i < 6 ? vec2(2.6, (float(i) - 4.) * 1.35) : vec2(3.7, 0.); vec3 t = min(texture(ti, uv + M * q * px * uTune.z).rgb, 1.5); m += t; s += t * t; } m /= 7.; s = abs(s / 7. - m * m); float z = 1. / (1. + pow(900. * (s.r + s.g + s.b), 2.4)); best += m * z; w += z; }
  vec3 x = mix(c0, best / max(w, 1e-5), .9), img = texture(t0, uv).rgb; x = mix(x, img, sat((max(img.r, max(img.g, img.b)) - 1.15) * 2.5)); x *= mix(lin(0xB8CCFA), lin(0xFFF6E6), sat((lum(x) - .08) / .62)); x *= 1.231;
  vec2 q = vec2((uv.x + .12) * 1.778, uv.y - 1.42); float an = atan(q.y, q.x), r = length(q), ray = 0.; for (int i = 0; i < 4; i++) { float f = float(i), z = (an - (i == 0 ? -1.26 : i == 1 ? -1.08 : i == 2 ? -.9 : -.7) - sin(uSec * .6 + f * 1.7) * .01) / (i == 0 ? .03 : i == 1 ? .052 : i == 2 ? .034 : .06); ray += exp(-z * z) * (.75 + .2 * sin(uSec * .6 + f * 3.9)); } ray *= (1. - smoothstep(.5, 1.5, r)) * .13; x = 1. - (1. - min(x, 1.)) * (1. - lin(0xA9C4FF) * ray) + max(x - 1., 0.); o = vec4(x, 1.); }`, { ...U, ...X, ti: { value: inked.texture } });
const bu = { ti: { value: null }, d: { value: new T.Vector2() }, th: { value: 0 } }, blur = pass(`precision highp float; uniform sampler2D ti; uniform vec2 d; uniform float th; in vec2 uv; out vec4 o; void main() { vec3 c = vec3(0.); float w = 0.; for (int i = -5; i <= 5; i++) { float g = exp(-float(i * i) / 9.); vec3 t = texture(ti, uv + d * float(i)).rgb; c += min(max(t - th, 0.), 6.) * g; w += g; } o = vec4(c / w, 1.); }`, bu);
const last = pass(HEAD + `uniform sampler2D tp, b0, b1, b2, b3, b4; uniform float uFlat; void main() { vec3 x = texture(tp, uv).rgb; x += (texture(b0, uv).rgb * .30 + texture(b1, uv).rgb * .26 + texture(b2, uv).rgb * .22 + texture(b3, uv).rgb * .20 + texture(b4, uv).rgb * .16) * .62;
  float pa = texture(uNoise, vec3(gl_FragCoord.xy / px.x * 0. + uv * vec2(1.778, 1.) * 30., .5)).z; x *= pa * .16 + .92; vec2 v = vec2((uv.x - .48) * 1.25, (uv.y - .5) * 1.1); x = mix(x, x * mix(lin(0x5A6CB0), lin(0xE8B4A0), uDawn), smoothstep(.12, .72, dot(v, v)) * .85);
  float m = 0., c = step(texture(t1, uv).w, -.01); for (int i = 0; i < 12; i++) { float a = float(i) * .5236; m += step(texture(t1, uv + vec2(cos(a), sin(a)) * px * 1.9).w, -.01); } m /= 12.; float e = smoothstep(.08, .4, m) * smoothstep(1., .62, m); x = mix(x, vec3(1., .75, .34) * mix(1., 1.25, 1. - uPulse), e * .95 * uPulse);
  x = clamp(x, 0., 1.); x = mix(x * 12.92, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); o = vec4(x + (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255., 1.); }`, { ...U, ...X, tp: { value: painted.texture }, ...Object.fromEntries(blooms.map((b, i) => ['b' + i, { value: b[1].texture }])) });

/* ---------- movement: every villager is a little chain of moving parts ---------- */
const nodes = J.nodes.map(n => ({ p: n.p, v: Float64Array.from([...n.l, ...n.r, ...n.s]), c: (n.c || []).map(([i, v]) => [i, Float32Array.from(v)]), m: n.m && new T.Matrix4().fromArray(n.m), w: new T.Matrix4(), done: false })), eul = new T.Euler(0, 0, 0, 'ZYX'), quat = new T.Quaternion(), pos = new T.Vector3(), scl = new T.Vector3();
const roots = J.nodes.map((n, i) => { while (J.nodes[i].p >= 0) i = J.nodes[i].p; return i; });
function pose(t) { nodes.forEach(n => { n.done = false; }); const go = n => { if (n.done) return n.w; for (const [i, v] of n.c) { const x = t * (v.length - 1), k = Math.floor(x); n.v[i] = v[k] + (v[Math.min(k + 1, v.length - 1)] - v[k]) * (x - k); } const v = n.v; n.w.compose(pos.set(v[0], v[1], v[2]), quat.setFromEuler(eul.set(v[3], v[4], v[5], 'ZYX')), scl.set(v[6], v[7], v[8])); if (n.m) n.w.premultiply(n.m); if (n.p >= 0) n.w.premultiply(go(nodes[n.p])); n.done = true; return n.w; }; nodes.forEach((n, i) => { go(n); nodeData.set(n.w.elements, i * 16); nodeData[i * 16 + 3] = roots[i] + 1; }); nodeTex.needsUpdate = true; }

/* ---------- where the land lies ---------- */
const land = new Map(), GX = 96, GY0 = -34, CW = 2, gw = 96, gh = 76, hm = new Float32Array(gw * gh).fill(-99), edge = [], west = [], east = [];
{ const p = MADE.static.attributes.position.array, k = MADE.static.attributes.a1.array; for (let i = 0; i < p.length / 3; i++) if (k[i * 4 + 3] === 2) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = Math.max(0, Math.min(gw - 1, Math.floor((x + GX) / CW))), b = Math.max(0, Math.min(gh - 1, Math.floor((y - GY0) / CW))); hm[b * gw + a] = Math.max(hm[b * gw + a], z); if (y < GY0 + .3) edge.push([x, z]); if (x < -94.4) west.push([y, z]); if (x > 93.7) east.push([y, z]); } for (const e of [edge, west, east]) e.sort((a, b) => a[0] - b[0]);
  for (let n = 0; n < 4; n++) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (hm[j * gw + i] < -90) { let s = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < gw && y < gh && hm[y * gw + x] > -90) { s += hm[y * gw + x]; c++; } } if (c) hm[j * gw + i] = s / c; } }
const edgeZ = (x, edge_ = edge) => { const edge = edge_; let a = edge[0], b = edge[edge.length - 1]; if (x <= a[0]) return a[1]; if (x >= b[0]) return b[1]; for (let i = 1; i < edge.length; i++) if (edge[i][0] >= x) { a = edge[i - 1]; b = edge[i]; break; } return a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(1e-6, b[0] - a[0]); };
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const southZ = (x, y) => { const d = GY0 - y, k = smooth(0, 26, d), roll = 2.2 * Math.sin(x * .061 + 1.3) * Math.cos(y * .05) + 1.4 * Math.sin(x * .13 + y * .09), rim = 26 * smooth(50, 190, d) + 16 * smooth(60, 170, Math.abs(x)) * smooth(0, 60, d); return edgeZ(x) * (1 - k) + (1.2 + roll) * k + rim; };
const sideRise = x => 34 * smooth(94, 240, Math.abs(x));
function ground(x, y) { if (y < GY0) return southZ(x, y) + sideRise(x); if (Math.abs(x) > 95) return edgeZ(y, x < 0 ? west : east) + sideRise(x); const u = Math.max(0, Math.min(gw - 1.001, (x + GX) / CW - .5)), v = Math.max(0, Math.min(gh - 1.001, (y - GY0) / CW - .5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => hm[n * gw + m]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }

/* small helpers for making things that were never in Blender */
const matOf = n => J.mats.findIndex(m => m.name === n);
function raw(parts) {      // [positions, normals, index, material, kind, asset] -> one mesh in the village's own format
  let nv = 0, ni = 0; for (const q of parts) { nv += q[0].length / 3; ni += q[2].length; } const p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), a = new Uint8Array(nv * 4), id = new Uint16Array(nv * 2), ix = new Uint32Array(ni); let v = 0, f = 0;
  for (const [P, N, I, m, k, as] of parts) { p.set(P, v * 3); const c = P.length / 3; for (let i = 0; i < c; i++) { for (let j = 0; j < 3; j++) n[(v + i) * 4 + j] = Math.round(N[i * 3 + j] * 127); a.set([255, m, 120, k], (v + i) * 4); id[(v + i) * 2 + 1] = as; } for (let i = 0; i < I.length; i++) ix[f + i] = I[i] + v; v += c; f += I.length; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(n, 4, true)); g.setAttribute('a1', new T.BufferAttribute(a, 4)); g.setAttribute('aEx', new T.BufferAttribute(new Uint8Array(nv * 4), 4)); g.setAttribute('aId', new T.BufferAttribute(id, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
function copies(g0, ix, rows) { const g = new T.InstancedBufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(ix); const b = new T.InstancedInterleavedBuffer(new Float32Array(rows.flat()), 17); for (let i = 0; i < 4; i++) g.setAttribute('i' + i, new T.InterleavedBufferAttribute(b, 4, i * 4)); g.setAttribute('iRnd', new T.InterleavedBufferAttribute(b, 1, 16)); g.instanceCount = rows.length; return g; }

/* ---------- the south valley: the film never looked this way, so it was never built ---------- */
const far = [];
{ const P = [], N = [], I = [], axis = (a, b, lo, hi) => { const v = []; for (let x = lo; x > a; x -= Math.min(8, 1.6 + (lo - x) * .3)) v.unshift(x); for (let k = 0; k <= 64; k++) if (k) v.push(lo + (hi - lo) * k / 64); for (let x = hi + 1.6; x < b; x += Math.min(8, 1.6 + (x - hi) * .3)) v.push(x); return v; }, xs = axis(-260, 260, -94.4, 93.8), ys = axis(-230, 230, GY0 + .5, 113.4), nx = xs.length, h = (x, y) => y > GY0 && y < 114 && x > -95 && x < 94.3 ? (x < -94 ? edgeZ(y, west) : x > 93.5 ? edgeZ(y, east) : y < GY0 + 1 ? edgeZ(x) : ground(x, y)) - .05 : ground(x, y);
  ys.forEach((y, j) => xs.forEach((x, i) => { const e = .7, a = ground(x - e, y) - ground(x + e, y), b = ground(x, y - e) - ground(x, y + e), l = Math.hypot(a, b, 2 * e); P.push(x, y, h(x, y)); N.push(a / l, b / l, 2 * e / l); if (i && j && !(xs[i - 1] >= -94.5 && x <= 93.9 && ys[j - 1] >= GY0 + .4 && y <= 113.5)) { const q = j * nx + i; I.push(q, q - 1, q - nx - 1, q, q - nx - 1, q - nx); } }));
  far.push(addMesh(raw([[P, N, I, matOf('snow'), 1, 0]]), {}, false));
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, g0 = MADE.inst, pines = J.inst.filter(I => /^pine\d/.test(I.name)), rows = pines.map(() => []);
  for (let i = 0; i < 620; i++) { const x = -190 + 380 * r(), y = GY0 - 5 - 150 * r() ** 1.15, open = Math.abs(x + 4) < 17 - (GY0 - y) * .1; if (open && r() < .93) continue; const k = .85 + r() * .75, a = r() * 6.283, c = Math.cos(a) * k, d = Math.sin(a) * k; rows[Math.floor(r() * pines.length)].push([c, d, 0, 0, -d, c, 0, 0, 0, 0, k * (.95 + r() * .3), 0, x, y, ground(x, y) - .25, 1, r()]); }
  for (let i = 0; i < 380; i++) { const w = r() < .5 ? -1 : 1, x = w * (98 + 95 * r()), y = GY0 + 150 * r(), k = .9 + r() * .8, a = r() * 6.283, c = Math.cos(a) * k, d = Math.sin(a) * k; rows[Math.floor(r() * pines.length)].push([c, d, 0, 0, -d, c, 0, 0, 0, 0, k * 1.1, 0, x, y, ground(x, y) - .4, 1, r()]); }
  pines.forEach((I, i) => { if (rows[i].length) far.push(addMesh(copies(g0, new T.BufferAttribute(g0.index.array.slice(I.start, I.start + I.count), 1), rows[i]), { INST: 1 }, false)); }); for (const m of far) m.userData.far = true; }

/* ---------- the cat ---------- */
const cat = { x: 0, y: 0, z: 0, yaw: 0 };
{ const C = J.mats.length - 2, E = C + 1, parts = [], add = (g, m, k, M) => { g.applyMatrix4(M); parts.push([g.attributes.position.array, g.attributes.normal.array, g.index.array, m, k, CAT]); }, at = (x, y, z, a = 1, b = a, c = a, rx = 0, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)), new T.Vector3(a, b, c)), ball = () => new T.SphereGeometry(1, 12, 9);      // faces -y, sits on z = 0
  add(ball(), C, 0, at(0, .1, .26, .2, .25, .29)); add(ball(), C, 0, at(0, -.04, .4, .14, .14, .24)); add(ball(), C, 0, at(0, -.09, .69, .2, .17, .165));
  for (const s of [-1, 1]) { add(new T.ConeGeometry(.075, .17, 5), C, 0, at(s * .115, -.08, .86, 1, 1, 1, Math.PI / 2, 0)); add(ball(), E, 5, at(s * .075, -.242, .71, .034, .02, .042)); add(ball(), C, 0, at(s * .08, -.13, .06, .06, .1, .07)); }
  add(new T.TorusGeometry(.2, .045, 6, 14, 3.6), C, 0, at(.12, .24, .07, 1, 1, 1, 0, 0)); const g = copies(raw(parts), null, [[...new T.Matrix4().elements, .5]]); g.setIndex(raw(parts).index); cat.buf = g.attributes.i0.data; cat.mesh = addMesh(g, { INST: 1 }, true); }
function sitCat(dt) { const want = Math.atan2(cam.position.x - cat.x, -(cam.position.y - cat.y)), d = Math.atan2(Math.sin(want - cat.yaw), Math.cos(want - cat.yaw)); cat.yaw += d * Math.min(1, dt * 1.6); const k = 1.15, c = Math.cos(cat.yaw) * k, s = Math.sin(cat.yaw) * k; cat.buf.array.set([c, s, 0, 0, -s, c, 0, 0, 0, 0, k, 0, cat.x, cat.y, cat.z, 1]); cat.buf.needsUpdate = true; }

/* ---------- who is where: every villager, stall and shop as a box that moves with them ---------- */
const people = new Map();      // asset -> [{ root, at() }]
{ const by = {}, g = MADE.anim, p = g.attributes.position.array, id = g.attributes.aId.array; for (let i = 0; i < p.length / 3; i++) { const n = id[i * 2], a = id[i * 2 + 1]; if (!a) continue; const G = ((by[a] ||= {})[roots[n]] ||= {}), B = G[n] ||= [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let j = 0; j < 3; j++) { const v = p[i * 3 + j]; if (v < B[j]) B[j] = v; if (v > B[j + 3]) B[j + 3] = v; } }
  for (const a in by) people.set(A[a], Object.entries(by[a]).map(([r, G]) => ({ id: A[a], root: +r + 1, parts: Object.entries(G).map(([n, B]) => [+n, B]) })));
  const st = {}, sp = MADE.static.attributes.position.array, si = MADE.static.attributes.aId.array; for (let i = 0; i < sp.length / 3; i++) { const a = si[i * 2 + 1]; if (a) (st[a] ||= []).push(i); }
  const MOVES = new Set(['odilie', 'carolers', 'skier', 'snowball', 'robot', 'grill']);
  for (const a in st) { const n = A[a]; if (MOVES.has(n)) continue; const cells = new Map(); for (const i of st[a]) { const k = Math.floor(sp[i * 3] / 1.1) + ',' + Math.floor(sp[i * 3 + 1] / 1.1); (cells.get(k) || cells.set(k, []).get(k)).push(i); } const L = [];
    while (cells.size) { const k0 = cells.keys().next().value, Q = [k0], B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; let c = 0; const take = k => { for (const i of cells.get(k)) { c++; for (let j = 0; j < 3; j++) { const v = sp[i * 3 + j]; if (v < B[j]) B[j] = v; if (v > B[j + 3]) B[j + 3] = v; } } cells.delete(k); }; take(k0); while (Q.length) { const [x, y] = Q.pop().split(',').map(Number); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const k = (x + u) + ',' + (y + v); if (cells.has(k)) { take(k); Q.push(k); } } } if (c > st[a].length * .06) L.push({ id: n, root: 0, box: B, c }); }
    L.sort((x, y) => y.c - x.c); people.set(n, [...L, ...(people.get(n) || [])]); } }
const vv = new T.Vector3();
function where(o) {      // box of one villager right now: centre, width, height
  if (o.id === 'cat') return { x: cat.x, y: cat.y, z: cat.z + .5, w: .7, h: 1 }; let B = o.box; if (!B) { B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (const [n, b] of o.parts) for (let i = 0; i < 8; i++) { vv.set(b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]).applyMatrix4(nodes[n].w); const q = vv.toArray(); for (let j = 0; j < 3; j++) { if (q[j] < B[j]) B[j] = q[j]; if (q[j] > B[j + 3]) B[j + 3] = q[j]; } } }
  return { x: (B[0] + B[3]) / 2, y: (B[1] + B[4]) / 2, z: (B[2] + B[5]) / 2, w: Math.max(B[3] - B[0], B[4] - B[1]), h: B[5] - B[2] };
}
people.set('cat', [{ id: 'cat', root: 0 }]);
const find = (id, root) => { const L = people.get(id); return L ? (root != null && L.find(o => o.root === root)) || L[0] : null; };

/* ---------- the camera ---------- */
const HOME = { x: 0, y: 12.91, z: 1.5, d: 93, yaw: 0, pitch: Math.PI / 6, sx: 0, sy: 0 }, cam = new T.PerspectiveCamera(26, 16 / 9, .3, 600), mir = new T.PerspectiveCamera(), probe = new T.PerspectiveCamera(), goal = { ...HOME }, now = { ...HOME }, look = new T.Vector3(0, 1, 0); cam.up.set(0, 0, 1); probe.up.set(0, 0, 1); mir.matrixWorldAutoUpdate = false; let squeeze = 1;
const SOLID = new Float32Array(256 * 256).fill(-99), solid = (x, y, z) => { const i = Math.floor((x + 50) / 100 * 256), j = Math.floor((y + 35) / 100 * 256); return i > 0 && j > 0 && i < 256 && j < 256 && z < SOLID[j * 256 + i] + .4; };
const free = (g, k) => { const c = Math.cos(g.pitch) * g.d * k; return !solid(g.x + Math.sin(g.yaw) * c, g.y - Math.cos(g.yaw) * c, g.z + Math.sin(g.pitch) * g.d * k); };
const tuck = g => { if (g.d > 60) return 1; for (let k = 1; k > .3; k -= .01) if (free(g, k)) return k; return 1; };      // don't back into a house
const off = new T.Vector3(), rt = new T.Vector3(), aimAt = new T.Vector3();
function put(c, g, k, aspect) {
  const p = Math.cos(g.pitch), d = g.d * k, near = 1 - Math.min(1, Math.max(0, (g.d - 12) / 70)), hf = (44.5 + near * 14) * Math.PI / 180, tv = Math.tan(hf / 2) / Math.max(aspect, 1.2); c.aspect = aspect; c.fov = 2 * Math.atan(tv) * 180 / Math.PI;
  rt.set(Math.cos(g.yaw), Math.sin(g.yaw), 0); off.copy(rt).multiplyScalar(-g.sx * tv * aspect * d); off.x -= -Math.sin(g.yaw) * Math.sin(g.pitch) * g.sy * tv * d; off.y -= Math.cos(g.yaw) * Math.sin(g.pitch) * g.sy * tv * d; off.z -= p * g.sy * tv * d;
  aimAt.set(g.x, g.y, g.z).add(off); c.position.set(aimAt.x + Math.sin(g.yaw) * p * d, aimAt.y - Math.cos(g.yaw) * p * d, aimAt.z + Math.sin(g.pitch) * d); if (g.d < 80) c.position.z = Math.max(c.position.z, ground(c.position.x, c.position.y) + 1.1); c.lookAt(aimAt); c.updateProjectionMatrix(); c.updateMatrixWorld();
}
/* The camera hangs on soft springs (it can never start or stop with a jolt). Journeys are planned:
   the zoom is even to the eye, the subject stays framed all the way in, and long hops arc over the roofs. */
const TURN = Math.PI * 2, tgt = { ...goal }, vel = {}; for (const n in now) vel[n] = 0; let path = null, grip = 6, squeezeV = 0;
const ease = u => u * u * (3 - 2 * u), S2 = [0, 0];
function spring(x, to, v, w, dt) { const o = x - to, q = (v + w * o) * dt, e = Math.exp(-w * dt); S2[0] = to + (o + q) * e; S2[1] = (v - w * q) * e; }
function along(p, u, out) {
  const e = ease(u), { a, k } = p, f = Math.abs(k) < .02 ? e : Math.expm1(k * e) / Math.expm1(k), bump = 16 * e * e * (1 - e) * (1 - e);
  for (const n of ['x', 'y', 'z']) out[n] = a[n] + (goal[n] - a[n]) * f; for (const n of ['yaw', 'sx', 'sy']) out[n] = a[n] + (goal[n] - a[n]) * e;
  out.d = Math.min(100, a.d * Math.exp(k * e + p.hop * bump)); out.pitch = Math.min(1.3, a.pitch + (goal.pitch - a.pitch) * e + p.rise * bump); return out;
}
function limits() { goal.pitch = Math.max(.03, Math.min(1.35, goal.pitch)); goal.d = Math.max(2.4, Math.min(100, goal.d)); goal.x = Math.max(-40, Math.min(42, goal.x)); goal.y = Math.max(-32, Math.min(50, goal.y)); }
function fly(slow = 1) {      // travel to wherever goal is; returns the seconds it will take
  limits(); const w = Math.round((tgt.yaw - goal.yaw) / TURN) * TURN; now.yaw -= w; tgt.yaw -= w; const a = { ...tgt }, L = Math.hypot(goal.x - a.x, goal.y - a.y), k = Math.log(goal.d / a.d), hop = Math.min(1.5, Math.log(Math.max(1, L * .85 / Math.max(a.d, goal.d))));
  let best = null, least = 1e9; for (const rise of [hop * .16, .2, .4, .6]) { if (best && rise < best.rise) continue; const p = { a, k, hop: hop + rise * .4, rise, u: 0, s0: squeeze, s1: tuck(goal) }, g = {}; let hits = 0; for (let i = 1; i < 24; i++) { along(p, i / 24, g); if (g.d < 60 && !free(g, p.s0 + (p.s1 - p.s0) * ease(i / 24))) hits++; } if (hits < least) { least = hits; best = p; } if (!hits) break; }
  best.dur = Math.min(3, 1.2 + .28 * Math.abs(k) + .45 * hop + .22 * Math.abs(goal.yaw - a.yaw)) * slow; path = best; return best.dur;
}
function hold(w = 7) { if (path) { Object.assign(goal, tgt, { sx: goal.sx, sy: goal.sy }); path = null; } grip = w; }      // the visitor takes the camera, wherever it is
function aim(dt, snap) {
  limits(); dt = Math.min(dt, .05); let want, w = grip;
  if (snap) { path = null; Object.assign(tgt, goal); Object.assign(now, goal); for (const n in vel) vel[n] = 0; squeeze = tuck(now); squeezeV = 0; }
  else {
    if (path) { path.u = Math.min(1, path.u + dt / path.dur); along(path, path.u, tgt); want = path.s0 + (path.s1 - path.s0) * ease(path.u); w = 9; if (path.u >= 1) { path = null; grip = 6; } } else { Object.assign(tgt, goal); want = tuck(tgt); }
    for (const n in now) { const log = n === 'd'; spring(log ? Math.log(now.d) : now[n], log ? Math.log(tgt.d) : tgt[n], vel[n], w, dt); now[n] = log ? Math.exp(S2[0]) : S2[0]; vel[n] = S2[1]; }
    spring(squeeze, want, squeezeV, path ? 9 : 4.5, dt); squeeze = S2[0]; squeezeV = S2[1];
  }
  put(cam, now, squeeze, innerWidth / innerHeight); cam.getWorldDirection(look); const show = !(cam.position.z > 30 && look.y > .855); for (const m of far) m.visible = m.userData.show = show; sitCat(dt);
}

/* ---------- drawing a frame ---------- */
let quality = 1; const use = k => { for (const m of meshes) m.material = m.userData.M[k]; }; let W = 0, Hh = 0, first = true, sized = '', sizedAt = 0, tick = 0;
function size() { const cap = +Q.get('h') || [1300, 1050, 720][LITE], r = Math.min(devicePixelRatio || 1, 2, cap / innerHeight) * quality, w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (w === W && h === Hh) return; if (LITE && W) { const k = w + 'x' + h, t = performance.now(); if (k !== sized) { sized = k; sizedAt = t; } if (t - sizedAt < 300) return; } W = w; Hh = h; R.setPixelRatio(1); R.setSize(w, h, false); for (const t of [gbuf, inked, painted]) t.setSize(w, h); refl.setSize(w >> 1, h >> 1); blooms.forEach((b, i) => b.forEach(t => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))); U.uRes.value.set(w, h); X.px.value.set(1 / w, 1 / h).multiplyScalar(Math.max(1, h / 1080)); }
function shadows(rt, moving) { for (const m of meshes) m.visible = m.userData.moving === moving && !m.userData.far; use('depth'); R.setRenderTarget(rt); R.clear(); R.render(scene, sunCam); for (const m of meshes) m.visible = m.userData.show !== false; }
const flip = new T.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -.44, 0, 0, 0, 1);
function draw(sec) {
  size(); const t = (sec / 10) % 1; pose(t); U.uT.value = t; U.uSec.value = sec; U.uEye.value.copy(cam.position); U.uAim.value.set(cam.position.x + look.x * now.d, cam.position.y + look.y * now.d, cam.position.z + look.z * now.d + 4); U.uBox.value = Math.max(24, Math.min(70, now.d * .9)); FLAKES.setDrawRange(0, Math.round(900 + 4300 * Math.min(1, Math.max(0, (now.d - 12) / 78)))); X.uRay.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); X.uFog.value = 88 * Math.max(.3, Math.min(1, now.d / 93 + .12));
  if (first) { shadows(shStatic, false); first = false; } shadows(shAnim, true); use('main');
  tick++; if (cam.position.z > 0 && (!LITE || tick < 3 || tick % (LITE * 2) === 0)) { const eye = U.uEye.value.clone(); if (LITE) for (const m of meshes) if (m.userData.far) m.visible = false; mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mir.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip); U.uEye.value.z = -.44 - eye.z; U.uClip.value = -.2; U.uRefl.value = null; const hv = U.uHover.value; U.uHover.value = -1; R.setRenderTarget(refl); R.setClearColor(0x0a1440, 1); R.clear(); R.render(scene, mir); U.uEye.value.copy(eye); U.uClip.value = -99; U.uRefl.value = refl.textures[0]; U.uHover.value = hv; if (LITE) for (const m of meshes) m.visible = m.userData.show !== false; }
  R.setRenderTarget(gbuf); R.clear(); run(sky, gbuf); R.render(scene, cam); R.render(sceneFx, cam); run(ink, inked); run(brush, painted);
  let src = painted.texture; blooms.forEach((b, i) => { const w = b[0].width, h = b[0].height; bu.ti.value = src; bu.th.value = i ? 0 : .97; bu.d.value.set(1 / w, 0); run(blur, b[0]); bu.ti.value = b[0].texture; bu.th.value = 0; bu.d.value.set(0, 1 / h); run(blur, b[1]); src = b[1].texture; }); run(last, null);
}

/* ---------- what is under the pointer ---------- */
const SMALL = new Set(['robin', 'pim', 'spinner', 'accordion', 'redgondola', 'tummy', 'cook', 'dog', 'wobbly', 'snowman', 'star', 'key', 'grill', 'gifts', 'basket', 'treeman', 'skier', 'pair', 'skater', 'horse', 'sled', 'carolers', 'snowball', 'odilie', 'cat']);
const PN = 11, pbuf = new Float32Array(PN * PN * 4), clean = n => n === 'clockglass' ? 'clockshop' : n; pickRT.setSize(PN, PN); let busy = null;
function unpack(b, i) { const v = Math.round(b[i + 3]); if (v <= 0) return null; const id = (v - 1) % 256; return { id: id === POND ? '' : clean(A[id] || ''), pond: id === POND, root: Math.floor((v - 1) / 256), p: [b[i], b[i + 1], b[i + 2]] }; }
const moonAt = (dir, m) => Math.acos(Math.min(1, dir.dot(m)));
async function pick(x, y) {      // -> { id, root, p, pond, sky }
  while (busy) await busy; let done; busy = new Promise(r => done = r);
  const hv = U.uHover.value; cam.setViewOffset(innerWidth, innerHeight, x - PN / 2, y - PN / 2, PN, PN); cam.updateProjectionMatrix(); use('pick'); R.setRenderTarget(pickRT); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); cam.clearViewOffset(); cam.updateProjectionMatrix(); use('main'); R.setRenderTarget(null); U.uHover.value = hv;
  const dir = new T.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(), eye = cam.position.clone();
  try { await R.readRenderTargetPixelsAsync(pickRT, 0, 0, PN, PN, pbuf); } finally { busy = null; done(); }
  const mid = unpack(pbuf, (PN * PN >> 1) * 4), hit = mid || { id: '', root: 0, sky: true, p: eye.addScaledVector(dir, 45).toArray() }; if (hit.sky && moonAt(dir, U.uMoon.value) < .026) hit.id = 'moon'; if (hit.pond) { dir.z = -dir.z; if (moonAt(dir, U.uMoon.value) < .02) hit.id = 'moon'; }
  if (SMALL.has(hit.id) || hit.id === 'moon') return hit; let best = null, bd = 9, any = null, ad = 3.2;
  for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const d = Math.hypot(i - 5, j - 5); if (d > 5.2) continue; const q = unpack(pbuf, (j * PN + i) * 4); if (!q || !q.id) continue; if (SMALL.has(q.id) && d < bd && !(q.id === 'tummy' && hit.id === 'robot')) { best = q; bd = d; } if (d < ad) { any = q; ad = d; } }
  return best && bd < (hit.id ? 3 : 5.3) ? best : hit.id ? hit : any || hit;
}

/* Finding the best seat: try a ring of little cameras, keep the one that really sees the thing. */
const SHOPS = new Set(['clockshop', 'bakery', 'post', 'florist', 'cafe', 'sweets', 'books', 'toys']), FACES = new Set(['pim', 'accordion', 'odilie', 'cook', 'wobbly', 'skater', 'skier', 'gifts', 'treeman', 'basket', 'horse', 'dog', 'pair', 'carolers']), VW = 48, VH = 30, YAWS = LITE ? [0, -.4, .4, -1, 1] : [0, -.32, .32, -.65, .65, -1, 1, -1.45, 1.45], PITCH = [.17, .4, .72], viewRT = new T.WebGLRenderTarget(VW * PITCH.length, VH * YAWS.length, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), LOWER = new Set(['robot', 'star', 'church', 'maypole', 'tree', 'pretzel', 'redgondola', 'gondola']);
async function seat(id, root, sx = 0, sy = 0, near = 1) {
  const o = find(id, root); if (!o) return null; const b = where(o), shop = SHOPS.has(id), size = shop ? b.h * .62 : Math.max(b.w * .8, b.h) * (id === 'tummy' ? 1.9 : 1); if (shop) b.z -= b.h * .14; const d = Math.max(id === 'cat' || id === 'robin' ? 3.6 : 5, Math.min(34, size * 2.15 + 1.2)) * near, base = { x: b.x, y: b.y, z: b.z, d, sx, sy }, L = [], M = o.root && FACES.has(id) ? nodes[o.root - 1].w.elements : null, front = shop ? Math.atan2(-b.x, b.y - 2) : M ? Math.atan2(-M[4], M[5]) : 0; while (busy) await busy; let done; busy = new Promise(r => done = r);
  viewRT.scissorTest = true;
  const looks = PITCH.flatMap((p, i) => YAWS.map((yaw, j) => [i, j, yaw])), some = LITE ? 2 : YAWS.length;
  for (let n = 0; n < looks.length; n += some) {      // a few looks per frame, so the snow never stutters
    if (n) await new Promise(r => requestAnimationFrame(r));
    const hv = U.uHover.value; U.uHover.value = -9; use('pick'); if (LITE) for (const m of meshes) if (m.userData.far) m.visible = false; if (!n) { viewRT.viewport.set(0, 0, viewRT.width, viewRT.height); viewRT.scissor.copy(viewRT.viewport); R.setRenderTarget(viewRT); R.setClearColor(0, 0); R.clear(); }
    for (const [i, j, yaw] of looks.slice(n, n + some)) { const g = { ...base, yaw: front + yaw, pitch: PITCH[i] }, k = tuck(g); put(probe, g, k, innerWidth / innerHeight); viewRT.viewport.set(i * VW, j * VH, VW, VH); viewRT.scissor.copy(viewRT.viewport); R.setRenderTarget(viewRT); R.render(scene, probe); L.push([g, i, j, k * k * (k < .72 ? .15 : 1)]); }
    use('main'); if (LITE) for (const m of meshes) m.visible = m.userData.show !== false; R.setRenderTarget(null); U.uHover.value = hv;
  }
  const buf = new Float32Array(viewRT.width * viewRT.height * 4); try { await R.readRenderTargetPixelsAsync(viewRT, 0, 0, viewRT.width, viewRT.height, buf); } finally { busy = null; done(); }
  let best = null, bs = -1; const want = new Set([id, ...(id === 'robot' ? ['tummy', 'robin'] : [])]);
  for (const [g, i, j, room] of L) { let n = 0; for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const q = unpack(buf, ((j * VH + y) * viewRT.width + i * VW + x) * 4); if (q && want.has(q.id) && (id === 'robot' || q.root === o.root)) n++; } const s = Math.min(n, 620) * room * (1 - (M ? .42 : .22) * Math.abs(g.yaw - front)) * (M && g.pitch > .5 ? .7 : 1) * (g.pitch === .17 ? (LOWER.has(id) || shop ? 1.25 : 1) : g.pitch === .4 ? 1.08 : .85); if (s > bs) { bs = s; best = { ...g, seen: n }; } }
  return best;
}
/* A plan of the rooftops, so the camera never ends up indoors. */
async function roofs() { const c = new T.OrthographicCamera(-50, 50, 50, -50, 1, 200), t = new T.WebGLRenderTarget(256, 256, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); c.position.set(0, 15, 100); c.up.set(0, 1, 0); c.lookAt(0, 15, 0); c.updateMatrixWorld(); for (const m of meshes) m.visible = m === meshes[0]; use('pick'); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(scene, c); use('main'); for (const m of meshes) m.visible = m.userData.show !== false; R.setRenderTarget(null);
  const b = new Float32Array(256 * 256 * 4); await R.readRenderTargetPixelsAsync(t, 0, 0, 256, 256, b); t.dispose(); const up = new Float32Array(65536).fill(-99); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = j * 256 + i, z = b[k * 4 + 2]; if (b[k * 4 + 3] > 0 && z - ground((i + .5) / 2.56 - 50, (j + .5) / 2.56 - 35) > 2.4) up[k] = z; }
  for (let j = 2; j < 254; j++) for (let i = 2; i < 254; i++) { const k = j * 256 + i; let ok = up[k] > -90; for (const e of [1, -1, 2, -2, 256, -256, 512, -512]) ok &&= up[k + e] > -90; if (ok) for (const e of [0, 1, -1, 256, -256]) SOLID[k + e] = Math.max(SOLID[k + e], up[k + e]); } }

/* ---------- what the game may use ---------- */
let splatN = 0; const splats = []; const pv = new T.Vector3();
const Stage = window.Stage = {
  cam, goal, now, HOME, look, cat, pick, seat, find, where, people, U, ground, J, dawn: 0,
  all: id => people.get(id) || [], isMany: id => (people.get(id) || []).length > 1,
  screen(x, y, z) { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight, pv.z < 1 && pv.z > -1, cam.projectionMatrix.elements[5] * innerHeight / 2 / Math.max(.1, cam.position.distanceTo(vv.set(x, y, z)))]; },      // x, y, in front?, pixels per metre
  hover(id, root, pop = 1, pulse = 1) { U.uHover.value = id ? A.indexOf(id) : -1; U.uAlso.value = id === 'clockshop' ? PANE : id === 'robot' ? BELLY : -9; U.uRoot.value = root ?? -1; U.uPulse.value = pulse; if (id && pop > 1.0001) { const o = find(id, root); if (o) { const b = where(o); U.uPop.value.set(b.x, b.y, b.z - b.h / 2, pop); return; } } U.uPop.value.w = 1; },
  splat(p) { const v = U.uSplat.value[splatN++ % 8]; v.set(...p, 1); splats.push(v); },
  frame(dt, sec) { for (const v of splats) v.w = Math.max(0, v.w - dt / 14); while (splats.length && splats[0].w <= 0) splats.shift(); U.uDawn.value += (Stage.dawn - U.uDawn.value) * (1 - Math.exp(-dt * .55)); aim(dt); draw(sec); },
  snap() { aim(0, true); }, fly, hold, get flying() { return !!path; }, grab(x, y, s, c) { c.getContext('2d').drawImage(canvas, (x - s / 2) * W / innerWidth, (y - s / 2) * W / innerWidth, s * W / innerWidth, s * W / innerWidth, 0, 0, c.width, c.height); }, put, quality(q) { quality = q; }, get size() { return [W, Hh]; }, LITE,
};
if (LITE) for (const q of [scene, sceneFx]) q.traverse(o => { if (o.geometry) o.geometry.boundingSphere ||= new T.Sphere(new T.Vector3(), 999); });      // so nothing asks for the lists we let go
pose(0); aim(0, true); draw(0); await roofs(); if (LITE) { MADE.inst.index.array = null; BIN = null; }
export default Stage;
