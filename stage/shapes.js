/* The new shapes travel as small corrections: triangles are walked neighbour to neighbour, and every new corner is guessed from the ones before it.
   scripts/pack_shapes.mjs packs; the game unpacks here into the plain lists it draws from. */
const SIZE = [3, 4, 4, 2, 4];      // numbers per corner: place, direction + tile, picture, paint, extras
export const layout = sets => { let at = 0; const add = n => { const a = at; at += n + (-n & 3); return a; }; for (const s of sets) { s.p = add(s.n * 6); s.nr = add(s.n * 4); s.uv = add(s.n * 8); s.b = add(s.n * 2); s.ex = add(s.n * 4); s.f = add(s.t * 6); } return at; };
const views = (buf, s) => [new Uint16Array(buf, s.p, s.n * 3), new Int8Array(buf, s.nr, s.n * 4), new Int16Array(buf, s.uv, s.n * 4), new Uint8Array(buf, s.b, s.n * 2), new Uint8Array(buf, s.ex, s.n * 4)];
const BACK = 12, byte = v => v << 24 >> 24, two = v => v << 16 >> 16, wrap = [two, byte, two, byte, byte];
/* Walks one shape. `take(stream, value)` gives back the next stored number when unpacking; when packing it is handed the number to store. */
export function walk(buf, s, take, F, V = views(buf, s), packing = false) {
  const N = s.n, T3 = s.t * 3, A = F; let top = 0;
  for (let i = 0; i < T3; i += 3) {
    let known = -1, fresh = 0; const first = top;
    for (let j = 0; j < 3; j++) { const v = top - take(0, packing ? top - A[i + j] : 0); A[i + j] = v; if (v === top) { top++; fresh++; } else if (known < 0) known = v; }
    if (!fresh) continue;
    for (let j = 0; j < 3; j++) { const v = A[i + j]; if (v < first) continue;
      const a = A[i + (j + 1) % 3], b = A[i + (j + 2) % 3], ka = a < first || a < v, kb = b < first || b < v; let d = -1;
      if (ka && kb) for (let q = i - 3, e = Math.max(0, i - BACK * 3); q >= e; q -= 3) { const x = A[q], y = A[q + 1], z = A[q + 2]; if (x === b && y === a) { d = z; break; } if (y === b && z === a) { d = x; break; } if (z === b && x === a) { d = y; break; } }
      const near = ka && kb ? (a > b ? a : b) : ka ? a : kb ? b : v - 1;
      let same = 0; if (d < 0) { same = take(1, packing ? twin(V[0], N, v) : 0); }
      for (let k = 0; k < 5; k++) { const L = V[k], w = wrap[k]; for (let c = 0; c < SIZE[k]; c++) { const o = c * N;
        if (k === 0 && same) { L[o + v] = L[o + v - same]; continue; }
        const g = near < 0 ? 0 : d >= 0 && (k === 0 || k === 2) ? L[o + a] + L[o + b] - L[o + d] : L[o + near]; const r = take(2 + k * 4 + c, packing ? w(L[o + v] - g) : 0); if (!packing) L[o + v] = w(g + r); } } }
  }
}
const twin = (P, N, v) => { for (let k = 1; k <= 60 && k <= v; k++) if (P[v] === P[v - k] && P[N + v] === P[N + v - k] && P[2 * N + v] === P[2 * N + v - k]) return k; return 0; };
export const zig = v => v << 1 ^ v >> 31, zag = v => v >>> 1 ^ -(v & 1), STREAMS = 22, WIDE = i => i === 0 || i >= 2 && i < 5 || i >= 10 && i < 14;
export function unpackShapes(bytes, sets) {      // -> the plain lists
  const out = new ArrayBuffer(layout(sets)), head = new Uint32Array(bytes.buffer, bytes.byteOffset, STREAMS), lo = [], hi = [], at = new Uint32Array(STREAMS); let p = STREAMS * 4;
  for (let i = 0; i < STREAMS; i++) { lo[i] = bytes.subarray(p, p += head[i]); hi[i] = WIDE(i) ? bytes.subarray(p, p += head[i]) : null; }
  const take = i => { const k = at[i]++, v = hi[i] ? lo[i][k] | hi[i][k] << 8 : lo[i][k]; return i > 1 ? v >>> 1 ^ -(v & 1) : v; };
  for (const s of sets) walk(out, s, take, new Uint16Array(out, s.f, s.t * 3)); return out;
}
