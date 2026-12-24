/* The mystery game, played inside the live village. Stories live in stories.js, the 3D stage in stage.js. */
(async () => {
  'use strict';
  const $ = s => document.querySelector(s), TAU = Math.PI * 2, clues = window.CLUES, voices = window.VOICES, extras = window.EXTRAS;
  const stage = $('#c'), glow = $('#glow'), g = glow.getContext('2d'), Mu = window.Music, Al = window.Alive, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tip = $('#tip'), root = document.documentElement;
  const byId = Object.fromEntries(clues.map((c, i) => [c.id, { ...c, hour: i + 1 }])), hush = new URLSearchParams(location.search).has('test');

  /* ---------- memory (shared with the film version) ---------- */
  let mem = { found: [], met: [], done: false, morning: false };
  try { mem = { ...mem, ...JSON.parse(localStorage.getItem('kleinwick') || '{}') }; } catch { /* private window: play without saving */ }
  const save = () => { try { localStorage.setItem('kleinwick', JSON.stringify(mem)); } catch { /* fine */ } };

  /* ---------- the stage ---------- */
  let St; try { St = (await import('./stage.js')).default; } catch (e) { console.error(e); $('#go').textContent = 'The lamps won’t light'; $('#wait').textContent = 'This browser couldn’t draw the village. Try an up-to-date Chrome, Edge, Safari or Firefox on a computer.'; return; }
  let clock = 0, running = true; const frame = () => Math.floor(clock % 10 * 24);      // the night, in film frames
  const slipping = () => { const f = frame(); return f > 28 && f < 128; };
  const boxOf = (id, r) => { const o = St.find(id, r); return o && St.where(o); };
  function onScreen(b, room = 0) { const p = St.screen(b.x, b.y, b.z); return p[2] && p[0] > room && p[1] > room && p[0] < innerWidth - room && p[1] < innerHeight - room; }
  function nearest(id) { const L = St.all(id); let best = null, bd = 1e9; for (const o of L) { const b = St.where(o); if (!onScreen(b, 20)) continue; const c = St.cam.position, d = (b.x - c.x) ** 2 + (b.y - c.y) ** 2 + (b.z - c.z) ** 2; if (d < bd) { bd = d; best = o; } } return best; }
  const spring = t => calm ? 1 : 1 - Math.exp(-t * 7) * Math.cos(t * 17), FLAT = new Set(['tree', 'clockshop', 'bakery', 'post', 'florist', 'cafe', 'sweets', 'books', 'toys', 'church', 'lodge', 'fire', 'stall', 'pretzel', 'beer', 'maypole']);
  let hot = '', hotRoot = null, beacon = '', beaconEnd = 0, popId = '', popAt = 0;

  /* ---------- the camera ---------- */
  const goal = St.goal; let follow = null, hinted = false, seatN = 0;
  const away = () => Math.hypot(goal.x - St.HOME.x, goal.y - St.HOME.y) > 4 || Math.abs(goal.d - St.HOME.d) > 4 || Math.abs(goal.yaw) > .06 || Math.abs(goal.pitch - St.HOME.pitch) > .06;
  const go = slow => { if (calm) { St.snap(); return 0; } return St.fly(slow); };
  function home(slow) { seatN++; Object.assign(goal, St.HOME); follow = null; go(slow); }
  function chase(id, r, s) { const b = boxOf(id, r); follow = { id, root: r, dz: b ? s.z - b.z : 0 }; }
  function stepBack() { follow = null; Object.assign(goal, { sx: 0, sy: 0, d: Math.max(goal.d * 1.12, 8) }); go(); }      // stay close: only make room to look about
  async function pushIn(id, r) {      // fly to the seat with the best view, leaving room for the card
    const n = ++seatN, narrow = innerWidth <= 680; let s = await St.seat(id, r, narrow ? 0 : -.42, narrow ? .5 : 0, narrow ? 1.5 : 1); if (!s || n !== seatN) return;
    delete s.seen; Object.assign(goal, s); chase(id, r, s); return go();
  }
  $('#back').onclick = () => { if (reading()) close($('#card'), true); home(); stage.focus({ preventScroll: true }); };
  const hands = new Map(); let finger = matchMedia('(hover: none) and (pointer: coarse)').matches, mid = null, drag = null, dragged = false, pinch = 0, last = null, wheelP = null, wheelT = 0; const coast = {};
  function feel() { const t = performance.now(); if (last) { const dt = Math.max(4, t - last.t), m = Math.min(1, dt / 40); for (const n of ['x', 'y', 'yaw', 'pitch']) coast[n] = (coast[n] || 0) * (1 - m) + (goal[n] - last[n]) / dt * m; } last = { t, x: goal.x, y: goal.y, yaw: goal.yaw, pitch: goal.pitch }; }
  function pan(from, dx, dy) { const k = St.now.d * .00105 * (900 / innerHeight), c = Math.cos(goal.yaw), s = Math.sin(goal.yaw); goal.x = from.x - (dx * c + dy * -s * -1) * k; goal.y = from.y - (dx * s - dy * c) * k; goal.z += (St.ground(goal.x, goal.y) + 1.4 - goal.z) * .1; }
  stage.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; mid = null; hands.set(e.pointerId, [e.clientX, e.clientY]); dragged = hands.size > 1; if (modal() || diving) return; stage.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY, { ...goal }, e.button === 2 || e.shiftKey || hands.size > 1]; pinch = 0; });
  addEventListener('pointermove', e => {
    if (!hands.has(e.pointerId)) return; hands.set(e.pointerId, [e.clientX, e.clientY]); if (!drag || modal()) return;
    if (hands.size === 2) { const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!pinch) St.hold(18); if (mid) pan({ ...goal }, m[0] - mid[0], m[1] - mid[1]); mid = m; if (pinch) goal.d = Math.max(3, Math.min(100, goal.d * pinch / d)); pinch = d; follow = null; dragged = hinted = true; return; }
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (!dragged) { if (Math.hypot(dx, dy) <= 6) return; dragged = true; St.hold(18); drag = [e.clientX, e.clientY, { ...goal }, drag[3]]; last = null; for (const n in coast) coast[n] = 0; return; } if (!last) St.hold(18); hinted = true; if (drag[3] || !reading()) follow = null; stage.classList.add('drag'); if (drag[3]) pan(drag[2], dx, dy); else { goal.yaw = drag[2].yaw - dx * .0045; goal.pitch = drag[2].pitch + dy * .0035; } feel();
  });
  const letGo = e => { hands.delete(e.pointerId); if (drag && dragged && last && !modal()) { if (!calm && performance.now() - last.t < 60) for (const n of ['x', 'y', 'yaw', 'pitch']) { const m = n === 'x' || n === 'y' ? 5 : .3; goal[n] += Math.max(-m, Math.min(m, coast[n] * 95)); } St.hold(6); } last = null; drag = null; pinch = 0; stage.classList.remove('drag'); }; addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); stage.addEventListener('contextmenu', e => e.preventDefault());
  stage.addEventListener('wheel', e => {
    e.preventDefault(); if (modal() || diving) return; hinted = true; if (!reading()) follow = null; St.hold(7); const tw = performance.now(); if (tw - wheelT > 260) wheelP = under && !under.sky && !follow ? under.p : null; wheelT = tw; const k = Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0016)), d = goal.d; goal.d = Math.max(3, Math.min(100, d * k));
    if (k < 1 && wheelP && ptr) { const f = 1 - goal.d / d, p = wheelP; goal.x += (p[0] - goal.x) * f; goal.y += (p[1] - goal.y) * f; goal.z += (p[2] + .3 - goal.z) * f; goal.pitch += (.27 - goal.pitch) * f * .5; } if (k > 1 && goal.d > 70) for (const n of ['x', 'y', 'z', 'pitch']) goal[n] += (St.HOME[n] - goal[n]) * .15;
  }, { passive: false });
  const keys = new Set(); addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey && !modal() && 'wasdqe'.includes(e.key.toLowerCase())) keys.add(e.key.toLowerCase()); }); addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  function stroll(dt) { if (!keys.size || !begun || modal()) return; follow = null; St.hold(6); const v = dt * Math.max(5, goal.d * .7), f = (keys.has('w') - keys.has('s')) * v, r = (keys.has('d') - keys.has('a')) * v, c = Math.cos(goal.yaw), s = Math.sin(goal.yaw); goal.x += r * c - f * s; goal.y += r * s + f * c; goal.yaw += (keys.has('q') - keys.has('e')) * dt * 1.3; goal.z += (St.ground(goal.x, goal.y) + 1.4 - goal.z) * Math.min(1, dt * 3); if (goal.d > 45) goal.d += (45 - goal.d) * dt * 2; }

  /* ---------- floating words, ripples, snowballs, the thing that flies over ---------- */
  const floats = [];
  function float(el, p, ms, delay = 0) { const o = { el, p }; $('#sparks').append(el); floats.push(o); settle(o); setTimeout(() => { el.remove(); floats.splice(floats.indexOf(o), 1); }, ms + delay * 1000); }
  function settle(o) { const [x, y, ok] = St.screen(...o.p); o.el.style.left = x + 'px'; o.el.style.top = y + 'px'; o.el.style.visibility = ok ? '' : 'hidden'; }
  function spark(p, text, delay = 0) { const s = document.createElement('span'); s.textContent = text; s.style.animationDelay = delay + 's'; s.style.opacity = 0; float(s, p, 2100, delay); }
  function ripple(p) { for (let i = 0; i < 3; i++) setTimeout(() => { const s = document.createElement('i'), k = St.screen(...p)[3]; s.style.width = Math.max(60, Math.min(500, k * 3)) + 'px'; float(s, p, 1700); }, i * 260); }
  function hooray() { let i = 0; for (const [id, L] of St.people) for (const o of L) { if (!o.root || ['key', 'star', 'robot', 'tummy', 'gondola', 'redgondola', 'grill', 'horse'].includes(id)) continue; const b = St.where(o); if (!onScreen(b) || i > 24) continue; spark([b.x, b.y, b.z + b.h * .6], id === 'dog' ? 'woof!' : ['hooray!', 'HOORAY!', 'hurrah!'][i % 3], (i++) * .04); } [0, .09, .18, .3].forEach((d, i) => Mu.bell([523, 659, 784, 1047][i], d, .16)); }
  const balls = []; let thrown = 0, sleigh = null, nextSleigh = 28, secs = 0;
  function throwBall(p, sky) { const c = St.cam, r = [c.matrixWorld.elements[0], c.matrixWorld.elements[1], c.matrixWorld.elements[2]], u = [c.matrixWorld.elements[4], c.matrixWorld.elements[5], c.matrixWorld.elements[6]], q = c.position, L = St.look, from = [0, 1, 2].map(i => q.getComponent(i) + L.getComponent(i) * 1.6 + r[i] * .5 - u[i] * .9), d = Math.hypot(...p.map((v, i) => v - from[i])); balls.push({ from, p, sky, t: 0, T: Math.min(1.1, .3 + d * .012), up: d * .13, bits: null }); if (++thrown % 5 === 0) setTimeout(() => { if (!busyCard()) splat(); }, 1500); }
  function splat() { const n = 9, blob = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = 28 + Math.random() * 19; return `<circle cx="${50 + Math.cos(a) * r * .62}" cy="${50 + Math.sin(a) * r * .62}" r="${9 + Math.random() * 11}"/><circle cx="${50 + Math.cos(a + .3) * r * .98}" cy="${50 + Math.sin(a + .3) * r * .98}" r="${1.5 + Math.random() * 3}"/>`; }).join(''); $('#splat').innerHTML = `<svg viewBox="-10 -10 120 120" style="left:${34 + Math.random() * 32}%;top:${34 + Math.random() * 20}%"><defs><radialGradient id="sg" gradientUnits="userSpaceOnUse" cx="46" cy="42" r="52"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#e9f0ff" stop-opacity=".96"/><stop offset="1" stop-color="#b9caf2" stop-opacity=".7"/></radialGradient><filter id="sf" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="${Math.floor(Math.random() * 99)}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="13" result="d"/><feDiffuseLighting in="n" surfaceScale="2.4" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting><feComposite in="l" in2="d" operator="in" result="t"/><feBlend in="t" in2="d" mode="multiply"/></filter></defs><g fill="url(#sg)" filter="url(#sf)"><circle cx="50" cy="50" r="23"/>${blob}</g></svg>`; Mu.puff(.5, 700); note('The Snowball War has noticed you.'); setTimeout(() => { $('#splat').textContent = ''; }, 3700); }
  function dot(x, y, r, col = '#f6f9ff') { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function paint(now, dt) {
    const dpr = Math.min(2, devicePixelRatio || 1), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr); if (glow.width !== cw || glow.height !== ch) { glow.width = cw; glow.height = ch; } g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const calling = beacon && now < beaconEnd && !busyCard(), id = calling ? beacon : hot, r = calling ? null : hotRoot; if (id + r !== popId) { popId = id + r; popAt = now; if (id && !FLAT.has(id)) Mu.puff(.03, 2400); }
    St.hover(id === 'moon' ? '' : id, r, id && !FLAT.has(id) ? 1 + (id === 'robot' ? .02 : .07) * spring((now - popAt) / 1000) : 1, calling ? .6 + .4 * Math.sin(now / 160) : 1);
    if (calling) { const b = boxOf(beacon); if (b) { const p = St.screen(b.x, b.y, b.z), q = (now / 900) % 1; g.strokeStyle = '#ffe2a0'; for (const k of [q, (q + .5) % 1]) { g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], 14 + k * 60, 0, TAU); g.stroke(); } g.globalAlpha = 1; } }
    if (begun) secs += dt; if (!begun || calm) { balls.length = 0; return; }
    if (!mem.morning && !sleigh && secs > nextSleigh && !busyCard()) { const q = St.cam.position, L = St.look, l = Math.hypot(L.x, L.y) || 1, f = [L.x / l, L.y / l], D = Math.max(34, Math.min(64, St.now.d * .72)), up = q.z + D * Math.tan(Math.asin(L.z) + .36 * St.cam.fov * Math.PI / 360); sleigh = { t: 0, c: [q.x + f[0] * D, q.y + f[1] * D], z: Math.max(12, St.ground(q.x + f[0] * D, q.y + f[1] * D) + 12, up - 4), f, dust: [] }; for (let i = 0; i < 14; i++) Mu.bell(i % 2 ? 2093 : 2349, i * .3, .018 * Math.sin((i + 1) / 15 * Math.PI) + .002); }
    if (sleigh) { sleigh.t += dt / 6.5; if (sleigh.t >= 1) { sleigh = null; nextSleigh = secs + 70 + Math.random() * 40; const w = ['snowball', 'skater', 'pair', 'carolers', 'odilie', 'chestnut'].find(nearest); if (w && !busyCard()) speak(w, 'Did anyone else see that?', 3600); } else { const at = t => { const u = (t - .5) * 110, s = sleigh; return St.screen(s.c[0] + s.f[1] * u - s.f[0] * u * .1, s.c[1] - s.f[0] * u - s.f[1] * u * .1, s.z + t * 9 + Math.sin(t * 11) * 1.1); }; Al.sleigh(g, sleigh, at); } }
    for (const b of balls) { b.t += dt; const k = Math.min(1, b.t / b.T), at = b.from.map((v, i) => v + (b.p[i] - v) * k); at[2] += Math.sin(k * Math.PI) * b.up; const [x, y, ok, m] = St.screen(...at); if (k < 1) { if (ok) { const R = Math.max(2.5, Math.min(60, m * .13)); dot(x, y, R, '#c9d6f5'); dot(x - R * .2, y - R * .25, R * .78, '#f8faff'); } }
      else if (!b.sky) { if (!b.bits) { b.bits = Array.from({ length: 18 }, () => [Math.random() * TAU, .6 + Math.random() * 2.2, .02 + Math.random() * .05]); St.splat(b.p); Mu.puff(.3, 1300); spark([b.p[0], b.p[1], b.p[2] + .4], ['paff!', 'piff!', 'flump', 'poff!'][Math.floor(Math.random() * 4)]); } const q = b.t - b.T; g.globalAlpha = Math.max(0, 1 - q / .7); for (const [a, v, r] of b.bits) dot(x + Math.cos(a) * v * q * m, y + (Math.sin(a) * v * q * .6 - 1.8 * q + 4.4 * q * q) * m, Math.max(1.2, r * m)); g.globalAlpha = 1; } }
    while (balls.length && balls[0].t > balls[0].T + .8) balls.shift();
  }

  /* ---------- small talk ---------- */
  const said = []; let talkAt = 9, talkN = Math.floor(Math.random() * 50), muttered = '';
  function speak(id, text, ms) { const o0 = nearest(id); if (!o0) return; const p = document.createElement('p'); p.textContent = text; $('#talk').append(p); const o = { who: o0, p, x: 0, y: 0 }; said.push(o); perch(o); requestAnimationFrame(() => p.classList.add('on')); setTimeout(() => p.classList.remove('on'), ms); setTimeout(() => { p.remove(); said.splice(said.indexOf(o), 1); }, ms + 400); }
  function perch(o) { const b = St.where(o.who), [x, y, ok] = St.screen(b.x, b.y, b.z + b.h * .55), w = o.p.offsetWidth, h = o.p.offsetHeight; o.x = Math.max(8, Math.min(innerWidth - w - 8, x + 4)); o.y = Math.max(8, y - h - 4); for (const q of said) { if (q === o) break; if (Math.abs(q.x - o.x) < 210 && Math.abs(q.y - o.y) < h + 6) o.y = q.y - h - 8; } o.p.style.translate = `${o.x}px ${o.y}px`; o.p.style.visibility = !ok || x < 0 || y < 0 || x > innerWidth || y > innerHeight ? 'hidden' : ''; }
  function gossip() {
    if (!begun || calm || secs < talkAt || said.length || busyCard() || quiet || diving) return; talkAt = secs + 7 + Math.random() * 5; const T = mem.morning ? Al.DAWN : Al.TALK;
    for (let i = 0; i < T.length; i++) { const [a, x, b, y] = T[talkN++ % T.length]; if (nearest(a) && nearest(b)) { speak(a, x, 3000); setTimeout(() => { if (!busyCard() && !quiet) speak(b, y, 3200); }, 1700); return; } }
    const L = Object.keys(voices).filter(v => v !== muttered && nearest(v)); if (L.length) { muttered = L[Math.floor(Math.random() * L.length)]; speak(muttered, hoverLine(muttered), 3400); }      // up close, whoever is in view mutters to themselves
  }

  /* ---------- where the pointer is ---------- */
  let ptr = null, under = null, asked = 0, looking = false, shown = '', lineNo = {}, touchArmed = '', diving = false;
  const busyCard = () => document.querySelector('.veil:not([hidden])'), busy = busyCard, modal = () => document.querySelector('.veil:not(#card):not([hidden])'), reading = () => !$('#card').hidden;
  function hoverLine(id) {
    if (mem.morning && window.MORNING_LINES[id]) return window.MORNING_LINES[id];
    if (id === 'star' && slipping()) return byId.star.slip;
    const h = new Date();
    if (id === 'clockshop' && ((h.getHours() === 23 && h.getMinutes() >= 58) || (h.getHours() === 0 && h.getMinutes() < 5))) return 'Close. So close.';
    if (id === 'clockshop' && h.getMonth() === 11 && h.getDate() === 25) return 'BACK ALREADY. (Merry Christmas.)';
    if (id === 'odilie' && mem.found.includes('pim') && !mem.found.includes('odilie')) return 'Those mittens! Are you a friend of Pim’s?';
    const c = byId[id]; if (c) return Array.isArray(c.hover) ? c.hover[Math.min(c.hover.length - 1, lineNo[id] || 0)] : c.hover;
    return voices[id] ? voices[id][1] : extras[id] ? extras[id][1] : '';
  }
  const nameOf = id => (byId[id] || {}).name || (voices[id] || extras[id] || [''])[0];
  function showTip(id, sx, sy) {
    if (id !== shown) { if (id) pluck(id); shown = id; tip.classList.toggle('on', !!id); }
    if (!id) return;
    const line = hoverLine(id), known = mem.found.includes(id) || mem.met.includes(id) || extras[id];
    if (tip.dataset.k !== line + known + finger) { tip.dataset.k = line + known + finger; tip.textContent = line; const s = document.createElement('small'); s.textContent = known ? nameOf(id) : byId[id] ? 'has something to tell you' : 'poke gently'; if (finger) s.textContent += ' · tap again'; tip.append(s); }
    const w = tip.offsetWidth, h = tip.offsetHeight, edge = reading() && innerWidth > 680 ? $('#card .page').getBoundingClientRect().left : innerWidth, left = sx + w + 34 > edge; tip.classList.toggle('left', left);
    tip.style.translate = `${Math.max(8, left ? sx - w - 16 : sx + 20)}px ${Math.max(8, Math.min(innerHeight - h - 8, sy - h - 14))}px`;
  }
  async function peek(t) { if (finger || looking || !ptr || t - asked < 60) return; looking = true; asked = t; try { const q = await St.pick(...ptr); if (ptr) under = q; } finally { looking = false; } }
  stage.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') ptr = [e.clientX, e.clientY]; kb = -1; }); stage.addEventListener('pointerleave', () => { ptr = null; under = null; });
  stage.addEventListener('click', async e => {
    if (modal() || diving || !begun) return; if (dragged) { dragged = false; return; } if (!$('#tunes').hidden) { tunes(false); return; } if (!$('#help').hidden) { help(false); return; } const q = await St.pick(e.clientX, e.clientY); if (modal() || diving) return;
    if (reading()) { hop(q); return; }
    if (e.pointerType === 'touch') { ptr = [e.clientX, e.clientY]; under = q; if (q.id && q.id !== touchArmed) { touchArmed = q.id; return; } touchArmed = ''; } poke(q.id, q);
  });
  function hop(q) {      // straight from one thing to the next, without going home in between
    const same = follow && follow.id === q.id && (!St.isMany(q.id) || follow.root == null || follow.root === q.root), last = afterClose && mem.found.length === clues.length && !mem.done, on = q.id && !same && !last;
    close($('#card'), on); if (on) poke(q.id, q);
  }
  let kb = -1; const list = [...clues.map(c => c.id), ...Object.keys(voices)];      // arrows walk from thing to thing, Enter looks closer
  stage.addEventListener('keydown', e => { if (modal()) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); ptr = null; for (let i = 0; i < list.length; i++) { kb = (kb + d + list.length) % list.length; if (nearest(list[kb])) break; } } if (e.key === 'Enter' && kb >= 0) { const o = nearest(list[kb]); if (o) { const b = St.where(o); const q = { id: list[kb], root: o.root, p: [b.x, b.y, b.z] }; reading() ? hop(q) : poke(q.id, q); } } });

  /* ---------- poking things ---------- */
  const melody = ['tree', 'church', 'odilie', 'spinner']; let step = 0, cheered = -9e9;
  const perches = [[.9, 17.4], [19.6, -4.4], [4.4, -5.4], [-16.6, -3.4], [1.5, -1.4], [8.4, 29.5], [-9.5, 1.2], [22.4, -1.6]].map(([x, y]) => [x, y, St.ground(x, y) - .03]); let perchN = Math.floor(Math.random() * perches.length); const seatCat = () => { [St.cat.x, St.cat.y, St.cat.z] = perches[perchN]; };
  function poke(id, q) {
    if (!id) { step = 0; throwBall(q.p, q.sky); return; }
    step = id === melody[step] ? step + 1 : id === melody[0] ? 1 : 0;
    if (step === 4) { step = 0; note('That’s it. That’s the second verse…'); Mu.sing(); return; }
    if (id === 'moon') { if (q.pond) ripple(q.p); note(q.pond ? extras.moon[1] : 'The other moon. This one’s the right way up.'); Mu.bell(392, 0, .18); return; }
    if (id === 'cat') { note(extras.cat[1]); spark([St.cat.x, St.cat.y, St.cat.z + 1.3], 'mrrp'); let n; do n = Math.floor(Math.random() * perches.length); while (n === perchN); perchN = n; hot = ''; under = null; setTimeout(seatCat, 260); return; }
    const f = frame(); let wait = 0;
    if ((id === 'star' || id === 'robot') && f > 122 && f < 150 && performance.now() - cheered > 4000) { cheered = performance.now(); hooray(); wait = 1700; }
    if (id === 'robin' && mem.found.includes('robin')) lineNo.robin = ((lineNo.robin || 0) + 1) % byId.robin.hover.length;
    diving = true; setTimeout(() => { hot = ''; showTip(''); pushIn(id, q.root).then(s => setTimeout(() => { diving = false; if (!busyCard()) openCard(id, q.root); }, calm ? 0 : (s || 1) * 550)); }, wait);
  }
  let noteT; function note(t, ms = 4200) { const n = $('#note'); n.textContent = t; n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), ms); }

  /* ---------- cards ---------- */
  let returnTo = null, afterClose = null;
  function open(sel, focus) { returnTo = document.activeElement; hot = ''; showTip(''); $(sel).hidden = false; $(focus || sel + ' .close').focus({ preventScroll: true }); }
  function close(v, stay) { v.hidden = true; if (v.id === 'card' && !stay) stepBack(); (returnTo && returnTo.isConnected ? returnTo : stage).focus({ preventScroll: true }); const f = afterClose; afterClose = null; if (f) f(); }
  document.querySelectorAll('.veil').forEach(v => { const b = v.querySelector('.close'); if (b) { b.onclick = () => close(v); if (v.id !== 'card') v.addEventListener('pointerdown', e => { if (e.target === v) close(v); }); } });
  addEventListener('keydown', e => {
    const v = busy(); if (!v) return;
    if (e.key === 'Escape' && v.querySelector('.close')) close(v);
    if (e.key === 'Tab' && v.id !== 'card') { const f = [...v.querySelectorAll('button')]; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  });
  /* The photograph on each card is taken there and then, and develops while you read. */
  let shot = null; const album = {};
  function portrait(id, r) { const i = $('#card .portrait i'), c = $('#card .portrait canvas'); i.dataset.id = id; c.classList.remove('dev'); c.getContext('2d').clearRect(0, 0, c.width, c.height); if (album[id]) { c.getContext('2d').drawImage(album[id], 0, 0); requestAnimationFrame(() => c.classList.add('dev')); } shot = { id, root: r, at: performance.now() + (calm ? 200 : 900) }; }
  function snapshot(now) { if (!shot || now < shot.at) return; if (St.flying) { shot.at = now + 350; return; } const { id, root: r } = shot, b = boxOf(id, r); shot = null; if (!b || $('#card').hidden) return; const [x, y, ok, m] = St.screen(b.x, b.y, b.z), c = $('#card .portrait canvas'), s = Math.max(120, Math.min(Math.max(b.w * .9, b.h) * m * 1.3, innerHeight * .95, innerWidth * .6)); if (!ok) return; const cx = Math.max(s / 2, Math.min(innerWidth - s / 2, x)), cy = Math.max(s / 2, Math.min(innerHeight - s / 2, y)); c.getContext('2d').clearRect(0, 0, c.width, c.height); St.grab(cx, cy, s, c); const k = document.createElement('canvas'); k.width = k.height = c.width; k.getContext('2d').drawImage(c, 0, 0); album[id] = k; Mu.puff(.12, 3000); c.classList.add('dev'); }
  function openCard(id, r) {
    const c = byId[id], v = voices[id]; if (!c && !v) return; const fresh = c && !mem.found.includes(id), q = s => $('#card ' + s); diving = false; if (!follow || follow.id !== id) pushIn(id, r);
    if (c) { if (fresh) mem.found.push(id); } else if (!mem.met.includes(id)) mem.met.push(id); save();
    $('#cardname').textContent = c ? c.name : v[0]; q('.sub').textContent = c ? c.sub : '“' + v[1] + '”';
    q('.text').replaceChildren(...(c ? c.text : [v[2]]).map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
    q('.clue').hidden = q('.next').hidden = !c; if (c) { q('.clue').textContent = c.clue; q('.next').textContent = 'Psst… ' + c.next; }
    $('#hour').textContent = c ? `${c.hour} o’clock` : 'a small voice'; portrait(id, r); open('#card'); Mu.puff();
    if (fresh) { afterClose = () => { drawWatch(true); Mu.bell(784); Mu.bell(1175, .12, .14); const n = clues.length - mem.found.length; if (!n) { if (!mem.done) setTimeout(theEnd, 1300); } else note(n === 1 ? 'One hour left on the watch…' : id === 'pim' ? 'Pim gives your mitten a very serious high five.' : `${mem.found.length} of 12. The watch goes tick.`); }; }
  }

  /* ---------- watch and notebook ---------- */
  function drawWatch(ding) {
    let s = '<svg viewBox="-60 -80 120 140"><circle cy="-66" r="9" fill="none" stroke="#e2ae50" stroke-width="4"/><rect x="-6" y="-60" width="12" height="10" rx="2" fill="#c98f35"/><circle r="54" fill="#e2ae50"/><circle r="47" fill="#fff6e2"/>';
    clues.forEach((c, i) => { const a = (i + 1) / 12 * TAU, on = mem.found.includes(c.id), x = Math.sin(a) * 37, y = -Math.cos(a) * 37; s += on ? `<circle cx="${x}" cy="${y}" r="6.4" fill="#b3303a"/><circle cx="${x - 1.6}" cy="${y - 1.8}" r="1.6" fill="#ffd9c9"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="#cdb58e"/>`; });
    const a = mem.morning ? 0 : -6 + 6 * mem.found.length / 12;
    s += `<g stroke-linecap="round" stroke="#3a2a2c"><path d="M0 4V-20" stroke-width="5" transform="rotate(${mem.morning ? 0 : -1})"/><path d="M0 6V-30" stroke-width="3" transform="rotate(${a})"/></g><circle r="4.5" fill="#b3303a"/><text y="21" text-anchor="middle" font-size="13" font-weight="700" fill="#84594d">${mem.found.length}/12</text></svg>`;
    $('#watch').innerHTML = s; $('#watch').setAttribute('aria-label', `Open the notebook. ${mem.found.length} of 12 found.`); if (ding) { $('#watch').classList.remove('ding'); void $('#watch').offsetWidth; $('#watch').classList.add('ding'); }
  }
  const btn = (text, cls, fn) => { const b = document.createElement('button'); b.textContent = text; b.className = cls; b.onclick = fn; return b; };
  $('#watch').onclick = () => {
    if (reading()) close($('#card'));
    $('#tally').textContent = `${mem.found.length} of 12 secrets, and ${mem.met.length} of ${Object.keys(voices).length} small voices met.`;
    $('#hours').replaceChildren(...clues.map((c, i) => {
      const li = document.createElement('li'), on = mem.found.includes(c.id), b = btn('', on ? '' : 'lost', () => { close($('#book')); if (on) openCard(c.id); else show(c.id); }), n = document.createElement('b');
      const hint = clues.find(o => o.to === c.id && mem.found.includes(o.id)); n.textContent = i + 1; b.append(n, on ? c.name : hint ? hint.next : 'Not found yet. Give me a hint?'); li.append(b); return li;
    }));
    const row = [btn('Forget everything', 'link', e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Really forget everything? Even the dog?'; return; } mem = { found: [], met: [], done: false, morning: false }; save(); setMorning(false); drawWatch(); close($('#book')); note('Who are you? Lovely to meet you.'); })];
    if (mem.found.length === 12) row.unshift(btn(mem.morning ? 'Back to Christmas Eve' : 'Talk to the robin again', 'big', () => { close($('#book')); if (mem.morning) { setMorning(false); say('Tick. There we are. Christmas Eve, again.'); } else theEnd(); }));
    $('#bookrow').replaceChildren(...row); open('#book');
  };
  function show(id) { home(); beacon = id; beaconEnd = performance.now() + 7000; note('Something over there is glowing…'); }
  /* ---------- the ending ---------- */
  function theEnd() { if (busyCard()) { setTimeout(theEnd, 900); return; } open('#end', '#give'); Mu.bell(988, 0, .16); Mu.bell(1319, .15, .12); }
  let capT; function say(t, ms = 6500) { const c = $('#caption'); c.textContent = t; c.classList.add('on'); clearTimeout(capT); return new Promise(r => capT = setTimeout(() => { c.classList.remove('on'); setTimeout(r, 900); }, ms)); }
  function setMorning(on) { mem.morning = on; root.classList.toggle('morning', on); St.dawn = on ? 1 : 0; Mu.second(on); save(); drawWatch(); }
  $('#stay').onclick = () => { mem.done = true; save(); close($('#end')); say('Quite right. There’s no hurry.'); setTimeout(() => { const b = boxOf('robin'); if (b) spark([b.x, b.y, b.z + 1], 'wink'); }, 1800); };
  $('#give').onclick = async () => {      // the night stops, twelve bells, and the sun comes up while the camera takes a slow walk
    mem.done = true; close($('#end')); running = false; quiet = true; Mu.pause(true); home(); say('The snow hangs still, for one breath.', 2600); for (let i = 0; i < 12; i++) { Mu.bell(196, 2.6 + i * .62, .3); Mu.bell(392, 2.6 + i * .62, .13); }
    const wait = ms => new Promise(r => setTimeout(r, ms)), look = async (id, sx = 0) => { const s = await St.seat(id, null, sx, -.1, 1.15); if (s) { delete s.seen; Object.assign(goal, s); chase(id, null, s); go(1.4); } };
    await wait(5200); setMorning(true); running = true; await wait(5000); quiet = false; Mu.pause(false); Mu.second(true); Mu.sing();
    look('accordion'); await say('And Fritzl found the second verse.', 5200); look('odilie'); await say('Odilie, who only ever needed somebody to ask, stayed.', 6200); look('redgondola'); await say('The gondola left on time, carrying one suitcase and nobody at all.', 7000); home(1.4); say('Merry Christmas from Kleinwick.', 6000);
  };

  /* ---------- music menu ---------- */
  let quiet = false, pl = 0; const scale = [784, 880, 988, 1175, 1319, 1568];
  function pluck(id) { if (performance.now() - pl > 90) { pl = performance.now(); Mu.bell(scale[(id.length * 3 + id.charCodeAt(0)) % 6], 0, .04); } }
  function help(show) { const was = !$('#help').hidden; $('#help').hidden = !show; $('#info').setAttribute('aria-expanded', show); if (show) { tunes(false); $('#help').focus({ preventScroll: true }); } else if (was) $('#info').focus(); }      // how to get about, any time
  $('#info').onclick = () => help($('#help').hidden);
  function tunes(show) { if (show) help(false); const was = !$('#tunes').hidden; $('#tunes').hidden = !show; $('#sound').setAttribute('aria-expanded', show); if (show) $('#tracks [aria-checked="true"]').focus(); else if (was) $('#sound').focus(); }
  function drawTunes() {
    const ids = Object.keys(Mu.TRACKS); $('#tracks').replaceChildren(...ids.map(id => { const b = btn(Mu.TRACKS[id].name, '', () => choose(id)), s = document.createElement('small'), on = Mu.prefs.track === id; s.textContent = Mu.TRACKS[id].by; b.append(s); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; return b; }));
    const off = Mu.prefs.track === 'none' || !Mu.prefs.vol; $('#sound').classList.toggle('off', off); $('#sound').title = off ? 'Music is off' : 'Playing: ' + Mu.TRACKS[Mu.prefs.track].name;
  }
  function choose(id) { Mu.wake(); if (id !== 'none') lastTune = id; Mu.pick(id); drawTunes(); if (!$('#tunes').hidden) $('#tracks [aria-checked="true"]').focus(); }
  let lastTune = Mu.prefs.track === 'none' ? 'song' : Mu.prefs.track;
  $('#tracks').addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const ids = Object.keys(Mu.TRACKS); choose(ids[(ids.indexOf(Mu.prefs.track) + d + ids.length) % ids.length]); });
  $('#sound').onclick = () => { Mu.wake(); tunes($('#tunes').hidden); }; $('#vol').value = Mu.prefs.vol * 100; $('#sfx').checked = Mu.prefs.sfx;
  $('#vol').oninput = e => { Mu.prefs.vol = e.target.value / 100; Mu.apply(); drawTunes(); }; $('#sfx').onchange = e => { Mu.prefs.sfx = e.target.checked; Mu.apply(); };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && begun && !modal() && !diving && away()) $('#back').click(); if (busy()) return; if (e.key === 'Escape') { if (!$('#tunes').hidden) tunes(false); else if (!$('#help').hidden) help(false); else if (away()) $('#back').click(); } if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && begun) { choose(Mu.prefs.track === 'none' ? lastTune : 'none'); note(Mu.prefs.track === 'none' ? 'Hush. Just the snow.' : 'Now playing: ' + Mu.TRACKS[Mu.prefs.track].name); } });
  /* ---------- the loop ---------- */
  let eves = 0, prev = performance.now(), begun = false, slow = 0, count = 0, q = 1;
  function newEve() { eves++; if (begun && [6, 30, 100].includes(eves) && !busyCard()) note(`You have now been here for ${eves} Christmas Eves.`); }
  function step1(t) {
    const real = (t - prev) / 1000, dt = Math.min(.1, Math.max(0, real)); prev = t; if (running && !document.hidden) { const e = Math.floor(clock / 10); clock += dt; if (Math.floor(clock / 10) > e) newEve(); } stroll(dt);
    if (follow) { const b = boxOf(follow.id, follow.root); if (b) { if (!St.flying && Math.hypot(b.x - goal.x, b.y - goal.y) > 6) follow = null; else { goal.x = b.x; goal.y = b.y; goal.z = b.z + follow.dz; } } }
    if (!begun && !calm) goal.yaw = Math.sin(t / 9000) * .05;      // the village breathes a little behind the title
    if (begun && !quiet) Mu.tick(); gossip(); $('#talk').hidden = !!busyCard(); $('#back').hidden = !away() || !begun || !!modal(); root.classList.toggle('reading', reading());
    if (!modal() && !diving && begun) { peek(t); let id = '', sx, sy, r = null; if (ptr) { [sx, sy] = ptr; if (!(drag && dragged) && under) { id = under.id; r = St.isMany(id) ? under.root : null; } } else if (kb >= 0) { const o = nearest(list[kb]); if (o) { id = list[kb]; r = St.isMany(id) ? o.root : null; const b = St.where(o); [sx, sy] = St.screen(b.x, b.y, b.z); } } if (reading() && follow && id === follow.id) id = ''; hot = id; hotRoot = r; stage.classList.toggle('over', !!id); showTip(id, sx, sy); }
    paint(t, dt); St.frame(dt, clock); snapshot(t); for (const o of floats) settle(o); for (const o of said) perch(o);
    if (!document.hidden && real < .13) { count++; if (real > .03) slow++; if (count > 150) { if (slow > 110 && q > .55) { q *= .8; St.quality(q); } count = slow = 0; } }      // a tired computer gets a slightly softer picture instead of a jerky one
  }
  function tick(t) { try { step1(t); } catch (e) { if (!tick.told) { tick.told = 1; console.error(e); } } requestAnimationFrame(tick); }
  const title = document.title; document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'We’ll wait. We’re good at it.' : title; Mu.hidden(document.hidden); });
  $('#cogteeth').innerHTML = Array.from({ length: 10 }, (_, i) => `<rect x="-6" y="-42" width="12" height="16" rx="2" fill="#d9a441" transform="rotate(${i * 36})"/>`).join('');
  $('#go').onclick = () => { Mu.wake(); begun = true; $('#intro').hidden = true; home(); stage.focus({ preventScroll: true }); setTimeout(() => { if (!hinted && !busyCard()) note(finger ? 'Pinch to fly in. Two fingers to wander.' : 'Scroll to fly in. Drag to look around. Right-drag to wander.'); }, 15000); if (!mem.found.length) setTimeout(() => note('Try the big fellow by the tree.'), 2600); };
  seatCat(); drawWatch(); setMorning(mem.morning); drawTunes(); $('#wait').remove(); $('#go').disabled = false; $('#go').textContent = 'Step inside'; $('#go').focus(); root.classList.add('ready'); requestAnimationFrame(tick);
  window.__village = { mem, frame, poke, theEnd, speak, splat, hooray, home, pushIn, goal, St, nearest, perches, at: s => { clock = s; }, clock: () => clock, run: b => { running = b; }, later: s => { secs += s; }, hot: () => [hot, hotRoot] };
})();
