/* What the visitor points at, and what a click does. */
import { $, Mu, byId, calm, clues, extras, mem, nextStop, stage, tip, voices } from './memory.js';
import { St, frame, nearest, slipping } from './village.js';
import { is } from './state.js';
import { finger, pushIn, seatN } from './camera.js';
import { hooray, ripple, spark, throwBall } from './sights.js';
import { said, speak } from './talk.js';
import { lead, note } from './robin.js';
import { ACTS, close, openCard } from './cards.js';
import { help, tunes } from './menus.js';

export let ptr = null, under = null, asked = 0, looking = false, shown = '', lineNo = {}, touchArmed = '';
export const busyCard = () => document.querySelector('.veil:not([hidden])'), busy = busyCard, modal = () => document.querySelector('.veil:not(#card):not([hidden])'), reading = () => !$('#card').hidden;
export function hoverLine(id) {
  if (mem.morning && window.MORNING_LINES[id]) return window.MORNING_LINES[id];
  if (id === 'star' && slipping()) return byId.star.slip;
  const h = new Date();
  if (id === 'clockshop' && ((h.getHours() === 23 && h.getMinutes() >= 58) || (h.getHours() === 0 && h.getMinutes() < 5))) return 'Close. So close.';
  if (id === 'clockshop' && h.getMonth() === 11 && h.getDate() === 25) return 'BACK ALREADY. (Merry Christmas.)';
  const c = byId[id]; if (c) return Array.isArray(c.hover) ? c.hover[Math.min(c.hover.length - 1, lineNo[id] || 0)] : c.hover;
  return voices[id] ? voices[id][1] : extras[id] ? extras[id][1] : '';
}
const nameOf = id => (byId[id] || {}).name || (voices[id] || extras[id] || [''])[0];
export function showTip(id, sx, sy) {
  if (id !== shown) { shown = id; tip.classList.toggle('on', !!id); }
  if (!id) return;
  const clue = is.mode === 'mystery', line = clue ? 'Follow the robin' : hoverLine(id), known = mem.found.includes(id) || mem.met.includes(id) || extras[id];
  if (tip.dataset.k !== line + known + finger) { tip.dataset.k = line + known + finger; tip.textContent = line; const s = document.createElement('small'); s.textContent = known ? nameOf(id) : 'poke gently'; if (!clue && ACTS[id]) s.textContent += ' · something to try'; if (finger) s.textContent += ' · tap again'; if (!clue) tip.append(s); }
  const w = tip.offsetWidth, h = tip.offsetHeight, edge = reading() && innerWidth > 680 ? $('#card .page').getBoundingClientRect().left : innerWidth, left = sx + w + 34 > edge; tip.classList.toggle('left', left);
  tip.style.translate = `${Math.max(8, left ? sx - w - 16 : sx + 20)}px ${Math.max(8, Math.min(innerHeight - h - 8, sy - h - 14))}px`;
}
export async function peek(t) { if (finger || looking || !ptr || t - asked < 60) return; looking = true; asked = t; try { const q = await St.pick(...ptr); if (ptr) under = q; } finally { looking = false; } }

function hop(q) {      // straight from one thing to the next, without going home in between
  const same = is.follow && is.follow.id === q.id && (!St.isMany(q.id) || is.follow.root == null || is.follow.root === q.root); if (same && /gondola/.test(q.id)) return; const last = is.afterClose && mem.found.length === clues.length && !mem.done, on = q.id && !same && !last;
  close($('#card'), on); if (on) poke(q.id, q);
}
function guide(id) {      // in the mystery there is only one way to go, and the robin says so
  const n = nextStop(); if (!n || id === 'robin' || id === n.id) { lead(); return; } Mu.chirp(); const b = $('#lead'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); if (!said.length) speak('robin', 'This way!', 2200);
}
export let kb = -1; export const list = [...clues.map(c => c.id), ...Object.keys(voices)];      // arrows walk from thing to thing, Enter looks closer

/* ---------- poking things ---------- */
const melody = ['tree', 'church', 'odilie', 'spinner']; let step = 0, cheered = -9e9;
export const perches = [[.9, 17.4], [19.6, -4.4], [4.4, -5.4], [-16.6, -3.4], [1.5, -1.4], [8.4, 29.5], [-9.5, 1.2], [22.4, -1.6]].map(([x, y]) => [x, y, St.ground(x, y) - .03]); let perchN = Math.floor(Math.random() * perches.length); export const seatCat = () => { [St.cat.x, St.cat.y, St.cat.z] = perches[perchN]; };
export function poke(id, q) {
  if (!id) { step = 0; throwBall(q.p, q.sky); return; }
  step = id === melody[step] ? step + 1 : id === melody[0] ? 1 : 0;
  if (step === 4) { step = 0; note('That’s it. That’s the second verse…'); Mu.sing(); return; }
  if (id === 'moon') { if (q.pond) ripple(q.p); note(q.pond ? extras.moon[1] : 'The other moon. This one’s the right way up.'); Mu.bell(392, 0, .18); return; }
  if (id === 'cat') { note(extras.cat[1]); spark([St.cat.x, St.cat.y, St.cat.z + 1.3], 'mrrp'); let n; do n = Math.floor(Math.random() * perches.length); while (n === perchN); perchN = n; is.hot = ''; under = null; setTimeout(seatCat, 260); return; }
  const f = frame(); let wait = 0;
  if ((id === 'star' || id === 'robot') && f > 122 && f < 150 && performance.now() - cheered > 4000) { cheered = performance.now(); hooray(); wait = 1700; }
  if (id === 'robin' && mem.found.includes('robin')) lineNo.robin = ((lineNo.robin || 0) + 1) % byId.robin.hover.length;
  is.diving = true; setTimeout(() => visit(id, q.root, .55), wait);
}
export async function visit(id, r, k, slow) {      // fly there, then open the card most of the way in
  is.diving = true; is.hot = ''; showTip(''); const n0 = seatN; if (id === 'robin') while (St.bird.busy) await new Promise(w => setTimeout(w, 60)); if (seatN !== n0) { is.diving = false; return; }
  const s = await pushIn(id, r, slow), n = seatN; setTimeout(() => { is.diving = false; if (n === seatN && !busyCard()) openCard(id, r); }, calm ? 0 : (s || 1) * 1000 * k);
}

export function start() {
  stage.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') ptr = [e.clientX, e.clientY]; kb = -1; });
  stage.addEventListener('pointerleave', () => { ptr = null; under = null; });
  stage.addEventListener('click', async e => {
    if (modal() || is.diving || !is.begun) return; if (is.dragged) { is.dragged = false; return; } if (!$('#tunes').hidden) { tunes(false); return; } if (!$('#help').hidden) { help(false); return; } const q = await St.pick(e.clientX, e.clientY); if (modal() || is.diving) return;
    if (is.mode === 'mystery') { if (!reading()) guide(q.id); return; }
    if (/gondola/.test(q.id)) { St.swing(q.root); Mu.scene('do_swing'); } if (reading()) { hop(q); return; }
    if (e.pointerType === 'touch') { ptr = [e.clientX, e.clientY]; under = q; if (q.id && q.id !== touchArmed) { touchArmed = q.id; return; } touchArmed = ''; } poke(q.id, q);
  });
  stage.addEventListener('keydown', e => { if (modal()) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); ptr = null; for (let i = 0; i < list.length; i++) { kb = (kb + d + list.length) % list.length; if (nearest(list[kb])) break; } } if (e.key === 'Enter' && kb >= 0) { const o = nearest(list[kb]); if (o) { const b = St.where(o); const q = { id: list[kb], root: o.root, p: [b.x, b.y, b.z] }; if (is.mode === 'mystery') { if (!reading()) guide(q.id); } else reading() ? hop(q) : poke(q.id, q); } } });
}
