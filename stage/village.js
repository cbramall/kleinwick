/* Fetches the village and unpacks it, then adds the parts that were never in Blender to its lists of colors and moving parts. */
import * as T from '../three.module.js';
import { unpack } from './pack.js';
import { LITE, LOOK, canvas } from './settings.js';

let all = 0, got = 0; async function load(url) {      // the village is packed small (about 6 MB) and unpacked here, with the progress shown on the button
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status); const go = document.querySelector('#go b'); all += +res.headers.get('content-length') || 0;
  const count = new TransformStream({ transform(chunk, c) { got += chunk.length; if (all && go) go.textContent = `Lighting the lamps… ${Math.min(99, Math.round(got / all * 100))}%`; c.enqueue(chunk); } });
  return new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(b => new Uint8Array(b));
}
export const [J, BYTES, HERO] = await Promise.all([fetch('village.json').then(r => r.json()), load('village.bin.gz').then(b => [b]), LOOK > 3 && !LITE ? Promise.all([fetch('heroes.json').then(r => r.json()), load('heroes.bin.gz')]).then(([h, bin]) => Object.assign(h, { bin })).catch(() => null) : null]);      // the close-up cast is only for computers; without it the old one carries on
J.mats.push({ name: 'rednose', kind: 'glow', col: [1, .035, .02], blotch: 1.5, dust: 0, scale: 1, rough: 1, metal: 0 }); for (let i = 0; i < 6; i++) J.mats.push({ name: 'moon' + i, kind: 'glow', col: [.4 + .13 * i, .25 + .125 * i, .11 + .082 * i], blotch: 1.02, dust: 0, scale: 1, rough: 1, metal: 0 });      // the moon in the telescope: six shades, one to a facet
J.mats.push({ name: 'breast', kind: 'paint', col: [.62, -.01, -.13], blotch: .7, dust: 0, scale: 1, rough: .95, metal: 0 });      // the robin's
J.mats.push({ name: 'dove', kind: 'paint', col: [.95, .93, .9], blotch: .5, dust: 0, scale: 1, rough: .92, metal: 0, emit: 1 });      // white things that must show up at night
J.mats.push({ name: 'cat', kind: 'paint', col: [.045, .03, .06], blotch: .6, dust: 0, scale: 1, rough: .75, metal: 0 }, { name: 'cateye', kind: 'glow', col: [1, .62, .12], blotch: 1.9, dust: 0, scale: 1, rough: 1, metal: 0 });
export let BIN = BYTES.pop(); export function unload() { BIN = null; if (HERO) HERO.bin = null; }      // the packed lists are only needed once
if (LITE) canvas.addEventListener('webglcontextlost', () => {      // the graphics gave out: come back lighter, clues are kept
  if (LITE < 2) { try { sessionStorage.setItem('kleinwick-lite', 2); sessionStorage.removeItem('kleinwick-awake'); location.reload(); return; } catch { /* say so instead */ } }
  const n = document.querySelector('#note'); n.textContent = 'This device ran out of puff. Reload to carry on; your clues are safe.'; n.classList.add('on');
});
export const once = a => LITE ? a.onUpload(function () { this.array = null; }) : a;      // once the graphics chip has it, let go of our copy
export const sec = n => unpack(BIN, J.sec[n]);
{ const all = sec('curves'), k = J.sec.curves[4]; for (const n of J.nodes) n.c = (n.c || []).map(([i, at, len]) => [i, Float32Array.from(all.subarray(at, at + len), v => v * k)]); }      // how everything moves: a list of values over the ten seconds

for (const [n, x, z, y = 20.38] of [['cog_morning', -.05, 6.76], ['cog_left', -.65, 7.12], ['cog_right', .55, 7.12], ['cog_sign', -.05, 6.0, 20.1], ['scope_kid', 0, 0, 0]]) J.nodes.push({ n, p: -1, l: [x, y, z], r: [0, 0, 0], s: [1, 1, 1], c: [] });      // the cogs on the clock shop's board, which turn when time does
/* What the telescope sees is really there: a moon, some clouds, and a sleigh borrowed from the village, far out in the sky where nobody else looks. */
export const SKY = (() => { const D = new T.Vector3(...J.moon).normalize(), r = new T.Vector3().crossVectors(D, new T.Vector3(0, 0, 1)).normalize(), u = new T.Vector3().crossVectors(r, D), eye = new T.Vector3(0, -700, 420), N = J.nodes, id = n => N.findIndex(m => m.n === n), maps = [];
  const node = (n, p = -1, s = 1) => N.push({ n, p, l: [0, 0, 0], r: [0, 0, 0], s: [s, s, s], c: [] }) - 1, dup = (i, p, map, skip) => { if (skip.test(N[i].n)) return; const o = N[i], j = N.push({ ...o, n: 'sky_' + o.n, p, c: o.c || [] }) - 1; map.set(i, j); for (let k = 0, n0 = N.length; k < n0; k++) if (N[k].p === i) dup(k, j, map, skip); return j; };
  const team = []; for (let k = 0; k < 4; k++) { const q = node('sky_deer' + k), map = new Map(), j = dup(id('sleigh_0_horse'), q, map, /_tail/); N[j].l = [0, 0, 0]; N[j].c = []; maps.push(map); team.push(q); }
  const sled = node('sky_sled'), map = new Map(), j = dup(id('sleigh_0_sleigh'), sled, map, /_p[12]/); N[j].l = [0, 0, 0]; maps.push(map); const dust = Array.from({ length: 18 }, (_, k) => node('sky_dust' + k)), clouds = Array.from({ length: 6 }, (_, k) => node('sky_cloud' + k));
  const spot = (x, y, d) => eye.clone().addScaledVector(D, d).addScaledVector(r, x).addScaledVector(u, y); return { D, r, u, eye, spot, team, sled, dust, clouds, maps, on: false, t: 0, tan: .4, meshes: [], CL: [[-9.5, -9.6, 44, .16], [8.5, -11.2, 41, .12], [-1, -13.6, 36, .09], [15.5, -6.6, 72, .2], [-16.5, -4.6, 74, .15], [12, 9.4, 70, .22]] }; })();
{ const kid = (n, p = -1) => J.nodes.push({ n, p, l: [0, 0, -80], r: [0, 0, 0], s: [1e-4, 1e-4, 1e-4], c: [] }) - 1, wing = (n, p) => { const i = kid(n, p); J.nodes[i].l = [0, 0, 0]; J.nodes[i].s = [1, 1, 1]; };      // things that only turn up when somebody presses a button
  for (let i = 0; i < 6; i++) { const b = kid('dove' + i); wing('dove' + i + 'L', b); wing('dove' + i + 'R', b); } for (let i = 0; i < 9; i++) kid('clump' + i); for (let i = 0; i < 7; i++) kid('nut' + i); for (let i = 0; i < 12; i++) kid('mote' + i); for (const n of ['hat_mouse', 'hat_candle', 'hat_small']) kid(n); { const l = kid('letter'); wing('letterL', l); wing('letterR', l); } }

export const A_ = n => J.assets.indexOf(n);
export const A = J.assets, CAT = A.push('cat') - 1, SCOPE = A.push('telescope') - 1, scope = { x: -10, y: -21.1, z: 0, node: J.nodes.findIndex(n => n.n === 'scope_kid') }, POND = 250;
export const matOf = n => J.mats.findIndex(m => m.name === n);
