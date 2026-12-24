/* The two ways to play: solve the mystery, or just explore. */
import { $, Mu, calm, mem, root, stage } from './memory.js';
import { St } from './village.js';
import { is } from './state.js';
import { finger, home } from './camera.js';
import { busyCard, reading } from './pointer.js';
import { lead, note } from './robin.js';
import { close } from './cards.js';
import { drawWatch, sure } from './notebook.js';
import { setMorning } from './ending.js';
import { help } from './menus.js';

function restart() { mem.found = []; mem.done = false; is.follow = null; setMorning(false); }
export function mystery() { is.mode = 'mystery'; if (mem.done || mem.morning) restart(); root.classList.add('mystery'); drawWatch(); home(); setTimeout(() => { if (is.mode === 'mystery' && !busyCard()) lead(); }, 1400); }
export function again() { if (reading()) { is.afterClose = null; close($('#card'), true); } is.diving = false; restart(); mystery(); note('Eleven o’clock again. Off we go.'); }

export function explore() { is.mode = 'explore'; root.classList.remove('mystery'); is.follow = null; is.birdAt = ''; St.bird.send(null, calm ? 0 : 2); if (reading()) { is.afterClose = null; close($('#card')); } home(); setTimeout(() => { if (is.mode === 'explore' && !busyCard()) note(finger ? 'Tap anyone twice to visit. Pinch to fly in.' : 'Click anyone to visit. Scroll to fly in. Drag to look around.'); }, 2500); }

const begin = how => { Mu.wake(); is.begun = true; $('#intro').hidden = true; how(); stage.focus({ preventScroll: true }); };

export function start() {
  $('#again').onclick = e => { const go = () => { help(false); again(); }; mem.found.length ? sure(e.currentTarget, go) : go(); };
  $('#leave').onclick = $('#leave2').onclick = explore;
  $('#go').onclick = () => begin(mystery);
  $('#fresh').hidden = !(mem.found.length && !mem.done && !mem.morning);
  $('#fresh').onclick = () => { restart(); begin(mystery); };
  $('#wander').onclick = () => begin(explore);
}
