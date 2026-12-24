/* Hands on the camera: dragging, pinching, strolling, and flying to a good seat. */
import { $, calm, stage } from './memory.js';
import { St, boxOf } from './village.js';
import { is } from './state.js';
import { modal, ptr, reading, under } from './pointer.js';
import { PERCH } from './robin.js';
import { close } from './cards.js';

export const goal = St.goal;
export let hinted = false, seatN = 0;
export const away = () => Math.hypot(goal.x - St.HOME.x, goal.y - St.HOME.y) > 4 || Math.abs(goal.d - St.HOME.d) > 4 || Math.abs(goal.yaw) > .06 || Math.abs(goal.pitch - St.HOME.pitch) > .06;
export const go = (slow, glide) => { if (calm) { St.snap(); return 0; } return St.fly(slow, glide); };
export function home(slow, glide) { seatN++; Object.assign(goal, St.HOME); is.follow = null; go(slow, glide); }
export function chase(id, r, s) { const b = boxOf(id, r); is.follow = { id, root: r, dz: b ? s.z - b.z : 0 }; }
export function stepBack() { is.follow = null; Object.assign(goal, { sx: 0, sy: 0, d: Math.max(goal.d * 1.12, 8) }); go(); }      // stay close: only make room to look about
/* Two stops with a fixed picture: the empty hook, and the bell. */
export const SHOT = { clockshop: { x: -.05, y: 20.4, z: 6.15, yaw: -.32, pitch: .12, d: 7.6 }, church: { x: 12.68, y: 33.3, z: 12.3, yaw: -.35, pitch: .22, d: 9 }, snowman: { x: -14.55, y: -4.6, z: 1.3, yaw: .12, pitch: .1, d: 5 }, post: { x: 14.6, y: 10.6, z: 3.9, yaw: -.82, pitch: .2, d: 13.5 } };
export async function pushIn(id, r, slow) {      // fly to the seat with the best view, leaving room for the card
  if (id === 'skier') r = St.all(id).reduce((a, b) => Math.abs(St.where(b).y - 57) < Math.abs(St.where(a).y - 57) ? b : a).root;      // somebody near the top, with the whole hill still to come
  const n = ++seatN, narrow = innerWidth <= 680; let s = await St.seat(id, r, narrow ? 0 : -.42, narrow ? .5 : 0, narrow ? 1.5 : 1, is.birdAt === id && PERCH[id]?.up || 0); if (!s || n !== seatN) return; if (is.mode === 'mystery' && SHOT[id] && id !== 'snowman' || id === 'post') Object.assign(s, SHOT[id], { d: SHOT[id].d * (narrow ? 1.35 : 1) });
  delete s.seen; Object.assign(goal, s); chase(id, r, s); return go(slow);
}

const hands = new Map(); export let finger = matchMedia('(hover: none) and (pointer: coarse)').matches, mid = null, drag = null, pinch = 0, last = null, wheelP = null, wheelT = 0; const coast = {};
function feel() { const t = performance.now(); if (last) { const dt = Math.max(4, t - last.t), m = Math.min(1, dt / 40); for (const n of ['x', 'y', 'yaw', 'pitch']) coast[n] = (coast[n] || 0) * (1 - m) + (goal[n] - last[n]) / dt * m; } last = { t, x: goal.x, y: goal.y, yaw: goal.yaw, pitch: goal.pitch }; }
function pan(from, dx, dy) { const k = St.now.d * .00105 * (900 / innerHeight), c = Math.cos(goal.yaw), s = Math.sin(goal.yaw); goal.x = from.x - (dx * c + dy * -s * -1) * k; goal.y = from.y - (dx * s - dy * c) * k; goal.z += (St.ground(goal.x, goal.y) + 1.4 - goal.z) * .1; }

const letGo = e => { hands.delete(e.pointerId); if (drag && is.dragged && last && !modal()) { if (!calm && performance.now() - last.t < 60) for (const n of ['x', 'y', 'yaw', 'pitch']) { const m = n === 'x' || n === 'y' ? 5 : .3; goal[n] += Math.max(-m, Math.min(m, coast[n] * 95)); } St.hold(6); } last = null; drag = null; pinch = 0; stage.classList.remove('drag'); };

const keys = new Set();
export function stroll(dt) { if (!keys.size || !is.begun || modal()) return; is.follow = null; St.hold(6); const v = dt * Math.max(5, goal.d * .7), f = (keys.has('w') - keys.has('s')) * v, r = (keys.has('d') - keys.has('a')) * v, c = Math.cos(goal.yaw), s = Math.sin(goal.yaw); goal.x += r * c - f * s; goal.y += r * s + f * c; goal.yaw += (keys.has('q') - keys.has('e')) * dt * 1.3; goal.z += (St.ground(goal.x, goal.y) + 1.4 - goal.z) * Math.min(1, dt * 3); if (goal.d > 45) goal.d += (45 - goal.d) * dt * 2; }

export function start() {
  $('#back').onclick = () => { if (reading()) close($('#card'), true); home(); stage.focus({ preventScroll: true }); };
  stage.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; mid = null; hands.set(e.pointerId, [e.clientX, e.clientY]); is.dragged = hands.size > 1; if (modal() || is.diving) return; stage.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY, { ...goal }, e.button === 2 || e.shiftKey || hands.size > 1]; pinch = 0; });
  addEventListener('pointermove', e => {
    if (!hands.has(e.pointerId)) return; hands.set(e.pointerId, [e.clientX, e.clientY]); if (!drag || modal()) return;
    if (hands.size === 2) { const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!pinch) St.hold(18); if (mid) pan({ ...goal }, m[0] - mid[0], m[1] - mid[1]); mid = m; if (pinch) goal.d = Math.max(3, Math.min(100, goal.d * pinch / d)); pinch = d; is.follow = null; is.dragged = hinted = true; return; }
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (!is.dragged) { if (Math.hypot(dx, dy) <= 6) return; is.dragged = true; St.hold(18); drag = [e.clientX, e.clientY, { ...goal }, drag[3]]; last = null; for (const n in coast) coast[n] = 0; return; } if (!last) St.hold(18); hinted = true; if (drag[3] || !reading()) is.follow = null; stage.classList.add('drag'); if (drag[3]) pan(drag[2], dx, dy); else { goal.yaw = drag[2].yaw - dx * .0045; goal.pitch = drag[2].pitch + dy * .0035; } feel();
  });
  addEventListener('pointerup', letGo);
  addEventListener('pointercancel', letGo);
  stage.addEventListener('contextmenu', e => e.preventDefault());
  stage.addEventListener('wheel', e => {
    e.preventDefault(); if (modal() || is.diving) return; hinted = true; if (!reading()) is.follow = null; St.hold(7); const tw = performance.now(); if (tw - wheelT > 260) wheelP = under && !under.sky && !is.follow ? under.p : null; wheelT = tw; const k = Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0016)), d = goal.d; goal.d = Math.max(3, Math.min(100, d * k));
    if (k < 1 && wheelP && ptr) { const f = 1 - goal.d / d, p = wheelP; goal.x += (p[0] - goal.x) * f; goal.y += (p[1] - goal.y) * f; goal.z += (p[2] + .3 - goal.z) * f; goal.pitch += (.27 - goal.pitch) * f * .5; } if (k > 1 && goal.d > 70) for (const n of ['x', 'y', 'z', 'pitch']) goal[n] += (St.HOME[n] - goal[n]) * .15;
  }, { passive: false });
  addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey && !modal() && 'wasdqe'.includes(e.key.toLowerCase())) keys.add(e.key.toLowerCase()); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
}
