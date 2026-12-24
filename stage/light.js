/* The stored lamplight, the paint noise, the moon's shadows, and U: every number the shaders share. */
import * as T from '../three.module.js';
import { LITE, canvas } from './settings.js';
import { A_, J, sec } from './village.js';

export const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace;

/* ---------- textures ---------- */
const [nx, ny, nz] = J.vol.dim, vol = (n, list, type) => { list.fill(n === 'dir' ? 0 : 15360); for (let j = 0; J.sec[n + j]; j++) { const v = sec(n + j), k = J.sec[n + j][4]; for (let i = 0; i < v.length; i++) list[i * 4 + j] = n === 'dir' ? Math.min(255, v[i] << k) : v[i] << k; } const t = new T.Data3DTexture(list, nx, ny, nz); t.type = type; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; if (LITE) t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
const lightTex = vol('light', new Uint16Array(nx * ny * nz * 4), T.HalfFloatType), dirTex = vol('dir', new Uint8Array(nx * ny * nz * 4), T.UnsignedByteType);
function noiseTex() {      // tileable cloud noise, three flavours: big blotches, mid blotches, strokes
  const N = 64, out = new Uint8Array(N ** 3 * 4), P = new Uint8Array(512); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const G = Array.from({ length: 256 }, () => { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z]; }), f = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
  const n3 = (x, y, z, m) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = x - X, b = y - Y, c = z - Z, u = f(a), v = f(b), w = f(c), g = (i, j, k) => { const q = G[P[P[P[(X + i) % m] + (Y + j) % m] + (Z + k) % m]]; return q[0] * (a - i) + q[1] * (b - j) + q[2] * (c - k); }; return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  for (let k = 0, i = 0; k < N; k++) for (let j = 0; j < N; j++) for (let l = 0; l < N; l++, i += 4) { const x = l / N * 8, y = j / N * 8, z = k / N * 8, a = n3(x, y, z, 8), b = n3(x * 2, y * 2, z * 2, 16), c = n3(x * 4, y * 4, z * 4, 32), e = v => Math.max(0, Math.min(255, 127.5 + v * 127.5 * 1.15)); out[i] = e(a + b * .5 + c * .25); out[i + 1] = e(n3(x + 3, y + 5, z + 1, 8) + n3(x * 2 + 3, y * 2, z * 2, 16) * .5 + n3(x * 4, y * 4 + 7, z * 4, 32) * .25); out[i + 2] = e(n3(x + 6, y + 2, z + 4, 8) + n3(x * 2, y * 2 + 5, z * 2, 16) * .5); out[i + 3] = e(b); }
  const t = new T.Data3DTexture(out, N, N, N); t.format = T.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

export const nodeData = new Float32Array(J.nodes.length * 16), nodeTex = new T.DataTexture(nodeData, 4, J.nodes.length, T.RGBAFormat, T.FloatType);
export const S0 = LITE ? 2048 : 4096, S1 = LITE ? 1024 : 3072, shadowRT = n => { const d = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; return new T.WebGLRenderTarget(n, n, { depthTexture: d, format: T.RedFormat }); }, shStatic = shadowRT(S0), shAnim = shadowRT(S1);

/* ---------- light ---------- */
export const sun = new T.Vector3(...J.sun).normalize(), sunCam = new T.OrthographicCamera(-58, 58, 52, -40, 1, 230); sunCam.up.set(0, 0, 1); sunCam.position.copy(sun).multiplyScalar(110).add(new T.Vector3(3, 12, 0)); sunCam.lookAt(3, 12, 0); sunCam.updateMatrixWorld(); sunCam.updateProjectionMatrix();
export const U = {
  uM0: { value: J.mats.map(m => new T.Vector4(...m.col, m.blotch)) }, uM1: { value: J.mats.map(m => new T.Vector4(m.dust, m.scale, m.emit ? -m.rough : m.rough, m.metal)) },
  uNodes: { value: nodeTex }, uNoise: { value: noiseTex() }, uRich: { value: 0 }, uTexN: { value: null }, uTexC: { value: null }, uTexA: { value: null }, uLight: { value: lightTex }, uDir: { value: dirTex }, uLo: { value: new T.Vector3(...J.vol.lo) }, uSpan: { value: new T.Vector3(nx, ny, nz).multiplyScalar(J.vol.cell) },
  uSh0: { value: shStatic.depthTexture }, uSh1: { value: shAnim.depthTexture }, uSunM: { value: new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse) }, uSun: { value: sun }, uMoon: { value: new T.Vector3(...J.moon) },
  uT: { value: 0 }, uSec: { value: 0 }, uEye: { value: new T.Vector3() }, uHover: { value: -1 }, uRoot: { value: -1 }, uAlso: { value: -9 }, uPulse: { value: 1 }, uPop: { value: new T.Vector4(0, 0, 0, 1) }, uPeer: { value: 0 }, uMoonL: { value: new T.Vector3(0, 0, 1) }, uDawn: { value: 0 }, uTree: { value: new T.Vector3(-9, 0, 0) }, uGlass: { value: A_('clockglass') }, uSplat: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, -99, 0)) }, uClip: { value: -99 }, uRefl: { value: null }, uRes: { value: new T.Vector2() }, uTune: { value: new T.Vector4(.55, .55, .8, 1) }, uGain: { value: new T.Vector4(.78, .46, .58, 1.63) }      // moon, lamps, night air, bounce: fitted to the film,
};
