/* The cat, who watches you, and the robin, who flies ahead. */
import * as T from '../three.module.js';
import { CAT, J, matOf } from './village.js';
import { nodeData } from './light.js';
import { addMesh, copies, raw } from './meshes.js';
import { eul, nodes, roots } from './motion.js';
import { cam } from './camera.js';

export const cat = { x: 0, y: 0, z: 0, yaw: 0 };
{ const C = matOf('cat'), E = matOf('cateye'), parts = [], add = (g, m, k, M) => { g.applyMatrix4(M); parts.push([g.attributes.position.array, g.attributes.normal.array, g.index.array, m, k, CAT]); }, at = (x, y, z, a = 1, b = a, c = a, rx = 0, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)), new T.Vector3(a, b, c)), ball = () => new T.SphereGeometry(1, 12, 9);      // faces -y, sits on z = 0
  add(ball(), C, 0, at(0, .1, .26, .2, .25, .29)); add(ball(), C, 0, at(0, -.04, .4, .14, .14, .24)); add(ball(), C, 0, at(0, -.09, .69, .2, .17, .165));
  for (const s of [-1, 1]) { add(new T.ConeGeometry(.075, .17, 5), C, 0, at(s * .115, -.08, .86, 1, 1, 1, Math.PI / 2, 0)); add(ball(), E, 5, at(s * .075, -.242, .71, .034, .02, .042)); add(ball(), C, 0, at(s * .08, -.13, .06, .06, .1, .07)); }
  add(new T.TorusGeometry(.2, .045, 6, 14, 3.6), C, 0, at(.12, .24, .07, 1, 1, 1, 0, 0)); const g = copies(raw(parts), null, [[...new T.Matrix4().elements, .5]]); g.setIndex(raw(parts).index); cat.buf = g.attributes.i0.data; cat.mesh = addMesh(g, { INST: 1 }, true); }
export function sitCat(dt) { const want = Math.atan2(cam.position.x - cat.x, -(cam.position.y - cat.y)), d = Math.atan2(Math.sin(want - cat.yaw), Math.cos(want - cat.yaw)); cat.yaw += d * Math.min(1, dt * 1.6); const k = 1.15, c = Math.cos(cat.yaw) * k, s = Math.sin(cat.yaw) * k; cat.buf.array.set([c, s, 0, 0, -s, c, 0, 0, 0, 0, k, 0, cat.x, cat.y, cat.z, 1]); cat.buf.needsUpdate = true; }

/* ---------- who is where: every villager, stall and shop as a box that moves with them ---------- */
/* The robin can leave the hat: he flies to a perch (a function giving [x, y, z], or null for the hat) and hops about until sent on. */
export const RB = J.nodes.findIndex(n => n.n === 'robot_robin'), bird = { on: false, busy: false, p: new T.Vector3(), send(to, secs) { const m = nodes[RB].w.elements; if (!bird.on) bird.p.set(m[12], m[13], m[14]); if (!to && !bird.on) return; bird.from = bird.p.clone(); bird.to = to; bird.t = 0; bird.T = Math.max(.05, secs); bird.on = bird.busy = true; }, home() { bird.on = bird.busy = false; } }, bp = new T.Vector3(), bq = new T.Quaternion(), bs = new T.Vector3();
const calm0 = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function flyBird(dt, sec) {
  if (!bird.on) return; const n = nodes[RB], m = n.w.elements, was = bp.copy(bird.p).clone(), a = bird.to ? bird.to() : [m[12], m[13], m[14]]; bird.t += dt; const u = Math.min(1, bird.t / bird.T), k = u * u * (3 - 2 * u); bp.set(...a);
  const far = bird.from.distanceTo(bp); bird.p.lerpVectors(bird.from, bp, k); bird.size = (bird.size || .85) + ((a[3] || .85) - (bird.size || .85)) * (calm0 ? 1 : k * k); bird.p.z += Math.sin(k * Math.PI) * (1.2 + far * .22); if (u >= 1) { bird.busy = false; if (!bird.to) { bird.on = false; return; } bird.p.z += .3 * bird.size * Math.max(0, Math.sin(sec * 5.2)) * (Math.sin(sec * 1.3) > .2 ? 1 : 0); }
  const dx = bird.p.x - was.x, dy = bird.p.y - was.y, want = u < 1 && Math.hypot(dx, dy) > .002 ? Math.atan2(dx, -dy) : Math.atan2(cam.position.x - bird.p.x, -(cam.position.y - bird.p.y)), y0 = bird.yaw || 0; bird.yaw = y0 + Math.atan2(Math.sin(want - y0), Math.cos(want - y0)) * Math.min(1, dt * 9);
  const f = u < 1 ? Math.sin(sec * 42) : 0, s = bird.size; n.w.compose(bird.p, bq.setFromEuler(eul.set(u < 1 ? .25 : 0, 0, bird.yaw, 'ZYX')), bs.set(s * (1 + .22 * f), s, s * (1 - .1 * f))); nodeData.set(n.w.elements, RB * 16); nodeData[RB * 16 + 3] = roots[RB] + 1;
}
