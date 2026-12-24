/* The camera: soft springs, planned journeys, and never through a wall. */
import * as T from '../three.module.js';
import { SKY } from './village.js';
import { RIDE } from './motion.js';
import { ground } from './land.js';

export const HOME = { x: 0, y: 12.91, z: 1.5, d: 93, yaw: 0, pitch: Math.PI / 6, sx: 0, sy: 0 }, cam = new T.PerspectiveCamera(26, 16 / 9, .3, 600), mir = new T.PerspectiveCamera(), probe = new T.PerspectiveCamera(), goal = { ...HOME }, now = { ...HOME }, look = new T.Vector3(0, 1, 0); cam.up.set(0, 0, 1); probe.up.set(0, 0, 1); mir.matrixWorldAutoUpdate = false; let squeeze = 1;
export const TALL = new Float32Array(256 * 256).fill(-99), tall = (x, y, z) => { const i = Math.floor((x + 50) * 2.56), j = Math.floor((y + 35) * 2.56); return i > 0 && j > 0 && i < 256 && j < 256 && z < TALL[j * 256 + i] + .8; };      // everything over head height: stalls, trees and lamps too
export const SOLID = new Float32Array(256 * 256).fill(-99), solid = (x, y, z) => { const i = Math.floor((x + 50) / 100 * 256), j = Math.floor((y + 35) / 100 * 256); return i > 0 && j > 0 && i < 256 && j < 256 && z < SOLID[j * 256 + i] + .4; };
const free = (g, k) => { const c = Math.cos(g.pitch) * g.d * k; return !solid(g.x + Math.sin(g.yaw) * c, g.y - Math.cos(g.yaw) * c, g.z + Math.sin(g.pitch) * g.d * k); };
export const tuck = g => { if (g.d > 60) return 1; for (let k = 1; k > .3; k -= .01) if (free(g, k)) return k; return 1; };      // don't back into a house
const off = new T.Vector3(), rt = new T.Vector3(), aimAt = new T.Vector3();
export function put(c, g, k, aspect) {
  const p = Math.cos(g.pitch), d = g.d * k, near = 1 - Math.min(1, Math.max(0, (g.d - 12) / 70)), hf = (44.5 + near * 14) * Math.PI / 180, tv = Math.tan(hf / 2) / Math.max(aspect, 1.2); c.aspect = aspect; c.fov = 2 * Math.atan(tv) * 180 / Math.PI;
  rt.set(Math.cos(g.yaw), Math.sin(g.yaw), 0); off.copy(rt).multiplyScalar(-g.sx * tv * aspect * d); off.x -= -Math.sin(g.yaw) * Math.sin(g.pitch) * g.sy * tv * d; off.y -= Math.cos(g.yaw) * Math.sin(g.pitch) * g.sy * tv * d; off.z -= p * g.sy * tv * d;
  aimAt.set(g.x, g.y, g.z).add(off); c.position.set(aimAt.x + Math.sin(g.yaw) * p * d, aimAt.y - Math.cos(g.yaw) * p * d, aimAt.z + Math.sin(g.pitch) * d); if (g.d < 80) c.position.z = Math.max(c.position.z, ground(c.position.x, c.position.y) + 1.1); c.lookAt(aimAt); if (c === cam) c.near = Math.max(.3, Math.min(3, d * .03)); c.updateProjectionMatrix();      // from far off nothing is close to the lens: starting further out tells window from frame, which would flicker otherwise
  c.updateMatrixWorld();
}
/* The camera hangs on soft springs (it can never start or stop with a jolt). Journeys are planned:
   the zoom is even to the eye, the subject stays framed all the way in, and long hops arc over the roofs. */
const TURN = Math.PI * 2, tgt = { ...goal }, vel = {}; for (const n in now) vel[n] = 0; export let path = null, grip = 6, squeezeV = 0;
const ease = u => u * u * (3 - 2 * u), S2 = [0, 0];
function spring(x, to, v, w, dt) { const o = x - to, q = (v + w * o) * dt, e = Math.exp(-w * dt); S2[0] = to + (o + q) * e; S2[1] = (v - w * q) * e; }
const eyeOf = g => { const c = Math.cos(g.pitch) * g.d; return [g.x + Math.sin(g.yaw) * c, g.y - Math.cos(g.yaw) * c, g.z + Math.sin(g.pitch) * g.d]; };
export const inTree = (x, y, z) => z < 13.2 && Math.hypot(x - .04, y - 6.5) < 6.1 - .43 * z;      // the big tree is a cone the camera must go around
function along(p, u, out) {
  if (p.glide) {      // a straight glide: the lens itself goes from here to there, and the head turns on the way
    const e = ease(u), k = Math.log(Math.max(4, goal.d) / Math.max(4, p.a.d)), f = Math.abs(k) < .02 ? e : Math.expm1(k * e) / Math.expm1(k), A = eyeOf(p.a), B = eyeOf(goal), E = A.map((v, i) => v + (B[i] - v) * f); E[2] += p.rise * 16 * e * e * (1 - e) * (1 - e);
    for (const n of ['x', 'y', 'z']) out[n] = p.a[n] + (goal[n] - p.a[n]) * f; for (const n of ['sx', 'sy']) out[n] = p.a[n] + (goal[n] - p.a[n]) * e;
    const x = E[0] - out.x, y = E[1] - out.y, z = E[2] - out.z, h = Math.hypot(x, y), w = Math.atan2(x, -y), y0 = p.yaw ?? p.a.yaw; out.yaw = p.yaw = y0 + Math.atan2(Math.sin(w - y0), Math.cos(w - y0)); out.pitch = Math.min(1.3, Math.atan2(z, h)); out.d = Math.min(100, Math.hypot(h, z)); return out;
  }
  const e = ease(u), { a, k } = p, f = Math.abs(k) < .02 ? e : Math.expm1(k * e) / Math.expm1(k), bump = 16 * e * e * (1 - e) * (1 - e);
  for (const n of ['x', 'y', 'z']) out[n] = a[n] + (goal[n] - a[n]) * f; for (const n of ['yaw', 'sx', 'sy']) out[n] = a[n] + (goal[n] - a[n]) * e;
  out.d = Math.min(100, a.d * Math.exp(k * e + p.hop * bump)); out.pitch = Math.min(1.3, a.pitch + (goal.pitch - a.pitch) * e + p.rise * bump); return out;
}
function limits() { goal.pitch = Math.max(.03, Math.min(1.35, goal.pitch)); goal.d = Math.max(2.4, Math.min(100, goal.d)); goal.x = Math.max(-40, Math.min(42, goal.x)); goal.y = Math.max(-32, Math.min(50, goal.y)); }
export function fly(slow = 1, glide = false) {      // travel to wherever goal is; returns the seconds it will take
  limits(); const w = Math.round((tgt.yaw - goal.yaw) / TURN) * TURN; now.yaw -= w; tgt.yaw -= w; const a = { ...tgt }, L = Math.hypot(goal.x - a.x, goal.y - a.y), k = Math.log(goal.d / a.d), hop = Math.min(1.5, Math.log(Math.max(1, L * .85 / Math.max(a.d, goal.d))));
  let best = null, least = 1e9; for (const rise of glide ? [0, 2, 4, 7, 11] : [hop * .16, .2, .4, .6, .85]) { if (best && rise < best.rise) continue; const p = { a, k, glide, hop: hop + rise * .4, rise, u: 0, s0: squeeze, s1: tuck(goal) }, g = {}; let hits = 0; for (let i = 1; i < 24; i++) { along(p, i / 24, g); const q = p.s0 + (p.s1 - p.s0) * ease(i / 24); if (g.d < 60 && !free(g, q)) hits++; if (inTree(...eyeOf({ ...g, d: g.d * q }))) hits += 2; } p.yaw = undefined; if (hits < least) { least = hits; best = p; } if (!hits) break; }
  best.dur = glide ? Math.min(3.6, 1.7 + Math.hypot(...eyeOf(goal).map((v, i) => v - eyeOf(a)[i])) * .035) * slow : Math.min(3, 1.2 + .28 * Math.abs(k) + .45 * hop + .22 * Math.abs(goal.yaw - a.yaw)) * slow; path = best; return best.dur;
}
export function hold(w = 7) { if (path) { Object.assign(goal, tgt, { sx: goal.sx, sy: goal.sy }); path = null; } grip = w; }      // the visitor takes the camera, wherever it is
/* Following something that moves: rise over the rooftops in time, for where it is now and where it will be in a moment. */
export const chase = { low: 0, on: false, x: 0, y: 0, lift: 0 };
function clearOver(g) {
  const c = Math.cos(g.yaw), s = Math.sin(g.yaw); let p = Math.max(g.pitch, chase.low);      // a moving thing is watched from a little above
  for (; p < 1.3; p += .06) { const C = Math.cos(p) * g.d, H = Math.sin(p) * g.d; let ok = true; for (let a = 0; ok && a < 4; a++) { const x = g.x + chase.x * a * .45, y = g.y + chase.y * a * .45; for (let u = .3; ok && u < 1.04; u += .09) for (const e of [-1.1, 0, 1.1]) if (solid(x + s * C * u + c * e, y - C * u * c + s * e, g.z + H * u - .9)) { ok = false; break; } for (let u = .55; ok && u < 1.05; u += .08) for (const e of [-.9, 0, .9]) if (tall(x + s * C * u + c * e, y - C * u * c + s * e, g.z + H * u)) { ok = false; break; } } if (ok) return p; }
  return p;
}
export function aim(dt, snap) {
  limits(); dt = Math.min(dt, .05); let want, w = grip; chase.lift += ((chase.on ? clearOver(goal) - goal.pitch : 0) - chase.lift) * (1 - Math.exp(-dt * 3.2)); const lift = chase.lift;
  if (snap) { path = null; Object.assign(tgt, goal); Object.assign(now, goal); for (const n in vel) vel[n] = 0; squeeze = tuck(now); squeezeV = 0; }
  else {
    if (path) { path.u = Math.min(1, path.u + dt / path.dur); along(path, path.u, tgt); tgt.pitch += lift * ease(path.u); want = path.s0 + (path.s1 - path.s0) * ease(path.u); w = 9; if (path.u >= 1) { path = null; grip = 6; } } else { Object.assign(tgt, goal); tgt.pitch += lift; want = tuck(tgt); }
    for (const n in now) { const log = n === 'd'; spring(log ? Math.log(now.d) : now[n], log ? Math.log(tgt.d) : tgt[n], vel[n], w, dt); now[n] = log ? Math.exp(S2[0]) : S2[0]; vel[n] = S2[1]; }
    spring(squeeze, want, squeezeV, path ? 9 : 4.5, dt); squeeze = S2[0]; squeezeV = S2[1];
  }
  put(cam, now, squeeze, innerWidth / innerHeight); if (SKY.on) { const q = SKY.still ? 0 : .22; cam.position.copy(SKY.eye).addScaledVector(SKY.r, Math.sin(SKY.t * .5) * q).addScaledVector(SKY.u, Math.cos(SKY.t * .37) * q); cam.fov = 2 * Math.atan(SKY.tan) * 180 / Math.PI; cam.lookAt(SKY.spot(0, 0, 60)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } if (RIDE.on) RIDE.look(cam); cam.getWorldDirection(look);
}
