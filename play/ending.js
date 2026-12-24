/* The cog goes back, midnight rings, and morning comes. */
import { $, Mu, mem, root, save } from './memory.js';
import { St, boxOf, roll } from './village.js';
import { is } from './state.js';
import { chase, go, goal, home } from './camera.js';
import { spark } from './sights.js';
import { busyCard } from './pointer.js';
import { close, open } from './cards.js';
import { drawWatch } from './notebook.js';

export function theEnd() { if (busyCard()) { setTimeout(theEnd, 900); return; } open('#end', '#give'); Mu.bell(988, 0, .16); Mu.bell(1319, .15, .12); }
let capT; function say(t, ms = 6500) { const c = $('#caption'); c.textContent = t; c.classList.add('on'); clearTimeout(capT); return new Promise(r => capT = setTimeout(() => { c.classList.remove('on'); setTimeout(r, 900); }, ms)); }
export function setMorning(on) { mem.morning = on; St.hung = on; root.classList.toggle('morning', on); St.dawn = on ? 1 : 0; Mu.second(on); save(); drawWatch(); }

async function finis() {      // the last scroll: it opens, says its piece, and rolls itself shut
  const F = $('#fin'), rest = ms => new Promise(r => setTimeout(r, ms)); if (busyCard() || is.mode === 'mystery') return; F.classList.remove('gone'); F.hidden = false; Mu.puff(); await roll(F, 0, 1, 1700); for (let i = 0; i < 50 && !busyCard(); i++) await rest(100); Mu.puff(); await roll(F, 1, 0, 1900); await rest(500); F.classList.add('gone'); await rest(950); F.hidden = true;
}

export function start() {
  $('#stay').onclick = () => { mem.done = true; save(); close($('#end')); say('“Quite right,” says the robin. “It is a very nice ten seconds. Morning will keep.”'); setTimeout(() => { const b = boxOf('robin'); if (b) spark([b.x, b.y, b.z + 1], 'wink'); }, 1800); };
  $('#give').onclick = async () => {      // the cog goes back on its hook, twelve bells, and the sun comes up while the camera takes a slow walk
    mem.done = true; is.mode = 'explore'; root.classList.remove('mystery'); is.birdAt = ''; St.bird.send(null, 2); close($('#end')); is.quiet = true; Mu.pause(true);
    const wait = ms => new Promise(r => setTimeout(r, ms)), look = async (id, sx = 0, near = 1.15) => { const s = await St.seat(id, null, sx, -.1, near); if (s) { delete s.seen; Object.assign(goal, s); chase(id, null, s); go(1.3, true); } };
    is.follow = null; Object.assign(goal, { x: -.05, y: 20.4, z: 6, yaw: -.3, pitch: .14, d: 7.5 * (innerWidth <= 680 ? 1.3 : 1), sx: 0, sy: 0 }); go(1.4); await wait(3400); St.hung = true; Mu.scene('clockshop'); spark([-.05, 20, 6.9], 'click'); await say('The big cog goes back on its peg. It sticks. It shivers. And EVENING turns into MORNING.', 6000);
    home(); is.running = false; say('And for the first time tonight, the bell rings midnight.', 6400); for (let i = 0; i < 12; i++) { Mu.bell(196, 2.2 + i * .62, .3); Mu.bell(392, 2.2 + i * .62, .13); }
    await wait(8400); setMorning(true); is.running = true; await wait(4600); is.quiet = false; Mu.pause(false); Mu.second(true); Mu.sing();
    look('accordion'); await say('Fritzl plays the second verse at last. It was worth the wait.', 5200); look('redgondola'); await say('The red gondola leaves right on time, with one empty seat.', 6200); look('odilie'); await say('Odilie has unpacked. It turns out there’s always another clock to mend.', 6600); home(1.5, true); await wait(3200); finis();
  };
}
