/* Softer shapes. The village is built from flat facets; this blends the light across the gentle edges (every device)
   and adds curve to the round things (computers only). Hard corners stay hard. */
const key = (P, i, n) => { const x = Math.round(P[i * 3] * 500), y = Math.round(P[i * 3 + 1] * 500), z = Math.round(P[i * 3 + 2] * 500); return (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(n, 2654435761)) >>> 0; };
/* corners that sit in the same place on the same part, given one number */
function weld(P, id) {
  const N = P.length / 3; let S = 16; while (S < N * 2) S *= 2; const slot = new Int32Array(S).fill(-1), g = new Int32Array(N); let n = 0; const rep = new Int32Array(N);
  for (let i = 0; i < N; i++) { const nd = id[i * 2]; let h = key(P, i, nd) & (S - 1);
    for (;;) { const r = slot[h]; if (r < 0) { slot[h] = i; rep[n] = i; g[i] = n++; break; } if (id[r * 2] === nd && Math.abs(P[r * 3] - P[i * 3]) < .003 && Math.abs(P[r * 3 + 1] - P[i * 3 + 1]) < .003 && Math.abs(P[r * 3 + 2] - P[i * 3 + 2]) < .003) { g[i] = g[r]; break; } h = (h + 1) & (S - 1); } }
  return { g, n };
}
export function smooth(geo, deg = 50) {
  const P = geo.attributes.position.array, A = geo.attributes.aN.array, id = geo.attributes.aId.array, F = geo.index.array, N = P.length / 3, T = F.length / 3, { g, n } = weld(P, id), cut = Math.cos(deg * Math.PI / 180);
  const fn = new Float32Array(T * 4), start = new Int32Array(n + 1);
  for (let t = 0; t < T; t++) { const a = F[t * 3], b = F[t * 3 + 1], c = F[t * 3 + 2], ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-12) continue;
    const s = x * (A[a * 4] + A[b * 4] + A[c * 4]) + y * (A[a * 4 + 1] + A[b * 4 + 1] + A[c * 4 + 1]) + z * (A[a * 4 + 2] + A[b * 4 + 2] + A[c * 4 + 2]) < 0 ? -1 / l : 1 / l; fn[t * 4] = x * s; fn[t * 4 + 1] = y * s; fn[t * 4 + 2] = z * s; fn[t * 4 + 3] = Math.sqrt(l); for (let j = 0; j < 3; j++) start[g[F[t * 3 + j]] + 1]++; }
  for (let i = 0; i < n; i++) start[i + 1] += start[i]; const at = start.slice(), list = new Int32Array(start[n]); for (let t = 0; t < T; t++) if (fn[t * 4 + 3]) for (let j = 0; j < 3; j++) list[at[g[F[t * 3 + j]]]++] = t;
  const out = new Int8Array(A.length); for (let i = 0; i < N; i++) { const nx = A[i * 4], ny = A[i * 4 + 1], nz = A[i * 4 + 2], L = Math.hypot(nx, ny, nz) || 1; let x = 0, y = 0, z = 0; for (let k = start[g[i]]; k < start[g[i] + 1]; k++) { const t = list[k] * 4; if ((fn[t] * nx + fn[t + 1] * ny + fn[t + 2] * nz) / L > cut) { const w = fn[t + 3]; x += fn[t] * w; y += fn[t + 1] * w; z += fn[t + 2] * w; } } const l = Math.hypot(x, y, z); if (l < 1e-9) { out[i * 4] = nx; out[i * 4 + 1] = ny; out[i * 4 + 2] = nz; } else { out[i * 4] = Math.round(x / l * 127); out[i * 4 + 1] = Math.round(y / l * 127); out[i * 4 + 2] = Math.round(z / l * 127); } }
  A.set(out);
}
/* each chosen triangle becomes four, with the new corners pulled out onto a curve */
export function round(geo, want, Attr, k = .75) {
  const at = geo.attributes, P = at.position.array, A = at.aN.array, id = at.aId.array, a1 = at.a1.array, ex = at.aEx.array, F = geo.index.array, N = P.length / 3, T = F.length / 3, { g, n } = weld(P, id), pickT = new Uint8Array(T); let m = 0; for (let t = 0; t < T; t++) if (want(F[t * 3], F[t * 3 + 1], F[t * 3 + 2])) { pickT[t] = 1; m++; }
  if (!m) return 0; let S = 16; while (S < m * 6) S *= 2; const K = new Float64Array(S).fill(-1), cnt = new Uint8Array(S), hard = new Uint8Array(S), first = new Int32Array(S * 2), mid = new Float32Array(S * 3);
  const find = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b), q = lo * n + hi; let h = (Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0 & (S - 1); while (K[h] !== q) { if (K[h] < 0) { K[h] = q; break; } h = (h + 1) & (S - 1); } return h; }, dot = (i, j) => (A[i * 4] * A[j * 4] + A[i * 4 + 1] * A[j * 4 + 1] + A[i * 4 + 2] * A[j * 4 + 2]) / 16129;
  for (let t = 0; t < T; t++) for (let j = 0; j < 3; j++) { if (!pickT[t]) break; let a = F[t * 3 + j], b = F[t * 3 + (j + 1) % 3]; if (g[a] === g[b]) continue; if (g[a] > g[b]) [a, b] = [b, a]; const h = find(g[a], g[b]); if (!cnt[h]) { first[h * 2] = a; first[h * 2 + 1] = b; } else if (dot(first[h * 2], a) < .97 || dot(first[h * 2 + 1], b) < .97) hard[h] = 1; cnt[h]++; }
  const cap = N + m * 3, p2 = new Float32Array(cap * 3), n2 = new Int8Array(cap * 4), b2 = new Uint8Array(cap * 4), e2 = new Uint8Array(cap * 4), i2 = new Uint16Array(cap * 2), f2 = new Uint32Array((T - m) * 3 + m * 12); p2.set(P); n2.set(A); b2.set(a1); e2.set(ex); i2.set(id); let w = N, o = 0; const v = [0, 0, 0];
  for (let t = 0; t < T; t++) { const f = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]]; if (!pickT[t]) { f2[o++] = f[0]; f2[o++] = f[1]; f2[o++] = f[2]; continue; }
    for (let j = 0; j < 3; j++) { const a = f[j], b = f[(j + 1) % 3], q = w++, h = g[a] === g[b] ? -1 : find(g[a], g[b]), bend = h >= 0 && cnt[h] > 1 && !hard[h]; let da = 0, db = 0; const mx = (P[a * 3] + P[b * 3]) / 2, my = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, mz = (P[a * 3 + 2] + P[b * 3 + 2]) / 2;
      if (bend) { da = ((mx - P[a * 3]) * A[a * 4] + (my - P[a * 3 + 1]) * A[a * 4 + 1] + (mz - P[a * 3 + 2]) * A[a * 4 + 2]) / 16129; db = ((mx - P[b * 3]) * A[b * 4] + (my - P[b * 3 + 1]) * A[b * 4 + 1] + (mz - P[b * 3 + 2]) * A[b * 4 + 2]) / 16129; }
      p2[q * 3] = mx - k / 2 * (da * A[a * 4] + db * A[b * 4]); p2[q * 3 + 1] = my - k / 2 * (da * A[a * 4 + 1] + db * A[b * 4 + 1]); p2[q * 3 + 2] = mz - k / 2 * (da * A[a * 4 + 2] + db * A[b * 4 + 2]);
      let x = A[a * 4] + A[b * 4], y = A[a * 4 + 1] + A[b * 4 + 1], z = A[a * 4 + 2] + A[b * 4 + 2]; const l = 127 / (Math.hypot(x, y, z) || 1); n2[q * 4] = Math.round(x * l); n2[q * 4 + 1] = Math.round(y * l); n2[q * 4 + 2] = Math.round(z * l); b2[q * 4] = a1[a * 4] + a1[b * 4] >> 1; for (let c = 1; c < 4; c++) b2[q * 4 + c] = a1[f[2] * 4 + c]; for (let c = 0; c < 4; c++) e2[q * 4 + c] = ex[f[2] * 4 + c]; i2[q * 2] = id[a * 2]; i2[q * 2 + 1] = id[a * 2 + 1]; v[j] = q; }
    for (const q of [f[0], v[0], v[2], v[0], f[1], v[1], v[2], v[1], f[2], v[0], v[1], v[2]]) f2[o++] = q; }
  for (const [nm, arr, s, nz] of [['position', p2, 3], ['aN', n2, 4, true], ['a1', b2, 4], ['aEx', e2, 4], ['aId', i2, 2]]) geo.setAttribute(nm, new Attr(arr, s, !!nz)); geo.setIndex(new Attr(f2, 1)); return m;
}
/* What each surface is made of, tucked into a spare slot of every corner: 1 knit round, 2 knit flat, 3 wood (with the way its grain runs), 4 tin, 6 wool, 7 fir, 9 tin arm. Heroes bring their own. */
export function dress(geo, code) {
  const at = geo.attributes, P = at.position.array, id = at.aId.array, a1 = at.a1.array, ex = at.aEx.array, N = P.length / 3; let wood = 0;
  for (let i = 0; i < N; i++) { if (a1[i * 4 + 3] > 0 || ex[i * 4] | ex[i * 4 + 1] | ex[i * 4 + 2] | ex[i * 4 + 3]) continue; const c = code(a1[i * 4 + 1], id[i * 2], id[i * 2 + 1]); ex[i * 4 + 3] = c; if (c === 3) wood++; }
  if (!wood) return; const F = geo.index.array, { g, n } = weld(P, id), up = Int32Array.from({ length: n }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < F.length; t += 3) if (ex[F[t] * 4 + 3] === 3 && !a1[F[t] * 4 + 3]) { const a = top(g[F[t]]); up[top(g[F[t + 1]])] = a; up[top(g[F[t + 2]])] = a; }
  const M = new Map(); for (let i = 0; i < N; i++) if (ex[i * 4 + 3] === 3 && !a1[i * 4 + 3]) { const r = top(g[i]), m = M.get(r) || M.set(r, new Float64Array(10)).get(r), x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; m[0]++; m[1] += x; m[2] += y; m[3] += z; m[4] += x * x; m[5] += y * y; m[6] += z * z; m[7] += x * y; m[8] += x * z; m[9] += y * z; }
  const dir = new Map(); for (const [r, m] of M) { const k = m[0], a = m[1] / k, b = m[2] / k, c = m[3] / k, xx = m[4] / k - a * a, yy = m[5] / k - b * b, zz = m[6] / k - c * c, xy = m[7] / k - a * b, xz = m[8] / k - a * c, yz = m[9] / k - b * c; let v = [xx + .01, yy + .007, zz + .004]; for (let q = 0; q < 14; q++) { const [x, y, z] = v, w = [xx * x + xy * y + xz * z, xy * x + yy * y + yz * z, xz * x + yz * y + zz * z], l = Math.hypot(...w) || 1; v = w.map(e => e / l); } dir.set(r, v.map(e => Math.round(e * 127 + 128))); }
  for (let i = 0; i < N; i++) if (ex[i * 4 + 3] === 3 && !a1[i * 4 + 3]) { const d = dir.get(top(g[i])); ex[i * 4] = d[0]; ex[i * 4 + 1] = d[1]; ex[i * 4 + 2] = d[2]; }
}
