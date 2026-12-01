// 12-01：写名刺时，一笔一笔写出来。
// 字体没有笔画数据（隶书的笔画大多连成一个轮廓），所以在浏览器里把字画到小画布上，
// 按每个像素所在的横、竖、撇、捺哪个方向最长，把字拆成一段一段的“笔画”，
// 再按从上到下、从左到右的顺序，每一笔顺着它的方向写出来。不是真的笔顺，看上去像在写。
const DIRS = [[1, 0], [0, 1], [1, 1], [-1, 1]];   // 横、竖、捺（↘）、撇（↙）
export function strokesOf(ch, font, S = 160) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${Math.round(S * 0.9)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
  g.fillText(ch, S / 2, S / 2);
  const src = g.getImageData(0, 0, S, S).data, N = S * S, alpha = new Float32Array(N), ink = new Uint8Array(N);
  for (let i = 0; i < N; i++) { alpha[i] = src[i * 4 + 3] / 255; ink[i] = alpha[i] > 0.35; }
  // run length through each ink pixel, in each of the four directions
  const run = DIRS.map(([dx, dy]) => {
    const L = new Uint16Array(N);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x; if (!ink[i] || L[i]) continue;
      let x0 = x, y0 = y; while (x0 - dx >= 0 && x0 - dx < S && y0 - dy >= 0 && ink[(y0 - dy) * S + x0 - dx]) { x0 -= dx; y0 -= dy; }
      const cells = []; let xx = x0, yy = y0;
      while (xx >= 0 && xx < S && yy < S && ink[yy * S + xx]) { cells.push(yy * S + xx); xx += dx; yy += dy; }
      for (const k of cells) L[k] = cells.length;
    }
    return L;
  });
  const lab = new Int8Array(N).fill(-1);
  for (let i = 0; i < N; i++) if (ink[i]) { let best = 0, bv = -1; for (let d = 0; d < 4; d++) { const v = run[d][i] * (d < 2 ? 1 : 0.8); if (v > bv) { bv = v; best = d; } } lab[i] = best; }
  // smooth the labels a little (majority of a 5×5 window), so a stroke is not cut into slivers
  const sm = new Int8Array(N).fill(-1);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (!ink[i]) continue; const cnt = [0, 0, 0, 0];
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < S && Y < S && lab[Y * S + X] >= 0) cnt[lab[Y * S + X]]++; }
    sm[i] = cnt.indexOf(Math.max(...cnt)); }
  // connected pieces with the same direction are strokes
  const comp = new Int32Array(N).fill(-1), parts = [];
  for (let i = 0; i < N; i++) {
    if (!ink[i] || comp[i] >= 0) continue;
    const id = parts.length, q = [i], px = []; comp[i] = id;
    while (q.length) { const k = q.pop(); px.push(k); const x = k % S, y = (k / S) | 0;
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const j = Y * S + X; if (ink[j] && comp[j] < 0 && sm[j] === sm[i]) { comp[j] = id; q.push(j); } } }
    parts.push({ id, dir: sm[i], px });
  }
  // tiny pieces join the neighbour they touch most
  const min = Math.max(12, (ink.reduce((a, b) => a + b, 0) * 0.012) | 0);
  for (const p of parts.filter(p => p.px.length < min)) {
    const touch = new Map();
    for (const k of p.px) { const x = k % S, y = (k / S) | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const o = comp[Y * S + X]; if (o >= 0 && o !== p.id && !parts[o].gone) touch.set(o, (touch.get(o) || 0) + 1); } }
    if (!touch.size) continue;
    const to = parts[[...touch].sort((a, b) => b[1] - a[1])[0][0]];
    for (const k of p.px) { comp[k] = to.id; to.px.push(k); } p.gone = true;
  }
  // the soft edge of the letter goes with the stroke next to it
  for (let i = 0; i < N; i++) {
    if (ink[i] || alpha[i] <= 0.01) continue; const x = i % S, y = (i / S) | 0; let o = -1;
    for (let r = 1; r <= 2 && o < 0; r++) for (let v = -r; v <= r && o < 0; v++) for (let u = -r; u <= r && o < 0; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < S && Y < S && comp[Y * S + X] >= 0 && !parts[comp[Y * S + X]].gone) o = comp[Y * S + X]; }
    if (o >= 0) parts[o].px.push(i);
  }
  const strokes = parts.filter(p => !p.gone).map(p => {
    let x0 = S, y0 = S, x1 = 0, y1 = 0; for (const k of p.px) { const x = k % S, y = (k / S) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // where along the stroke each pixel is: 横 left→right, 竖 top→bottom, 捺 ↘, 撇 from the top right ↙
    const f = [(x, y) => x, (x, y) => y, (x, y) => x + y, (x, y) => y - x][p.dir];
    const t = p.px.map(k => f(k % S, (k / S) | 0)), lo = Math.min(...t), hi = Math.max(...t) || 1;
    return { px: p.px, t: t.map(v => (v - lo) / Math.max(1, hi - lo)), len: Math.max(x1 - x0, y1 - y0, 4), top: y0, left: x0 };
  });
  const band = S * 0.12;
  strokes.sort((a, b) => Math.round(a.top / band) - Math.round(b.top / band) || a.left - b.left);
  return { S, alpha, strokes };
}
// write one character into a canvas, stroke by stroke. Resolves when done.
export function writeChar(canvas, ch, font, color = [18, 12, 8], speed = 1) {
  const { S, alpha, strokes } = strokesOf(ch, font);
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  for (let i = 0; i < S * S; i++) { d[i * 4] = color[0]; d[i * 4 + 1] = color[1]; d[i * 4 + 2] = color[2]; }
  const shown = new Float32Array(S * S);
  return new Promise(done => {
    let k = 0, start = null;
    const dur = s => (140 + (s.len / S) * 520) / speed;
    const frame = now => {
      if (k >= strokes.length) { for (let i = 0; i < S * S; i++) d[i * 4 + 3] = alpha[i] * 255; g.putImageData(img, 0, 0); return done(); }
      const s = strokes[k]; if (start == null) start = now;
      const p = Math.min(1, (now - start) / dur(s));
      for (let j = 0; j < s.px.length; j++) { const a = Math.max(0, Math.min(1, (p * 1.15 - s.t[j]) / 0.15)); const i = s.px[j]; if (a > shown[i]) { shown[i] = a; d[i * 4 + 3] = alpha[i] * a * 255; } }
      g.putImageData(img, 0, 0);
      if (p >= 1) { k++; start = null; setTimeout(() => requestAnimationFrame(frame), 70 / speed); } else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
