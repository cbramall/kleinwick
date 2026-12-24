/* Only loaded by the automatic playthrough (index.html?test). It gives the page a make-believe clock, so a whole evening
   plays in seconds and the same way every time, and a make-believe memory, so nobody's real clues are ever touched. */
(() => {
  const real = { now: performance.now.bind(performance), later: setTimeout.bind(window) }, STEP = 1000 / 30;
  let t = 0, n = 1, seed = 7; const timers = new Map(), errors = []; let frames = [];
  const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { value: store(), configurable: true });
  localStorage.setItem('kleinwick-sound', JSON.stringify({ track: 'none', vol: 0, sfx: false }));
  Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const D = Date, noon = new D(2026, 11, 20, 12).getTime(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(noon + t); } static now() { return noon + t; } };      // never midnight by accident: the clock shop has something to say then
  performance.now = () => t;
  const add = (f, ms, every, a) => { timers.set(n, { f, at: t + Math.max(0, +ms || 0), every, a }); return n++; };
  window.setTimeout = (f, ms, ...a) => add(f, ms, 0, a); window.setInterval = (f, ms, ...a) => add(f, ms, Math.max(1, ms), a);
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
  window.requestAnimationFrame = f => { frames.push([n, f]); return n++; }; window.cancelAnimationFrame = id => { frames = frames.filter(q => q[0] !== id); };
  addEventListener('error', e => errors.push(e.message || 'a file did not load')); addEventListener('unhandledrejection', e => errors.push(String(e.reason?.stack || e.reason)));
  const say = console.error; console.error = (...a) => { errors.push(a.map(String).join(' ')); say(...a); };
  const call = (f, ...a) => { try { f(...a); } catch (e) { errors.push(String(e.stack || e)); } };
  const ch = new MessageChannel(), rest = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
  const C = window.CLOCK = { errors, frames: 0, stop: false, get t() { return t; },
    step() { t += STEP; C.frames++; for (const [id, q] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (q.at <= t && timers.has(id)) { if (q.every) q.at += q.every; else timers.delete(id); call(q.f, ...q.a); } const F = frames; frames = []; for (const [, f] of F) call(f, t); } };
  let gl; const settle = () => { gl ||= document.querySelector('#c')?.getContext('webgl2'); if (gl && C.frames % 3 === 0) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return s; } };      // let the graphics catch up, so the computer stays usable
  (async () => { for (;;) { await rest(); if (C.stop) { await new Promise(r => real.later(r, 30)); continue; } const t0 = real.now(); C.step(); const s = window.Stage && settle(); if (s) { while (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED && real.now() - t0 < 200) await rest(); gl.deleteSync(s); } } })();
})();
