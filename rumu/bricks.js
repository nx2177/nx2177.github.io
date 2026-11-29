// Real bricks for the whole tomb (11-29). Every visible brick of the walls, the vaults, the arch faces and the floors is its own
// small solid, laid course by course on the surveyed surfaces (openings.js, from tomb_game.glb). The surveyed meshes stay
// underneath as the bedding (mud between the bricks) and as the collider; the bricks never move the walkable space by more than ~1 cm.
// Site photos DSC01923 (wall face), DSC01143 (arch face, vault), DSC01199 (outside of the shell, covered in mud).
//
// What the bricks look like: 0.32 x 0.16 x 0.05 m; tight joints (1.5–4 mm, the bricks are laid against each other); each brick sits a
// little proud or back, a little tilted, worn round at the edges, chipped here and there; dull, fully matte fired clay (Lambert: no
// highlight at all under the torch). Dirt is in world space: soaked and silted near the floor, a dried tide line, mud film, drip
// streaks, dark mould, a little white bloom; the floor is half under silt.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import OPEN from './openings.js';

const L = 0.32, W = 0.16, H = 0.05, D = 0.04;       // brick length, width, thickness; D: how deep the solid goes into the wall
const TEX_M = 0.4;                                    // one atlas cell covers 0.40 m
const PATTERN_CELLS = [5, 6, 7], PLAIN_CELLS = [0, 1, 2, 3, 4];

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

// ---------- one brick solid: chipped, rounded front edges, slightly pillowed face; no back face ----------
function brickGeo(fx, fy, segX, segY, s) {
  let g = new THREE.BoxGeometry(fx, fy, D, segX, segY, 1);
  const back = g.groups[5], idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i++) if (i < back.start || i >= back.start + back.count) keep.push(idx[i]);
  g.setIndex(keep); g.clearGroups();
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, p = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    let a, b; if (Math.abs(nz) > 0.5) { a = p.x; b = p.y; } else if (Math.abs(ny) > 0.5) { a = p.x; b = p.z; } else { a = p.z; b = p.y; }
    uv.setXY(i, a / TEX_M + 0.5, b / TEX_M + 0.5);
    const dx = fx / 2 - Math.abs(p.x), dy = fy / 2 - Math.abs(p.y), dz = D / 2 - p.z;   // dz: distance to the front face
    const e2 = [dx, dy, dz].sort((m, n) => m - n)[1];                                      // distance to the nearest edge
    const w = d => Math.exp(-d / 0.01);
    dir.set(-Math.sign(p.x) * w(dx), -Math.sign(p.y) * w(dy), -w(dz));
    let amt = 0;
    if (dir.lengthSq() > 1e-8 && dz < 0.03) {
      dir.normalize();
      const n1 = fbm3(p.x * 26 + s, p.y * 26, p.z * 26 + s * 0.7, 3);
      const chip = sstep(0.6, 0.85, n1) * Math.max(0, 1 - e2 / 0.012) * 0.004;             // knocked-off corners and edges
      const round = Math.pow(Math.max(0, 1 - e2 / 0.006), 2) * 0.0018;                       // worn round
      amt = chip + round;
      pos.setXYZ(i, p.x + dir.x * amt, p.y + dir.y * amt, p.z + dir.z * amt);
    }
    if (nz > 0.5) {   // the face itself is not flat: a slight pillow and a few dents
      const inner = sstep(0, 0.012, Math.min(dx, dy));
      const bump = (fbm3(p.x * 18 + s, p.y * 18, s, 2) - 0.45) * 0.003 * inner;
      pos.setZ(i, pos.getZ(i) + bump);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------- 2D polylines (z, y) ----------
function measure(pts) { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return s; }
function at(pts, S, s) {   // point on the polyline at arc length s (clamped)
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
const polyArea = poly => { let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]); return Math.abs(a / 2); };
function offsetLine(pts, d) {   // offset a chain outward (away from the opening) by d, resampled every 1 cm
  const S = measure(pts), out = [];
  for (let s = 0; s <= S[S.length - 1] + 1e-6; s += 0.01) {
    const p = at(pts, S, s), t = tangentAt(pts, S, s), m = [-t[1], t[0]];   // left of travel = outward for a chain going left foot -> crown -> right foot
    out.push([p[0] + m[0] * d, p[1] + m[1] * d]);
  }
  return out;
}

export async function buildBricks({ scene, tombMeshes, roofPlane, texBase = 'tex/' }) {
  seed = 20261129;
  // ----- surveyed surfaces -----
  const floors = [];
  for (const m of tombMeshes) if (m.userData.kind === 'floor') {
    const b = new THREE.Box3().setFromObject(m); floors.push({ name: m.userData.name, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, top: b.max.y });
  }
  const floorTop = (x, z) => { let t = -Infinity; for (const f of floors) if (x >= f.x0 - 1e-4 && x <= f.x1 + 1e-4 && z >= f.z0 - 1e-4 && z <= f.z1 + 1e-4) t = Math.max(t, f.top); return t; };
  // rays against the masonry, only where the survey has holes (the 甬道 ear niches)
  const rayGeo = [];
  for (const m of tombMeshes) if (/^(Yongdao_(WallsVault|EarNiche)|Qianshi_WallsVault)/.test(m.userData.name)) { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); rayGeo.push(g.index ? g.toNonIndexed() : g); }
  let bvh = null;
  if (rayGeo.length) { const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'); bvh = new MeshBVH(mergeGeometries(rayGeo, false)); }
  const ray = new THREE.Ray(), o = new THREE.Vector3(), dv = new THREE.Vector3();
  const solidAt = (p, n) => {   // is there masonry right behind the point p (surface normal n)?
    if (!bvh) return true;
    o.copy(p).addScaledVector(n, 0.04); dv.copy(n).negate(); ray.set(o, dv);
    const h = bvh.raycastFirst(ray, THREE.DoubleSide); return !!h && h.distance < 0.075;
  };

  // runs: consecutive zones with the same opening are one stretch of wall and vault
  const zones = Object.entries(OPEN).map(([name, z]) => ({ name, ...z })).sort((a, b) => a.x0 - b.x0);
  const runs = [];
  for (const z of zones) {
    const last = runs[runs.length - 1], key = JSON.stringify(z.pts);
    if (last && last.key === key && Math.abs(last.x1 - z.x0) < 1e-3) { last.x1 = z.x1; last.names.push(z.name); }
    else runs.push({ key, x0: z.x0, x1: z.x1, pts: z.pts, names: [z.name], poly: z.pts.concat([[z.pts[z.pts.length - 1][0], -5], [z.pts[0][0], -5]]) });
  }
  for (const r of runs) r.area = polyArea(r.pts);

  // ----- instance buckets: type x chip variant x 1.5 m slice (frustum culling works per slice) -----
  const TYPES = { stretcher: [L, H, 8, 2], header: [W, H, 4, 2], floor: [L, W, 8, 3] };   // few segments: ~70 triangles a brick
  const geos = {}; for (const [k, [fx, fy, sx, sy]] of Object.entries(TYPES)) geos[k] = [0, 1, 2].map(v => brickGeo(fx, fy, sx, sy, v * 3.7 + 1.3));
  const buckets = new Map();
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), C = new THREE.Vector3();
  const bulge = (x, y, z) => (fbm3(x * 1.1 + 3, y * 1.1, z * 1.1, 3) - 0.5) * 0.012;
  let count = 0;
  // c: centre of the brick's FRONT FACE on the surveyed surface; x: along the brick's length; n: out of the face
  function add(type, c, x, n, { sx = 1, sy = 1, cells = PLAIN_CELLS, out = null, tint = 1, group = null } = {}) {
    Z.copy(n).normalize(); X.copy(x).addScaledVector(Z, -X.dot(Z)).normalize(); Y.crossVectors(Z, X);
    const proud = out ?? (0.0012 + rr(0, 0.0035) + Math.max(0, bulge(c.x, c.y, c.z)) + (rnd() < 0.07 ? rr(0.003, 0.007) : 0));
    C.copy(c).addScaledVector(Z, proud - D / 2);
    M.makeBasis(X, Y, Z); q.setFromRotationMatrix(M);
    e.set(rr(-0.012, 0.012), rr(-0.012, 0.012), rr(-0.014, 0.014)); q.multiply(new THREE.Quaternion().setFromEuler(e));
    if (rnd() < 0.5) q.multiply(new THREE.Quaternion(0, 0, 1, 0));                       // turned end for end: less repetition
    sc.set(sx, sy, 1); M.compose(C, q, sc);
    const v = Math.floor(rnd() * 3), key = group || `${type}|${v}|${Math.floor(C.x / 1.5)}`;
    if (!buckets.has(key)) buckets.set(key, { type, v, list: [], name: group });
    const k = tint * rr(0.78, 1.06);
    buckets.get(key).list.push({ m: M.clone(), c: [k * rr(0.97, 1.03), k, k * rr(0.95, 1.02)], cell: pick(cells) });
    count++;
  }

  const GV = () => rr(0.0012, 0.003);   // joint width: the bricks are laid against each other
  // ----- walls and vaults: courses up the profile from the floor, over the crown -----
  for (const r of runs) {
    const pts = r.pts, crown = pts.reduce((bi, p, i) => (p[1] > pts[bi][1] ? i : bi), 0);
    const halves = [pts.slice(0, crown + 1), pts.slice(crown).reverse()];
    const fl = Math.min(...[r.x0 + 0.01, (r.x0 + r.x1) / 2, r.x1 - 0.01].map(x => floorTop(x, 0)).concat(floors.filter(f => f.x1 > r.x0 && f.x0 < r.x1).map(f => f.top)));
    const tops = [];
    halves.forEach((hp, side) => {
      const S = measure(hp), Send = S[S.length - 1];
      let s0 = 0; while (s0 < Send && at(hp, S, s0)[1] < fl) s0 += 0.002;
      let s = s0, k = 0;
      while (true) {
        const hgt = H * rr(0.96, 1.02), gv = GV();
        if (s + gv + hgt > Send - 0.0015) break;
        const sc_ = s + gv + hgt / 2; s += gv + hgt; k++;
        course(r, hp, S, sc_, hgt / H, side, k);
      }
      tops.push(Send - s);
    });
    const gap = tops[0] + tops[1];   // what is left at the crown: one closing course
    if (gap > 0.012) {
      const cp = pts[crown], hgt = Math.min(0.06, gap - 0.004);
      const S = measure(halves[0]); course(r, halves[0], S, S[S.length - 1] - (tops[0] - tops[1]) / 2, hgt / H, 0, 999, cp);
    }
  }
  function course(r, hp, S, s, sy, side, k, crownPt) {
    const p2 = crownPt || at(hp, S, s), t2 = tangentAt(hp, S, s);
    let n2 = [t2[1], -t2[0]];                                   // inward for a half that goes from the foot up to the crown on the left
    if (side === 1) n2 = [-n2[0], -n2[1]];
    if (crownPt) n2 = [0, -1];
    const n = new THREE.Vector3(0, n2[1], n2[0]);
    const off = (k % 2) * (L / 2) + rr(-0.03, 0.03) - L * rnd() * 0.0;
    let x = r.x0 - ((r.x0 * 7.31 + k * 0.137 + off) % L);
    while (x < r.x1) {
      const len = L * rr(0.96, 1.02), gh = GV();
      let a = Math.max(x, r.x0) + gh / 2, b = Math.min(x + len, r.x1) - gh / 2;
      x += len + gh;
      if (b - a < 0.05) continue;
      const mid = (a + b) / 2;
      const c = new THREE.Vector3(mid, p2[1], p2[0]);
      if (c.y + sy * H / 2 < floorTop(mid, p2[0] - n2[0] * 0.05) - 0.002) continue;   // buried under the floor
      if (r.names.includes('Yongdao_WallsVault') && bvh) {   // the ear niches cut through this wall: shorten bricks to what stands
        const ok = []; for (let i = 0; i <= 8; i++) { const xx = a + (b - a) * i / 8; ok.push(solidAt(new THREE.Vector3(xx, p2[1], p2[0]), n)); }
        if (!ok.some(v => v)) continue;
        if (!ok.every(v => v)) {   // keep the longest standing run
          let best = [0, -1], i0 = -1; ok.push(false);
          ok.forEach((v, i) => { if (v && i0 < 0) i0 = i; if (!v && i0 >= 0) { if (i - 1 - i0 > best[1] - best[0]) best = [i0, i - 1]; i0 = -1; } });
          const na = a + (b - a) * best[0] / 8, nb = a + (b - a) * best[1] / 8 - 0.004;
          if (nb - na < 0.05) continue; a = na; b = nb;
        }
      }
      const cc = new THREE.Vector3((a + b) / 2, p2[1], p2[0]);
      add('stretcher', cc, new THREE.Vector3(1, 0, 0), n, { sx: (b - a) / L, sy, cells: rnd() < 0.3 ? PATTERN_CELLS : PLAIN_CELLS });
    }
  }

  // ----- arch faces where the opening changes: rings of bricks round the smaller opening, clipped to the face -----
  const faceX = [];
  for (let i = 0; i + 1 < runs.length; i++) {
    const A = runs[i], B = runs[i + 1]; if (Math.abs(A.x1 - B.x0) > 1e-3) continue;
    const big = A.area > B.area ? A : B, small = big === A ? B : A, dir = big === A ? -1 : 1;   // the face looks into the bigger opening
    faceX.push({ x: A.x1, big, small, dir });
  }
  for (const f of faceX) {
    const yLow = Math.min(...floors.filter(fl => fl.x1 >= f.x - 0.02 && fl.x0 <= f.x + 0.02).map(fl => fl.top));
    const inRegion = (z, y) => y >= yLow && inPoly(f.big.poly, z, y) && !inPoly(f.small.poly, z, y);
    const n = new THREE.Vector3(f.dir, 0, 0);
    for (let ring = 0; ring < 8; ring++) {
      const d0 = ring * (W + 0.003) + 0.0015, line = offsetLine(f.small.pts, d0 + W / 2), S = measure(line);
      let placed = 0, s = 0;
      while (s < S[S.length - 1]) {
        const th = H * rr(0.96, 1.03), gv = GV(); const sc_ = s + gv + th / 2; s += gv + th;
        const p = at(line, S, sc_), t = tangentAt(line, S, sc_), m = [-t[1], t[0]];   // m: outward (radial)
        // clip radially: inner edge at d0, outer edge as far as the face goes (at most W)
        const ins = (u, v) => inRegion(p[0] + m[0] * u + t[0] * v, p[1] + m[1] * u + t[1] * v);
        const hv = th / 2 * 0.8;
        if (!ins(-W / 2 + 0.004, 0) || !ins(-W / 2 + 0.004, hv) || !ins(-W / 2 + 0.004, -hv)) continue;
        let len = W; while (len > 0.04 && !(ins(-W / 2 + len - 0.002, hv) && ins(-W / 2 + len - 0.002, -hv) && ins(-W / 2 + len - 0.002, 0))) len -= 0.004;
        if (len <= 0.04) continue;
        const cu = -W / 2 + len / 2;
        const c = new THREE.Vector3(f.x, p[1] + m[1] * cu, p[0] + m[0] * cu);
        add('header', c, new THREE.Vector3(0, m[1], m[0]), n, { sx: len / W, sy: th / H, group: f.x < 0.15 ? 'Yongdao_Gate_Outer' : null });
        placed++;
      }
      if (!placed && ring > 0) break;
    }
  }

  // ----- flat walls: the inside of the sealed outer gate (x = 0.10) and the back of the rear niche (x = 6.91): courses along z -----
  function flatCourses(x, dir, region, yLow, yHigh, group) {
    const n = new THREE.Vector3(dir, 0, 0); let y = yLow, k = 0;
    while (y + H < yHigh) {
      const th = H * rr(0.96, 1.03), gv = GV(), yc = y + gv + th / 2; y += gv + th; k++;
      let z = -1.2 - (k % 2) * L / 2 - rr(0, 0.03);
      while (z < 1.2) {
        const len = L * rr(0.96, 1.02), gh = GV(); let a = z + gh / 2, b = z + len - gh / 2; z += len + gh;
        const ok = v => region(v, yc + th * 0.4) && region(v, yc - th * 0.4);
        while (b - a > 0.05 && !ok(a + 0.002)) a += 0.004;
        while (b - a > 0.05 && !ok(b - 0.002)) b -= 0.004;
        if (b - a <= 0.05 || !ok((a + b) / 2)) continue;
        add('stretcher', new THREE.Vector3(x, yc, (a + b) / 2), new THREE.Vector3(0, 0, -dir), n, { sx: (b - a) / L, sy: th / H, group });
      }
    }
  }
  { const r0 = runs[0]; flatCourses(r0.x0, 1, (z, y) => inPoly(r0.poly, z, y), floorTop(r0.x0 + 0.01, 0), 1.2, 'Yongdao_Gate_Outer'); }
  { const rl = runs[runs.length - 1]; flatCourses(rl.x1, -1, (z, y) => inPoly(rl.poly, z, y), floorTop(rl.x1 - 0.01, 0), 0.66, null); }

  // ----- floors: 人字形 (herringbone, the same lattice as the old flat pattern) in the 甬道 and 后室, 三横一竖 in the 前室 -----
  const floorOK = (x, z, top) => {   // inside a floor of this height, or under a wall (hidden there)
    for (const f of floors) if (Math.abs(f.top - top) < 0.004 && x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) return true;
    const ft = floorTop(x, z); if (ft > top + 0.004) return false;
    const r = runs.find(r => x >= r.x0 && x <= r.x1); if (!r) return false;
    return !inPoly(r.poly, z, top + 0.02) && Math.abs(z) < 1.0;   // in the masonry
  };
  function floorBrick(cx, cz, ax, top, len = L, wid = W) {   // ax: unit vector of the brick's length in (x, z)
    const N = 8, ok = [];
    for (let i = 0; i <= N; i++) { const u = -len / 2 + 0.006 + (len - 0.012) * i / N; let all = true;
      for (const v of [-wid / 2 + 0.006, 0, wid / 2 - 0.006]) { const x = cx + ax[0] * u - ax[1] * v, z = cz + ax[1] * u + ax[0] * v; if (!floorOK(x, z, top)) { all = false; break; } }
      ok.push(all); }
    let best = [0, -1], i0 = -1; ok.push(false);
    ok.forEach((v, i) => { if (v && i0 < 0) i0 = i; if (!v && i0 >= 0) { if (i - 1 - i0 > best[1] - best[0]) best = [i0, i - 1]; i0 = -1; } });
    if (best[1] < 0) return;
    const ua = best[0] === 0 ? -len / 2 : -len / 2 + 0.006 + (len - 0.012) * best[0] / N + 0.003;
    const ub = best[1] === N ? len / 2 : -len / 2 + 0.006 + (len - 0.012) * best[1] / N - 0.003;
    if (ub - ua < 0.06) return;
    const um = (ua + ub) / 2, x = cx + ax[0] * um, z = cz + ax[1] * um;
    add('floor', new THREE.Vector3(x, top, z), new THREE.Vector3(ax[0], 0, ax[1]), new THREE.Vector3(0, 1, 0),
      { sx: (ub - ua) / L * (len / L > 0 ? 1 : 1), sy: wid / W, out: -rr(0, 0.0022), tint: 0.82 });
  }
  const herringTops = [...new Set(floors.filter(f => !/Qianshi/.test(f.name)).map(f => f.top.toFixed(3)))].map(Number);
  for (const top of herringTops) {
    const fs = floors.filter(f => Math.abs(f.top - top) < 0.004 && !/Qianshi/.test(f.name));
    const x0 = Math.min(...fs.map(f => f.x0)), x1 = Math.max(...fs.map(f => f.x1)), z0 = Math.min(...fs.map(f => f.z0)), z1 = Math.max(...fs.map(f => f.z1));
    const k = 0.7071, U = 0.16, g = 0.0025;
    const toW = (qx, qy) => [k * (qx - qy) * U, k * (qx + qy) * U];   // lattice space -> (x, z)
    for (let n = -80; n <= 80; n++) for (let m = -40; m <= 40; m++) {
      const bx = n + 2 * m, by = n - 2 * m;
      const [hx, hz] = toW(bx + 1, by + 0.5);                          // horizontal brick: 2 x 1
      if (hx > x0 - 0.3 && hx < x1 + 0.3 && hz > z0 - 0.3 && hz < z1 + 0.3) floorBrick(hx, hz, [k, k], top, L - g, W - g);
      const [vx, vz] = toW(bx + 0.5, by + 2);                          // vertical brick: 1 x 2
      if (vx > x0 - 0.3 && vx < x1 + 0.3 && vz > z0 - 0.3 && vz < z1 + 0.3) floorBrick(vx, vz, [-k, k], top, L - g, W - g);
    }
  }
  { // 前室: three rows across, one row along, repeating every 0.80 m from x = 1.35
    const f = floors.find(f => f.name === 'Floor_Qianshi');
    if (f) for (let x = f.x0; x < f.x1 - 0.01;) {
      for (let row = 0; row < 3 && x < f.x1 - 0.01; row++) {
        const xc = x + W / 2; let z = f.z0 - ((row % 2) * L / 2) - 0.02;
        while (z < f.z1) { const a = Math.max(z, f.z0) + 0.0015, b = Math.min(z + L, f.z1) - 0.0015; z += L + 0.0025; if (b - a > 0.05) floorBrick(Math.min(xc, f.x1 - W / 2), (a + b) / 2, [0, 1], f.top, b - a, W - 0.0025); }
        x += W + 0.0025;
      }
      if (x >= f.x1 - 0.01) break;
      let z = f.z0 - 0.02; const xc = x + L / 2;
      while (z < f.z1) { const a = Math.max(z, f.z0) + 0.0015, b = Math.min(z + W, f.z1) - 0.0015; z += W + 0.0025; if (b - a > 0.05 && xc + L / 2 <= f.x1 + 0.01) floorBrick(xc, (a + b) / 2, [1, 0], f.top, L - 0.0025, b - a); }
      x += L + 0.0025;
    }
  }
  // ----- risers where one floor steps up to the next (前室 edge at x 1.35, 后室 threshold at x 2.24) -----
  for (const f of floors) {
    for (const [x, dir] of [[f.x0, -1], [f.x1, 1]]) {
      const lower = floorTop(x + dir * 0.02, 0); if (!isFinite(lower) || !(lower < f.top - 0.03)) continue;
      const region = (z, y) => z > f.z0 && z < f.z1 && y < f.top && y > lower;
      const n = new THREE.Vector3(dir, 0, 0); let y = lower, k = 0;
      while (y + 0.02 < f.top) {
        const th = Math.min(H * rr(0.96, 1.02), f.top - y - 0.002), gv = GV(), yc = y + gv + th / 2; y += gv + th; k++;
        let z = f.z0 - (k % 2) * L / 2;
        while (z < f.z1) { const a = Math.max(z, f.z0) + 0.0015, b = Math.min(z + L, f.z1) - 0.0015; z += L + 0.0025;
          if (b - a > 0.05 && region((a + b) / 2, yc)) add('stretcher', new THREE.Vector3(x, yc, (a + b) / 2), new THREE.Vector3(0, 0, 1), n, { sx: (b - a) / L, sy: th / H, tint: 0.85 }); }
      }
    }
  }

  // ----- material -----
  const loader = new THREE.TextureLoader();
  const load = (f, srgb) => new Promise(ok => loader.load(texBase + f, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)));
  const [colT, nrmT] = await Promise.all([load('brick_col.jpg', true), load('brick_nrm.jpg', false)]);
  const mat = new THREE.MeshLambertMaterial({ map: colT, normalMap: nrmT, normalScale: new THREE.Vector2(1.1, 1.1), clippingPlanes: roofPlane ? [roofPlane] : [] });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float aCell;\nvarying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader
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
  mat.customProgramCacheKey = () => 'bricks1';

  const meshes = [];
  for (const b of buckets.values()) {
    const im = new THREE.InstancedMesh(geos[b.type][b.v], mat, b.list.length);
    const cell = new Float32Array(b.list.length);
    b.list.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, new THREE.Color(...it.c)); cell[i] = it.cell; });
    im.geometry = im.geometry.clone(); im.geometry.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.castShadow = b.type !== 'floor'; im.receiveShadow = true; im.name = b.name || 'Bricks'; im.userData.noCollide = true; im.userData.bricks = b.type;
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
export function mudMaterial(roofPlane, texBase = 'tex/') {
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
      diffuseColor.rgb = texture2D(uMud, mu * 2.0).rgb * 1.15;
      diffuseColor.rgb = grime(diffuseColor.rgb, vWP, Nw, 0.4);`);
  };
  m.customProgramCacheKey = () => 'mud1';
  return m;
}
