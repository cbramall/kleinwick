/* What is under the pointer, and the best seat to see something from. */
import * as T from '../three.module.js';
import { LITE } from './settings.js';
import { A, POND } from './village.js';
import { R, U } from './light.js';
import { meshes, scene, sort } from './meshes.js';
import { pickRT, use } from './draw.js';
import { nodes } from './motion.js';
import { ground } from './land.js';
import { find, where } from './people.js';
import { SOLID, TALL, cam, inTree, probe, put, tuck } from './camera.js';

const SMALL = new Set(['robin', 'telescope', 'pim', 'spinner', 'accordion', 'redgondola', 'tummy', 'cook', 'dog', 'wobbly', 'snowman', 'star', 'key', 'grill', 'gifts', 'basket', 'treeman', 'skier', 'pair', 'skater', 'horse', 'sled', 'carolers', 'snowball', 'odilie', 'cat']);
const PN = 11, pbuf = new Float32Array(PN * PN * 4), clean = n => n === 'clockglass' ? 'clockshop' : n; pickRT.setSize(PN, PN); let busy = null;
function decode(b, i) { const v = Math.round(b[i + 3]); if (v <= 0) return null; const id = (v - 1) % 256; return { id: id === POND ? '' : clean(A[id] || ''), pond: id === POND, root: Math.floor((v - 1) / 256), p: [b[i], b[i + 1], b[i + 2]] }; }
const moonAt = (dir, m) => Math.acos(Math.min(1, dir.dot(m)));
export async function pick(x, y) {      // -> { id, root, p, pond, sky }
  while (busy) await busy; let done; busy = new Promise(r => done = r);
  const hv = U.uHover.value; cam.setViewOffset(innerWidth, innerHeight, x - PN / 2, y - PN / 2, PN, PN); cam.updateProjectionMatrix(); use('pick'); R.setRenderTarget(pickRT); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); cam.clearViewOffset(); cam.updateProjectionMatrix(); use('main'); R.setRenderTarget(null); U.uHover.value = hv;
  const dir = new T.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(), eye = cam.position.clone();
  try { await R.readRenderTargetPixelsAsync(pickRT, 0, 0, PN, PN, pbuf); } finally { busy = null; done(); }
  const mid = decode(pbuf, (PN * PN >> 1) * 4), hit = mid || { id: '', root: 0, sky: true, p: eye.addScaledVector(dir, 45).toArray() }; if (hit.sky && moonAt(dir, U.uMoon.value) < .026) hit.id = 'moon'; if (hit.pond) { dir.z = -dir.z; if (moonAt(dir, U.uMoon.value) < .02) hit.id = 'moon'; }
  if (SMALL.has(hit.id) || hit.id === 'moon') return hit; let best = null, bd = 9, any = null, ad = 3.2;
  for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const d = Math.hypot(i - 5, j - 5); if (d > 5.2) continue; const q = decode(pbuf, (j * PN + i) * 4); if (!q || !q.id) continue; if (SMALL.has(q.id) && d < bd && !(q.id === 'tummy' && hit.id === 'robot')) { best = q; bd = d; } if (d < ad) { any = q; ad = d; } }
  return best && bd < (hit.id ? 3 : 5.3) ? best : hit.id ? hit : any || hit;
}

/* Finding the best seat: try a ring of little cameras, keep the one that really sees the thing. */
const SHOPS = new Set(['clockshop', 'bakery', 'post', 'florist', 'cafe', 'sweets', 'books', 'toys']), FACES = new Set(['pim', 'accordion', 'odilie', 'cook', 'wobbly', 'skater', 'skier', 'gifts', 'treeman', 'basket', 'horse', 'dog', 'pair', 'carolers']), VW = 48, VH = 30, YAWS = LITE ? [0, -.4, .4, -1, 1] : [0, -.32, .32, -.65, .65, -1, 1, -1.45, 1.45], PITCH = [.17, .4, .72], viewRT = new T.WebGLRenderTarget(VW * PITCH.length, VH * YAWS.length, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), LOWER = new Set(['robot', 'star', 'church', 'maypole', 'tree', 'pretzel', 'redgondola', 'gondola']);
export async function seat(id, root, sx = 0, sy = 0, near = 1, up = 0) {      // up: extra room above, for a robin
  const o = find(id, root); if (!o) return null; const b = where(o), shop = SHOPS.has(id); b.h += up; b.z += up / 2; const size = shop ? b.h * .62 : Math.max(b.w * .8, b.h) * (id === 'tummy' ? 1.9 : 1); if (shop) b.z -= b.h * .14; const d = Math.max(id === 'cat' || id === 'robin' ? 3.6 : 5, Math.min(34, size * 2.15 + 1.2)) * near, base = { x: b.x, y: b.y, z: b.z, d, sx, sy }, L = [], M = o.root && FACES.has(id) ? nodes[o.root - 1].w.elements : null, front = shop ? Math.atan2(-b.x, b.y - 2) : M ? Math.atan2(-M[4], M[5]) : 0; if (id === 'spinner') return { ...base, x: -2, y: -9.6, z: .7, d: 9.4 * near, yaw: -.3, pitch: .43, seen: 1 };      // fixed, with the star's reflection at her feet
  if (id === 'telescope') return { ...base, z: b.z + .15, d: 7.6 * near, yaw: -.42, pitch: .2, seen: 1 };
  if (id === 'pim') return { ...base, d: near > 1 ? 3.8 : 4.4, yaw: near > 1 ? -2.58 : -2.75, pitch: near > 1 ? .2 : .25, seen: 1 };      // between the big tree's branches and the giant's boot
  if (id === 'carolers') return { ...base, d: 6.8 * near, yaw: -.2, pitch: .8, seen: 1 };      // from above the sleigh's road, so it passes under the lens and not through it
  if (id === 'gifts') return { ...base, d: 7 * near, yaw: -.6, pitch: .85, seen: 1 };      // over the shoulder of the big tree, never inside it
  if (id === 'clockshop') return { ...base, z: base.z - 1.2, d: d * .86, yaw: -.6, pitch: near > 1 ? .62 : .3, seen: 1 };      // the one spot the giant's arm never swings through
  while (busy) await busy; let done; busy = new Promise(r => done = r);
  viewRT.scissorTest = true;
  const looks = PITCH.flatMap((p, i) => YAWS.map((yaw, j) => [i, j, yaw])), some = LITE ? 2 : YAWS.length;
  for (let n = 0; n < looks.length; n += some) {      // a few looks per frame, so the snow never stutters
    if (n) await new Promise(r => requestAnimationFrame(r));
    sort.trees(); const hv = U.uHover.value; U.uHover.value = -9; use('pick'); if (LITE && !/gondola|skier/.test(id)) for (const m of meshes) if (m.userData.far) m.visible = false; if (!n) { viewRT.viewport.set(0, 0, viewRT.width, viewRT.height); viewRT.scissor.copy(viewRT.viewport); R.setRenderTarget(viewRT); R.setClearColor(0, 0); R.clear(); }
    for (const [i, j, yaw] of looks.slice(n, n + some)) { const g = { ...base, yaw: front + yaw, pitch: PITCH[i] }, k = tuck(g); put(probe, g, k, innerWidth / innerHeight); viewRT.viewport.set(i * VW, j * VH, VW, VH); viewRT.scissor.copy(viewRT.viewport); R.setRenderTarget(viewRT); R.render(scene, probe); L.push([g, i, j, k * k * (k < .72 ? .15 : 1), k]); }
    use('main'); if (LITE) for (const m of meshes) m.visible = m.userData.show !== false; R.setRenderTarget(null); U.uHover.value = hv;
  }
  const buf = new Float32Array(viewRT.width * viewRT.height * 4); try { await R.readRenderTargetPixelsAsync(viewRT, 0, 0, viewRT.width, viewRT.height, buf); } finally { busy = null; done(); }
  let best = null, bs = -1; const want = new Set([id, ...(id === 'robot' ? ['tummy', 'robin'] : [])]);
  for (const [g, i, j, room, k] of L) { let n = 0, near0 = 0, all = 0; const D = g.d * k, C = Math.cos(g.pitch) * D, ex = g.x + Math.sin(g.yaw) * C, ey = g.y - Math.cos(g.yaw) * C, ez = g.z + Math.sin(g.pitch) * D;      // near0: how much of the part the card leaves free is blocked by something close to the lens
    for (let y = sy ? VH * .42 | 0 : 0; y < VH; y++) for (let x = 0; x < (sx ? VW * .6 : VW); x++) { all++; const q = decode(buf, ((j * VH + y) * viewRT.width + i * VW + x) * 4); if (q && want.has(q.id) && (id === 'robot' || q.root === o.root)) n++; else if (q && Math.hypot(q.p[0] - ex, q.p[1] - ey, q.p[2] - ez) < D * .62) near0++; } const s = Math.min(n, 620) * room * Math.pow(1 - near0 / all, 5) * (inTree(ex, ey, ez) || (ez < 4.4 && Math.abs(ey + .04 * Math.abs(ex)) < 1.9) ? .06 : 1) * (1 - (M ? .42 : .22) * Math.abs(g.yaw - front)) * (M && g.pitch > .5 ? .7 : 1) * (id === 'redgondola' && (g.yaw > -.3 || g.pitch > .5) ? .3 : 1) * (g.pitch === .17 ? (LOWER.has(id) || shop ? 1.25 : 1) : g.pitch === .4 ? 1.08 : .85); if (s > bs) { bs = s; best = { ...g, seen: n }; } }
  return best;
}
/* A plan of the rooftops, so the camera never ends up indoors. */
export async function roofs() { const c = new T.OrthographicCamera(-50, 50, 50, -50, 1, 200), t = new T.WebGLRenderTarget(256, 256, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); c.position.set(0, 15, 100); c.up.set(0, 1, 0); c.lookAt(0, 15, 0); c.updateMatrixWorld(); for (const m of meshes) m.visible = m === meshes[0]; use('pick'); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(scene, c); use('main'); for (const m of meshes) m.visible = m.userData.show !== false; R.setRenderTarget(null);
  const b = new Float32Array(256 * 256 * 4); await R.readRenderTargetPixelsAsync(t, 0, 0, 256, 256, b); t.dispose(); const up = new Float32Array(65536).fill(-99); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = j * 256 + i, z = b[k * 4 + 2]; if (b[k * 4 + 3] > 0 && z - ground((i + .5) / 2.56 - 50, (j + .5) / 2.56 - 35) > 2.4) TALL[k] = up[k] = z; }
  for (let j = 2; j < 254; j++) for (let i = 2; i < 254; i++) { const k = j * 256 + i; let ok = up[k] > -90; for (const e of [1, -1, 2, -2, 256, -256, 512, -512]) ok &&= up[k + e] > -90; if (ok) for (const e of [0, 1, -1, 256, -256]) SOLID[k + e] = Math.max(SOLID[k + e], up[k + e]); } }
