/* Kleinwick's music and little sounds, all made in the browser. "Half a Song" is original; the carols are traditional tunes. */
(() => {
  'use strict';
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = n => 440 * 2 ** ((NOTE[n[0]] + (n[1] === '#' ? 1 : 0) + 12 * (+n.at(-1) + 1) - 69) / 12);
  const CH = { C: ['C3', 'E4', 'G4'], G: ['G3', 'D4', 'F4'], F: ['F3', 'C4', 'A4'], D: ['D3', 'F#4', 'A4'] };
  let ac, master, music, sfx, wind, bus = null, ends = 0, verse2 = false, paused = false;
  let P = { track: 'song', vol: .7, sfx: true }; try { P = { ...P, ...JSON.parse(localStorage.getItem('kleinwick-sound') || '{}') }; } catch { /* fine */ }
  const keep = () => { try { localStorage.setItem('kleinwick-sound', JSON.stringify(P)); } catch { /* fine */ } };

  /* instruments: out node, frequency, start, length, loudness */
  function tone(out, type, f, t, v, a, len, det = 0) { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(e).connect(out); o.start(t); o.stop(t + len + .05); }
  const box = (o, f, t, d, v) => { tone(o, 'sine', f, t, v, .006, 1.9); tone(o, 'sine', f * 2.01, t, v * .32, .004, 1.1); tone(o, 'sine', f * 4.1, t, v * .12, .003, .45); };
  const glass = (o, f, t, d, v) => { tone(o, 'sine', f, t, v, .09, d + 1.6); tone(o, 'triangle', f, t, v * .22, .12, d + 1, 5); tone(o, 'sine', f * 3, t, v * .06, .05, d + .6); };
  const chime = (o, f, t, d, v) => { tone(o, 'sine', f, t, v, .003, 1.1); tone(o, 'sine', f * 2.76, t, v * .3, .002, .5); tone(o, 'sine', f * 5.4, t, v * .1, .002, .2); };
  function squeeze(o, f, t, d, v) { const l = ac.createBiquadFilter(), e = ac.createGain(); l.type = 'lowpass'; l.frequency.value = Math.min(3200, f * 4); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * .42, t + .05); e.gain.setValueAtTime(v * .36, t + d * .8); e.gain.linearRampToValueAtTime(0, t + d * .98 + .03); l.connect(e).connect(o); for (const x of [-7, 7]) { const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = x; s.connect(l); s.start(t); s.stop(t + d + .1); } }

  const tann = 'G4:1 C5:.75 C5:.25 C5:1 D5:1 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 ', V1 = 'D5:2 B4:1 G4:1 A4:1 B4:1 C5:2 E5:1 D5:3 B4:1 C5:1 D5:1 A4:3 ', V2 = 'D5:2 G5:1 F#5:1 E5:1 D5:1 E5:2 C5:1 B4:3 A4:1 B4:1 F#4:1 G4:3 ';
  const TRACKS = {
    song: { name: 'Half a Song', by: 'Fritzl, on the music box', beat: 10 / 18, meter: 3, lead: box, back: box, up: 2, tune: () => verse2 ? V1 + V2 : V1, chords: () => verse2 ? 'G G F G D G G G F G D G' : 'G G F G D D', roots: true },
    tannenbaum: { name: 'O Tannenbaum', by: 'the beer garden, loudly', beat: .5, meter: 3, pick: 1, lead: squeeze, back: squeeze, up: 1, tune: tann + 'C5:1 ' + tann + 'C5:1.5 G5:.5 G5:.5 E5:.5 A5:1.5 G5:.5 G5:.5 F5:.5 F5:1.5 F5:.5 F5:.5 D5:.5 G5:1.5 F5:.5 F5:.5 E5:.5 E5:1 ' + tann + 'C5:1', chords: 'C C G C C C G C C G G C C C G C' },
    silent: { name: 'Silent Night', by: 'wine glasses, wet mittens', beat: .56, meter: 3, lead: glass, back: glass, up: 1, tune: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:6', chords: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
    halls: { name: 'Deck the Halls', by: 'the sleigh, jingling', beat: .4, meter: 2, lead: chime, back: chime, up: 2, tune: ('G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 ').repeat(2) + 'D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4:1 D4:1 C4:2', chords: 'C C C C G C G C C C C C G C G C G G C G C G D G C C C C F C G C' },
    none: { name: 'Just the snow', by: 'nobody, beautifully' },
  };
  function start(at = .08) {
    stop(); const T = TRACKS[P.track]; if (!ac || paused || !T.lead) return; const b = bus = ac.createGain(); b.connect(music);
    const t0 = ac.currentTime + at, get = v => typeof v === 'function' ? v() : v; let t = 0;
    for (const n of get(T.tune).trim().split(/\s+/)) { const [p, d] = n.split(':'); T.lead(b, hz(p) * T.up, t0 + t * T.beat, d * T.beat, .15); t += +d; }
    get(T.chords).split(' ').forEach((c, i) => { const s = (T.pick || 0) + i * T.meter, k = CH[c]; for (let j = 0; j < T.meter; j++) { if (j && T.roots) break; for (const p of j ? k.slice(1) : [k[0]]) T.back(b, hz(p), t0 + (s + j) * T.beat, T.beat * (j ? .5 : .9), j ? .035 : .085); } });
    ends = t0 + t * T.beat + (P.track === 'song' ? 0 : 1.6);
  }
  function stop() { if (bus) { const b = bus; b.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => b.disconnect(), 500); } bus = null; ends = 0; }
  /* ---------- a little sound for every stop: o is where it plays, t when it starts ---------- */
  const R = (a, b) => a + Math.random() * (b - a); let hissBuf = null, act = null;
  function hiss(o, t, d, v, f, { type = 'bandpass', q = 1, to = f, a = .01 } = {}) {      // shaped noise: scrapes, sizzles, wind
    if (!hissBuf || hissBuf.sampleRate !== ac.sampleRate) { hissBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const D = hissBuf.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1; }
    const n = ac.createBufferSource(), l = ac.createBiquadFilter(), e = ac.createGain(); n.buffer = hissBuf; n.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(to, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.exponentialRampToValueAtTime(.0004, t + d); n.connect(l).connect(e).connect(o); n.start(t, Math.random() * 1.5); n.stop(t + d + .05);
  }
  function slide(o, type, f, to, t, d, v, a = .02) { const s = ac.createOscillator(), e = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(to, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.setValueAtTime(v, t + d * .6); e.gain.linearRampToValueAtTime(0, t + d); s.connect(e).connect(o); s.start(t); s.stop(t + d + .03); }
  const VOW = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [300, 870]];
  function talk(o, t, f, n, { v = .5, pace = .15, end = .85, vow = null, hold = 0 } = {}) {      // villagers mumble: no words, only the tune of them
    for (let i = 0; i < n; i++) { const d = i === n - 1 && hold ? hold : pace * R(.75, 1.1), p = f * R(.92, 1.14) * (i === n - 1 ? end : 1), s = ac.createOscillator(), e = ac.createGain(), V = vow || VOW[Math.floor(R(0, 6))]; s.type = 'sawtooth'; s.frequency.setValueAtTime(p * 1.04, t); s.frequency.linearRampToValueAtTime(p * (i === n - 1 ? end : .97), t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .025); e.gain.setValueAtTime(v * .8, t + d * .6); e.gain.linearRampToValueAtTime(0, t + d); for (const [k, g] of [[0, .5], [1, .28]]) { const b = ac.createBiquadFilter(), m = ac.createGain(); b.type = 'bandpass'; b.Q.value = 6; b.frequency.value = V[k] * (f > 260 ? 1.18 : 1); m.gain.value = g; s.connect(b).connect(m).connect(e); } e.connect(o); s.start(t); s.stop(t + d + .03); t += d + (i % 4 === 3 ? .09 : .02); } return t;
  }
  const many = (n, d, f) => { for (let i = 0; i < n; i++) f(R(0, d), i); };
  const crackle = (o, t, d, n = 26, v = .16) => { hiss(o, t, d, v * .22, 420, { q: .6, a: .3 }); many(n, d * .95, x => hiss(o, t + x, R(.012, .05), R(.3, 1) * v, R(900, 4200), { q: 2, a: .002 })); };
  const sizzle = (o, t, d, v = .07) => { hiss(o, t, d, v, 5200, { q: .7, a: .15 }); many(12, d * .8, x => hiss(o, t + x, .06, v * 1.3, R(3000, 7000), { q: 3, a: .004 })); };
  const clank = (o, t, f = 190, v = .16) => { for (const [k, g, l] of [[1, 1, .9], [2.76, .6, .6], [5.4, .3, .35], [8.9, .16, .2]]) tone(o, 'sine', f * k, t, v * g, .002, l); hiss(o, t, .04, v, 2400, { a: .001 }); };
  const creak = (o, t, d, f = 150, v = .05) => { for (let x = 0; x < d; x += R(.022, .05)) hiss(o, t + x, .03, v * R(.5, 1.6), f * R(4, 6) * (1 + x / d * .5), { q: 9, a: .002 }); slide(o, 'triangle', f * 2, f * 2.7, t, d, v * .35, .08); };
  const tick = (o, t, v = .1, f = 2600) => { hiss(o, t, .02, v, f, { q: 4, a: .001 }); tone(o, 'triangle', f * .7, t, v * .3, .001, .04); };
  const clink = (o, t, v = .08, f = R(2100, 3000)) => { tone(o, 'sine', f, t, v, .001, .7); tone(o, 'sine', f * 1.51, t, v * .5, .001, .4); tone(o, 'sine', f * 2.63, t, v * .25, .001, .2); };
  const thud = (o, t, v = .3, f = 95) => { slide(o, 'sine', f * 1.6, f * .6, t, .16, v, .004); hiss(o, t, .06, v * .3, 500, { a: .002 }); };
  const chirp = (o, t, n = 3, v = .07) => { for (let i = 0; i < n; i++) { const x = t + i * .13, f = R(2700, 3500); slide(o, 'sine', f, f * R(1.2, 1.5), x, .05, v, .008); slide(o, 'sine', f * 1.45, f * .9, x + .05, .06, v, .006); } };
  const blade = (o, t, d = .5, v = .07) => hiss(o, t, d, v, 2600, { q: 1.4, to: 4800, a: d * .5 });
  const whee = (o, t, f, d = .7, v = .4) => talk(o, t, f, 1, { v, hold: d, end: 1.5, vow: [320, 2300] });
  const swish = (o, t, d = .9, v = .13) => hiss(o, t, d, v, 700, { q: .8, to: 2600, a: d * .45 });
  const hum = (o, t, d, f = 88, v = .07) => { slide(o, 'sawtooth', f, f * 1.03, t, d, v * .3, .4); slide(o, 'sine', f * 2, f * 2.06, t, d, v, .4); };
  const jingle = (o, t, n = 6, v = .035) => { for (let i = 0; i < n; i++) for (const f of [4100, 5300, 6700]) tone(o, 'sine', f * R(.98, 1.02), t + i * .19, v, .002, .16); };
  const notes = (o, t, L, inst, beat, v) => L.split(' ').forEach((n, i) => inst(o, hz(n), t + i * beat, beat * .9, v));
  const SCENES = {
    star(o, t) { slide(o, 'triangle', 1500, 620, t, .75, .07); for (let i = 0; i < 5; i++) tone(o, 'sine', 2400 - i * 260, t + i * .13, .035, .002, .4); clank(o, t + .95, 170, .13); [0, 1, 2, 3].forEach(i => chime(o, [1047, 1319, 1568, 2093][i], t + 1.35 + i * .13, 1, .07)); },
    maypole(o, t) { creak(o, t, .7, 120, .05); swish(o, t + .4, 1.1, .08); notes(o, t + .6, 'G5 B5 D6 B5 C6 A5 G5', (O, f, x, d, v) => { tone(O, 'sine', f, x, v, .02, .24); hiss(O, x, .1, v * .3, f, { q: 6 }); }, .2, .09); },
    accordion(o, t) { notes(o, t, 'D5 B4 G4 A4 B4 C5', squeeze, .32, .3); slide(o, 'sawtooth', 523, 210, t + 1.95, .5, .025); hiss(o, t + 1.95, .7, .05, 900, { to: 300 }); talk(o, t + 2.6, 150, 2, { v: .4, end: .75 }); },
    robot(o, t) { creak(o, t, .9, 95, .08); clank(o, t + .95, 120, .16); clank(o, t + 1.35, 150, .1); crackle(o, t + .4, 3); slide(o, 'sine', 70, 58, t + 1.7, 1.1, .16, .2); },
    key(o, t) { for (let i = 0; i < 9; i++) { tick(o, t + i * .24, .16, 1500 + (i % 2) * 260); tone(o, 'triangle', 310 + i * 9, t + i * .24, .05, .002, .09); } clank(o, t + 2.25, 260, .1); },
    clockshop(o, t) { many(110, 2.8, x => tick(o, t + x, R(.02, .07), R(1500, 4200))); tick(o, t + 3.7, .15, 1300); tick(o, t + 4.4, .1, 1100); },
    chestnut(o, t) { sizzle(o, t, 2.8, .05); many(9, 2.4, x => { thud(o, t + x, .1, 260); hiss(o, t + x, .03, .2, 1800, { a: .001 }); }); talk(o, t + 1, 130, 6, { v: .42 }); },
    redgondola(o, t) { hum(o, t, 2.8); clank(o, t + .5, 105, .1); for (const x of [1.3, 1.75]) { tone(o, 'sine', 1175, t + x, .1, .002, 1.2); tone(o, 'sine', 2960, t + x, .035, .002, .6); } hiss(o, t + 2.2, .8, .05, 900, { to: 400, a: .3 }); },
    spinner(o, t) { for (let i = 0; i < 5; i++) blade(o, t + i * .42, .42, .07); whee(o, t + .3, 420, 1, .4); talk(o, t + 1.5, 400, 2, { v: .35 }); },
    pim(o, t) { hiss(o, t, .22, .07, 2400, { to: 3600, a: .15 }); hiss(o, t + .4, .16, .06, 2400, { to: 3800, a: .1 }); talk(o, t + .8, 390, 6, { v: .36, pace: .17, end: 1.12 }); box(o, 1568, t + 2.2, 1, .06); },
    robin(o, t) { chirp(o, t, 4); slide(o, 'sine', 3300, 1700, t + .8, .45, .06); chirp(o, t + 1.5, 2, .05); },
    odilie(o, t) { [0, 1, 2, 3].forEach(i => tick(o, t + i * .7, .05, 1500)); glass(o, 392, t, 2, .05); glass(o, 494, t + .1, 2, .04); glass(o, 587, t + .2, 2, .035); talk(o, t + .6, 215, 8, { v: .4, pace: .19, end: .82 }); },
    tummy(o, t) { crackle(o, t, 2.8, 20, .12); for (let x = 0; x < 2.6; x += .042) hiss(o, t + x, .035, .16 * (Math.sin(x * 4.8) > -.2 ? 1 : .35), 170, { q: 1.4, a: .008 }); },
    tree(o, t) { many(12, 2, x => chime(o, [1568, 1760, 2093, 2349, 2637][Math.floor(R(0, 5))], t + x, 1, .035)); swish(o, t, 2.2, .05); },
    cook(o, t) { sizzle(o, t, 2.6); talk(o, t + .5, 235, 6, { v: .4 }); clank(o, t + 2, 640, .05); },
    pretzel(o, t) { creak(o, t, 1.1, 85, .08); talk(o, t + 1.3, 95, 3, { v: .5, pace: .24 }); },
    grill(o, t) { for (const x of [0, 1, 2]) { creak(o, t + x, .35, 190, .035); hiss(o, t + x + .3, .7, .08, 5200, { a: .3 }); } },
    beer(o, t) { talk(o, t, 140, 2, { v: .4 }); for (const f of [118, 150, 196, 262, 330]) talk(o, t + .6 + R(0, .06), f, 1, { v: .26, hold: .9, end: 1.12, vow: [570, 900] }); many(8, .5, x => clink(o, t + 1.35 + x, .07)); },
    snowman(o, t) { for (const x of [0, .3, .6]) many(6, .12, y => hiss(o, t + x + y, .04, .12, R(1200, 2600), { q: 2 })); talk(o, t + 1, 100, 5, { v: .5, pace: .19 }); },
    carolers(o, t) { [['G4', 'B4', 'D5'], ['G4', 'B4', 'D5'], ['A4', 'C5', 'E5'], ['G4', 'B4', 'D5']].forEach((c, i) => c.forEach(n => talk(o, t + [0, .4, .65, .9][i], hz(n), 1, { v: .22, hold: [.36, .22, .22, 1.3][i], end: 1, vow: VOW[0] }))); },
    wobbly(o, t) { for (let i = 0; i < 6; i++) blade(o, t + i * .15, .14, .09); talk(o, t + .7, 190, 1, { v: .45, hold: .75, end: 1.6, vow: VOW[3] }); talk(o, t + 1.7, 185, 3, { v: .36 }); },
    pair(o, t) { blade(o, t, .8, .06); blade(o, t + .9, .8, .06); notes(o, t, 'G4 B4 D5 G5 D5 B4', glass, .28, .05); },
    skater(o, t) { blade(o, t, .5); blade(o, t + .55, .5); blade(o, t + 1.1, .5); talk(o, t + .5, 200, 5, { v: .36 }); },
    skier(o, t) { swish(o, t, 1.8, .14); whee(o, t + .35, 310, .9); thud(o, t + 1.6, .16); hiss(o, t + 1.65, .4, .12, 1600, { to: 700 }); },
    horse(o, t) { for (let i = 0; i < 8; i++) { const x = t + i * .21; slide(o, 'triangle', i % 2 ? 640 : 820, i % 2 ? 420 : 520, x, .055, .16, .003); } jingle(o, t, 8); hiss(o, t + 1.9, .5, .16, 420, { q: 1.6, to: 220, a: .05 }); },
    gondola(o, t) { hum(o, t, 2.3); clank(o, t + .9, 115, .1); clank(o, t + 1.15, 135, .06); },
    gifts(o, t) { many(16, .9, x => hiss(o, t + x, .05, .09, R(2500, 6000), { q: 1.5 })); for (let i = 0; i < 5; i++) tick(o, t + 1.1 + i * .3, .12, 2300); },
    treeman(o, t) { swish(o, t, .7, .1); thud(o, t + .75); thud(o, t + 1.15, .22); talk(o, t + 1.5, 120, 4, { v: .46 }); },
    basket(o, t) { clink(o, t, .06, 1700); clink(o, t + .25, .05, 1500); slide(o, 'sawtooth', 520, 760, t + .8, .22, .03); slide(o, 'sawtooth', 760, 430, t + 1.02, .4, .03); },
    snowball(o, t) { [0, .35, .55, 1.1].forEach(x => { swish(o, t + x, .22, .08); hiss(o, t + x + .22, .16, .3, 1100, { q: .7, a: .003 }); }); for (let i = 0; i < 5; i++) talk(o, t + 1.4 + i * .13, 420 - i * 14, 1, { v: .3, pace: .1 }); },
    dog(o, t) { [0, .28, .8].forEach(x => { slide(o, 'sawtooth', 380, 190, t + x, .13, .09, .006); hiss(o, t + x, .1, .14, 900, { a: .005 }); }); for (let i = 0; i < 7; i++) hiss(o, t + 1.2 + i * .16, .1, .06, i % 2 ? 1500 : 1100, { a: .04 }); },
    books(o, t) { for (let i = 0; i < 4; i++) hiss(o, t + i * .42, .26, .09, 1800, { to: 5200, a: .12 }); thud(o, t + 1.9, .2, 130); },
    toys(o, t) { notes(o, t, 'E6 G6 C6 E6 D6 B5 C6', (O, f, x, d, v) => box(O, f * R(.992, 1.008), x, d, v), .19, .06); slide(o, 'square', 900, 1500, t + 1.6, .1, .02); slide(o, 'square', 1400, 850, t + 1.75, .12, .02); },
    bakery(o, t) { clink(o, t, .13, 2093); sizzle(o, t + .3, 1.6, .03); talk(o, t + .8, 180, 5, { v: .4 }); },
    post(o, t) { [0, .38, .76].forEach(x => { hiss(o, t + x, .08, .05, 3500); thud(o, t + x + .1, .26, 120); }); clink(o, t + 1.4, .1, 1568); },
    florist(o, t) { [0, .28].forEach(x => hiss(o, t + x, .16, .08, 6500, { a: .02 })); talk(o, t + .7, 250, 1, { v: .4, hold: .9, end: .7, vow: VOW[0] }); },
    cafe(o, t) { hiss(o, t, 1.1, .06, 900, { q: 3, to: 1900, a: .1 }); clink(o, t + 1.2, .09, 1900); [0, .18, .36, .54].forEach(x => clink(o, t + 1.5 + x, .04, 2600)); },
    sweets(o, t) { many(12, .7, x => hiss(o, t + x, .03, .1, R(4000, 8000), { q: 2 })); slide(o, 'sine', 420, 1300, t + .95, .07, .16, .004); talk(o, t + 1.2, 270, 4, { v: .36 }); },
    fire(o, t) { crackle(o, t, 3.4, 42, .2); },
    church(o, t) { creak(o, t, 1, 110, .06); for (const [k, v] of [[1, .14], [2, .09], [2.4, .07], [3, .04], [4.2, .025]]) tone(o, 'sine', 196 * k, t + 1.1, v, .004, 2.6 / Math.sqrt(k)); },
    lodge(o, t) { thud(o, t, .3); thud(o, t + .3, .26); crackle(o, t + .4, 1.8, 14, .1); talk(o, t + .9, 125, 4, { v: .42 }); },
    stall(o, t) { tick(o, t, .2, 1700); clink(o, t + .1, .11, 2349); clink(o, t + .16, .1, 2960); talk(o, t + .6, 170, 7, { v: .42, pace: .11, end: 1.2 }); },
    sled(o, t) { swish(o, t, 1.7, .12); whee(o, t + .2, 400, .7, .32); whee(o, t + .55, 330, .8, .28); }
  };
  const V = (o, t, L, beat, v = .3) => { let x = t; for (const n of L.trim().split(' ')) { const [p, d] = n.split(':'); squeeze(o, hz(p), x, d * beat, v); x += d * beat; } return x; };
  const bong = (o, t, v) => { for (const [k, a, l] of [[.5, .5, 5], [1, 1, 4.2], [1.2, .5, 3], [1.5, .3, 2.4], [2, .55, 2.2], [2.76, .2, 1.3], [4.1, .1, .7]]) tone(o, 'sine', 196 * k, t, v * a, .004, l); hiss(o, t, .05, v * .4, 1800, { a: .001 }); };
  Object.assign(SCENES, {      // the buttons on the cards
    do_church(o, t) { creak(o, t, .5, 110, .05); [0, 1.5, 3, 4.5].forEach((x, i) => bong(o, t + .37 + x, .2 * .78 ** i)); many(16, 1.6, x => hiss(o, t + .4 + x, .07, .06, 900, { to: 1600, a: .02 })); hiss(o, t + 1.2, .7, .1, 700, { to: 300, a: .2 }); },
    do_robot(o, t) { for (let i = 0; i < 16; i++) { const x = t + 1.75 * (i / 16) ** .9; tick(o, x, .1, 1500 + (i % 2) * 260); tone(o, 'triangle', 280 + i * 16, x, .05, .002, .09); } clank(o, t + 1.85, 150, .14); [[2.05, 294, .28], [2.4, 392, .75]].forEach(([x, f, d]) => { squeeze(o, f, t + x, d, .3); squeeze(o, f * 1.26, t + x, d, .2); }); for (let i = 0; i < 5; i++) creak(o, t + 2.3 + i * .78, .4, 95 + i % 2 * 20, .045); },
    do_snowman(o, t) { slide(o, 'sine', 300, 1250, t + .15, .16, .14, .004); talk(o, t + .7, 480, 4, { v: .3, pace: .1, end: 1.3 }); talk(o, t + 2, 100, 4, { v: .45, pace: .19 }); slide(o, 'sine', 900, 260, t + 4.65, .13, .1, .004); thud(o, t + 4.85, .16, 150); },
    do_tree(o, t) { 'G4 B4 D5 G5 A5 B5 D6 E6 G6 A6 B6 D7'.split(' ').forEach((n, i) => { chime(o, hz(n), t + .1 + i * .21, 1, .08); chime(o, hz(n) * 1.5, t + .2 + i * .21, 1, .03); }); swish(o, t, 2.4, .04); },
    do_accordion(o, t, all) { const b = .42, x = V(o, t, all ? V1 + V2 : V1, b); if (!all) { slide(o, 'sawtooth', 440, 180, x, .5, .03); talk(o, x + .5, 150, 2, { v: .35, end: .75 }); } for (const f of [118, 150, 196, 262]) talk(o, x + .1 + R(0, .06), f, 1, { v: .2, hold: .8, end: 1.12, vow: [570, 900] }); many(6, .5, y => clink(o, x + .2 + y, .05)); },
    do_chestnut(o, t) { for (let i = 0; i < 12; i++) hiss(o, t + .05 + i * .13, .09, .13, 2600, { a: .02, q: .8 }); many(12, 1.5, x => { thud(o, t + .3 + x, .12, 280); clink(o, t + .3 + x, .025, R(1500, 2200)); }); [1.25, 1.5, 2.6].forEach(x => { slide(o, 'sawtooth', 380, 190, t + x, .13, .08, .006); hiss(o, t + x, .1, .12, 900, { a: .005 }); }); for (let i = 0; i < 4; i++) hiss(o, t + 4.35 + i * .2, .07, .13, 1500 + i % 2 * 500, { q: 2, a: .004 }); slide(o, 'sawtooth', 420, 210, t + 5.3, .13, .08, .006); },
    do_post(o, t) { clink(o, t, .07, 1568); hiss(o, t + .05, .1, .1, 3500); for (let i = 0; i < 16; i++) hiss(o, t + .3 + i * .4, .16, .05 * (1 - i / 18), 1300, { to: 2400, a: .06 }); 'D5 G5 A5 B5 D6 G6 B6 D7'.split(' ').forEach((n, i) => box(o, hz(n), t + .8 + i * .62, 1, .07 * (1 - i / 11))); },
    do_ride(o, t) { hum(o, t, 25, 82, .05); hiss(o, t, 25, .035, 420, { a: 3, to: 700 }); [.4, 6.5, 13, 19.5].forEach(x => { clank(o, t + x, 105, .08); clank(o, t + x + .22, 130, .05); }); for (const x of [1, 1.45]) { tone(o, 'sine', 1175, t + x, .08, .002, 1.2); tone(o, 'sine', 2960, t + x, .028, .002, .6); } creak(o, t + 9, .8, 100, .02); creak(o, t + 17, .8, 90, .02); },
    do_swing(o, t) { creak(o, t, .7, 125, .05); creak(o, t + .95, .6, 105, .035); creak(o, t + 1.9, .5, 95, .02); clank(o, t + .05, 240, .05); },
  });
  const LAST = { do_church: 6.5, do_robot: 6, do_snowman: 5, do_accordion: 9, do_chestnut: 6, do_post: 6.5, do_ride: 25 };
  const LOUD = { star: 1.7, maypole: 2.8, accordion: 1.1, robot: 1.1, key: 3.2, clockshop: 11.0, chestnut: 1.2, redgondola: 1.3, spinner: 3.8, pim: 3.4, robin: 2.1, odilie: 2.3, tummy: 11.0, tree: 3.1, cook: 3.8, pretzel: 4.2, grill: 6.8, beer: 1.8, snowman: 4.9, carolers: 2.4, wobbly: 3.1, pair: 2.3, skater: 4.2, skier: 1.9, horse: 1.6, gondola: 1.4, gifts: 9.5, treeman: 1.0, basket: 3.8, snowball: 4.2, dog: 3.8, books: 1.8, toys: 1.8, bakery: 2.6, post: 1.0, florist: 4.2, cafe: 3.4, sweets: 2.8, fire: 9.5, church: 1.6, lodge: 1.0, stall: 2.3, sled: 4.2 };      // measured, so a whisper and a gondola come out alike
  const TUNE = V2.trim().split(' ');      // twelve notes, one for each stop
  function play(id, n, at) {      // the stop's sound, then as much of the second verse as you have found
    const o = ac.createGain(); o.connect(sfx); const F = SCENES[id], g = ac.createGain(); g.gain.value = LOUD[id] || 1; g.connect(o); if (F) F(g, at, n); if (id.startsWith('do_')) return [o, at + (id === 'do_accordion' && n ? 15 : LAST[id] || 3)]; let t = at + 3.1; if (id === 'clockshop' || id === 'robot') t += 1.4;
    for (const k of TUNE.slice(0, n)) { const [p, d] = k.split(':'); box(o, hz(p) * 2, t, 1, .15); t += d * .3; } return [o, n ? t + 1.2 : at + 3];
  }
  const M = window.Music = {
    scene(id, n = 0) { if (!ac || !P.sfx) return; M.quiet(); const now = ac.currentTime, [o, end] = play(id, n, now + .12); act = o; music.gain.cancelScheduledValues(now); music.gain.setTargetAtTime(P.vol * .16, now, .15); music.gain.setTargetAtTime(P.vol, end, .7); },
    quiet() { if (!act) return; const o = act, now = ac.currentTime; act = null; o.gain.setTargetAtTime(0, now, .07); setTimeout(() => o.disconnect(), 600); music.gain.cancelScheduledValues(now); music.gain.setTargetAtTime(P.vol, now, .5); },
    chirp() { if (ac) chirp(sfx, ac.currentTime + .02, 3, .06); },
    async _hear(id, n = 0) { const keepAc = ac, keepS = sfx, len = 11; ac = new OfflineAudioContext(1, 44100 * len, 44100); sfx = ac.createGain(); sfx.gain.value = .75 * .75; sfx.connect(ac.destination); hissBuf = null; const c = ac; try { play(id, n, .05); } finally { ac = keepAc; sfx = keepS; hissBuf = null; } return (await c.startRendering()).getChannelData(0); },      // for checking levels
    TRACKS, prefs: P,
    wake() {
      if (ac) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); music = ac.createGain(); sfx = ac.createGain(); master.gain.value = .75; music.connect(master); sfx.connect(master); master.connect(ac.destination);
      const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), d = b.getChannelData(0), l = ac.createBiquadFilter(), lfo = ac.createOscillator(), a = ac.createGain(); let y = 0; for (let i = 0; i < d.length; i++) { y = y * .985 + (Math.random() * 2 - 1) * .015; d[i] = y * 5 * Math.min(1, i / 9000, (d.length - i) / 9000); } n.buffer = b; n.loop = true; l.type = 'lowpass'; l.frequency.value = 480; wind = ac.createGain(); wind.gain.value = .05; lfo.frequency.value = .07; a.gain.value = .03; lfo.connect(a).connect(wind.gain); n.connect(l).connect(wind).connect(sfx); n.start(); lfo.start();
      M.apply();
    },
    apply() { keep(); if (!ac) return; music.gain.setTargetAtTime(P.vol, ac.currentTime, .05); sfx.gain.setTargetAtTime(P.sfx ? .75 : 0, ac.currentTime, .05); },
    pick(id) { P.track = id; keep(); start(); },
    tick() { if (ac && !paused && TRACKS[P.track].lead && ac.state === 'running' && ac.currentTime > ends - .1) start(.1); },
    pause(on) { paused = on; if (on) stop(); }, second(on) { verse2 = on; if (P.track === 'song') ends = 0; },
    sing() { if (!ac || P.track === 'none') return; stop(); const b = bus = ac.createGain(); b.connect(music); let t = ac.currentTime + .1; for (const n of V2.trim().split(' ')) { const [p, d] = n.split(':'); box(b, hz(p) * 2, t, 1, .17); t += d * 10 / 18; } ends = t + 1; },
    hidden(h) { if (ac) h ? ac.suspend() : ac.resume(); },
    bell(f, after = 0, v = .2) { if (ac) box(sfx, f, ac.currentTime + after, 1, v); },
    puff(v = .22, cut = 1100) { if (!ac) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, 4000, ac.sampleRate), d = b.getChannelData(0), e = ac.createGain(), q = ac.createBiquadFilter(); for (let i = 0; i < 4000; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 4000) ** 2; q.type = 'lowpass'; q.frequency.value = cut; e.gain.value = v; n.buffer = b; n.connect(q).connect(e).connect(sfx); n.start(); },
    state: () => ({ on: !!ac, playing: !!bus, left: ac ? ends - ac.currentTime : 0, ctx: ac && ac.state }),
    _length: id => { const T = TRACKS[id], f = v => typeof v === 'function' ? v() : v; return [f(T.tune).trim().split(/\s+/).reduce((a, n) => a + +n.split(':')[1], 0), (T.pick || 0) + f(T.chords).split(' ').length * T.meter]; },
  };
})();
