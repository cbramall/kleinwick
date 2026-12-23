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
  const M = window.Music = {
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
