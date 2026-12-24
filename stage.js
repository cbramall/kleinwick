/* The stage: the Blender village drawn live with its own paint shader. Z is up, 1 unit = 1 m, the night loops every 10 s.
   The game talks to it through the object exported at the bottom; the parts live in stage/. */
import * as T from './three.module.js';
import { LITE, canvas } from './stage/settings.js';
import { A, J, SKY, unload } from './stage/village.js';
import { U } from './stage/light.js';
import { BELLY, MADE, PANE, scene, sceneFx } from './stage/meshes.js';
import { Hh, W, draw, sharpness } from './stage/draw.js';
import { FADES, RIDE, pose } from './stage/motion.js';
import { PLAY } from './stage/moments.js';
import { ground } from './stage/land.js';
import { far } from './stage/valley.js';
import { bird, cat, sitCat } from './stage/critters.js';
import { find, people, vv, where } from './stage/people.js';
import { HOME, aim, cam, chase, fly, goal, hold, look, now, path, put, solid, tall } from './stage/camera.js';
import { pick, roofs, seat } from './stage/picking.js';
import { loot } from './stage/props.js';
import './stage/moon.js';
import './stage/trinkets.js';
import './stage/closeup.js';

function view(dt, snap) { aim(dt, snap); const show = !(cam.position.z > 30 && look.y > .855); for (const m of far) m.visible = m.userData.show = show; sitCat(dt); }      // the camera, and everything that depends on where it stands
let splatN = 0; const splats = []; const pv = new T.Vector3();
const Stage = window.Stage = {
  cam, goal, now, HOME, look, cat, pick, seat, find, where, people, U, ground, J, dawn: 0, FADES,
  all: id => people.get(id) || [], isMany: id => (people.get(id) || []).length > 1,
  screen(x, y, z) { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight, pv.z < 1 && pv.z > -1, cam.projectionMatrix.elements[5] * innerHeight / 2 / Math.max(.1, cam.position.distanceTo(vv.set(x, y, z)))]; },      // x, y, in front?, pixels per metre
  hover(id, root, pop = 1, pulse = 1) { U.uHover.value = id ? A.indexOf(id) : -1; U.uAlso.value = id === 'clockshop' ? PANE : id === 'robot' ? BELLY : -9; U.uRoot.value = root ?? -1; U.uPulse.value = pulse; if (id && pop > 1.0001) { const o = find(id, root); if (o) { const b = where(o); U.uPop.value.set(b.x, b.y, b.z - b.h / 2, pop); return; } } U.uPop.value.w = 1; },
  splat(p) { const v = U.uSplat.value[splatN++ % 8]; v.set(...p, 1); splats.push(v); },
  frame(dt, sec) { for (const v of splats) v.w = Math.max(0, v.w - dt / 14); while (splats.length && splats[0].w <= 0) splats.shift(); U.uDawn.value += (Stage.dawn - U.uDawn.value) * (1 - Math.exp(-dt * .55)); view(dt); draw(sec, dt); },
  snap() { view(0, true); }, fly, hold, get flying() { return !!path; }, grab(x, y, s, c) { c.getContext('2d').drawImage(canvas, (x - s / 2) * W / innerWidth, (y - s / 2) * W / innerWidth, s * W / innerWidth, s * W / innerWidth, 0, 0, c.width, c.height); }, put, quality: sharpness, get size() { return [W, Hh]; }, play: (id, o) => PLAY.start(id, o), playing: id => id in PLAY.on, swing: r => PLAY.swing(r - 1), ride(on, still) { RIDE.go(on, still); }, set hung(on) { loot.hang(on); }, loot(on) { if (loot.visible !== on) loot.visible = loot.userData.show = on; }, peer(on, o = {}) { Object.assign(SKY, { t: 0, tan: .4, still: false, pass: null }, o); SKY.show(on); }, RIDE, LITE, bird, chase, solid, tall, SKY,
};
if (LITE) for (const q of [scene, sceneFx]) q.traverse(o => { if (o.geometry) o.geometry.boundingSphere ||= new T.Sphere(new T.Vector3(), 999); });      // so nothing asks for the lists we let go

pose(0); view(0, true); draw(0); await roofs(); if (LITE) MADE.inst.index.array = null; unload();
export default Stage;
