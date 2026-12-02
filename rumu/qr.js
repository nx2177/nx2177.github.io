// 12-01：分享海报上的二维码。自己写的最小编码器：字节模式、纠错等级 M、版本 1–10、自动选掩码。
// 返回一个 size×size 的布尔矩阵（true = 黑）。
const EC_M = [  // [每块纠错码字数, 块数1, 每块数据码字数1, 块数2, 每块数据码字数2]，版本 1–10，等级 M
  [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
  [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
// GF(256)
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
{ let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function rsEC(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) { const g = new Array(gen.length + 1).fill(0); for (let j = 0; j < gen.length; j++) { g[j] ^= gen[j]; g[j + 1] ^= mul(gen[j], EXP[i]); } gen = g; }
  const r = new Array(n).fill(0);
  for (const d of data) { const f = d ^ r.shift(); r.push(0); for (let j = 0; j < n; j++) r[j] ^= mul(gen[j + 1], f); }
  return r;
}
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let ver = 0, spec;
  for (let v = 1; v <= 10; v++) { const e = EC_M[v - 1], cap = e[1] * e[2] + e[3] * e[4]; if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) { ver = v; spec = e; break; } }
  if (!ver) throw new Error('text too long for the QR code');
  const cap = spec[1] * spec[2] + spec[3] * spec[4];
  // data bits
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 0x11 : 0xec);
  // blocks, error correction, interleave
  const blocks = [], ecs = []; let k = 0;
  for (const [cnt, len] of [[spec[1], spec[2]], [spec[3], spec[4]]]) for (let i = 0; i < cnt; i++) { const b = data.slice(k, k + len); k += len; blocks.push(b); ecs.push(rsEC(b, spec[0])); }
  const out = [];
  for (let i = 0; i < Math.max(...blocks.map(b => b.length)); i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < spec[0]; i++) for (const e of ecs) out.push(e[i]);
  // matrix
  const N = ver * 4 + 17, M = Array.from({ length: N }, () => new Array(N).fill(false)), F = Array.from({ length: N }, () => new Array(N).fill(false));
  const set = (x, y, v) => { M[y][x] = v; F[y][x] = true; };
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
  for (let i = 0; i < N; i++) { if (!F[6][i]) set(i, 6, i % 2 === 0); if (!F[i][6]) set(6, i, i % 2 === 0); }
  const al = ALIGN[ver - 1];
  const last = al.length - 1;
  al.forEach((ay, i) => al.forEach((ax, j) => { if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  // reserve format and version areas
  for (let i = 0; i < 9; i++) { if (!F[8][i]) set(i, 8, false); if (!F[i][8]) set(8, i, false); }
  for (let i = 0; i < 8; i++) { set(N - 1 - i, 8, false); set(8, N - 1 - i, false); }
  set(8, N - 8, true);   // the dark module
  if (ver >= 7) for (let i = 0; i < 18; i++) { set(N - 11 + (i % 3), (i / 3) | 0, false); set((i / 3) | 0, N - 11 + (i % 3), false); }
  // place data, zigzag
  const dbits = []; for (const b of out) for (let i = 7; i >= 0; i--) dbits.push((b >> i) & 1);
  let bi = 0;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < N; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert;
      if (!F[y][x]) { M[y][x] = bi < dbits.length ? !!dbits[bi] : false; bi++; }
    }
  }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (((y / 2) | 0) + ((x / 3) | 0)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
  const withFormat = (G, mask) => {
    let d = (0 << 3) | mask, rem = d;   // level M = 00
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const fb = ((d << 10) | rem) ^ 0x5412;
    const b = i => ((fb >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) G[i][8] = b(i);
    G[7][8] = b(6); G[8][8] = b(7); G[8][7] = b(8);
    for (let i = 9; i < 15; i++) G[8][14 - i] = b(i);
    for (let i = 0; i < 8; i++) G[8][N - 1 - i] = b(i);
    for (let i = 8; i < 15; i++) G[N - 15 + i][8] = b(i);
    G[N - 8][8] = true;
    if (ver >= 7) {
      let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
      const vb = (ver << 12) | r;
      for (let i = 0; i < 18; i++) { const v = ((vb >> i) & 1) === 1, a = N - 11 + (i % 3), c = (i / 3) | 0; G[c][a] = v; G[a][c] = v; }
    }
    return G;
  };
  const penalty = G => {
    let p = 0;
    for (let t = 0; t < 2; t++) for (let i = 0; i < N; i++) { let run = 1; for (let j = 1; j < N; j++) { const a = t ? G[j][i] : G[i][j], b = t ? G[j - 1][i] : G[i][j - 1]; if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const c = G[y][x]; if (c === G[y][x + 1] && c === G[y + 1][x] && c === G[y + 1][x + 1]) p += 3; }
    const pat = [true, false, true, true, true, false, true, false, false, false, false], rp = [...pat].reverse();
    for (let y = 0; y < N; y++) for (let x = 0; x + 11 <= N; x++) for (const q of [pat, rp]) { if (q.every((v, i) => G[y][x + i] === v)) p += 40; if (q.every((v, i) => G[x + i][y] === v)) p += 40; }
    const dark = G.flat().filter(Boolean).length; p += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
    return p;
  };
  let best = null, bestP = Infinity;
  for (let m = 0; m < 8; m++) {
    const G = M.map((row, y) => row.map((v, x) => F[y][x] ? v : v !== MASKS[m](x, y)));
    withFormat(G, m); const p = penalty(G); if (p < bestP) { bestP = p; best = G; }
  }
  return best;
}
