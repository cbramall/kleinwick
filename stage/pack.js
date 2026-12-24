/* How the village travels: every list of numbers is turned into small whole-number steps, and the steps are stored one byte
   layer at a time, which zips far better than the numbers themselves. scripts/pack_village.mjs packs; the game unpacks. */
export function unpack(bytes, [at, n, layers, strides]) {      // -> Int32Array
  const v = new Int32Array(n); for (let b = 0; b < layers; b++) for (let i = 0, a = at + b * n, s = b * 8; i < n; i++) v[i] |= bytes[a + i] << s;
  for (let i = 0; i < n; i++) v[i] = v[i] >>> 1 ^ -(v[i] & 1); for (const d of strides) for (let i = d; i < n; i++) v[i] = v[i] + v[i - d] | 0; return v;
}
export function pack(list, strides) {      // -> [byte layers, how to undo it]
  const v = Int32Array.from(list), n = v.length; for (const d of [...strides].reverse()) for (let i = n - 1; i >= d; i--) v[i] = v[i] - v[i - d] | 0;
  let top = 0; for (let i = 0; i < n; i++) { v[i] = v[i] << 1 ^ v[i] >> 31; top |= v[i]; } let layers = 1; while (layers < 4 && top >>> layers * 8) layers++;
  const out = new Uint8Array(n * layers); for (let b = 0; b < layers; b++) for (let i = 0; i < n; i++) out[b * n + i] = v[i] >>> b * 8; return [out, [n, layers, strides]];
}
