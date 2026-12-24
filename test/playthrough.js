/* Plays the whole game by pressing the same buttons a visitor would, and checks what happens. Open test/ in a browser.
   ?only=mystery,explore,phone picks parts; ?shots keeps a small picture of each stop; ?base=../other/ tests another copy. */
const Q = new URLSearchParams(location.search), base = Q.get('base') || '../', results = window.RESULTS = { done: false, bad: 0, runs: {}, shots: {} };
const real = ms => new Promise(r => setTimeout(r, ms));

async function open(name, extra, tall) {      // one visit to the game, in its own frame
  const box = document.createElement('div'); box.className = 'run' + (tall ? ' tall' : ''); box.innerHTML = `<b>${name}</b><iframe></iframe><ul></ul><div class="shots"></div>`; document.querySelector('#runs').append(box);
  const f = box.querySelector('iframe'), list = results.runs[name] = []; f.src = base + 'index.html?test' + extra; await new Promise(r => { f.onload = r; });
  const w = f.contentWindow, d = f.contentDocument, $ = s => d.querySelector(s), shown = s => { const e = $(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; };
  const V = {
    w, d, $, shown, t: () => w.CLOCK.t,
    ok(what, yes, more = '') { list.push([what, !!yes, more]); if (!yes) results.bad++; const li = document.createElement('li'); li.className = yes ? 'ok' : 'no'; li.textContent = what + (more && !yes ? ': ' + more : ''); box.querySelector('ul').append(li); return !!yes; },
    async until(what, test, secs = 20, least = 1500) {      // least: real milliseconds to allow, however fast the village clock runs
      const t0 = w.CLOCK.t, r0 = performance.now(); while (!test()) { if (w.CLOCK.t - t0 > secs * 1000 && performance.now() - r0 > least || performance.now() - r0 > 60000) { V.ok(what, false, `gave up after ${Math.round((w.CLOCK.t - t0) / 1000)} s of village time`); return false; } await real(4); } return true; },
    wait: secs => { const t0 = w.CLOCK.t; return V.until('waiting', () => w.CLOCK.t - t0 > secs * 1000, secs + 30); },
    seen(what, b) { const p = w.Stage.screen(b.x, b.y, b.z), at = [p[0] / w.innerWidth, p[1] / w.innerHeight]; return V.ok(`… and ${what} is in the picture`, p[2] && at[0] > -.02 && at[0] < 1.02 && at[1] > -.1 && at[1] < 1.1, at.map(v => v.toFixed(2)).join(', ')); },
    press(s) { if (!shown(s) || $(s).disabled) { V.ok('press ' + s, false, 'not there to press'); return false; } $(s).click(); return true; },
    button: text => [...d.querySelectorAll('button')].find(b => b.textContent.includes(text) && b.getClientRects().length),
    async shot(id) { if (!Q.has('shots')) return; w.CLOCK.stop = true; await real(60); const c = d.createElement('canvas'); c.width = 400; c.height = Math.round(400 * f.clientHeight / f.clientWidth); w.Stage.frame(0, w.__village.clock()); c.getContext('2d').drawImage($('#c'), 0, 0, c.width, c.height); const url = c.toDataURL('image/jpeg', .85); results.shots[name + ':' + id] = url; const i = new Image(); i.src = url; i.title = id; box.querySelector('.shots').append(i); w.CLOCK.stop = false; },
    end() { V.ok('no errors', !w.CLOCK.errors.length, w.CLOCK.errors.slice(0, 3).join(' | ')); w.CLOCK.stop = true; f.remove(); },
  };
  await V.until('the village loads', () => w.__village && $('#intro.flat'), 60, 45000); return V;
}

async function mystery(name, extra = '', tall) {
  const V = await open(name, extra, tall), { w, $ } = V, M = () => w.__village.mem, clues = w.CLUES;
  V.ok('the title offers both ways to play', V.shown('#go') && V.shown('#wander')); V.press('#go');
  for (const [i, c] of clues.entries()) {
    if (!await V.until(`stop ${i + 1}, ${c.id}, opens`, () => V.shown('#card') && $('#cardname').textContent === c.name, 25)) break;
    V.ok(`stop ${i + 1}: ${c.name}`, $('#card .text').textContent === c.text && $('#card .clue').textContent === c.clue && M().found.length === i + 1 && V.shown('#onward') && !V.shown('#peer'), JSON.stringify([M().found.length, V.shown('#onward'), V.shown('#peer')]));
    await V.until('the camera arrives', () => !w.Stage.flying, 10); await V.wait(.8); V.seen(c.id, w.Stage.where(w.Stage.find(c.id))); if (w.Stage.bird.on) V.seen('the robin', w.Stage.bird.p); await V.shot(c.id);
    if (i === 4) { V.$('#watch').click(); await V.wait(.4); V.ok('the notebook opens half-way', V.shown('#book') && V.d.querySelectorAll('#hours button').length === 5); V.press('#book .close'); await V.wait(1); V.ok('and closes again', !V.shown('#book')); if (!V.press('#lead')) break; } else V.press('#onward');
  }
  if (!await V.until('the robin offers the cog', () => V.shown('#end'), 12)) return V.end(); V.ok('the robin offers the cog', true); V.press('#give');
  await V.until('the sign turns to MORNING', () => w.Stage.dawn === 1, 40); V.ok('morning comes', M().morning && M().done); await V.until('the last scroll opens', () => V.shown('#fin'), 60); await V.until('… and is read', () => +$('#fin').style.getPropertyValue('--open') === 1, 8); await V.shot('morning'); V.ok('Merry Christmas', /Merry Christmas/.test($('#fin').textContent)); await V.until('… and rolls shut', () => $('#fin').hidden, 20); V.ok('the last scroll closes', $('#fin').hidden);
  $('#watch').click(); await V.wait(1); V.ok('the notebook has all twelve', V.d.querySelectorAll('#hours button').length === clues.length); await V.shot('book'); const b = V.button('Restart the mystery'); b?.click(); V.button('Clear my clues')?.click(); await V.wait(.5); V.ok('starting over clears the clues and brings back the night', !M().found.length && !M().morning && w.Stage.dawn === 0); await V.until('the first stop opens again', () => V.shown('#card'), 15); V.end();
}

async function explore(name, extra = '', tall) {
  const V = await open(name, extra, tall), { w, $ } = V; V.press('#wander'); await V.wait(3);
  const visit = async id => { w.__village.poke(id, { root: null, p: [0, 0, 0] }); await V.until(`${id} opens`, () => V.shown('#card'), 15); await V.until('the camera arrives', () => !w.Stage.flying, 10); await V.wait(.5); }, shut = async () => { if (V.shown('#card')) V.press('#card .close'); await V.wait(.6); };
  for (const [id, said] of [['robot', /waves/], ['snowman', /mouse/], ['tree', /gold/], ['accordion', /halfway/], ['chestnut', /got away/], ['church', /BONG/], ['post', /Christmas Morning/]]) {
    await visit(id); const label = $('#peer').textContent.trim(); V.press('#peer'); await V.until(`${id} does something`, () => w.Stage.playing(id), 6); await V.wait(1.6); V.ok(`${id}: ${label}`, V.shown('#peer') && said.test($('#card .text').textContent), $('#card .text').textContent); V.seen(id, id === 'church' ? { x: 12.68, y: 33.3, z: 12 } : w.Stage.where(w.Stage.find(id))); await V.shot(id); await V.until(`${id} finishes`, () => !w.Stage.playing(id), 14); await shut();
  }
  await visit('dog'); $('#card .close').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await V.wait(.3); V.ok('Escape closes a card', !V.shown('#card'));
  await visit('telescope'); V.press('#peer'); await V.wait(4); V.ok('the telescope looks at the moon', V.shown('#scope') && w.Stage.SKY.on); await V.shot('telescope'); V.press('#unpeer'); await V.wait(1); V.ok('and steps back', !V.shown('#scope') && !w.Stage.SKY.on);
  await visit('gondola'); V.press('#peer'); await V.wait(8); V.ok('the red gondola goes up', V.shown('#ride') && w.Stage.RIDE.on); await V.shot('ride'); await V.until('the ride ends by itself', () => !w.Stage.RIDE.on, 40); V.ok('and lets you off', !V.shown('#ride'));
  const people = Object.keys(w.VOICES), missing = people.filter(id => !w.Stage.all(id).length); V.ok('everyone with something to say is in the village', !missing.length, missing.join(', '));
  for (const id of ['cook', 'dog', 'carolers', 'bakery', 'spinner', 'skier']) { await visit(id); V.ok(`visit ${id}`, V.shown('#card') && !!$('#card .text').textContent); await V.shot(id); await shut(); }
  await V.wait(1); V.ok('no garland until it is asked for', !V.shown('#tour.up') && $('#guide').textContent === 'Show guide'); V.press('#guide'); await V.wait(.4); const baubles = [...V.d.querySelectorAll('#tour li button')]; V.ok('Show guide puts the garland up', baubles.length === 10 && V.shown('#tour.up') && $('#guide').textContent === 'Hide guide'); await visit('dog'); V.ok('and it stays up during a visit', V.shown('#tour.up')); await shut(); V.ok('and after it', V.shown('#tour.up'));
  for (const b of baubles) { b.click(); await V.until('the tour arrives', () => !w.Stage.flying, 12); await V.wait(.4); V.ok(`tour: ${b.textContent}`, V.shown('#sign') && $('#sign b').textContent === b.textContent && b.classList.contains('lit') && b.hasAttribute('aria-current')); await V.shot('tour-' + b.textContent); }
  await V.wait(3); V.ok('all ten lit gets a word from the village', /Every bauble/.test($('#note').textContent)); { const was = $('#sign span').textContent; V.press('#sign .step:last-child'); await V.wait(.3); V.ok('the arrow goes on to the next view', $('#sign span').textContent !== was); } V.press('#guide'); await V.wait(.4); V.ok('Hide guide takes it all down', !V.shown('#tour.up') && !V.shown('#sign')); V.press('#guide'); baubles[2].click(); await V.wait(3);
  $('#info').click(); await V.wait(.2); V.ok('help opens', V.shown('#help')); $('#info').click(); $('#sound').click(); await V.wait(.2); V.ok('the music menu opens', V.shown('#tunes') && !V.shown('#help')); $('#sound').click();
  if (V.shown('#back')) V.press('#back'); await V.wait(4); V.ok('Reset view goes home', Math.abs(w.Stage.now.d - w.Stage.HOME.d) < 1, w.Stage.now.d.toFixed(1)); V.ok('and takes the sign down', !V.shown('#sign')); await V.shot('home');
  const hit = await (async () => { const o = w.Stage.find('tree'), b = w.Stage.where(o), p = w.Stage.screen(b.x, b.y, b.z); return w.Stage.pick(p[0], p[1]); })(); V.ok('pointing at the big tree finds it', hit.id === 'tree', hit.id); V.press('#lead'); await V.until('the mystery starts from explore', () => V.shown('#card'), 15); V.ok('the mystery can be joined from here', $('#cardname').textContent === w.CLUES[0].name); V.end();
}

const parts = { mystery: () => mystery('mystery'), explore: () => explore('explore'), phone: () => mystery('phone', '&lite=2', true), 'phone-explore': () => explore('phone-explore', '&lite=1', true) };
const t0 = performance.now(), want = (Q.get('only') || 'mystery,explore,phone').split(','); await Promise.all(want.map((k, i) => real(i * 300).then(parts[k]).catch(e => { results.bad++; (results.runs[k] ||= []).push(['crashed', false, String(e.stack || e)]); })));
results.done = true; results.secs = Math.round((performance.now() - t0) / 1000); document.querySelector('#sum').textContent = `${results.bad ? results.bad + ' problem' + (results.bad > 1 ? 's' : '') : 'All good'}, in ${results.secs} s.`; document.title = (results.bad ? '✗ ' : '✓ ') + document.title;
