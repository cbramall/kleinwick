/* What the villagers say to each other, and what flies over the rooftops now and then. */
(() => {
  'use strict';
  /* what flies over the rooftops now and then: a cut-out, tinted three ways (shadow, moonlit rim, body) */
  const team = (tint, blur) => { const S = document.createElement('canvas'); S.width = 760; S.height = 230; const c = S.getContext('2d'); c.shadowColor = tint; c.shadowBlur = blur; c.shadowOffsetX = 2000; c.translate(-2000, 0); c.lineCap = c.lineJoin = 'round';
    const deer = (x, y) => { c.save(); c.translate(x, y); c.beginPath(); c.ellipse(0, 0, 30, 13, -.06, 0, 7); c.fill(); c.beginPath(); c.ellipse(43, -27, 12, 7, .35, 0, 7); c.fill(); c.lineWidth = 11; c.beginPath(); c.moveTo(22, -4); c.lineTo(37, -25); c.stroke(); c.lineWidth = 5; for (const [a, b, d, e] of [[20, 8, 44, 22], [14, 10, 32, 34], [-20, 8, -42, 24], [-24, 6, -52, 14]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } c.lineWidth = 3.4; for (const s of [0, 8]) { c.beginPath(); c.moveTo(36 + s, -32); c.quadraticCurveTo(24 + s, -46, 32 + s, -62); c.moveTo(29 + s, -46); c.lineTo(17 + s, -54); c.stroke(); } c.restore(); };
    [[330, 128], [450, 112], [570, 96], [680, 82]].forEach(p => deer(...p)); c.lineWidth = 3; c.beginPath(); c.moveTo(196, 130); c.lineTo(690, 72); c.stroke();
    c.beginPath(); c.moveTo(48, 92); c.quadraticCurveTo(38, 170, 92, 176); c.lineTo(178, 172); c.quadraticCurveTo(214, 164, 212, 118); c.quadraticCurveTo(190, 146, 158, 134); c.lineTo(112, 130); c.quadraticCurveTo(78, 126, 48, 92); c.fill(); c.lineWidth = 6; c.beginPath(); c.moveTo(58, 200); c.lineTo(204, 194); c.quadraticCurveTo(236, 188, 226, 164); c.moveTo(92, 176); c.lineTo(88, 198); c.moveTo(174, 172); c.lineTo(178, 194); c.stroke();
    c.beginPath(); c.arc(82, 98, 34, 0, 7); c.fill(); c.beginPath(); c.arc(142, 112, 23, 0, 7); c.fill(); c.beginPath(); c.arc(148, 82, 13, 0, 7); c.fill(); c.beginPath(); c.moveTo(137, 78); c.lineTo(124, 58); c.lineTo(159, 74); c.fill(); c.beginPath(); c.arc(123, 58, 5, 0, 7); c.fill(); return S; };
  const RIM = team('#ffe3a6', 1), BODY = team('#251a45', 0);
  const glowAt = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  function sleigh(c, S, at) {      // S.t runs 0..1; at(t) gives [x, y, in front?, pixels per metre]
    const [x, y, ok, m] = at(S.t); if (!ok) return; const a = at(S.t + .012), tilt = Math.atan2(a[1] - y, a[0] - x), k = m * 13 / 760;
    for (let i = 0; i < 3; i++) S.dust.push([S.t - Math.random() * .012 - .035, Math.random(), Math.random()]); while (S.dust.length && S.t - S.dust[0][0] > .34) S.dust.shift();
    c.save(); for (const [q, r, s] of S.dust) { const t = Math.max(0, (S.t - q) / .34), p = at(q); if (!p[2]) continue; const z = (1 - t) * p[3] * (.05 + r * .13) * (.7 + .3 * Math.sin(S.t * 260 + r * 40)); c.globalAlpha = Math.max(0, 1 - t); c.fillStyle = r > .6 ? '#fffbe6' : '#ffd878'; c.beginPath(); for (let j = 0; j < 8; j++) { const w = j * Math.PI / 4, d = j % 2 ? z * .32 : z * 1.6; c.lineTo(p[0] + Math.cos(w) * d, p[1] + (s - .4) * p[3] * 1.3 + t * p[3] * 2.2 * (r - .1) + Math.sin(w) * d); } c.fill(); }
    c.globalAlpha = 1; c.translate(x, y); c.rotate(tilt - .02); c.scale(k, k); c.drawImage(RIM, -382, -119); c.drawImage(BODY, -380, -115); glowAt(c, 353, -55, 46, '#ff4a3ddd'); c.fillStyle = '#ff6a55'; c.beginPath(); c.arc(353, -57, 6, 0, 7); c.fill(); glowAt(c, -164, 24, 70, '#ffc65ccc'); c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(-164, 22, 7, 0, 7); c.fill(); c.restore();
  }

  /* small talk: [who, what], answered by [who, what] */
  const TALK = [
    ['skater', 'Is she still spinning?', 'pair', 'Since before supper.'], ['tree', 'Does my star look straight?', 'robot', 'Nnnnearly.'], ['cook', 'Sausage?', 'horse', 'I have never wanted anything more.'],
    ['snowman', 'Is it warm out, or is it me?', 'maypole', 'I’d love it to be warm out.'], ['wobbly', 'I meant to do that.', 'pair', 'Of course you did.'], ['chestnut', 'Chestnuts! Same ones as before!', 'stall', 'Two bags, please. Again.'],
    ['skier', 'How do you stop?', 'lodge', 'We usually let the village do it.'], ['church', 'Bong?', 'clockshop', 'Not yet.'], ['beer', 'Prost!', 'accordion', 'One more, from the top!'], ['pretzel', 'I’m in knots about tonight.', 'grill', 'Everyone’s a comedian.'],
    ['gondola', 'Going down!', 'redgondola', 'Going up! We must stop meeting like this.'], ['sled', 'Again!', 'dog', 'AGAIN!'], ['robin', 'What are you all looking at?', 'carolers', 'Your hat has a robot on it.'], ['bakery', 'Buns! Hot buns!', 'cafe', 'We have cocoa!'],
    ['books', 'Shh.', 'toys', 'Honk.'], ['fire', 'Crackle.', 'odilie', 'Good evening to you, too.'], ['post', 'Letter for “the person watching”?', 'robin', 'They’re up there. Wave!'], ['florist', 'It’s all holly, I’m afraid.', 'sweets', 'It’s all humbugs here.'],
  ], DAWN = [['church', 'BONG!', 'clockshop', 'There it is.'], ['spinner', 'I stopped! I— oh, I’m off again.', 'skater', 'Encore!'], ['snowball', 'It’s TODAY!', 'dog', 'IT’S TODAY!'], ['redgondola', 'All aboard. No? Nobody?', 'gondola', 'Lovely.'], ['robot', 'Sssstraight.', 'tree', 'Perfect.'], ['beer', 'Prost! Different prost!', 'accordion', 'And now the SECOND verse!']];
  window.Alive = { sleigh, TALK, DAWN };
})();
