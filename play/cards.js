/* The scroll at each stop, and the buttons on it that make something happen. */
import { $, Mu, byId, calm, clues, mem, nextStop, save, stage, voices } from './memory.js';
import { St } from './village.js';
import { is } from './state.js';
import { SHOT, chase, go, goal, home, pushIn, seatN, stepBack } from './camera.js';
import { spark } from './sights.js';
import { busy, reading, showTip } from './pointer.js';
import { lead, note, sendBird } from './robin.js';
import { drawWatch } from './notebook.js';
import { theEnd } from './ending.js';

let returnTo = null;
export function open(sel, focus) { returnTo = document.activeElement; is.hot = ''; showTip(''); $(sel).hidden = false; $(focus || sel + ' .close').focus({ preventScroll: true }); }
export function close(v, stay) { v.hidden = true; if (v.id === 'card') { Mu.quiet(); if (!stay) { stepBack(); if (is.begun) sendBird(2.4); } } (returnTo && returnTo.isConnected ? returnTo : stage).focus({ preventScroll: true }); const f = is.afterClose; is.afterClose = null; if (f) f(); }

export const label = (b, t) => { const e = b.querySelector('b'); if (e.textContent !== t) e.textContent = t; };
export function openCard(id, r) {      // what you find, what it means, and in the mystery one button: onward
  const c = byId[id], v = voices[id]; if (!c && !v) return; const story = is.mode === 'mystery' && c, fresh = story && !mem.found.includes(id); is.diving = false; if (!is.follow || is.follow.id !== id) pushIn(id, r);
  if (fresh) mem.found.push(id); else if (!story && !mem.met.includes(id)) mem.met.push(id); save();
  $('#cardname').textContent = c ? c.name : v[0]; $('#card .text').textContent = story ? c.text : c ? c.wander : v[2]; $('#card .clue').hidden = !story; if (story) $('#card .clue').textContent = c.clue;
  const go = $('#onward'); $('#going').hidden = !story; const act = is.mode === 'explore' && ACTS[id]; $('#peerrow').hidden = !act; if (act) label($('#peer'), act.label); label(go, nextStop() ? 'Follow the robin' : 'Ask her to stay'); open('#card', story ? '#onward' : act ? '#peer' : ''); Mu.puff(); Mu.scene(id, fresh ? Math.round(c.hour * 12 / clues.length) : 0);
  if (fresh) is.afterClose = () => { drawWatch(true); if (mem.found.length === 1) note('Your first clue! The pocket watch keeps them all.', 5200); if (!nextStop() && !mem.done) setTimeout(theEnd, 1300); };
}

/* Some cards have a button that makes something happen, only while exploring: a label, what the card says afterwards, and what to do if it isn't one of the stage's own little shows. */
const HATS = ['A mouse. “We share,” says Herr Kugel.', 'A candle. “For emergencies,” says Herr Kugel, keeping very still.', 'Another hat. “You can’t be too careful,” says Herr Kugel.'];
const LIGHTS = ['Back to every color at once. The tree likes this one best.', 'All gold. Very grand. The tree is standing up straighter.', 'Red and white, like a candy cane. Nobody lick it.', 'Icy blue. The snowman approves.', 'Northern lights. The carolers have gone quiet.'];
export const ACTS = {
  telescope: { label: 'Look through the telescope', run: peer }, gondola: { label: 'Ride up', run: rideUp }, redgondola: { label: 'Ride up', run: rideUp },
  church: { label: 'Ring the bell', shot: 'church', said: () => 'BONG! The doves had only just got comfortable.', word: ['BONG!', [12.68, 33, 13.4], [.5, 2, 3.5]] },
  robot: { label: 'Wind him up', said: () => 'Blech waves. He only does that for people he likes.' }, snowman: { label: 'Tip his hat', shot: 'snowman', said: n => HATS[n] }, tree: { label: 'Switch the lights', said: n => LIGHTS[n] },
  accordion: { label: 'Ask for a tune', said: () => mem.morning ? 'Both verses! Fritzl has been practicing.' : 'It stops halfway. He’ll have the rest any second now.', secs: () => mem.morning ? 16 : 9 },
  chestnut: { label: 'Shake the pan', said: () => 'One got away. The dog has been waiting all night for this.', word: ['pop!', [9.06, -4.5, 3.4], [.5, .8, 1.2]] }, post: { label: 'Post a letter', shot: 'post', said: () => 'It’s addressed to “Christmas Morning”. It knows the way.' },
};

function show(id, A) {
  const n = St.play(id, { T: A.secs?.() }); Mu.scene('do_' + id, id === 'accordion' && mem.morning ? 1 : 0); $('#card .text').textContent = A.said(n); if (A.word) for (const s of A.word[2]) spark(A.word[1], A.word[0], s);
}
let unfit = () => {}; function peer() {      // through the eyepiece
  close($('#card'), true); is.afterClose = () => { unfit(); stepBack(); if (is.begun) sendBird(2.4); }; open('#scope', '#unpeer'); Mu.puff();
  const fit = () => St.SKY.tan = .335 * innerHeight / 2 / ($('.eyepiece').offsetWidth / 2); St.peer(true, { still: calm, pass: () => { for (let i = 0; i < 14; i++) Mu.bell(i % 2 ? 2093 : 1760, i * .27, .05 * Math.sin((i + 1) / 15 * Math.PI)); } }); fit(); addEventListener('resize', fit); unfit = () => { removeEventListener('resize', fit); St.peer(false); };
}
function rideUp() {      // up the mountain in a red car, looking back
  const P = $('#ride p'), T = St.RIDE.T * 1000, LINES = [[.02, 'Going up! Mind the gap.'], [.3, 'There goes the noise. It gets very quiet up here.'], [.62, 'They all look so small. Even Blech.'], [.86, 'So this is why everyone goes up and nobody hurries down.']], timers = LINES.map(([k, t]) => setTimeout(() => { P.textContent = t; }, k * T)); P.textContent = '';
  close($('#card'), true); St.ride(true, calm); is.afterClose = () => { timers.forEach(clearTimeout); St.ride(false); Mu.quiet(); home(); if (is.begun) sendBird(2.4); }; open('#ride', '#unride'); Mu.scene('do_ride'); timers.push(setTimeout(() => { if (!$('#ride').hidden) close($('#ride')); }, T + 3500));
}

export function start() {
  document.querySelectorAll('.veil').forEach(v => { const b = v.querySelector('.close'); if (b) { b.onclick = () => close(v); if (v.id !== 'card') v.addEventListener('pointerdown', e => { if (e.target === v) close(v); }); } });
  addEventListener('keydown', e => {
    const v = busy(); if (!v) return;
    if (e.key === 'Escape' && (v.id === 'ride' || v.querySelector('.close'))) close(v);
    if (e.key === 'Tab' && v.id !== 'card') { const f = [...v.querySelectorAll('button')]; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  });
  $('#onward').onclick = () => { if (nextStop()) { lead(); return; } if (is.afterClose) { is.afterClose = null; drawWatch(true); } close($('#card')); theEnd(); };
  $('#peer').onclick = () => {
    const id = is.follow?.id, A = ACTS[id]; if (!A) return; if (A.run) { A.run(); return; } if (St.playing(id)) return;
    let wait = 0; if (A.shot) { const s = { ...SHOT[A.shot] }; s.d *= innerWidth <= 680 ? 1.35 : 1; if (Math.abs(goal.d - s.d) > .5 || Math.abs(goal.z - s.z) > .5) { Object.assign(goal, s); chase(id, is.follow.root, s); wait = (go() || 0) * 700; } }      // come closer first, so nobody misses it
    if (wait) { const n0 = seatN; $('#peer').disabled = true; setTimeout(() => { $('#peer').disabled = false; if (n0 === seatN && reading()) show(id, A); }, wait); } else show(id, A);
  };
  $('#unride').onclick = () => close($('#ride'));
  $('#unpeer').onclick = () => close($('#scope'));
}
