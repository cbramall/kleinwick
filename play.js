/* The mystery game, played inside the live village. This file starts everything and keeps it ticking; the parts live in play/,
   the stories in stories.js, the 3D stage in stage.js. */
import { $, Mu, calm, mem, nextStop, root, stage } from './play/memory.js';
import { St, boxOf, frame, nearest, unroll } from './play/village.js';
import { is } from './play/state.js';
import { away, drag, goal, home, pushIn, stroll } from './play/camera.js';
import { floats, paint, settle, splat } from './play/sights.js';
import { gossip, perch, said, speak } from './play/talk.js';
import { busyCard, kb, list, modal, peek, perches, poke, ptr, reading, seatCat, showTip, under } from './play/pointer.js';
import { calls, note } from './play/robin.js';
import { label } from './play/cards.js';
import { drawWatch } from './play/notebook.js';
import { setMorning, theEnd } from './play/ending.js';
import { drawTunes } from './play/menus.js';
import { start as camera } from './play/camera.js';
import { start as pointer } from './play/pointer.js';
import { start as robin } from './play/robin.js';
import { start as cards } from './play/cards.js';
import { start as notebook } from './play/notebook.js';
import { start as ending } from './play/ending.js';
import { start as menus } from './play/menus.js';
import { start as ways } from './play/ways.js';
import { start as garland, tour } from './play/tour.js';

let eves = 0, prev = performance.now(), slow = 0, count = 0, q = 1, spent = 0, drops = 0, base = 0;
function newEve() { eves++; if (is.mode === 'explore' && [6, 30, 100].includes(eves) && !busyCard() && !is.quiet && !$('#caption').classList.contains('on')) note(`You have now been here for ${eves} Christmas Eves.`); }
function step1(t) {
  const real = (t - prev) / 1000, dt = Math.min(.1, Math.max(0, real)); prev = t; if (is.running && !document.hidden) { const e = Math.floor(is.clock / 10); is.clock += dt; if (Math.floor(is.clock / 10) > e) newEve(); } stroll(dt);
  if (is.follow?.id === 'skier' && goal.y - Math.cos(goal.yaw) * Math.cos(goal.pitch) * goal.d < 33) St.chase.on = false;      // skiers go into the gondola house: the camera waits outside
  else if (is.follow) { const b = boxOf(is.follow.id, is.follow.root); if (b) { const far = o => Math.hypot(o.x - goal.x, o.y - goal.y); let c = b; if (far(b) > 6 && St.isMany(is.follow.id)) for (const o of St.all(is.follow.id)) { const w = St.where(o); if (far(w) < 3 && far(w) < far(c)) { c = w; is.follow.root = o.root; } }      // the cars swap places as the loop turns: stay with the one in view
    if (!St.flying && far(c) > 6) is.follow = null; else if (['spinner', 'pim', 'odilie', 'accordion', 'church', 'clockshop'].includes(is.follow.id)) St.chase.on = false; else {      // Lotte wobbles: hold the picture still and let her spin in it
      b.x = c.x; b.y = c.y; b.z = c.z; const vx = (b.x - goal.x) / Math.max(dt, .004), vy = (b.y - goal.y) / Math.max(dt, .004), ch = St.chase; if (is.running && dt) { if (Math.hypot(vx, vy) < 40) { ch.x += (vx - ch.x) * .2; ch.y += (vy - ch.y) * .2; } ch.on = Math.hypot(ch.x, ch.y) > 1.5; ch.low = is.follow.id === 'horse' ? .5 : 0; } goal.x = b.x; goal.y = b.y; goal.z = b.z + is.follow.dz; } } } else { St.chase.on = false; St.chase.x = St.chase.y = 0; }
  if (!is.begun && !calm) goal.yaw = Math.sin(t / 9000) * .05;      // the village breathes a little behind the title
  if (is.begun && !is.quiet) Mu.tick(); gossip(); $('#talk').hidden = !!busyCard() || !$('#fin').hidden; $('#back').hidden = !away() || !is.begun || !!modal(); { const n = nextStop(), idle = is.begun && !busyCard() && !is.diving && !is.quiet; $('#lead').hidden = !idle; $('#leave').hidden = !idle || is.mode !== 'mystery'; tour(is.begun && is.mode === 'explore' && !is.quiet && !modal()); if (idle) { label($('#lead'), is.mode === 'explore' ? (mem.found.length && !mem.done && !mem.morning ? 'Back to the mystery' : 'Solve the mystery') : n ? 'Follow the robin' : 'Bring back the morning'); if (is.mode === 'mystery' && n) calls(t); } } root.classList.toggle('reading', reading()); $('#peer').classList.toggle('busy', !!is.follow && St.playing(is.follow.id)); St.loot(is.mode === 'mystery' && !mem.done && (is.birdAt === 'robin' || mem.found.includes('robin')));
  if (!modal() && !is.diving && is.begun) { peek(t); let id = '', sx, sy, r = null; if (ptr) { [sx, sy] = ptr; if (!(drag && is.dragged) && under) { id = under.id; r = St.isMany(id) ? under.root : null; } } else if (kb >= 0) { const o = nearest(list[kb]); if (o) { id = list[kb]; r = St.isMany(id) ? o.root : null; const b = St.where(o); [sx, sy] = St.screen(b.x, b.y, b.z); } } if (reading() && (is.mode === 'mystery' || is.follow && id === is.follow.id)) id = ''; if (is.mode === 'mystery' && id !== 'robin' && id !== 'telescope' && id !== nextStop()?.id) id = ''; is.hot = id; is.hotRoot = r; stage.classList.toggle('over', !!id); showTip(id, sx, sy); }
  paint(t, dt); St.frame(dt, is.clock); for (const o of floats) settle(o); for (const o of said) perch(o);
  if (!document.hidden && real < .13) { count++; spent += real; if (real > .03) slow++; if (count > 150) { const each = spent / count; if (drops === 2 && each > base * .9) { q = 1; drops = 9; St.quality(q); } else if (slow > 110 && q > .55 && drops < 9) { if (!drops) base = each; drops++; q *= .8; St.quality(q); } count = slow = spent = 0; } }      // a tired computer gets a slightly softer picture instead of a jerky one. If two steps softer is no quicker, the browser is holding the speed down, not the picture: go back to sharp
}
/* Fast screens ask for 120 pictures a second or more. Every second one (or third, or fourth) is plenty, evenly spaced, and keeps the computer cool. Screens up to 100 a second get them all. */
let drawn = -99, asked = 0, beat = 16.7;
function tick(t) {
  requestAnimationFrame(tick); beat += (Math.min(50, t - asked) - beat) * .06; asked = t; if (beat < 9.2 && t - drawn < (Math.round(16.7 / beat) - .5) * beat) return;
  drawn = t; try { step1(t); } catch (e) { if (!tick.told) { tick.told = 1; console.error(e); } }
}
const title = document.title; document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'We’ll wait. We’re good at it.' : title; Mu.hidden(document.hidden); });
$('#cogteeth').innerHTML = Array.from({ length: 10 }, (_, i) => `<rect x="-6" y="-42" width="12" height="16" rx="2" fill="#d9a441" transform="rotate(${i * 36})"/>`).join('');

for (const start of [camera, pointer, robin, cards, notebook, ending, menus, ways, garland]) start();
seatCat(); drawWatch(); setMorning(mem.morning); drawTunes(); $('#wait').remove(); $('#go').disabled = false; $('#wander').disabled = false; label($('#go'), mem.found.length && !mem.done && !mem.morning ? 'Carry on with the mystery' : 'Solve the mystery'); $('#go').focus(); root.classList.add('ready'); requestAnimationFrame(tick);
{ let n = 0, was = 0, calmly = 0; const settle = t => { calmly = t - was < 40 ? calmly + 1 : 0; was = t; if (calmly > 5 || ++n > 60) unroll(); else requestAnimationFrame(settle); }; requestAnimationFrame(settle); }      // the scroll waits until the first heavy frames are over, so it unrolls smoothly
window.__village = { mem, frame, poke, theEnd, speak, splat, home, pushIn, goal, St, nearest, perches, at: s => { is.clock = s; }, clock: () => is.clock, run: b => { is.running = b; }, later: s => { is.secs += s; }, hot: () => [is.hot, is.hotRoot] };
