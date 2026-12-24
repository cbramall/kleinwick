/* The hills and pines beyond the edge of the film's village. */
import * as T from '../three.module.js';
import { J, matOf } from './village.js';
import { MADE, addMesh, copies, raw } from './meshes.js';
import { GY0, east, edgeZ, ground, west } from './land.js';

export const far = [];
{ const P = [], N = [], I = [], axis = (a, b, lo, hi) => { const v = []; for (let x = lo; x > a; x -= Math.min(8, 1.6 + (lo - x) * .3)) v.unshift(x); for (let k = 0; k <= 64; k++) if (k) v.push(lo + (hi - lo) * k / 64); for (let x = hi + 1.6; x < b; x += Math.min(8, 1.6 + (x - hi) * .3)) v.push(x); return v; }, xs = axis(-260, 260, -94.4, 93.8), ys = axis(-230, 230, GY0 + .5, 113.4), nx = xs.length, h = (x, y) => y > GY0 && y < 114 && x > -95 && x < 94.3 ? (x < -94 ? edgeZ(y, west) : x > 93.5 ? edgeZ(y, east) : y < GY0 + 1 ? edgeZ(x) : ground(x, y)) - .05 : ground(x, y);
  ys.forEach((y, j) => xs.forEach((x, i) => { const e = .7, a = ground(x - e, y) - ground(x + e, y), b = ground(x, y - e) - ground(x, y + e), l = Math.hypot(a, b, 2 * e); P.push(x, y, h(x, y)); N.push(a / l, b / l, 2 * e / l); if (i && j && !(xs[i - 1] >= -94.5 && x <= 93.9 && ys[j - 1] >= GY0 + .4 && y <= 113.5)) { const q = j * nx + i; I.push(q, q - 1, q - nx - 1, q, q - nx - 1, q - nx); } }));
  far.push(addMesh(raw([[P, N, I, matOf('snow'), 1, 0]]), {}, false));
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, g0 = MADE.inst, pines = J.inst.filter(I => /^pine\d/.test(I.name)), rows = pines.map(() => []);
  for (let i = 0; i < 620; i++) { const x = -190 + 380 * r(), y = GY0 - 5 - 150 * r() ** 1.15, open = Math.abs(x + 4) < 17 - (GY0 - y) * .1; if (open && r() < .93) continue; const k = .85 + r() * .75, a = r() * 6.283, c = Math.cos(a) * k, d = Math.sin(a) * k; rows[Math.floor(r() * pines.length)].push([c, d, 0, 0, -d, c, 0, 0, 0, 0, k * (.95 + r() * .3), 0, x, y, ground(x, y) - .25, 1, r()]); }
  for (let i = 0; i < 380; i++) { const w = r() < .5 ? -1 : 1, x = w * (98 + 95 * r()), y = GY0 + 150 * r(), k = .9 + r() * .8, a = r() * 6.283, c = Math.cos(a) * k, d = Math.sin(a) * k; rows[Math.floor(r() * pines.length)].push([c, d, 0, 0, -d, c, 0, 0, 0, 0, k * 1.1, 0, x, y, ground(x, y) - .4, 1, r()]); }
  pines.forEach((I, i) => { if (rows[i].length) far.push(addMesh(copies(g0, new T.BufferAttribute(g0.index.array.slice(I.start, I.start + I.count), 1), rows[i]), { INST: 1 }, false)); far.at(-1).userData.stand ||= 'valley'; }); for (const m of far) m.userData.far = true; }
