/* The village tour: a garland of glass baubles across the top. The Show guide button puts it up and takes it down, and nothing else does. Each one flies you somewhere, the robin
   hops along to sit on it, and a paper sign says what you are looking at. A bauble you have visited stays lit. */
import { $, Mu, calm, root, stage } from './memory.js';
import { is } from './state.js';
import { finger, go, goal, home } from './camera.js';
import { reading } from './pointer.js';
import { note } from './robin.js';
import { close } from './cards.js';

/* A stop: its name, the colour of its glass, a small picture, and the views it has: x, y, z, yaw, pitch, distance, and what the sign says. */
const STOPS = [
  ['Blech', '#2f8a86', '<path d="M23 31h18l-2-9H25Z" fill="#c8323c"/><path d="M20 31h24v3H20Z" fill="#fff4e0"/><rect x="21" y="34" width="22" height="19" rx="5" fill="#d9e2e6"/><path d="M21 46h22v2a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5Z" fill="#a9b8c2"/><circle cx="27.500" cy="41" r="3" fill="#2a2430"/><circle cx="36.500" cy="41" r="3" fill="#2a2430"/><path d="M28 48q4 3 8 0" stroke="#2a2430" stroke-width="1.800" fill="none" stroke-linecap="round"/>', [
    [6.5, 10.3, 7.4, .1, .14, 23, 'Blech, the tin giant. He has one job, and he’s doing it right now.'],
    [6.4, 10.3, 8.9, -.1, .05, 10, 'He’s holding the star up. Please don’t make him laugh.'],
    [5.4, 8.5, 5, .1, .1, 7, 'There’s a fire in his tummy, and a cat who pays no rent.']]],
  ['Great tree', '#b3303a', '<path d="M32 24 45 41H19Z" fill="#3f8f6a"/><path d="M32 32 48 53H16Z" fill="#2f7455"/><path d="m32 17 2 4.500 5 .5-3.700 3.200 1.100 4.800-4.400-2.500-4.400 2.500 1.100-4.800L25 22l5-.5Z" fill="#ffd66b"/><circle cx="27" cy="40" r="2" fill="#ffd66b"/><circle cx="36" cy="45" r="2" fill="#ff8c7a"/><circle cx="26" cy="49" r="2" fill="#8fd6e8"/>', [
    [0, 6.5, 6.8, 0, .15, 28, 'The great tree was here first. The village was built around it, for the view.'],
    [0, 3, 2, .2, .15, 7, 'Look closely at a bauble. You’re in there somewhere, only rounder.'],
    [-5, 3.4, 1, -.5, .3, 4.5, 'Nobody has shaken these presents. Everybody has thought about it.']]],
  ['Shops', '#3c6fae', '<path d="M19 36h26v17H19Z" fill="#8a5636"/><path d="M22 39h11v9H22Z" fill="#ffdf8a"/><path d="M36 39h6v14h-6Z" fill="#5b3424"/><path d="M17 27h30l2 9H15Z" fill="#fff4e0"/><path d="M23 27h6l-1 9h-7Zm12 0h6l2 9h-7Z" fill="#d23c46"/>', [
    [-4, 17, 8, -.1, .62, 30, 'Eight little shops, all open late. Very, very late.'],
    [-17.49, 3.61, 4.6, 1.54, .2, 12, 'The café. The hot chocolate has never once gone cold.'],
    [-15.99, 10.12, 4.6, 1.15, .2, 12, 'The sweet shop. One each. They’re counting.'],
    [-12.16, 15.59, 4.6, .77, .2, 12, 'The toy shop. Nothing moves in here at night. Officially.'],
    [-6.56, 19.23, 4.6, .38, .2, 12, 'The bookshop. Their bestseller has no last page.'],
    [0, 20.5, 4.6, 0, .2, 12, 'The clock shop, where nobody is quite sure of the time.'],
    [10, 16.4, 5, -1.18, .35, 10, 'The bakery. The buns are nearly ready. They’re always nearly ready.'],
    [14.8, 10.9, 4.4, -.4, .2, 10, 'The post office. One letter left, and it’s addressed to Morning.'],
    [17.37, 5.13, 4.6, -1.45, .2, 12, 'The florist is expecting tulips any day now.']]],
  ['Church', '#6b4a94', '<path d="M32 22c-9 0-9 10-10 17-.5 4-3 5-3 8h26c0-3-2.500-4-3-8-1-7-1-17-10-17Z" fill="#f2b84b"/><path d="M27 26c-2 4-2 10-3 15" stroke="#ffe9ae" stroke-width="2.500" stroke-linecap="round" fill="none"/><path d="M17 46h30v3.500H17Z" fill="#c98a35"/><circle cx="32" cy="52.500" r="3.500" fill="#c98a35"/><path d="M29 22a3 3 0 0 1 6 0" stroke="#c98a35" stroke-width="2.500" fill="none"/>', [
    [12.4, 31, 10.4, -.3, .1, 15, 'The bell is about to be very loud. Any second now.']]],
  ['Up the lane', '#2c3f7a', '<path d="M21 36h22v17H21Z" fill="#c9705a"/><path d="M29 43h6v10h-6Z" fill="#5b3424"/><path d="M23.500 39h4v5h-4Zm13 0h4v5h-4Z" fill="#ffdf8a"/><path d="M38 23h4v8h-4Z" fill="#8a5636"/><path d="M32 21 48 38H16Z" fill="#f4f8ff"/><path d="M32 27 42 38H22Z" fill="#d6e2f5"/>', [
    [-17, 31, 9, .3, .5, 42, 'Four houses at the top of the village, nearest the stars.'],
    [-29.6, 26.9, 9, .62, .4, 14, 'This one has the best view, and knows it.'],
    [-20.7, 29.7, 8.2, .1, .16, 8.5, 'Somebody in here has hung up their stocking. Twice.'],
    [-12.1, 32, 8.9, .14, .16, 7.6, 'Cocoa’s on. Socks are drying.'],
    [-2.4, 32.5, 8.6, .4, .35, 7.4, 'Everyone in here is pretending to be asleep.']]],
  ['Gondolas', '#d79a35', '<path d="M14 27 50 20" stroke="#4a2a20" stroke-width="2"/><path d="M32 24v9" stroke="#4a2a20" stroke-width="2.500"/><rect x="19" y="32" width="26" height="21" rx="6" fill="#c8323c"/><path d="M23 36h8v8h-8Zm10 0h8v8h-8Z" fill="#fff0bd"/><path d="M19 47h26v1.500H19Z" fill="#ffe2a0"/>', [
    [38, 24.5, 10.5, -.35, .15, 15, 'The gondola house. Mind the gap. It’s quite a gap.'],
    [36, 41, 17, -.3, .1, 13, 'They go up full and come down empty. There must be quite a party up there.'],
    [33, 22, 7, -.6, .3, 14, 'Forty steps down to the snow. Everyone says they’ll count them.'],
    [24.6, 21, 6.2, .2, .2, 11, 'The ski lodge. There’s soup, a fire, and a rule about boots.']]],
  ['Beer garden', '#3f7f4f', '<path d="M42 34h5a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-5" stroke="#e6eef2" stroke-width="3.500" fill="none"/><path d="M20 30h22v23H20Z" fill="#f0a52e"/><path d="M24 34v15m7-15v15m7-15v15" stroke="#ffd070" stroke-width="2.500" stroke-linecap="round"/><path d="M18 31c-2-5 3-8 6-6 2-5 10-5 12 0 4-3 10 1 8 6-2 3-5 1-6 3s-4 1-5-1-3 2-6 1-7 1-9-3Z" fill="#fff8e8"/>', [
    [29.6, 4, 2, .1, .62, 13, 'They keep raising their glasses. Nobody has managed a sip yet.'],
    [30, 7, 3, -.4, .25, 9, 'Herr Senf’s secret ingredient is sausage.'],
    [25.75, 2.4, 6.6, .1, .06, 13, 'A maypole in December. It isn’t late. It’s extremely early.'],
    [32.6, 3.8, 1.5, -.1, .25, 5, 'Every sausage gets a turn on the swing.']]],
  ['Pond', '#5aa7c9', '<path d="M23 22h12v12c0 3 9 2 11 7 1 3 0 5-1 5H23Z" fill="#fff8ee"/><path d="M23 22h12v4H23Z" fill="#c8323c"/><path d="M30 31h5m-5 4h6m-5 4h8" stroke="#c8323c" stroke-width="1.800" stroke-linecap="round"/><path d="M26 46v5m14-5v5M20 51h26q4 0 4-4" stroke="#40556b" stroke-width="2.800" fill="none" stroke-linecap="round"/>', [
    [-2, -10, 1, 0, .3, 14, 'Round the pond, nod, “Lovely evening.” Round the pond, nod, “Lovely evening.”'],
    [15.6, -11.9, 1, -.35, .4, 8, 'The bridge. It’s the best place in the village for looking at nothing in particular.']]],
  ['Woods', '#22505a', '<circle cx="41" cy="26" r="5.500" fill="#fff0bd"/><path d="M26 23 37 40H15Z" fill="#4c9a78"/><path d="M26 31 39 53H13Z" fill="#3b7f63"/><path d="M26 23l4.500 7-3 2-2-1.500-3 1.500L21.500 30Zm-6 18 3-4 3 3 4-3 3 5Z" fill="#f4f8ff"/><path d="M42 38 51 53H33Z" fill="#5fb08c"/><path d="m42 38 3.500 6-3-1-3.500 1Z" fill="#f4f8ff"/>', [
    [-11.9, -2.9, 2.2, .3, .1, 6.5, 'This little fir is practising to be the big one.'],
    [-28.6, -17.2, 3.4, .8, .15, 12, 'These three were whispering. They stopped when we came.'],
    [-21.5, -6.6, 3.5, .9, .12, 8, 'This one lost its leaves, so the village lent it some lights.'],
    [-24.5, -9.5, 3, 1.522, .25, 13, 'A cottage at the edge of the trees. Something smells of cinnamon.']]],
  ['Odds and ends', '#c4622d', '<path d="M26 24a6 6 0 0 1 12 0" stroke="#3a2a2c" stroke-width="2.500" fill="none"/><path d="M24 29h16l3 5H21Z" fill="#3a2a2c"/><path d="M23 34h18l-2 15H25Z" fill="#ffe08a"/><path d="M32 36c5 5 4 11 0 11s-5-6 0-11Z" fill="#ff9a3a"/><path d="M23 34h18M32 34v15" stroke="#3a2a2c" stroke-width="1.800"/><path d="M22 49h20v4H22Z" fill="#3a2a2c"/>', [
    [-6.8, 4.1, 1.1, -.2, .1, 5, 'The carolers know eleven carols, and sing the first line of one.'],
    [-14, -4.8, 1, .1, .15, 7, 'Herr Kugel would like it to stay December, personally.'],
    [-11.9, 5.4, 1.8, .963, .2, 6, 'Last-minute gifts. It’s been the last minute for ages.'],
    [8.9, -4.3, 1.9, .15, .25, 5.5, 'Herr Maroni’s chestnuts. Careful, they’re always hot.'],
    [17.4, -6.4, .7, .5, .3, 5, 'Everyone tells the bonfire their secrets. It does crackle a bit.'],
    [-12.8, -2.2, 1.6, 3.1, .15, 4.4, 'The signpost knows the way to everywhere. It has never been to any of it.'],
    [-5.2, -2.7, 2.7, .1, .06, 4.6, 'This lamp stays up all night, so that nobody else has to.']]],
];
const VIEWS = STOPS.flatMap((s, i) => s[3].map((v, j) => ({ i, j, at: v, says: v[6] }))), TUNE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const lit = new Set(), last = STOPS.map(() => -1); const LOW = -.08;      // on a phone the sign hangs under the garland, so everything sits a little lower in the picture
let cur = -1, bar, row, bird, sign, button, ends = false, wanted = false;
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

/* one length of garland, hanging from one bow to the next; the needles are drawn, so every length is a little different */
function swag(n) {
  let s = n * 7919 + 13; const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = u => [u * 92, 7 + 60 * u * (1 - u)]; let deep = '', pale = '', bulbs = '';
  for (let k = 0; k < 84; k++) { const u = r(), [x, y] = P(u), a = (r() - .5) * 2.5 + (r() < .5 ? 0 : Math.PI) + (1 - 2 * u) * .5, l = 5 + r() * 5, q = `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`; if (r() < .62) deep += q; else pale += q; }
  for (const [u, c] of [[.14, '#ffd66b'], [.33, '#ff7a68'], [.67, '#8fd6e8'], [.86, '#ffd66b']]) { const [x, y] = P(u); bulbs += `<circle cx="${x}" cy="${y + 3}" r="6" fill="${c}" opacity=".28"/><circle cx="${x}" cy="${y + 3}" r="2.600" fill="${c}"/>`; }
  return `<svg class="swag" viewBox="0 0 92 34" aria-hidden="true"><path d="M0 7Q46 37 92 7" fill="none" stroke="#1d3f34" stroke-width="7"/><path d="${deep}" stroke="#2c6350" stroke-width="2.200" stroke-linecap="round"/><path d="${pale}" stroke="#5a9a78" stroke-width="1.700" stroke-linecap="round"/>${bulbs}</svg>`;
}
const BOW = '<svg class="bow" viewBox="0 0 30 30" aria-hidden="true"><path d="m13 14-5 13 4-2 3 3 2-13Zm4 0 5 13-4-2-2 3-2-13Z" fill="#8d2130"/><path d="M15 12C9 3 1 4 2 11s8 7 13 3c5 4 12 4 13-3S21 3 15 12Z" fill="#d23c46"/><circle cx="15" cy="13" r="3.400" fill="#a3262f"/></svg>';
const glass = (c, art) => `<svg viewBox="0 0 64 72" aria-hidden="true"><circle class="halo" cx="32" cy="41" r="31" fill="#ffd98a"/><path d="M29 9a3 3 0 0 1 6 0" fill="none" stroke="#e7b451" stroke-width="2"/><rect x="26.500" y="9" width="11" height="7" rx="2" fill="#e7b451"/><circle cx="32" cy="41" r="26" fill="${c}"/><path d="M51 23a26 26 0 0 1-37 37 27 27 0 0 0 37-37Z" fill="#0a0e27" opacity=".26"/>${art}<path d="M13 35a20 20 0 0 1 10-12" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".75"/><circle cx="32" cy="41" r="26" fill="none" stroke="#ffe2a0" stroke-width="2"/></svg>`;

function perch(hop) {      // the robin sits on the bauble you are at
  const b = row.children[VIEWS[cur]?.i]; bird.classList.toggle('on', !!b); if (!b) return; bird.style.left = b.offsetLeft + b.offsetWidth / 2 + 'px'; if (hop && !calm) { bird.classList.remove('hop'); void bird.offsetWidth; bird.classList.add('hop'); }
  bar.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - bar.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
}
function show(n) {
  const from = VIEWS[cur]?.i; cur = (n + VIEWS.length) % VIEWS.length; const v = VIEWS[cur], [x, y, z, yaw, pitch, d] = v.at, fresh = !lit.has(v.i), wide = innerWidth / innerHeight; last[v.i] = v.j; lit.add(v.i);
  if (reading()) close($('#card'), true); home(); Object.assign(goal, { x, y, z, yaw, pitch, d: d * (wide < 1 && !/Shops|lane/.test(STOPS[v.i][0]) ? 1.3 : 1), sx: 0, sy: wide < 1 ? LOW : 0 }); go(); Mu.bell(TUNE[v.i], 0, .16); if (from === v.i) Mu.bell(TUNE[v.i] * 1.5, .09, .08);
  [...row.children].forEach((li, i) => { const b = li.querySelector('button'); b.classList.toggle('lit', lit.has(i)); i === v.i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
  sign.querySelector('b').textContent = STOPS[v.i][0]; sign.querySelector('span').textContent = v.says; sign.querySelector('i').innerHTML = STOPS[v.i][3].length > 1 ? STOPS[v.i][3].map((_, j) => `<u${j === v.j ? ' class="on"' : ''}></u>`).join('') : ''; sign.hidden = false; if (!calm) { sign.classList.remove('turn'); void sign.offsetWidth; sign.classList.add('turn'); } perch(from !== v.i);
  if (fresh && lit.size === STOPS.length && !ends) { ends = true; setTimeout(() => { if (is.mode !== 'explore') return; Mu.scene('do_tree'); note('Every bauble is lit. You’ve seen all of Kleinwick. It’s seen you, too.', 6500); }, calm ? 0 : 2600); }
}
function leave() { cur = -1; sign.hidden = true; bird.classList.remove('on'); row.querySelector('[aria-current]')?.removeAttribute('aria-current'); }

function guide(on) { wanted = on; button.textContent = on ? 'Hide guide' : 'Show guide'; button.setAttribute('aria-expanded', on); if (!on) leave(); Mu.bell(on ? 1047 : 784, 0, .1); }
export function tour(may) {      // every frame: may there be a guide just now (only while exploring), and has the visitor asked for it?
  if (button.hidden === may) button.hidden = !may; const on = may && wanted;
  if (bar.classList.contains('up') !== on) { bar.classList.toggle('up', on); bar.inert = !on; root.classList.toggle('touring', on); } if (is.mode !== 'explore' && lit.size) { leave(); lit.clear(); ends = false; last.fill(-1); row.querySelectorAll('.lit').forEach(b => b.classList.remove('lit')); }
  if (cur >= 0) { const [x, y, , , , d] = VIEWS[cur].at; if (is.follow || Math.hypot(goal.x - x, goal.y - y) > 5 || Math.abs(Math.log(goal.d / d)) > .8) leave(); } if (sign.classList.contains('up') !== on) sign.classList.toggle('up', on);
}
export function start() {
  bar = el('nav'); bar.id = 'tour'; bar.setAttribute('aria-label', 'A tour of Kleinwick'); bar.inert = true; const rail = el('div', 'rail'); row = el('ul');
  STOPS.forEach(([name, colour, art, views], i) => { const li = el('li', '', swag(i) + BOW + (i === STOPS.length - 1 ? BOW.replace('bow', 'bow end') : '')), b = el('button', '', glass(colour, art) + `<span>${name}</span>`); b.onclick = () => { const j = VIEWS[cur]?.i === i ? (VIEWS[cur].j + 1) % views.length : last[i] < 0 ? 0 : last[i]; show(VIEWS.findIndex(v => v.i === i && v.j === j)); }; li.append(b); row.append(li); });
  bird = el('div', 'bird'); bird.setAttribute('aria-hidden', 'true'); bird.append($('#lead .robin').cloneNode(true)); rail.append(row, bird); bar.append(rail);
  const arrow = (label, d, step) => { const b = el('button', 'step', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`); b.setAttribute('aria-label', label); b.title = label; b.onclick = () => show(cur + step); return b; };
  sign = el('section'); sign.id = 'sign'; sign.hidden = true; sign.setAttribute('aria-label', 'On the tour'); const says = el('p', '', '<b></b><span></span><i aria-hidden="true"></i>'); says.setAttribute('role', 'status'); sign.append(arrow('Back a bit', 'M15 5 8 12l7 7', -1), says, arrow('What’s next?', 'm9 5 7 7-7 7', 1));
  button = el('button', '', 'Show guide'); button.id = 'guide'; button.hidden = true; button.setAttribute('aria-expanded', false); button.setAttribute('aria-controls', 'tour'); button.onclick = () => guide(!wanted); $('#back').before(button);
  stage.after(bar, sign); addEventListener('resize', () => { if (cur >= 0) perch(); });
}
