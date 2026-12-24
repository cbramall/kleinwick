/* The pocket watch, and the notebook it opens. */
import { $, TAU, calm, clues, mem, nextStop } from './memory.js';
import { reading } from './pointer.js';
import { lead } from './robin.js';
import { close, open, openCard } from './cards.js';
import { again, explore } from './ways.js';

export function drawWatch(ding) {
  let s = '<svg viewBox="-60 -80 120 140"><circle cy="-66" r="9" fill="none" stroke="#e2ae50" stroke-width="4"/><rect x="-6" y="-60" width="12" height="10" rx="2" fill="#c98f35"/><circle r="54" fill="#e2ae50"/><circle r="47" fill="#fff6e2"/>';
  clues.forEach((c, i) => { const a = (i + 1) / clues.length * TAU, on = mem.found.includes(c.id), x = Math.sin(a) * 37, y = -Math.cos(a) * 37; s += on ? `<circle cx="${x}" cy="${y}" r="6.4" fill="#b3303a"/><circle cx="${x - 1.6}" cy="${y - 1.8}" r="1.6" fill="#ffd9c9"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="#cdb58e"/>`; });
  const n = mem.found.length, was = drawWatch.n ?? n, big = k => k * 360 / clues.length, small = k => -30 + 30 * k / clues.length; drawWatch.n = n;      // eleven o'clock at the start, five minutes a clue, midnight at the end
  s += `<g stroke-linecap="round" stroke="#3a2a2c"><path class="hand" d="M0 4V-19" stroke-width="5.5" transform="rotate(${small(n)})"/><path class="hand" d="M0 6V-31" stroke-width="3" transform="rotate(${big(n)})"/></g><circle r="4.5" fill="#b3303a"/></svg><span>Story so far</span>`;
  $('#watch').innerHTML = s; if (n > was && !calm) $('#watch').querySelectorAll('.hand').forEach((h, i) => h.animate([was, n].map(k => ({ transform: `rotate(${(i ? big : small)(k)}deg)` })), { duration: 900, easing: 'cubic-bezier(.3,1.5,.5,1)' })); $('#watch').setAttribute('aria-label', `Story so far. Open the notebook. ${mem.found.length} of ${clues.length} found.`); if (ding) { $('#watch').classList.remove('ding'); void $('#watch').offsetWidth; $('#watch').classList.add('ding'); $('#watch').classList.toggle('look', mem.found.length === 1); }
}
export const btn = (text, cls, fn) => { const b = document.createElement('button'); b.textContent = text; b.className = cls; b.onclick = fn; return b; };
export function sure(b, yes) { if (b.dataset.sure) { yes(); return; } const was = b.textContent; b.dataset.sure = 1; b.textContent = 'Clear my clues and restart?'; setTimeout(() => { delete b.dataset.sure; b.textContent = was; }, 5000); }      // ask once, without a second window

export function start() {
  $('#watch').onclick = () => {
    if (reading()) close($('#card'));
    $('#tally').textContent = mem.morning ? 'Morning came, and Odilie stayed for breakfast.' : 'Christmas morning has gone missing. Find out who took it, and why.';
    $('#hours').replaceChildren(...window.CHAPTERS.map((C, i) => {
      const li = document.createElement('li'), h = document.createElement('h3'), got = clues.filter(c => c.chapter === i && mem.found.includes(c.id)); h.textContent = got.length || nextStop()?.chapter === i ? C.name : '…'; li.append(h);
      for (const c of got) { const b = btn('', '', () => { close($('#book')); openCard(c.id); }); b.title = c.name; b.textContent = c.note; li.append(b); } return li;
    }));
    const row = [btn('Just explore', 'big soft', () => { close($('#book')); explore(); }), btn('Restart the mystery', 'big plain', e => sure(e.currentTarget, () => { close($('#book')); again(); }))];
    row.unshift(btn(nextStop() ? 'Follow the robin' : 'Bring back the morning', 'big', () => { close($('#book')); lead(); }));
    $('#bookrow').replaceChildren(...row); open('#book');
  };
}
