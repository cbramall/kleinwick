/* One lift, not two: the little wheel house stands where the big tower was, small red cars climb out of it and blue ones come back down.
   Shared by the game and by scripts/pack_village.mjs, which moves the house and pylon while packing the village. */
const c0 = [20.65, 27.1, 4.75], c1 = [38.4, 25.9, 8.1], turn = .2, slope = -.151, y0 = 27.4, y1 = 70, mast = 40.5, hang = 1.55, l = Math.hypot(1, slope);
const x = y => c1[0] + slope * (y - c1[1]);
function z(y) {      // two sagging spans of cable
  const A = [29.4, c1[2] + 4.6], B = [mast, 19.8], C = [y1, 34.6]; if (y <= A[0]) return A[1];
  const [p, q, sag] = y < B[0] ? [A, B, .25] : [B, C, .8], u = (y - p[0]) / (q[0] - p[0]); return p[1] + (q[1] - p[1]) * u - sag * 4 * u * (1 - u);
}
const at = (y, side) => [x(y) + side * hang / l, y - side * hang * slope / l, z(y)];
function spin(p, a, b, r) {      // carry a point from spot a to spot b, turning it by r on the way
  const c = Math.cos(r), s = Math.sin(r), dx = p[0] - a[0], dy = p[1] - a[1]; return [b[0] + dx * c - dy * s, b[1] + dx * s + dy * c, p[2] - a[2] + b[2]];
}
export const LIFT = { c0, c1, turn, y0, y1, mast, x, z, at, spin, yaw: Math.atan2(1, slope), m0: [23.3, 41.3, 8.2], m1: [x(mast), mast, 13.35] };
