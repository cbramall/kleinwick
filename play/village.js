/* Brings up the stage, and asks it simple questions. Also rolls and unrolls scrolls. */
import { $, calm } from './memory.js';
import { is } from './state.js';

export function roll(box, from, to, ms) {      // open or close a scroll; counted in frames, not by the clock: if the computer hiccups the scroll waits, it never skips ahead
  return new Promise(done => { let u = calm ? 1 : 0, was = 0; const step = t => { if (was) u = Math.min(1, u + Math.min(t - was, 26) / ms); was = t; const e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; box.style.setProperty('--open', (from + (to - from) * e).toFixed(4)); if (u < 1) requestAnimationFrame(step); else done(); }; box.style.setProperty('--open', from); requestAnimationFrame(step); }); }
export const unroll = async () => { const I = $('#intro'); $('.lamps').textContent = ''; I.classList.add('open'); await roll(I, 0, 1, 1500); I.classList.add('flat'); };
export let St; try { St = (await import('../stage.js')).default; } catch (e) { console.error(e); unroll();  $('#go').hidden = $('#wander').hidden = true; $('#wait').textContent = 'The lamps won’t light. ' + 'This browser couldn’t draw the village. Try an up-to-date Chrome, Edge, Safari or Firefox on a computer.'; await new Promise(() => {}); }      // nothing else starts without a village
 export const frame = () => Math.floor(is.clock % 10 * 24);      // the night, in film frames
export const slipping = () => { const f = frame(); return f > 28 && f < 128; };
export const boxOf = (id, r) => { const o = St.find(id, r); return o && St.where(o); };
export function onScreen(b, room = 0) { const p = St.screen(b.x, b.y, b.z); return p[2] && p[0] > room && p[1] > room && p[0] < innerWidth - room && p[1] < innerHeight - room; }
export function nearest(id) { const L = St.all(id); let best = null, bd = 1e9; for (const o of L) { const b = St.where(o); if (!onScreen(b, 20)) continue; const c = St.cam.position, d = (b.x - c.x) ** 2 + (b.y - c.y) ** 2 + (b.z - c.z) ** 2; if (d < bd) { bd = d; best = o; } } return best; }
export const spring = t => calm ? 1 : 1 - Math.exp(-t * 7) * Math.cos(t * 17), FLAT = new Set(['tree', 'clockshop', 'bakery', 'post', 'florist', 'cafe', 'sweets', 'books', 'toys', 'church', 'lodge', 'fire', 'stall', 'pretzel', 'beer', 'maypole']);
