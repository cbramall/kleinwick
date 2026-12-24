/* The robin: where he perches, and leading the way from stop to stop. */
import { $, Mu, calm, mem, nextStop } from './memory.js';
import { St, boxOf } from './village.js';
import { is } from './state.js';
import { said, speak } from './talk.js';
import { reading, visit } from './pointer.js';
import { close } from './cards.js';
import { theEnd } from './ending.js';
import { mystery } from './ways.js';

let callAt = 0;
/* Where he sits (an offset from the middle of the thing, or a fixed spot), how big he is there, and how much taller he makes the picture. */
export const PERCH = { star: { z: 1, up: .3 }, maypole: { size: 1.4, up: 1.2 }, accordion: { size: .55, up: .6, sink: .25 }, key: { x: -1.2, z: .27, up: 0 }, clockshop: { at: [1.02, 20.12, 5.62, .8], up: 0 }, church: { at: [11.95, 32.45, 12.0, .75], up: 0 }, snowman: { size: .75, up: .5 }, chestnut: { at: [8.7, -2.95, 4.16, 1], up: .9 }, redgondola: { x: .14, y: -.57, z: .21, size: .66, up: 0 }, spinner: { at: [-3.1, -10.9, -.2, .85], up: 0 }, pim: { size: .55, up: .65, sink: .2 }, odilie: { size: .6, up: .7, sink: .16 } };
function perchFor(id) {      // where he sits at each stop; on the hat when the stop is the giant, or himself
  if (id === 'robot' || id === 'robin') return null; const P = PERCH[id]; if (P.at) return () => P.at;
  return () => { const b = boxOf(id, is.follow && is.follow.id === id ? is.follow.root : null); return [b.x + (P.x || 0), b.y + (P.y || 0), b.z + (P.z ?? b.h / 2 - (P.sink ?? .06)), P.size]; };
}
export function sendBird(secs) { const n = is.mode === 'mystery' && !mem.morning ? nextStop() : null; callAt = secs * 1000 + 1500 + performance.now(); if (calm) secs = 0; is.birdAt = n ? n.id : ''; St.bird.send(n ? perchFor(n.id) : null, secs); }
export function lead() {
  const n = nextStop(); if (is.diving || mem.morning) return; if (reading()) close($('#card'), true); if (!n) { theEnd(); return; }
  sendBird(n.id === 'robin' ? 1.1 : 2.4); Mu.chirp(); visit(n.id, null, .85, 1.6);
}
export function calls(t) { if (t < callAt || said.length || St.bird.busy) return; callAt = t + 9000; const L = window.ROBIN.calls[nextStop().chapter]; speak('robin', L[Math.floor(Math.random() * L.length)], 2600); }

let noteT; export function note(t, ms = 4200) { const n = $('#note'); n.textContent = t; n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), ms); }

export function start() {
  $('#lead').onclick = () => is.mode === 'mystery' ? lead() : mystery();
}
