/* Music, help, and the keys for them. */
import { $, Mu } from './memory.js';
import { is } from './state.js';
import { away } from './camera.js';
import { busy, modal } from './pointer.js';
import { lead, note } from './robin.js';
import { btn } from './notebook.js';

export function help(show) { const was = !$('#help').hidden; $('#help').hidden = !show; $('#info').setAttribute('aria-expanded', show); if (show) { tunes(false); $('#help').focus({ preventScroll: true }); } else if (was) $('#info').focus(); }      // how to get about, any time

export function tunes(show) { if (show) help(false); const was = !$('#tunes').hidden; $('#tunes').hidden = !show; $('#sound').setAttribute('aria-expanded', show); if (show) $('#tracks [aria-checked="true"]').focus(); else if (was) $('#sound').focus(); }
export function drawTunes() {
  const ids = Object.keys(Mu.TRACKS); $('#tracks').replaceChildren(...ids.map(id => { const b = btn(Mu.TRACKS[id].name, '', () => choose(id)), s = document.createElement('small'), on = Mu.prefs.track === id; s.textContent = Mu.TRACKS[id].by; b.append(s); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; return b; }));
  const off = Mu.prefs.track === 'none' || !Mu.prefs.vol; $('#sound').classList.toggle('off', off); $('#sound').title = off ? 'Music is off' : 'Playing: ' + Mu.TRACKS[Mu.prefs.track].name;
}
function choose(id) { Mu.wake(); if (id !== 'none') lastTune = id; Mu.pick(id); drawTunes(); if (!$('#tunes').hidden) $('#tracks [aria-checked="true"]').focus(); }
let lastTune = Mu.prefs.track === 'none' ? 'song' : Mu.prefs.track;

export function start() {
  $('#info').onclick = () => help($('#help').hidden);
  $('#tracks').addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const ids = Object.keys(Mu.TRACKS); choose(ids[(ids.indexOf(Mu.prefs.track) + d + ids.length) % ids.length]); });
  $('#sound').onclick = () => { Mu.wake(); tunes($('#tunes').hidden); };
  $('#vol').value = Mu.prefs.vol * 100;
  $('#sfx').checked = Mu.prefs.sfx;
  $('#vol').oninput = e => { Mu.prefs.vol = e.target.value / 100; Mu.apply(); drawTunes(); };
  $('#sfx').onchange = e => { Mu.prefs.sfx = e.target.checked; Mu.apply(); };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && is.begun && !modal() && !is.diving && away()) $('#back').click(); if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && is.mode === 'mystery' && !modal()) lead(); if (busy()) return; if (e.key === 'Escape') { if (!$('#tunes').hidden) tunes(false); else if (!$('#help').hidden) help(false); else if (away()) $('#back').click(); } if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && is.begun) { choose(Mu.prefs.track === 'none' ? lastTune : 'none'); note(Mu.prefs.track === 'none' ? 'Hush. Just the snow.' : 'Now playing: ' + Mu.TRACKS[Mu.prefs.track].name); } });
}
