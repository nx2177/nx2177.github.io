// The tomb built of whole bricks (11-29, second version). Every brick is a full 0.32 x 0.16 x 0.05 m block; the thickness of the
// walls, the vaults and the arch rings IS the bricks: the long walls and vaults are courses of bricks laid lengthwise, each going
// 16 cm into the wall; the arch rings (the short zones: gates, steps, the three arches between the chambers, the rear niche wall)
// are voussoirs standing radially round the opening, each one running through the whole depth of the arch, so on the arch face you
// see its end and on the underside of the arch its long side (site photo of a vault, DSC_0275; wall face DSC01923).
// The surveyed meshes (tomb_game.glb) are not drawn: they stay only as the collider. Down a joint you see the sides of the bricks. Sections come from openings.js (inner opening and outer outline of every zone).
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import OPEN from './openings.js';

const L = 0.32, W = 0.16, H = 0.05;
const TEX_M = 0.4;                                    // one atlas cell covers 0.40 m
const PATTERN_CELLS = [5, 6, 7], PLAIN_CELLS = [0, 1, 2, 3, 4];
const SHORT = 0.4;                                    // zones shallower than this are arch rings

// ---------- random ----------
let seed = 20261129;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + (b - a) * rnd();
const pick = a => a[Math.floor(rnd() * a.length)];
function h3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vn3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), l = (a, b, t) => a + (b - a) * t, c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm3 = (x, y, z, o = 3) => { let s = 0, a = 0.5, n = 0, f = 1; for (let i = 0; i < o; i++) { s += a * vn3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- one brick: a full block, all six faces, edges worn round and knocked here and there ----------
function brickGeo(a, b, c, s) {
  const seg = d => Math.max(1, Math.min(4, Math.round(d / 0.08)));   // few segments: ~60 triangles a brick
  const g = new THREE.BoxGeometry(a, b, c, seg(a), seg(b), seg(c));
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, p = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    let u, v; if (Math.abs(nz) > 0.5) { u = p.x; v = p.y; } else if (Math.abs(ny) > 0.5) { u = p.x; v = p.z; } else { u = p.z; v = p.y; }
    uv.setXY(i, u / TEX_M + 0.5, v / TEX_M + 0.5);
    const dx = a / 2 - Math.abs(p.x), dy = b / 2 - Math.abs(p.y), dz = c / 2 - Math.abs(p.z);
    const e2 = [dx, dy, dz].sort((m, n) => m - n)[1];
    const w = d => Math.exp(-d / 0.008);
    dir.set(-Math.sign(p.x) * w(dx), -Math.sign(p.y) * w(dy), -Math.sign(p.z) * w(dz));
    if (dir.lengthSq() < 1e-8) continue;
    dir.normalize();
    const chip = sstep(0.68, 0.88, fbm3(p.x * 26 + s, p.y * 26, p.z * 26 + s * 0.7, 3)) * Math.max(0, 1 - e2 / 0.01) * 0.003;
    const round = Math.pow(Math.max(0, 1 - e2 / 0.005), 2) * 0.0011;
    const amt = chip + round;
    pos.setXYZ(i, p.x + dir.x * amt, p.y + dir.y * amt, p.z + dir.z * amt);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- 2D polylines (z, y) ----------
function measure(pts) { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return s; }
function at(pts, S, s) {
  s = Math.max(0, Math.min(S[S.length - 1], s));
  let i = 1; while (i < S.length - 1 && S[i] < s) i++;
  const t = (s - S[i - 1]) / Math.max(1e-9, S[i] - S[i - 1]);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
}
function tangentAt(pts, S, s, h = 0.012) { const a = at(pts, S, s - h), b = at(pts, S, s + h), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
function inPoly(poly, z, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [zi, yi] = poly[i], [zj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && z < (zj - zi) * (y - yi) / (yj - yi) + zi) c = !c;
  }
  return c;
}
const closeDown = pts => pts.concat([[pts[pts.length - 1][0], -5], [pts[0][0], -5]]);
const polyArea = poly => { let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]); return Math.abs(a / 2); };
function offsetLine(pts, d) {   // the opening's outline pushed outward (away from the opening) by d, every 1 cm
  const S = measure(pts), out = [];
  for (let s = 0; s <= S[S.length - 1] + 1e-6; s += 0.01) {
    const p = at(pts, S, s), t = tangentAt(pts, S, s), m = [-t[1], t[0]];
    out.push([p[0] + m[0] * d, p[1] + m[1] * d]);
  }
  return out;
}
// how fast the outline turns at s (1/m): a brick there must widen by that much per metre outward to close against its neighbours
function curvature(pts, S, s, h) {
  const a = tangentAt(pts, S, s - h / 2, 0.006), b = tangentAt(pts, S, s + h / 2, 0.006);
  return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / h;
}
const longest = ok => {   // longest run of true in a list of samples -> [i0, i1] or null
  let best = null, i0 = -1; ok = ok.concat([false]);
  ok.forEach((v, i) => { if (v && i0 < 0) i0 = i; if (!v && i0 >= 0) { if (!best || i - 1 - i0 > best[1] - best[0]) best = [i0, i - 1]; i0 = -1; } });
  return best;
};

export async function buildBricks({ scene, tombMeshes, roofPlane, texBase = 'tex/' }) {
  seed = 20261129;
  const floors = [];
  for (const m of tombMeshes) if (m.userData.kind === 'floor') {
    const b = new THREE.Box3().setFromObject(m); floors.push({ name: m.userData.name, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, top: b.max.y });
  }
  const floorTop = (x, z) => { let t = -Infinity; for (const f of floors) if (x >= f.x0 - 1e-4 && x <= f.x1 + 1e-4 && z >= f.z0 - 1e-4 && z <= f.z1 + 1e-4) t = Math.max(t, f.top); return t; };
  const floorsNear = (x0, x1) => floors.filter(f => f.x1 >= x0 - 0.02 && f.x0 <= x1 + 0.02).map(f => f.top);
  // the 甬道 ear niches cut through the side walls: rays find where the wall really stands
  const rayGeo = [];
  for (const m of tombMeshes) if (/^(Yongdao_(WallsVault|EarNiche)|Qianshi_WallsVault)/.test(m.userData.name)) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); rayGeo.push(g.index ? g.toNonIndexed() : g); }
  let bvh = null;
  if (rayGeo.length) { const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'); bvh = new MeshBVH(mergeGeometries(rayGeo, false)); }
  const ray = new THREE.Ray(), o = new THREE.Vector3(), dv = new THREE.Vector3();
  const solidAt = (p, n) => { if (!bvh) return true; o.copy(p).addScaledVector(n, 0.04); dv.copy(n).negate(); ray.set(o, dv); const h = bvh.raycastFirst(ray, THREE.DoubleSide); return !!h && h.distance < 0.075; };

  const zones = Object.entries(OPEN).map(([name, z]) => ({ name, ...z, poly: closeDown(z.pts), opoly: closeDown(z.outer) })).sort((a, b) => a.x0 - b.x0);
  for (const z of zones) z.area = polyArea(z.pts);
  // long zones with the same opening are one stretch of wall (甬道 + 前室)
  const runs = [];
  for (const z of zones) {
    const last = runs[runs.length - 1];
    if (last && !last.short && z.x1 - z.x0 >= SHORT && JSON.stringify(last.pts) === JSON.stringify(z.pts) && Math.abs(last.x1 - z.x0) < 1e-3) { last.x1 = z.x1; last.names.push(z.name); }
    else runs.push({ ...z, names: [z.name], short: z.x1 - z.x0 < SHORT });
  }

  // ----- instances, bucketed by brick shape x 1.5 m slice (frustum culling works per slice) -----
  const geos = new Map(), buckets = new Map();
  const geoFor = (a, b, c) => { const v = Math.floor(rnd() * 2), k = `${a.toFixed(3)}|${b.toFixed(3)}|${c.toFixed(3)}|${v}`; if (!geos.has(k)) geos.set(k, brickGeo(a, b, c, v * 3.7 + 1.3 + a * 10)); return k; };
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  let count = 0;
  // centre: the brick's centre; x: its first axis (dims[0]); z: its third axis (dims[2]); dims: the uncut brick; sx/sy/sz: cuts
  function add(centre, x, z, dims, { sx = 1, sy = 1, sz = 1, cells = PLAIN_CELLS, tint = 1, group = null, tilt = 0.003, taper = [0, 0] } = {}) {
    Z.copy(z).normalize(); X.copy(x).addScaledVector(Z, -X.dot(Z)).normalize(); Y.crossVectors(Z, X);
    M.makeBasis(X, Y, Z); q.setFromRotationMatrix(M);
    e.set(rr(-tilt, tilt), rr(-tilt, tilt), rr(-tilt, tilt)); q.multiply(new THREE.Quaternion().setFromEuler(e));
    sc.set(sx, sy, sz); M.compose(centre, q, sc);
    const gk = geoFor(...dims), key = `${gk}|${group || Math.floor(centre.x / 1.5)}`;
    if (!buckets.has(key)) buckets.set(key, { gk, list: [], name: group });
    const k = tint * rr(0.78, 1.06);
    buckets.get(key).list.push({ m: M.clone(), c: [k * rr(0.97, 1.03), k, k * rr(0.95, 1.02)], cell: pick(cells), taper: [taper[0], taper[1] * sx] });
    count++;
  }
  const GV = () => rr(0.0005, 0.0013);                                     // joints: the bricks are laid tight against each other
  const proud = () => rr(0.0008, 0.0024) + (rnd() < 0.05 ? rr(0.002, 0.005) : 0);   // a little out of line (never behind the survey, or the earth would show through)
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ===== long walls and vaults: courses of bricks laid lengthwise, each 16 cm deep into the wall =====
  for (const r of runs.filter(r => !r.short)) {
    const pts = r.pts, crown = pts.reduce((bi, p, i) => (p[1] > pts[bi][1] ? i : bi), 0);
    const halves = [pts.slice(0, crown + 1), pts.slice(crown).reverse()];
    const fl = Math.min(...floorsNear(r.x0, r.x1));
    const tops = [];
    halves.forEach((hp, side) => {
      const S = measure(hp), Send = S[S.length - 1];
      let s = 0; while (s < Send && at(hp, S, s)[1] < fl) s += 0.002;
      let k = 0;
      while (true) {
        const gv = GV(); if (s + gv + H > Send - 0.0015) break;
        course(r, hp, S, s + gv + H / 2, side, k++); s += gv + H;
      }
      tops.push(Send - s);
    });
    const gap = tops[0] + tops[1];
    // what is left at the crown is filled up, however wide: one brick or several, cut to fit
    if (gap > 0.002) {
      const nC = Math.max(1, Math.round(gap / (H + 0.001))), th = gap / nC, S0 = measure(halves[0]), S1 = measure(halves[1]);
      const e0 = S0[S0.length - 1], e1 = S1[S1.length - 1];
      for (let i = 0; i < nC; i++) {
        const u = (i + 0.5) * th;                        // along the arc from the left side's last course, over the crown
        if (u <= tops[0]) course(r, halves[0], S0, e0 - tops[0] + u, 0, 1000 + i, (th - 0.0008) / H);
        else course(r, halves[1], S1, e1 - (u - tops[0]), 1, 1000 + i, (th - 0.0008) / H);
      }
    }
    endRings(r);
  }
  function course(r, hp, S, s, side, k, sy = 1, crownPt = null) {
    const p2 = crownPt || at(hp, S, s), t2 = tangentAt(hp, S, s);
    let n2 = side === 0 ? [t2[1], -t2[0]] : [-t2[1], t2[0]];        // into the room
    if (crownPt) n2 = [0, -1];
    const n = v3(0, n2[1], n2[0]);
    const kap = crownPt ? 0 : curvature(hp, S, s, H);   // 刀形砖: each vault brick a little wider on the outside, so the courses close up tight
    const off = (k % 2) * (L / 2) + rr(-0.03, 0.03);
    let x = r.x0 - ((r.x0 * 7.31 + k * 0.137 + off) % L);
    while (x < r.x1) {
      const len = L * rr(0.97, 1.01), gh = GV();
      let a = Math.max(x, r.x0) + gh / 2, b = Math.min(x + len, r.x1) - gh / 2;
      x += len + gh;
      if (b - a < 0.04) continue;
      if (p2[1] + H / 2 < floorTop((a + b) / 2, p2[0] + n2[0] * 0.05) - 0.002) continue;   // buried under the floor
      if (bvh && r.names.some(nm => /Yongdao|Qianshi/.test(nm))) {   // shorten where the ear niches open
        const ok = []; for (let i = 0; i <= 8; i++) ok.push(solidAt(v3(a + (b - a) * i / 8, p2[1], p2[0]), n));
        const best = longest(ok); if (!best) continue;
        if (best[0] > 0 || best[1] < 8) { const na = a + (b - a) * best[0] / 8 + (best[0] ? 0.004 : 0), nb = a + (b - a) * best[1] / 8 - (best[1] < 8 ? 0.004 : 0); if (nb - na < 0.04) continue; a = na; b = nb; }
      }
      const c = v3((a + b) / 2, p2[1], p2[0]).addScaledVector(n, proud() - W / 2);
      add(c, v3(1, 0, 0), n, [L, H, W], { sx: (b - a) / L, sy, cells: rnd() < 0.3 ? PATTERN_CELLS : PLAIN_CELLS, taper: [kap, 0] });
    }
  }
  // where the next zone's opening is bigger, the end of this wall shows: bricks 16 cm deep fill that face beyond the courses
  function endRings(r) {
    for (const [xf, dir] of [[r.x0, -1], [r.x1, 1]]) {
      const nb = zones.find(z => Math.abs((dir < 0 ? z.x1 : z.x0) - xf) < 1e-3); if (!nb || nb.area <= r.area) continue;
      const yLow = Math.min(...floorsNear(xf, xf));
      const region = (z, y) => y >= yLow && inPoly(nb.poly, z, y) && inPoly(r.opoly, z, y) && !inPoly(r.poly, z, y);
      rings(r, xf - dir * 0.078, 0.16, W + 0.002, 4, region, { tint: 1 });
    }
  }
  // rings of voussoirs round a zone's opening: radial W, thick H, `depth` along the axis, centred at x = cx
  function rings(z, cx, depth, d0, maxRings, region, opt = {}) {
    let reached = d0;
    for (let k = 0; k < maxRings; k++) {
      const din = d0 + k * (W + 0.0015), line = offsetLine(z.pts, din), S = measure(line);
      let placed = 0, s = rr(0, 0.02);
      while (s < S[S.length - 1]) {
        const gv = GV(), sc_ = s + gv + H / 2; s += gv + H;
        const p = at(line, S, sc_), t = tangentAt(line, S, sc_), m = [-t[1], t[0]];
        const base = p;                                                                  // inner edge of the voussoir
        const kap = curvature(line, S, sc_, H);                                          // 楔形砖: wider on the outside
        const ins = (u, v) => region(base[0] + m[0] * u + t[0] * v, base[1] + m[1] * u + t[1] * v);
        if (!ins(0.004, 0) || !ins(0.004, H * 0.4) || !ins(0.004, -H * 0.4)) continue;
        let len = W; while (len > 0.012 && !(ins(len - 0.002, H * 0.4) && ins(len - 0.002, -H * 0.4) && ins(len - 0.002, 0))) len -= 0.003;
        if (len <= 0.012) continue;   // cut pieces fill the last sliver up to the vault
        const c = v3(cx, base[1] + m[1] * len / 2, base[0] + m[0] * len / 2);
        add(c, v3(0, m[1], m[0]), v3(1, 0, 0), [W, H, depth], { sx: len / W, cells: rnd() < 0.35 ? PATTERN_CELLS : PLAIN_CELLS, tilt: 0.002, taper: [0, kap], ...opt });
        placed++;
      }
      if (placed) reached = din + W + 0.0015;
      else if (k > 0) break;
    }
    return reached;
  }

  // ===== arch rings: the short zones are built of voussoirs that run through the whole depth of the arch =====
  for (const z of runs.filter(r => r.short)) {
    const yLow = Math.min(...floorsNear(z.x0, z.x1)), depth = z.x1 - z.x0 + 0.004, cx = (z.x0 + z.x1) / 2;   // 2 mm proud of each face
    const region = (zz, y) => y >= yLow && inPoly(z.opoly, zz, y) && !inPoly(z.poly, zz, y);
    const maxR = z.name === 'Houshi_RearWall' ? 2 : 3;
    const done = rings(z, cx, depth, -0.002, maxR, region);   // the underside of the arch: 2 mm proud of the survey
    // what the rings do not reach (the big rear wall round the niche): level courses of bricks laid end-on
    const ringLine = offsetLine(z.pts, done), rl = closeDown(ringLine);
    const rest = (zz, y) => region(zz, y) && !inPoly(rl, zz, y);
    headerCourses(cx, depth, rest, yLow, Math.max(...z.outer.map(p => p[1])), z.name === 'Houshi_RearWall' ? -1 : 0);
  }
  function headerCourses(cx, depth, region, yLow, yHigh, face) {
    let y = yLow, k = 0;
    while (y + 0.02 < yHigh) {
      const gv = GV(), yc = y + gv + H / 2; y += gv + H; k++;
      let zz = -1.1 - (k % 2) * W / 2 - rr(0, 0.02);
      while (zz < 1.1) {
        const gh = GV(); let a = zz + gh / 2, b = zz + W - gh / 2; zz += W + gh;
        const ok = v => region(v, yc + H * 0.4) && region(v, yc - H * 0.4);
        while (b - a > 0.03 && !ok(a + 0.002)) a += 0.004;
        while (b - a > 0.03 && !ok(b - 0.002)) b -= 0.004;
        if (b - a <= 0.03 || !ok((a + b) / 2)) continue;
        add(v3(cx + face * rr(0, 0.002), yc, (a + b) / 2), v3(0, 0, 1), v3(1, 0, 0), [W, H, depth], { sx: (b - a) / W });
      }
    }
  }

  // ===== the sealed doorway seen from inside (x 0.10) and the back of the rear niche (x 6.91): level courses, bricks lengthwise =====
  function flatCourses(xf, dir, depth, region, yLow, yHigh, group) {
    let y = yLow, k = 0;
    while (y + 0.02 < yHigh) {
      const gv = GV(), yc = y + gv + H / 2; y += gv + H; k++;
      let zz = -1.2 - (k % 2) * L / 2 - rr(0, 0.03);
      while (zz < 1.2) {
        const len = L * rr(0.97, 1.01), gh = GV(); let a = zz + gh / 2, b = zz + len - gh / 2; zz += len + gh;
        const ok = v => region(v, yc + H * 0.4) && region(v, yc - H * 0.4);
        while (b - a > 0.04 && !ok(a + 0.002)) a += 0.004;
        while (b - a > 0.04 && !ok(b - 0.002)) b -= 0.004;
        if (b - a <= 0.04 || !ok((a + b) / 2)) continue;
        add(v3(xf - dir * (depth / 2 - proud()), yc, (a + b) / 2), v3(0, 0, 1), v3(1, 0, 0), [L, H, depth], { sx: (b - a) / L, group, cells: rnd() < 0.3 ? PATTERN_CELLS : PLAIN_CELLS });
      }
    }
  }
  { const z0 = zones[0]; flatCourses(z0.x0, 1, 0.1, (z, y) => inPoly(z0.poly, z, y), floorTop(z0.x0 + 0.01, 0), 1.2, 'Yongdao_Gate_Outer'); }
  { const zl = zones[zones.length - 1]; flatCourses(zl.x1, -1, W, (z, y) => inPoly(zl.poly, z, y), floorTop(zl.x1 - 0.01, 0), 0.7, null); }

  // ===== floors: 人字形 in the 甬道 and 后室, 三横一竖 in the 前室; whole bricks 5 cm thick, cut at open edges =====
  const zoneAt = x => zones.find(z => x >= z.x0 && x <= z.x1);
  const floorOK = (x, z, top) => {
    for (const f of floors) if (Math.abs(f.top - top) < 0.004 && x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) return true;
    const ft = floorTop(x, z); if (ft > top + 0.004) return false;
    const zn = zoneAt(x); if (!zn) return false;
    return !inPoly(zn.poly, z, top + 0.02) && Math.abs(z) < 1.0;   // under a wall: hidden there
  };
  function floorBrick(cx, cz, ax, top, len = L, wid = W) {
    const N = 8, ok = [];
    for (let i = 0; i <= N; i++) { const u = -len / 2 + 0.006 + (len - 0.012) * i / N; let all = true;
      for (const v of [-wid / 2 + 0.006, 0, wid / 2 - 0.006]) { const x = cx + ax[0] * u - ax[1] * v, z = cz + ax[1] * u + ax[0] * v; if (!floorOK(x, z, top)) { all = false; break; } }
      ok.push(all); }
    const best = longest(ok); if (!best) return;
    const ua = best[0] === 0 ? -len / 2 : -len / 2 + 0.006 + (len - 0.012) * best[0] / N + 0.003;
    const ub = best[1] === N ? len / 2 : -len / 2 + 0.006 + (len - 0.012) * best[1] / N - 0.003;
    if (ub - ua < 0.05) return;
    const um = (ua + ub) / 2;
    add(v3(cx + ax[0] * um, top - H / 2 - rr(0, 0.002), cz + ax[1] * um), v3(ax[0], 0, ax[1]), v3(0, 1, 0), [L, W, H], { sx: (ub - ua) / L, sy: wid / W, tint: 0.82 });
  }
  const herringTops = [...new Set(floors.filter(f => !/Qianshi/.test(f.name)).map(f => f.top.toFixed(3)))].map(Number);
  for (const top of herringTops) {
    const fs = floors.filter(f => Math.abs(f.top - top) < 0.004 && !/Qianshi/.test(f.name));
    const x0 = Math.min(...fs.map(f => f.x0)), x1 = Math.max(...fs.map(f => f.x1)), z0 = Math.min(...fs.map(f => f.z0)), z1 = Math.max(...fs.map(f => f.z1));
    const k = 0.7071, U = 0.16, g = 0.0012;
    const toW = (qx, qy) => [k * (qx - qy) * U, k * (qx + qy) * U];
    for (let n = -80; n <= 80; n++) for (let m = -40; m <= 40; m++) {
      const bx = n + 2 * m, by = n - 2 * m;
      const [hx, hz] = toW(bx + 1, by + 0.5);
      if (hx > x0 - 0.3 && hx < x1 + 0.3 && hz > z0 - 0.3 && hz < z1 + 0.3) floorBrick(hx, hz, [k, k], top, L - g, W - g);
      const [vx, vz] = toW(bx + 0.5, by + 2);
      if (vx > x0 - 0.3 && vx < x1 + 0.3 && vz > z0 - 0.3 && vz < z1 + 0.3) floorBrick(vx, vz, [-k, k], top, L - g, W - g);
    }
  }
  { const f = floors.find(f => f.name === 'Floor_Qianshi');
    if (f) for (let x = f.x0; x < f.x1 - 0.01;) {
      for (let row = 0; row < 3 && x < f.x1 - 0.01; row++) {
        const xc = x + W / 2; let z = f.z0 - ((row % 2) * L / 2) - 0.02;
        while (z < f.z1) { const a = Math.max(z, f.z0) + 0.0012, b = Math.min(z + L, f.z1) - 0.0012; z += L + 0.0022; if (b - a > 0.05) floorBrick(Math.min(xc, f.x1 - W / 2), (a + b) / 2, [0, 1], f.top, b - a, W - 0.0022); }
        x += W + 0.0022;
      }
      if (x >= f.x1 - 0.01) break;
      let z = f.z0 - 0.02; const xc = x + L / 2;
      while (z < f.z1) { const a = Math.max(z, f.z0) + 0.0012, b = Math.min(z + W, f.z1) - 0.0012; z += W + 0.0022; if (b - a > 0.05 && xc + L / 2 <= f.x1 + 0.01) floorBrick(xc, (a + b) / 2, [1, 0], f.top, L - 0.0022, b - a); }
      x += L + 0.0022;
    } }
  // risers where one floor steps up to the next: level courses, bricks 16 cm into the step
  for (const f of floors) for (const [x, dir] of [[f.x0, -1], [f.x1, 1]]) {
    const lower = floorTop(x + dir * 0.02, 0); if (!isFinite(lower) || !(lower < f.top - 0.03)) continue;
    let y = lower, k = 0;
    while (y + 0.02 < f.top) {
      const th = Math.min(H, f.top - y - 0.0015), gv = GV(), yc = y + gv + th / 2; y += gv + th; k++;
      let z = f.z0 - (k % 2) * L / 2;
      while (z < f.z1) { const a = Math.max(z, f.z0) + 0.0012, b = Math.min(z + L, f.z1) - 0.0012; z += L + 0.0022;
        if (b - a > 0.05) add(v3(x - dir * (W / 2 - proud()), yc, (a + b) / 2), v3(0, 0, 1), v3(dir, 0, 0), [L, H, W], { sx: (b - a) / L, sy: th / H, tint: 0.85 }); }
    }
  }

  // ----- material -----
  const loader = new THREE.TextureLoader();
  const load = (f, srgb) => new Promise(ok => loader.load(texBase + f, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)));
  const [colT, nrmT] = await Promise.all([load('brick_col.jpg', true), load('brick_nrm.jpg', false)]);
  const mat = new THREE.MeshLambertMaterial({ map: colT, normalMap: nrmT, normalScale: new THREE.Vector2(1.5, 1.5), clippingPlanes: roofPlane ? [roofPlane] : [] });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float aCell; attribute vec4 aTaper;\nvarying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // wedge bricks: thicker (y) toward the outside: along -z for vault courses, along +x for voussoirs
        transformed.y *= 1.0 + aTaper.x * (aTaper.w - transformed.z) + aTaper.y * (transformed.x + aTaper.z);`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vec2 cellO = vec2(mod(aCell, 4.0), 1.0 - floor(aCell / 4.0));
        #ifdef USE_MAP
        vMapUv = (vMapUv + cellO) * vec2(0.25, 0.5);
        #endif
        #ifdef USE_NORMALMAP
        vNormalMapUv = (vNormalMapUv + cellO) * vec2(0.25, 0.5);
        #endif`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        mat4 bm = modelMatrix;
        #ifdef USE_INSTANCING
        bm = modelMatrix * instanceMatrix;
        #endif
        vWP = (bm * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(bm) * objectNormal);`);
    sh.fragmentShader = GRIME_GLSL + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = grime(diffuseColor.rgb, vWP, normalize(vWN), 1.0);');
  };
  mat.customProgramCacheKey = () => 'bricks3';

  // behind everything, 8 mm back from the brick faces, the survey drawn as more brick: wherever two bricks leave a gap, brick shows in it
  const back = new THREE.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: roofPlane ? [roofPlane] : [] });
  back.onBeforeCompile = sh => {
    sh.uniforms.uAtlas = { value: colT };
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed -= normalize(objectNormal) * 0.008;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D uAtlas;\n' + GRIME_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 Nw = normalize(vWN), aw = abs(Nw);
      vec2 q = aw.y > 0.7 ? vWP.xz : (aw.x > 0.7 ? vWP.zy : vWP.xy);
      vec2 cellI = floor(q / vec2(0.32, 0.05)); float h = fract(sin(dot(cellI, vec2(12.9898, 78.233))) * 43758.5453);
      float cid = floor(h * 5.0); vec2 cellO = vec2(mod(cid, 4.0), 1.0 - floor(cid / 4.0));
      vec2 inCell = 0.1 + 0.8 * fract(q / vec2(0.32, 0.32));
      diffuseColor.rgb = texture2D(uAtlas, (inCell + cellO) * vec2(0.25, 0.5)).rgb * 0.7;
      diffuseColor.rgb = grime(diffuseColor.rgb, vWP, Nw, 1.0);`);
  };
  back.customProgramCacheKey = () => 'brickback1';
  for (const m of tombMeshes) if (m.userData.kind === 'masonry' && (OPEN[m.userData.name] || /Gate_Outer|RearWall_Back/.test(m.userData.name))) { m.material = back; m.receiveShadow = true; m.castShadow = false; }

  const meshes = [];
  for (const b of buckets.values()) {
    const im = new THREE.InstancedMesh(geos.get(b.gk).clone(), mat, b.list.length);
    const cell = new Float32Array(b.list.length), tap = new Float32Array(b.list.length * 4), [ga, , gc] = b.gk.split('|').map(Number);
    b.list.forEach((it, i) => tap.set([it.taper[0], it.taper[1], ga / 2, gc / 2], i * 4));
    b.list.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, new THREE.Color(...it.c)); cell[i] = it.cell; });
    im.geometry.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1));
    im.geometry.setAttribute('aTaper', new THREE.InstancedBufferAttribute(tap, 4));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.castShadow = true; im.receiveShadow = true; im.name = b.name || 'Bricks'; im.userData.noCollide = true; im.userData.bricks = b.gk;
    scene.add(im); meshes.push(im);
  }
  return { meshes, count, floorTop, material: mat };
}

// ---------- the dirt, in world space (shared by the bricks and the mud bedding) ----------
export const GRIME_GLSL = `
varying vec3 vWP; varying vec3 vWN;
float gh21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gvn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gh21(i), gh21(i + vec2(1, 0)), f.x), mix(gh21(i + vec2(0, 1)), gh21(i + vec2(1, 1)), f.x), f.y); }
float gfb(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * gvn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s / 0.9375; }
float floorTopAt(vec3 P){ if (P.x < 1.35) return -0.30; if (P.x < 2.24) return abs(P.z) > 0.69 ? -0.11 : -0.06; return 0.0; }
vec3 grime(vec3 c, vec3 P, vec3 N, float k){
  float fy = floorTopAt(P), h = P.y - fy;
  if (N.y > 0.75 && h < 0.06) {                                    // floors: damp, half under silt, heavier along the walls
    vec2 q = P.xz;
    float edge = smoothstep(0.42, 0.8, abs(P.z)) * 0.8;
    float silt = max(smoothstep(0.45, 0.72, gfb(q * 2.6 + 3.0)), edge * smoothstep(0.3, 0.6, gfb(q * 7.0)));
    c *= 0.86 - 0.16 * smoothstep(0.5, 0.8, gfb(q * 1.4 + 9.0));   // damp patches
    c = mix(c, vec3(0.20, 0.16, 0.115) * (0.75 + 0.45 * gfb(q * 30.0)), silt * 0.8 * k);   // grey-brown silt
    return c;
  }
  vec2 w = abs(N.x) > 0.7 ? vec2(P.z, P.y) : vec2(P.x, P.y);
  float top = 0.30 + 0.2 * gfb(vec2(w.x * 1.2, 4.0));               // how high the water stood
  float wet = 1.0 - smoothstep(top - 0.14, top, h);
  c = mix(c, c * vec3(0.45, 0.39, 0.33), wet * 0.95);                   // soaked
  float silt = wet * smoothstep(0.42, 0.68, gfb(w * vec2(5.0, 9.0) + 2.0));
  c = mix(c, vec3(0.17, 0.13, 0.09), silt * 0.75 * k);                // silt left on the lower bricks
  float tide = exp(-pow((h - top) / 0.03, 2.0)) * smoothstep(0.35, 0.7, gfb(w * vec2(9.0, 3.0)));
  c = mix(c, vec3(0.40, 0.33, 0.23), tide * 0.55 * k);                // dried line where the water stood
  float low = 1.0 - smoothstep(0.2, 1.4, h);
  float film = smoothstep(0.46, 0.7, gfb(w * 2.3 + 11.0)) * (0.45 + 0.55 * low);
  c = mix(c, vec3(0.40, 0.31, 0.17) * (0.8 + 0.4 * gfb(w * 25.0)), film * 0.8 * k);   // yellow mud film (DSC01143)
  float drip = smoothstep(0.6, 0.82, gfb(vec2(w.x * 26.0, w.y * 0.7 + 5.0))) * (1.0 - wet);
  c *= 1.0 - 0.4 * drip * k;                                         // streaks run down from the vault
  float mould = smoothstep(0.66, 0.8, gfb(w * 3.2 + 23.0)) * smoothstep(0.45, 0.75, gfb(w * 34.0));
  c = mix(c, vec3(0.045, 0.04, 0.03), mould * 0.65 * k);              // dark mould and manganese
  float bloom = smoothstep(0.74, 0.86, gfb(w * 4.5 + 37.0)) * smoothstep(0.4, 0.7, gfb(w * 40.0)) * (1.0 - wet);
  c = mix(c, vec3(0.55, 0.52, 0.46), bloom * 0.22 * k);               // a little white bloom (salts)
  return c;
}
`;

// the bedding the bricks sit in: mud, also the outside of the shell (DSC01199)
export function mudMaterial(roofPlane, { k = 1.15, texBase = 'tex/' } = {}) {
  const loader = new THREE.TextureLoader();
  const col = loader.load(texBase + 'mud_col.jpg'); col.colorSpace = THREE.SRGBColorSpace; col.wrapS = col.wrapT = THREE.RepeatWrapping; col.anisotropy = 4;
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, clippingPlanes: roofPlane ? [roofPlane] : [] });
  m.onBeforeCompile = sh => {
    sh.uniforms.uMud = { value: col };
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D uMud;\n' + GRIME_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 Nw = normalize(vWN), aw = abs(Nw);
      vec2 mu = aw.y > 0.7 ? vWP.xz : (aw.x > 0.7 ? vWP.zy : vWP.xy);
      diffuseColor.rgb = texture2D(uMud, mu * 2.0).rgb * ${k.toFixed(3)};
      diffuseColor.rgb = grime(diffuseColor.rgb, vWP, Nw, 0.4);`);
  };
  m.customProgramCacheKey = () => 'mud1' + k;
  return m;
}
