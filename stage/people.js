/* Who is where: finds any villager, stall or shop, and the box around them, right now. */
import * as T from '../three.module.js';
import { A, J } from './village.js';
import { MADE } from './meshes.js';
import { nodes, roots } from './motion.js';
import { cat } from './critters.js';

export const people = new Map();      // asset -> [{ root, at() }]
{ const by = {}, g = MADE.anim, p = g.attributes.position.array, id = g.attributes.aId.array; for (let i = 0; i < p.length / 3; i++) { const n = id[i * 2], a = id[i * 2 + 1]; if (!a) continue; const G = ((by[a] ||= {})[roots[n]] ||= {}), B = G[n] ||= [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let j = 0; j < 3; j++) { const v = p[i * 3 + j]; if (v < B[j]) B[j] = v; if (v > B[j + 3]) B[j + 3] = v; } }
  for (const a in by) people.set(A[a], Object.entries(by[a]).map(([r, G]) => ({ id: A[a], root: +r + 1, parts: Object.entries(G).map(([n, B]) => [+n, B]) })));
  const st = {}, sp = MADE.static.attributes.position.array, si = MADE.static.attributes.aId.array; for (let i = 0; i < sp.length / 3; i++) { const a = si[i * 2 + 1]; if (a) (st[a] ||= []).push(i); }
  const MOVES = new Set(['odilie', 'carolers', 'skier', 'snowball', 'robot', 'grill']);
  for (const a in st) { const n = A[a]; if (MOVES.has(n)) continue; const cells = new Map(); for (const i of st[a]) { const k = Math.floor(sp[i * 3] / 1.1) + ',' + Math.floor(sp[i * 3 + 1] / 1.1); (cells.get(k) || cells.set(k, []).get(k)).push(i); } const L = [];
    while (cells.size) { const k0 = cells.keys().next().value, Q = [k0], B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; let c = 0; const take = k => { for (const i of cells.get(k)) { c++; for (let j = 0; j < 3; j++) { const v = sp[i * 3 + j]; if (v < B[j]) B[j] = v; if (v > B[j + 3]) B[j + 3] = v; } } cells.delete(k); }; take(k0); while (Q.length) { const [x, y] = Q.pop().split(',').map(Number); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const k = (x + u) + ',' + (y + v); if (cells.has(k)) { take(k); Q.push(k); } } } if (c > st[a].length * .06) L.push({ id: n, root: 0, box: B, c }); }
    L.sort((x, y) => y.c - x.c); people.set(n, [...L, ...(people.get(n) || [])]); } }
export const vv = new T.Vector3();
export function where(o) {      // box of one villager right now: centre, width, height
  if (o.id === 'cat') return { x: cat.x, y: cat.y, z: cat.z + .5, w: .7, h: 1 }; let B = o.box; if (!B) { B = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (const [n, b] of o.parts) for (let i = 0; i < 8; i++) { vv.set(b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]).applyMatrix4(/gondola/.test(o.id) && nodes[n].still || nodes[n].w); const q = vv.toArray(); for (let j = 0; j < 3; j++) { if (q[j] < B[j]) B[j] = q[j]; if (q[j] > B[j + 3]) B[j + 3] = q[j]; } } }
  return { x: (B[0] + B[3]) / 2, y: (B[1] + B[4]) / 2, z: (B[2] + B[5]) / 2, w: Math.max(B[3] - B[0], B[4] - B[1]), h: B[5] - B[2] };
}
people.set('cat', [{ id: 'cat', root: 0 }]);
{ const hid = new Set([0, 1, 2, 3].map(i => J.nodes.findIndex(n => n.n === 'gondola_' + i) + 1)); people.set('gondola', people.get('gondola').filter(o => !hid.has(o.root))); }
const ride = {};      // which car to visit: one that has just left the house, and then the same one as long as anybody is looking
function hail(id) { const L = people.get(id), t = performance.now(), r = ride[id] ||= { t: -1e9, y: 0 }, y = o => nodes[o.root - 1].v[1]; if (t - r.t > 2500 || r.y > 52 && id !== 'gondola' || r.y < (id === 'gondola' ? 44 : 34)) r.y = id === 'gondola' ? 58 : 34.5; const o = L.reduce((a, b) => Math.abs(y(b) - r.y) < Math.abs(y(a) - r.y) ? b : a); r.y = y(o); r.t = t; return o; }
export const find = (id, root) => { if (root == null && (id === 'redgondola' || id === 'gondola')) return hail(id); const L = people.get(id); return L ? (root != null && L.find(o => o.root === root)) || L[0] : null; };
