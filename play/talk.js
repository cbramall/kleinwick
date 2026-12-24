/* What villagers say to each other when nobody is asking. */
import { $, Al, calm, mem, voices } from './memory.js';
import { St, nearest } from './village.js';
import { is } from './state.js';
import { busyCard, hoverLine } from './pointer.js';

export const said = []; let talkAt = 9, talkN = Math.floor(Math.random() * 50), muttered = '';
export function speak(id, text, ms) { const o0 = nearest(id); if (!o0) return; const p = document.createElement('p'); p.textContent = text; $('#talk').append(p); const o = { who: o0, p, x: 0, y: 0 }; said.push(o); perch(o); requestAnimationFrame(() => p.classList.add('on')); setTimeout(() => p.classList.remove('on'), ms); setTimeout(() => { p.remove(); const i = said.indexOf(o); if (i >= 0) said.splice(i, 1); }, ms + 400); }
export function hush() { for (const o of said) o.p.remove(); said.length = 0; }      // off to see somebody: whoever was talking stops
export function perch(o) { const b = St.where(o.who), [x, y, ok] = St.screen(b.x, b.y, b.z + b.h * .55), w = o.p.offsetWidth, h = o.p.offsetHeight; o.x = Math.max(8, Math.min(innerWidth - w - 8, x + 4)); o.y = Math.max(8, y - h - 4); for (const q of said) { if (q === o) break; if (Math.abs(q.x - o.x) < 210 && Math.abs(q.y - o.y) < h + 6) o.y = q.y - h - 8; } o.p.style.translate = `${o.x}px ${o.y}px`; o.p.style.visibility = !ok || x < 0 || y < 0 || x > innerWidth || y > innerHeight ? 'hidden' : ''; }
export function gossip() {
  if (!is.begun || is.mode !== 'explore' || calm || is.secs < talkAt || said.length || busyCard() || is.quiet || is.diving || !$('#fin').hidden) return; talkAt = is.secs + 7 + Math.random() * 5; const T = mem.morning ? Al.DAWN : Al.TALK;
  for (let i = 0; i < T.length; i++) { const [a, x, b, y] = T[talkN++ % T.length]; if (nearest(a) && nearest(b)) { speak(a, x, 3000); setTimeout(() => { if (!busyCard() && !is.quiet && !is.diving) speak(b, y, 3200); }, 1700); return; } }
  const L = Object.keys(voices).filter(v => v !== muttered && nearest(v)); if (L.length) { muttered = L[Math.floor(Math.random() * L.length)]; speak(muttered, hoverLine(muttered), 3400); }      // up close, whoever is in view mutters to themselves
}
