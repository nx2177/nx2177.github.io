// Artifacts of 雷鋽墓 (06NHM1), modelled procedurally from the excavation photos (项目照片 0-003 … 0-040, 1–5.jpg)
// and the report texts. Sizes: from the report or the DWG where stated, otherwise estimated (marked in `cert`).
// Coordinates (three.js): x along the tomb axis from the entrance face, y up (0 = 后室 floor), z across (= −model Y).
import * as THREE from 'three';
import { kindOf } from './story.js';
import { isEN, tr } from './lang.js';

const FLOOR = { yd: -0.30, qs: -0.06, hs: 0.0, drain: -0.11 };
const INK = 'rgba(18,12,8,0.82)';

/* ---------------- materials ---------------- */
function vcMat(opts) { return new THREE.MeshStandardMaterial({ vertexColors: true, ...opts }); }
const M = {
  celadon: () => vcMat({ roughness: 0.32, metalness: 0 }),
  bronze: () => vcMat({ roughness: 0.6, metalness: 0.35 }),
  wood: (c = 0x3a2416) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }),
  stone: (c = 0xcfc8b8) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }),
  ink: () => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.85 }),
};
// colour a geometry by height: glaze above `split`, biscuit below (青瓷 glaze stops above the foot, photos 0-006/0-007)
function twoTone(geo, split, top, bottom, mottle = 0.08) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(top), b = new THREE.Color(bottom), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), n = (Math.sin(p.getX(i) * 91 + y * 57) * 0.5 + 0.5) * mottle;
    c.copy(y > split ? a : b).offsetHSL(0, 0, n - mottle / 2);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
}
function patina(geo) {   // bronze: green-grey with copper-red patches (photo 0-004)
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const n = Math.sin(p.getX(i) * 63) * Math.cos(p.getZ(i) * 71 + p.getY(i) * 40);
    c.setRGB(0.34 + 0.08 * n, 0.40 + 0.06 * n, 0.30); if (n > 0.6) c.setRGB(0.48, 0.28, 0.2);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
}
function lathe(profile, seg = 48) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }

/* ---------------- canvas textures ---------------- */
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const FONT = '"Noto Serif SC", "Songti SC", "STSong", serif';
function woodGrain(g, w, h, base = '#4a2e1c') {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(20,10,4,${0.08 + Math.random() * 0.12})`; g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 6 * Math.random(), w * 0.7, y - 6 * Math.random(), w, y + 3); g.stroke(); }
}
function lacquerTex(kind) {   // red ground, black bands, gold-line beasts/birds (photos 1.jpg, 2.jpg)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7d2010'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#17100c'; if (kind === 'band') { g.fillRect(0, 0, w, 60); g.fillRect(0, h - 60, w, 60); }
    g.strokeStyle = '#d9a640'; g.lineWidth = 3; g.lineCap = 'round';
    const beast = (x, y, s) => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40 * s, y - 50 * s, x + 90 * s, y + 30 * s, x + 130 * s, y - 20 * s);
      g.moveTo(x + 20 * s, y + 5 * s); g.bezierCurveTo(x + 50 * s, y + 40 * s, x + 80 * s, y + 10 * s, x + 110 * s, y + 35 * s);
      g.moveTo(x + 130 * s, y - 20 * s); g.arc(x + 140 * s, y - 25 * s, 10 * s, 0, 6); g.stroke(); };
    if (kind === 'bird') {     // 托盘 centre: a bird (photo 2.jpg 漆盘)
      g.fillStyle = '#17100c'; g.beginPath(); g.arc(w / 2, h / 2, 190, 0, 7); g.fill();
      g.fillStyle = '#7d2010'; g.beginPath(); g.arc(w / 2, h / 2, 110, 0, 7); g.fill();
      g.strokeStyle = '#d9a640'; g.beginPath(); g.ellipse(w / 2, h / 2 + 15, 45, 30, 0, 0, 7); g.moveTo(w / 2 - 20, h / 2 - 5);
      g.quadraticCurveTo(w / 2 - 60, h / 2 - 70, w / 2 - 30, h / 2 - 80); g.arc(w / 2 - 25, h / 2 - 82, 8, 0, 7);
      g.moveTo(w / 2 + 40, h / 2 + 15); g.quadraticCurveTo(w / 2 + 90, h / 2 - 20, w / 2 + 70, h / 2 + 50); g.stroke();
      for (let k = 0; k < 6; k++) beast(w / 2 + 150 * Math.cos(k), h / 2 + 150 * Math.sin(k), 0.45);
    } else for (let k = 0; k < 6; k++) beast(40 + (k % 3) * 160, 140 + Math.floor(k / 3) * 220, 0.9);
  });
}

/* ---------------- builders ---------------- */
function mesh(geo, mat, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = false; if (parent) parent.add(m); return m; }
function grp(...ch) { const g = new THREE.Group(); ch.forEach(c => g.add(c)); return g; }

function xi() {          // 青瓷洗: wide flat rim; Ø 0.41, h 0.095 from the DWG section (photo 0-003)
  const g = twoTone(lathe([[0, 0], [0.12, 0], [0.13, 0.005], [0.19, 0.06], [0.205, 0.09], [0.21, 0.095], [0.198, 0.095], [0.19, 0.085], [0.18, 0.07], [0.115, 0.012], [0, 0.012]]), 0.03, 0x9a9c84, 0xb9b3a3, 0.12);
  return grp(mesh(g, M.celadon()));
}
function sixi(h = 0.16) {  // 四系罐 (photo 0-006): short straight mouth, round shoulder with four lugs
  const s = h / 0.16;
  const g = twoTone(lathe([[0, 0], [0.06, 0], [0.065, 0.01], [0.09, 0.07], [0.095, 0.1], [0.085, 0.125], [0.058, 0.14], [0.052, 0.142], [0.052, 0.16], [0.046, 0.16], [0.046, 0.145], [0.075, 0.122], [0.083, 0.1], [0.078, 0.07], [0.055, 0.02], [0, 0.017]].map(([r, y]) => [r * s, y * s])), 0.055 * s, 0x95a07e, 0xc4bfb0);
  const G = grp(mesh(g, vcMat({ roughness: 0.32, side: THREE.DoubleSide })));
  const stone = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.85 });   // 罐底的果核 (report): seen only by looking in through the mouth
  for (const [x, z] of [[0.012, 0.006], [-0.01, 0.014], [0.003, -0.015], [-0.016, -0.004], [0.018, -0.012], [0.0, 0.0]]) {
    const k = mesh(new THREE.SphereGeometry(0.0065 * s, 8, 6), stone); k.scale.set(1.3, 0.8, 1); k.position.set(x * s, 0.022 * s, z * s); G.add(k); }
  for (let k = 0; k < 4; k++) { const lug = mesh(new THREE.TorusGeometry(0.012 * s, 0.004 * s, 6, 10, Math.PI), M.celadon()); patinaFlat(lug, 0x95a07e);
    lug.position.set(Math.cos(k * Math.PI / 2 + 0.78) * 0.08 * s, 0.13 * s, Math.sin(k * Math.PI / 2 + 0.78) * 0.08 * s); lug.rotation.y = -(k * Math.PI / 2 + 0.78); G.add(lug); }
  return G;
}
function patinaFlat(m, c) { const p = m.geometry.attributes.position, col = new Float32Array(p.count * 3), cc = new THREE.Color(c); for (let i = 0; i < p.count; i++) col.set([cc.r, cc.g, cc.b], i * 3); m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
function panKou() {        // 盘口壶 (photo 0-007): dish mouth, tall neck, globular body, two lugs
  const g = twoTone(lathe([[0, 0], [0.065, 0], [0.07, 0.01], [0.095, 0.07], [0.097, 0.1], [0.08, 0.14], [0.04, 0.165], [0.034, 0.18], [0.036, 0.2], [0.062, 0.21], [0.064, 0.225], [0.056, 0.225], [0.054, 0.212], [0.03, 0.2], [0, 0.2]]), 0.06, 0x9fa889, 0xc6c0b0);
  const G = grp(mesh(g, M.celadon()));
  for (const a of [0.3, Math.PI + 0.3]) { const lug = mesh(new THREE.TorusGeometry(0.014, 0.005, 6, 10, Math.PI), M.celadon()); patinaFlat(lug, 0x9fa889);
    lug.position.set(Math.cos(a) * 0.075, 0.15, Math.sin(a) * 0.075); lug.rotation.y = -a; G.add(lug); }
  return G;
}
function bo(withLattice = false, d = 0.13, lei = false) {   // 青瓷钵 (photos 0-014, 0-038)
  const r = d / 2;
  const geo = twoTone(lathe([[0, 0], [r * 0.6, 0], [r * 0.62, 0.006], [r * 0.7, 0.008], [r * 0.95, 0.03], [r, 0.052], [r * 0.95, 0.052], [r * 0.9, 0.03], [r * 0.6, 0.012], [0, 0.012]]), 0.012, withLattice ? 0x8a9a80 : 0xb0ad8e, 0xb0a594);
  const G = grp(mesh(geo, M.celadon()));
  if (withLattice) {      // 口沿下一圈刻划的斜网格纹 (photo 0-014): fine lines, only legible close up
    const tex = canvasTex(1024, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(52,64,46,0.85)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, 3); g.lineTo(w, 3); g.moveTo(0, h - 3); g.lineTo(w, h - 3); g.stroke();
      g.lineWidth = 1.2; for (let x = -h; x < w + h; x += 16) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + h - 8, h - 4); g.moveTo(x + h - 8, 4); g.lineTo(x, h - 4); g.stroke(); } });
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1);
    const rr = y => r * (0.95 + 0.05 * (y - 0.03) / 0.022) + 0.0005;
    const band = mesh(new THREE.LatheGeometry([new THREE.Vector2(rr(0.033), 0.033), new THREE.Vector2(rr(0.047), 0.047)], 64),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.4, side: THREE.DoubleSide }));
    G.add(band);
  }
  if (lei) {              // 钵底墨书“雷”: in the middle of the base, readable as soon as the bowl is turned over (11-21)
    const tex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c4b69c'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,70,50,${Math.random() * 0.14})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      g.fillStyle = 'rgba(14,10,6,0.9)'; g.font = `230px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('雷', w / 2, h / 2); });   // 11-21: in the middle, big enough to read as soon as it is turned over
    const disc = mesh(new THREE.CircleGeometry(r * 0.6 - 0.0002, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    disc.rotation.x = Math.PI / 2; disc.position.y = -0.0005; G.add(disc);
  }
  return G;
}
function huzi() {          // 青瓷虎子 (photo 0-039): barrel body, raised tiger-head spout, arched handle, four crouching feet
  const G = new THREE.Group(), glaze = 0x8fa58e;
  const body = mesh(new THREE.CapsuleGeometry(0.068, 0.1, 8, 20), M.celadon()); patinaFlat(body, glaze); body.rotation.z = Math.PI / 2; body.position.y = 0.085; body.scale.set(1, 1, 0.92); G.add(body);
  const head = mesh(new THREE.SphereGeometry(0.034, 14, 10), M.celadon()); patinaFlat(head, 0x86a089); head.position.set(-0.08, 0.13, 0); head.scale.set(1, 0.85, 1.1); G.add(head);
  const axis = new THREE.Vector3(-0.78, 0.62, 0).normalize();   // the tiger's open mouth, slanting forward
  const spout = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.06, 20, 1, true), vcMat({ roughness: 0.32, side: THREE.DoubleSide })); patinaFlat(spout, glaze);
  spout.position.set(-0.11, 0.155, 0); spout.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis); G.add(spout);
  const throat = mesh(new THREE.CircleGeometry(0.029, 20), new THREE.MeshStandardMaterial({ color: 0x0e0d0a, roughness: 1 }));
  throat.position.set(-0.11, 0.155, 0).addScaledVector(axis, 0.012); throat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis); G.add(throat);
  const handle = mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 20, Math.PI), M.celadon()); patinaFlat(handle, glaze); handle.position.set(0.0, 0.15, 0); G.add(handle);
  for (const [x, z] of [[-0.06, 0.04], [-0.06, -0.04], [0.06, 0.04], [0.06, -0.04]]) { const f = mesh(new THREE.SphereGeometry(0.018, 10, 8), M.celadon()); patinaFlat(f, glaze); f.position.set(x, 0.015, z); f.scale.set(1.3, 0.6, 1); G.add(f); }
  return G;
}
function zhan() { const geo = twoTone(lathe([[0, 0], [0.025, 0], [0.042, 0.03], [0.045, 0.04], [0.04, 0.04], [0.022, 0.008], [0, 0.008]]), 0.01, 0xa7aa8c, 0xb5ad9c); return grp(mesh(geo, M.celadon())); }

function sanzuPen() {      // 铜兽足三足盆 (photo 0-004): Ø ~0.26, three beast-mask legs, ring handles
  const G = new THREE.Group();
  G.add(mesh(patina(lathe([[0, 0.04], [0.09, 0.04], [0.12, 0.07], [0.128, 0.11], [0.135, 0.115], [0.13, 0.12], [0.122, 0.112], [0.114, 0.075], [0.086, 0.047], [0, 0.047]])), M.bronze()));
  for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3; const leg = mesh(patina(new THREE.CylinderGeometry(0.012, 0.016, 0.05, 10)), M.bronze());
    leg.position.set(Math.cos(a) * 0.095, 0.025, Math.sin(a) * 0.095); G.add(leg);
    const mask = mesh(patina(new THREE.SphereGeometry(0.018, 10, 8)), M.bronze()); mask.position.set(Math.cos(a) * 0.1, 0.055, Math.sin(a) * 0.1); G.add(mask); }
  const coal = new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 1 });   // 盆内残存木炭渣 (report)
  for (let k = 0; k < 9; k++) { const c = mesh(new THREE.DodecahedronGeometry(0.008 + (k % 3) * 0.003, 0), coal); const a = k * 2.4, d = 0.012 + (k % 4) * 0.014;
    c.position.set(Math.cos(a) * d, 0.051, Math.sin(a) * d); c.rotation.set(k, k * 2, k * 3); c.scale.y = 0.6; G.add(c); }
  for (const a of [Math.PI / 3, Math.PI / 3 + Math.PI]) { const ring = mesh(patina(new THREE.TorusGeometry(0.012, 0.003, 6, 12)), M.bronze()); ring.position.set(Math.cos(a) * 0.127, 0.1, Math.sin(a) * 0.127); ring.rotation.y = -a + Math.PI / 2; G.add(ring); }
  return G;
}
function jiaodou() {       // 铜浇斗 / 鐎斗 (photo 0-005): small pan on three splayed legs, long upturned handle; total length 0.21 (DWG outline)
  const G = new THREE.Group();
  G.add(mesh(patina(lathe([[0, 0.05], [0.04, 0.05], [0.055, 0.075], [0.058, 0.095], [0.052, 0.095], [0.05, 0.078], [0.036, 0.056], [0, 0.056]])), M.bronze()));
  for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + 0.5; const leg = mesh(patina(new THREE.CylinderGeometry(0.004, 0.006, 0.058, 6)), M.bronze());
    leg.position.set(Math.cos(a) * 0.035, 0.026, Math.sin(a) * 0.035); leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); G.add(leg); }
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.055, 0.085, 0), new THREE.Vector3(0.1, 0.095, 0), new THREE.Vector3(0.14, 0.11, 0), new THREE.Vector3(0.155, 0.135, 0), new THREE.Vector3(0.15, 0.15, 0)]);
  G.add(mesh(patina(new THREE.TubeGeometry(curve, 20, 0.005, 6)), M.bronze()));
  const sootTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#050403'); gr.addColorStop(0.75, '#0d0b09'); gr.addColorStop(1, 'rgba(30,26,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const soot = mesh(new THREE.CircleGeometry(0.05, 32), new THREE.MeshStandardMaterial({ map: sootTex, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  soot.rotation.x = Math.PI / 2; soot.position.y = 0.0498; G.add(soot);   // 底部有烟熏痕 (report): only seen turned over
  return G;
}
function erbei() {         // 漆耳杯 (photo 1.jpg): oval cup with two flat ears; ear carries the maker's name 黄得章
  const G = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ map: lacquerTex('band'), roughness: 0.25, side: THREE.DoubleSide });
  const cup = mesh(lathe([[0, 0], [0.022, 0], [0.024, 0.004], [0.045, 0.03], [0.05, 0.042], [0.046, 0.042], [0.042, 0.032], [0.02, 0.008], [0, 0.008]], 40), red);
  cup.scale.set(1.45, 1, 1); G.add(cup);
  // the ears are plain lacquer; the maker's name is on ONE place only: the outer edge of one ear, in small characters
  const earTop = new THREE.MeshStandardMaterial({ color: 0x7d2010, roughness: 0.3 });
  const nameTex = canvasTex(960, 64, (g, w, h) => { g.fillStyle = '#7d2010'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(225,180,100,0.85)'; g.font = `34px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    let x = w * 0.62; for (const ch of '黃得章上') { g.fillText(ch, x, h / 2 + 2); x += 38; } });   // same scale both ways: the box face is 0.06 × 0.004 = 960 × 64
  const nameSide = new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.3 });
  for (const s of [1, -1]) {
    const mats = [earTop, earTop, earTop, earTop, s > 0 ? nameSide : earTop, earTop];   // box faces: +x −x +y −y +z −z
    const ear = mesh(new THREE.BoxGeometry(0.06, 0.004, 0.022), mats); ear.position.set(0, 0.041, s * 0.052); G.add(ear); }
  return G;
}
function tuopan() {        // 漆托盘 (photo 2.jpg 漆盘): shallow tray, bird in the centre
  const tex = lacquerTex('bird');
  const geo = lathe([[0, 0], [0.11, 0], [0.12, 0.004], [0.13, 0.022], [0.126, 0.024], [0.116, 0.009], [0, 0.007]], 48);
  const m = mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1a110b, roughness: 0.3 }));
  const top = mesh(new THREE.CircleGeometry(0.115, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.0075;
  return grp(m, top);
}
function ge() {            // 漆槅 (photo 2.jpg 漆隔): rectangular divided box, 9 cells, gold-line dragons and birds
  const G = new THREE.Group(), W = 0.26, D = 0.18, H = 0.045, t = 0.005;
  const black = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.35 }), red = new THREE.MeshStandardMaterial({ map: lacquerTex(), roughness: 0.25 });
  const add = (w, h, d, x, y, z, m = black) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); G.add(b); };
  add(W, t, D, 0, t / 2, 0, red);
  add(W, H, t, 0, H / 2, D / 2); add(W, H, t, 0, H / 2, -D / 2); add(t, H, D, W / 2, H / 2, 0); add(t, H, D, -W / 2, H / 2, 0);
  for (const x of [-W / 6, W / 6]) add(t, H * 0.9, D, x, H * 0.45, 0);
  for (const x of [-W / 3, W / 3]) for (const z of [-D / 6, D / 6]) add(W / 3, H * 0.9, t, x, H * 0.45, z);
  add(W / 3, H * 0.9, t, 0, H * 0.45, D / 6); add(t, H * 0.9, D / 3, 0, H * 0.45, D / 3);
  // 槅底 inscription “口……上” (report): only seen when the box is turned over
  const tex = canvasTex(512, 360, (g, w, h) => { g.fillStyle = '#1a120c'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(200,70,40,0.8)'; g.font = `600 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.globalAlpha = 0.35; g.fillText('□', w / 2, 70); g.globalAlpha = 0.5; g.fillText('…', w / 2, 140); g.fillText('…', w / 2, 200); g.globalAlpha = 0.85; g.fillText('上', w / 2, 280); });
  const base = mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
  base.rotation.x = Math.PI / 2; base.position.y = -0.0004; G.add(base);
  return G;
}
function shao() { const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x161009, roughness: 0.3 });
  const bowl = mesh(new THREE.SphereGeometry(0.025, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); bowl.scale.set(1.2, 0.5, 1); bowl.position.y = 0.013; G.add(bowl);
  const h = mesh(new THREE.BoxGeometry(0.13, 0.008, 0.014), m); h.position.set(0.085, 0.02, 0); h.rotation.z = 0.25; G.add(h); return G; }
function zanhe() {         // 漆攒盒 (photo 2.jpg): fan-shaped box, black outside, red inside
  const s = new THREE.Shape(); s.moveTo(0.03, 0); s.absarc(0, 0, 0.15, 0, Math.PI / 2.4, false); s.lineTo(0.03 * Math.cos(Math.PI / 2.4), 0.03 * Math.sin(Math.PI / 2.4)); s.absarc(0, 0, 0.03, Math.PI / 2.4, 0, true);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.min.x + bb.max.x) / 2, 0, -(bb.min.z + bb.max.z) / 2);   // centre on its findspot
  return grp(mesh(geo, [new THREE.MeshStandardMaterial({ color: 0x7d2010, roughness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.35 })]));
}
function lian() {          // 漆奁: round toilet box with lid, black with red bands
  const tex = lacquerTex('band'), m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 });
  const body = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 40), m); body.position.y = 0.05;
  const lid = mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.045, 40), m); lid.position.y = 0.108;
  return grp(body, lid);
}
function yantai() {        // 漆砚台 (photo 3.jpg): rectangular inkstone board, red lacquer, sunken ink well, round and square holes
  const G = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0x8a2a16, roughness: 0.35 }), blk = new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: 0.6 });
  const s = new THREE.Shape(); s.moveTo(-0.13, -0.08); s.lineTo(0.13, -0.08); s.lineTo(0.13, 0.08); s.lineTo(-0.13, 0.08); s.lineTo(-0.13, -0.08);
  const hole1 = new THREE.Path(); hole1.absarc(-0.095, 0.045, 0.018, 0, Math.PI * 2, true); s.holes.push(hole1);
  const hole2 = new THREE.Path(); hole2.moveTo(-0.115, -0.05); hole2.lineTo(-0.115, 0.0); hole2.lineTo(-0.07, 0.0); hole2.lineTo(-0.07, -0.05); hole2.lineTo(-0.115, -0.05); s.holes.push(hole2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); G.add(mesh(geo, red));
  const well = mesh(new THREE.BoxGeometry(0.15, 0.004, 0.12), blk); well.position.set(0.04, 0.039, 0); G.add(well);
  return G;
}
// One font stack for everything written with a brush: the ink on the name cards, the player's writing on the register and
// the deduction page. The overlay of 6.2 needs the two to be the same glyphs (design §七.6). index.html sets --font-kai from this.
export const BRUSH = '"KaiTi", "STKaiti", "Kaiti SC", "Kaiti TC", "BiauKai", "AR PL UKai CN", "Ma Shan Zheng", serif';
// 12-01：雷亲手写的字（两张名刺、登记表上的毛笔字）用隶书，和小肖的楷书分开。LeiLishu 是从青柳隶书截出来的几十个字，见 fonts/README.md
export const LISHU = '"LeiLishu", ' + BRUSH;
// The ink on a card, laid along the card (canvas 1024 × 132; x runs from the top of the card down, +y is the reader's left).
// Each glyph: { ch, x (start along), y (centre across), size, a (alpha) }.
export const CARD_W = 1024, CARD_H = 132;
export function cardLayout(mode) {
  const out = [], h = CARD_H;
  const col = (str, x, y, size, a = 1, gap = 1.05) => { for (const ch of str) { out.push({ ch, x, y, size, a }); x += size * gap; } return x; };
  if (mode === 'A') {   // 郡名·姓名·再拜 | gap | 問起居 | small 字 at the lower end, to the reader's left
    let x = col('鄱陽雷鋽再拜', 34, h * 0.46, 66); x = col('問起居', x + 70, h * 0.46, 66); col('字仲處', x + 44, h * 0.76, 22, 0.95);
  } else if (mode === 'B') { col('□', 40, h / 2, 74, 0.6); col('再拜', 330, h / 2, 74, 0.75); col('弟', 640, h / 2, 74, 0.7); }
  else if (mode === 'washed' || mode === 'own') { col('□', 40, h / 2, 74, 0.12); col('再拜', 330, h / 2, 74, 0.16); col('弟', 640, h / 2, 74, 0.14);
    if (mode === 'own') { const x = col('鄱陽雷鋽', 60, h * 0.46, 68, 1, 1.04); col('字仲處', x + 40, h * 0.72, 36, 1, 1.04); } }
  return out;
}
export function drawGlyphs(g, glyphs, color = [18, 12, 8], alpha = 0.86) {
  g.save(); g.textBaseline = 'middle'; g.textAlign = 'center';
  for (const q of glyphs) { g.fillStyle = `rgba(${color.join(',')},${(alpha * q.a).toFixed(3)})`; g.font = `${q.size}px ${LISHU}`;
    g.save(); g.translate(q.x + q.size / 2, q.y); g.rotate(-Math.PI / 2); g.fillText(q.ch, 0, 0); g.restore(); }
  g.restore();
}
// The card as a picture standing upright (for the comparison table): returns a canvas `scale` px per card-canvas px.
export function cardPicture(mode, { scale = 0.5, ink = true, wood = true, only = null, color, alpha } = {}) {
  const cv = document.createElement('canvas'); cv.width = Math.round(CARD_H * scale); cv.height = Math.round(CARD_W * scale);
  const g = cv.getContext('2d'); g.scale(scale, scale); g.translate(CARD_H, 0); g.rotate(Math.PI / 2);
  if (wood) woodGrain(g, CARD_W, CARD_H, '#5a3a24');
  if (ink) { let gl = cardLayout(mode); if (only) gl = gl.filter((q, i) => only.includes(i)); drawGlyphs(g, gl, color, alpha); }
  return cv;
}
function mingci(text) {    // 木名刺 (photo 5 .jpg): 24.7 × 3.2 × 0.7 cm (report gives “长2.47”; read as 24.7 cm)
  const tex = canvasTex(1024, 132, (g, w, h) => woodGrain(g, w, h, '#4b301e'));
  const m = mesh(new THREE.BoxGeometry(0.247, 0.007, 0.032), [M.wood(0x3e2717), M.wood(0x3e2717), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), M.wood(0x3e2717), M.wood(0x3e2717), M.wood(0x3e2717)]);
  m.position.y = 0.0035; m.rotation.y = Math.PI;
  // the ink sits on its own transparent layer just above the wood, so card A can stay faint until lit at a grazing angle
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 132; const g = cv.getContext('2d');
  const inkTex = new THREE.CanvasTexture(cv); inkTex.colorSpace = THREE.SRGBColorSpace; inkTex.anisotropy = 8;
  const ink = new THREE.MeshStandardMaterial({ map: inkTex, transparent: true, roughness: 0.6, depthWrite: false, opacity: 0.07 });   // faint until seen at a grazing angle
  const layer = mesh(new THREE.PlaneGeometry(0.247, 0.032), ink); layer.rotation.x = -Math.PI / 2; layer.position.y = 0.00352; m.add(layer);
  const draw = mode => { g.clearRect(0, 0, CARD_W, CARD_H);
    drawGlyphs(g, cardLayout(mode));
    if (mode === 'B') for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(30,40,45,0.3)'; g.beginPath(); g.ellipse(80 + Math.random() * 860, CARD_H / 2 + (Math.random() - 0.5) * 60, 40 + Math.random() * 60, 18, 0, 0, 7); g.fill(); }
    if (mode === 'washed' || mode === 'own') ink.opacity = 1;
    inkTex.needsUpdate = true; };
  draw(text);
  const G = grp(m); G.ink = ink; G.redraw = draw;   // plain properties: Object3D.clone() would JSON-copy userData
  // where the small 字仲處 sits, in the card's own space (the magnifier checks you have zoomed in on it)
  if (text === 'A') { const z = cardLayout('A').filter(q => q.size < 30); const u = (z[0].x + z.at(-1).x + z.at(-1).size) / 2, v = z[0].y;
    G.updateMatrixWorld(true); G.cluePts = { zi: [layer.localToWorld(new THREE.Vector3((u / CARD_W - 0.5) * 0.247, (0.5 - v / CARD_H) * 0.032, 0))] }; }
  return G;
}
function coin(kind, rusty = false) {      // 大泉當千 Ø ~3.8 cm / 延環五銖 Ø ~2.5 cm
  const d = kind === 'daquan' ? 0.038 : 0.025;
  const face = (g, w, h) => { g.fillStyle = '#3f4a37'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill();
    g.strokeStyle = '#6b7658'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 10, 0, 7); g.stroke(); g.strokeRect(w / 2 - 34, h / 2 - 34, 68, 68);
    g.clearRect(w / 2 - 28, h / 2 - 28, 56, 56); g.fillStyle = '#8b9472'; g.font = `700 ${kind === 'daquan' ? 62 : 56}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = kind === 'daquan' ? ['大', '泉', '當', '千'] : ['五', '銖', '', ''];
    if (kind === 'daquan') { g.fillText(t[0], w / 2, 50); g.fillText(t[1], w - 50, h / 2); g.fillText(t[2], w / 2, h - 48); g.fillText(t[3], 50, h / 2); }
    else { g.fillText('五', w - 54, h / 2); g.fillText('銖', 54, h / 2); } };
  if (!rusty) {
    const tex = canvasTex(256, 256, face);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.3, alphaTest: 0.5, side: THREE.DoubleSide });
    const m = mesh(new THREE.CircleGeometry(d / 2, 32), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.0015; return grp(m);
  }
  // the coin in the ear niche is crusted with mud and rust: the player wipes it off with the cursor before the legend can be read
  const W = 256, base = document.createElement('canvas'), crust = document.createElement('canvas');
  base.width = crust.width = W; base.height = crust.height = W; face(base.getContext('2d'), W, W);
  const cg = crust.getContext('2d'); cg.save(); cg.beginPath(); cg.arc(W / 2, W / 2, W / 2 - 2, 0, 7); cg.clip();
  cg.fillStyle = '#4b4433'; cg.fillRect(0, 0, W, W);
  for (let i = 0; i < 420; i++) {   // mottled mud and green-white verdigris
    const x = Math.random() * W, y = Math.random() * W, r = 4 + Math.random() * 18;
    cg.fillStyle = Math.random() < 0.55 ? `rgba(${90 + Math.random() * 40 | 0},${74 + Math.random() * 30 | 0},${46 + Math.random() * 20 | 0},0.7)` : `rgba(${88 + Math.random() * 40 | 0},${120 + Math.random() * 40 | 0},${96 + Math.random() * 30 | 0},0.6)`;
    cg.beginPath(); cg.arc(x, y, r, 0, 7); cg.fill();
  }
  cg.restore();
  const tex = canvasTex(W, W, () => {}), out = tex.image.getContext('2d');
  const compose = () => { out.clearRect(0, 0, W, W); out.drawImage(base, 0, 0); out.drawImage(crust, 0, 0); tex.needsUpdate = true; };
  compose();
  // where the legend is: these points must be mostly clean
  const probes = []; for (const [cx, cy] of [[W / 2, 50], [W - 50, W / 2], [W / 2, W - 48], [50, W / 2]]) for (let dx = -18; dx <= 18; dx += 12) for (let dy = -18; dy <= 18; dy += 12) probes.push([cx + dx, cy + dy]);
  const rust = { done: false, strokes: 0,
    // u, v: texture coordinates under the cursor; each pass takes off a little
    rub(u, v, u0 = u, v0 = v) {   // from the last point to this one, dab along the way
      if (rust.done) return 1;
      const x1 = u * W, y1 = (1 - v) * W, x0 = u0 * W, y0 = (1 - v0) * W, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
      cg.save(); cg.globalCompositeOperation = 'destination-out';
      for (let i = 1; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        const gr = cg.createRadialGradient(x, y, 0, x, y, 34); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        cg.fillStyle = gr; cg.beginPath(); cg.arc(x, y, 34, 0, 7); cg.fill();
      }
      cg.restore(); compose(); rust.strokes++;
      return rust.frac();
    },
    frac() { const d = cg.getImageData(0, 0, W, W).data; let clean = 0; for (const [x, y] of probes) if (d[((y | 0) * W + (x | 0)) * 4 + 3] < 110) clean++; return clean / probes.length; },
    clear() { cg.clearRect(0, 0, W, W); compose(); rust.done = true; },
  };
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.3, alphaTest: 0.5, side: THREE.DoubleSide });
  const m = mesh(new THREE.CircleGeometry(d / 2, 32), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.0015;
  const G = grp(m); G.rust = rust; return G;
}
function jing() {          // 铜镜: 圆纽规矩形龙凤镜 Ø ~0.12 (size estimated); back shown face-up with TLV pattern
  const tex = canvasTex(512, 512, (g, w, h) => { const c = w / 2; g.fillStyle = '#41493a'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
    g.strokeStyle = '#7f876a'; g.lineWidth = 6; for (const r of [c - 8, c - 40, c - 46]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    g.strokeRect(c - 80, c - 80, 160, 160); g.lineWidth = 5;
    for (let k = 0; k < 4; k++) { g.save(); g.translate(c, c); g.rotate(k * Math.PI / 2);
      g.beginPath(); g.moveTo(-18, -80); g.lineTo(-18, -110); g.lineTo(18, -110); g.moveTo(0, -110); g.lineTo(0, -80); // T
      g.moveTo(-150, -150); g.lineTo(-120, -150); g.lineTo(-120, -120);                                            // V / L
      g.moveTo(60, -170); g.bezierCurveTo(100, -200, 150, -140, 120, -110); g.stroke(); g.restore(); }             // dragon/phoenix line
    for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283; g.fillStyle = '#7f876a'; g.fillRect(c + Math.cos(a) * (c - 24) - 3, c + Math.sin(a) * (c - 24) - 3, 6, 6); } });
  const G = new THREE.Group();
  const face = new THREE.MeshStandardMaterial({ color: 0x9aa088, metalness: 0.9, roughness: 0.25 }), back = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.4, roughness: 0.5, emissive: 0x000000 });
  const disc = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 48), [new THREE.MeshStandardMaterial({ color: 0x4b5541, metalness: 0.5, roughness: 0.5 }), back, face]);
  disc.position.y = 0.003; G.add(disc); G.face = face; G.back = back;
  const knob = mesh(new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshStandardMaterial({ color: 0x55604a, metalness: 0.5, roughness: 0.5 })); knob.position.y = 0.007; knob.scale.y = 0.6; G.add(knob);
  return G;
}
function huashizhu() {     // 滑石猪 (2 in the coffin): small soapstone pig, length ~0.07 (estimated)
  const m = M.stone(0xd8d2c2), G = new THREE.Group();
  const b = mesh(new THREE.CapsuleGeometry(0.014, 0.04, 6, 12), m); b.rotation.z = Math.PI / 2; b.position.y = 0.014; G.add(b);
  const s = mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.012, 10), m); s.rotation.z = Math.PI / 2; s.position.set(-0.038, 0.014, 0); G.add(s);
  for (const z of [0.008, -0.008]) { const e = mesh(new THREE.ConeGeometry(0.004, 0.008, 6), m); e.position.set(-0.026, 0.028, z); G.add(e); }
  return G;
}
function mo() {            // 松烟墨 (photo 0-040): flat-oval bar ~0.11 long
  const m = mesh(new THREE.CapsuleGeometry(0.012, 0.085, 6, 12), new THREE.MeshStandardMaterial({ color: 0x1b2321, roughness: 0.9 }));
  m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 0.6); m.position.y = 0.008;
  const tex = canvasTex(512, 72, (g, w, h) => { g.clearRect(0, 0, w, h);
    for (let side = 0; side < 2; side++) { g.save(); if (side) { g.globalAlpha = 0.28; g.filter = 'blur(2px)'; g.beginPath(); g.rect(w / 2, 0, w / 2, h); g.clip(); } else { g.beginPath(); g.rect(0, 0, w / 2, h); g.clip(); }
      g.strokeStyle = 'rgba(150,160,150,0.75)'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16);
      for (let k = 0; k < 6; k++) { const x = 40 + k * 78; g.beginPath(); g.moveTo(x, h * 0.7); g.bezierCurveTo(x + 20, h * 0.1, x + 45, h * 0.9, x + 62, h * 0.32); g.arc(x + 66, h * 0.36, 6, 3.6, 9.8); g.stroke(); }
      g.restore(); } });
  const deco = mesh(new THREE.PlaneGeometry(0.084, 0.012), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.9 }));
  deco.rotation.x = -Math.PI / 2; deco.position.y = 0.0202; return grp(m, deco);
}
function shuBi(isComb) {   // 木梳 / 木篦 (photo 4.jpg): half-round back, fine teeth
  const tex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a2214'; g.beginPath(); g.moveTo(0, h * 0.45); g.lineTo(w, h * 0.45); g.lineTo(w, h * 0.55);
    g.quadraticCurveTo(w, h, w / 2, h); g.quadraticCurveTo(0, h, 0, h * 0.55); g.fill();
    const n = isComb ? 20 : 48; for (let i = 0; i < n; i++) g.fillRect(4 + i * (w - 8) / n, 0, (w - 8) / n * 0.55, h * 0.5); });
  const m = mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; return grp(m);
}
function zan() {           // 发簪 (10, photo 4.jpg): two-pronged wooden pins ~0.09
  const G = new THREE.Group(), m = M.wood(0x2e1b10);
  for (let i = 0; i < 10; i++) { const p = mesh(new THREE.BoxGeometry(0.09, 0.005, 0.008), m); p.position.set(0, 0.003 + (i % 2) * 0.004, (i - 4.5) * 0.012); p.rotation.y = (Math.random() - 0.5) * 0.4; G.add(p); }
  const hair = mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 20), new THREE.MeshStandardMaterial({ color: 0x0d0907, roughness: 1 })); hair.rotation.x = Math.PI / 2; hair.position.set(-0.02, 0.006, 0); hair.scale.set(1, 0.7, 0.3); G.add(hair);
  return G;
}
function gouJian() {       // 木构件 (photo 3.jpg): two long rods joined by two cross-bars, ~0.45 long (estimated)
  const G = new THREE.Group(), m = M.wood(0x2f1d12);
  for (const z of [-0.05, 0.05]) { const r = mesh(new THREE.BoxGeometry(0.45, 0.008, 0.008), m); r.position.set(0, 0.012, z); G.add(r); }
  for (const x of [-0.18, -0.07]) { const b = mesh(new THREE.BoxGeometry(0.01, 0.008, 0.12), m); b.position.set(x, 0.004, 0); G.add(b); }
  return G;
}
function pingji() {        // 几: shape not documented; a three-legged curved armrest (凭几) is the common Jin form — shown as such
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x23170f, roughness: 0.45 });
  // collapsed: the curved rail lies flat on the floor, the three legs have come out of their mortises and lie beside it
  const arc = new THREE.TorusGeometry(0.26, 0.018, 8, 40, Math.PI); arc.rotateX(Math.PI / 2); const top = mesh(arc, m); top.position.y = 0.018; top.scale.z = 0.7; G.add(top);
  for (const [x, z, a] of [[-0.05, 0.07, 0.35], [0.17, 0.2, 1.3], [-0.24, -0.06, -0.2]]) { const l = mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.26, 8), m);
    l.rotation.set(0, a, Math.PI / 2); l.position.set(x, 0.013, z); G.add(l); }
  return G;
}
function muhe() { const G = new THREE.Group(), m = M.wood(0x2b1a10); const b = mesh(new THREE.BoxGeometry(0.14, 0.06, 0.1), m); b.position.y = 0.03; G.add(b);
  const l = mesh(new THREE.BoxGeometry(0.145, 0.015, 0.105), m); l.position.y = 0.067; G.add(l); return G; }
function guohe() {         // 果核 (photo 0-033): a small scatter of fruit stones beside a jar
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.85 });
  for (let i = 0; i < 26; i++) { const s = mesh(new THREE.SphereGeometry(0.006, 8, 6), m); s.scale.set(1.3, 0.8, 1); s.position.set((Math.random() - 0.5) * 0.09, 0.005, (Math.random() - 0.5) * 0.07); G.add(s); }
  return G;
}
function dianban() {       // 棺内垫板: 2.55 × 0.43 × 0.06 m with seven small holes (report)
  const s = new THREE.Shape(); s.moveTo(-1.275, -0.215); s.lineTo(1.275, -0.215); s.lineTo(1.275, 0.215); s.lineTo(-1.275, 0.215); s.lineTo(-1.275, -0.215);
  for (let i = 0; i < 7; i++) { const h = new THREE.Path(); h.absarc(-0.9 + i * 0.3, 0, 0.012, 0, Math.PI * 2, true); s.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  return grp(mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.6 })));
}

/* ---------------- catalogue with findspots and facts ---------------- */
// cert: 'documented' (report/photo), 'estimated' (size or position assumed)
// facts: only what can be seen on the object (no clue is given away here — the player finds clues with the magnifier).
// clues: what you find by handling it in the magnifier (design §一.2). how:
//   'zoom'   zoom in on a point (pts, in the object's own space; or a key of root.cluePts) that faces you (n); zoom = how far in (1 = as first shown)
//   'side'   turn it until the side with normal n faces you (turning it over, the mirror face, the tiger's mouth)
//   'inside' look down into it from above, a little closer
//   'graze'  look along the surface at a low angle (10°–25° between the line of sight and the surface)
// need: another clue of the same object that must be found first. Texts are in story.js CLUES (key: kind.id).
const SRC = '依据：发掘《提要》《汇报表》《主要收获》，江西日报 2006-03-14，新华网 2006-03-14，现场器物照片';
const UP = [0, 1, 0], DOWNN = [0, -1, 0];
const RING = (r, y, n = 8) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * r, y, Math.sin(i / n * 6.283) * r]);
export const CATALOGUE = [
  // 甬道 (passage) — the basin is the one drawn in the DWG
  { id: 'xi', make: xi, pos: [0.87, FLOOR.yd, 0.02], rot: 0, name: '青瓷洗', room: '甬道',
    facts: ['青瓷，宽沿浅腹，口径约 41 厘米。', '位置与尺寸取自测绘图；器名据现场照片推定。'], cert: 'documented' },
  { id: 'sanzupen', make: sanzuPen, pos: [1.12, FLOOR.yd, 0.45], rot: 0.4, name: '铜兽足三足盆', room: '甬道',
    facts: ['三足作兽面，盆壁有环耳。', '报告：盆内残存木炭渣。', '出土于甬道或耳室；此处位置为推测。'], cert: 'estimated',
    clues: [{ id: 'inside', how: 'inside', zoom: 0.85 }] },
  { id: 'tuopan1', make: tuopan, pos: [1.05, FLOOR.yd, -0.52], rot: 0.2, name: '漆托盘', room: '甬道',
    facts: ['红黑漆地，盘心金黄色勾线绘禽鸟。', '报告：托盘 2 件出于前室和甬道。'], cert: 'estimated' },
  { id: 'erbei', make: erbei, pos: [1.05, FLOOR.yd + 0.008, -0.52], rot: 1.2, name: '漆耳杯', room: '甬道',
    facts: ['又名羽觞，相当于酒杯。', '彩绘人物、鱼、瑞兽、飞鸟、龙、凤。', '报告：耳上有朱漆题记“黄得章上”。'], cert: 'estimated',
    clues: [{ id: 'ear', how: 'zoom', pts: [[0.012, 0.041, 0.063]], n: [0, 0, 1], zoom: 0.4 }] },
  { id: 'ge1', make: ge, pos: [0.78, FLOOR.yd, -0.47], rot: 0, name: '漆槅', room: '甬道',
    facts: ['分格食盒，九格，金黄色勾线绘龙凤。'], cert: 'estimated',
    clues: [{ id: 'base', how: 'zoom', pts: [[0, 0, 0]], n: DOWNN, zoom: 0.75 }] },
  { id: 'shao', make: shao, pos: [0.84, FLOOR.yd, -0.25], rot: 2.2, name: '漆勺', room: '甬道', facts: ['黑漆勺，残。'], cert: 'estimated' },
  // 甬道耳室 (ear niches): two slots, floors at −0.13 and +0.04. 11-23: the coin moved from the low shelf (covered by the shelf above, never seen) to the front edge of the upper shelf, the level the bowl opposite sits on
  { id: 'qian_erhi', make: () => coin('daquan', true), pos: [1.08, 0.04, -0.88], rot: 0.3, name: '铜钱', room: '甬道耳室', view: { yaw: 0, pitch: 1.25 },
    facts: ['个头比一般的铜钱大，锈得厉害。', '报告：甬道、耳室出铜钱 1 枚。'], cert: 'estimated',
    clues: [{ id: 'text', how: 'rub' }] },   // 11-22：抹掉泥锈就看清了，不用再放大
  // the bowl with the lattice band: report says one bowl has 雷 in ink on its base, without saying which; the game puts it here
  // 12-01: moved down from the top shelf (0.04, hard to reach) to the second one
  { id: 'bo_ear', make: () => bo(true, 0.13, true), pos: [1.08, -0.13, 0.97], rot: 0, name: '青瓷钵', room: '甬道耳室',
    facts: ['青瓷钵，口沿下一圈细花纹。', '报告：钵 4 件出于甬道、前室、前耳室、后室；其中一件底部墨书“雷”字（未说是哪一件，游戏放在这件上）。'], cert: 'estimated',
    clues: [{ id: 'base', how: 'side', n: DOWNN, dot: 0.4 },
      { id: 'rim', how: 'zoom', pts: RING(0.064, 0.04), n: 'radial', zoom: 0.55 }] },
  // 前室
  { id: 'pankou1', make: panKou, pos: [1.48, FLOOR.qs, -0.42], rot: 0, name: '青瓷盘口壶', room: '前室',
    facts: ['盘口、细颈、鼓腹，肩有双系。', '位置取自测绘图（器物 1）；器名推定。'], cert: 'documented' },
  { id: 'sixi1', make: () => sixi(0.16), pos: [1.48, FLOOR.qs, 0.42], rot: 0.5, name: '青瓷四系罐', room: '前室',
    facts: ['直口、圆肩、四系。', '报告：有两件四系罐内残存植物果核。', '位置取自测绘图（器物 2）；器名推定。'], cert: 'documented',
    clues: [{ id: 'inside', how: 'inside', zoom: 0.85 }, { id: 'page', how: 'inside', zoom: 0.85 }] },   // page: 笔记 A 页塞在这只罐里（游戏虚构，11-22）
  { id: 'guohe', make: guohe, pos: [1.6, FLOOR.qs, 0.48], rot: 0, name: '果核', room: '前室',
    facts: ['几颗果核，已经发黑。', '出自四系罐内的植物果核残渣，已请中国科学院植物研究所鉴定。'], cert: 'estimated' },
  { id: 'jiaodou', make: jiaodou, pos: [1.88, FLOOR.drain, -0.76], rot: 3.0, name: '铜浇斗（鐎斗）', room: '前室排水沟',
    facts: ['三足、长柄的铜斗。', '报告：底部有烟熏痕，斗内残存植物果核。', '位置与长度取自测绘图（器物 4），落在前室北侧排水沟内。'], cert: 'documented',
    clues: [{ id: 'base', how: 'side', n: DOWNN, dot: 0.4 }] },
  { id: 'mingciA', make: () => mingci('A'), pos: [2.02, FLOOR.qs, 0.22], rot: 0.08, name: '木片（一）', room: '前室', view: { yaw: -Math.PI / 2, pitch: 1.32 },
    facts: ['一片薄木片，长 24.7、宽 3.2、厚 0.7 厘米（报告作“长 2.47”）。'], cert: 'documented',
    clues: [{ id: 'ink', how: 'graze', n: UP }, { id: 'zi', how: 'zoom', pts: 'zi', n: UP, zoom: 0.5, need: 'ink' }] },
  { id: 'mingciB', make: () => mingci('B'), pos: [2.02, FLOOR.qs, 0.28], rot: -0.05, name: '木片（二）', room: '前室', view: { yaw: -Math.PI / 2, pitch: 1.32 },
    facts: ['又一片薄木片，墨迹很淡。'], cert: 'documented',
    clues: [{ id: 'ink', how: 'graze', n: UP }] },
  { id: 'gouJian', make: gouJian, pos: [1.74, FLOOR.qs, -0.15], rot: 0.1, name: '木构件', room: '前室', facts: ['两根长木杆以横档相连。', '报告：木构件 7 件出于前室和甬道，用途不明。'], cert: 'estimated' },
  { id: 'pingji', make: pingji, pos: [1.91, FLOOR.qs, -0.52], rot: 0, name: '木几', room: '前室',
    facts: ['一件木几，散了架，倒在地上。', '报告记有“几 1 件”，未见照片。', '此处按两晋常见的三足弧形凭几表现，并做成散架倒在地上的样子：形制和状态都是推测。'], cert: 'estimated' },
  { id: 'muhe', make: muhe, pos: [1.68, FLOOR.qs, 0.05], rot: 0.3, name: '木盒', room: '前室', facts: ['一只木盒，漆皮剥落了大半。', '报告记有“盒 1 件”，形制未详。'], cert: 'estimated' },
  { id: 'huzi', make: huzi, pos: [2.0, FLOOR.qs, 0.6], rot: -0.6, name: '青瓷器', room: '前室',
    facts: ['四足蹲伏，身上刻划羽翼纹。', '报告：青瓷虎子，又称夜壶。'], cert: 'estimated',
    clues: [{ id: 'mouth', how: 'side', n: [-0.78, 0.62, 0], dot: 0.7 }] },
  // 后室北壁中部
  { id: 'bo_hs', make: () => bo(false, 0.12), pos: [4.2, FLOOR.hs, 0.74], rot: 0, name: '青瓷钵', room: '后室北壁中部',
    facts: ['素面青瓷钵。', '位置取自测绘图（器物 5）；器名推定。'], cert: 'documented' },
  { id: 'sixi2', make: () => sixi(0.15), pos: [4.55, FLOOR.hs, 0.72], rot: 1.0, name: '青瓷四系罐', room: '后室北壁中部', facts: ['直口、圆肩、四系。'], cert: 'estimated',
    clues: [{ id: 'inside', how: 'inside', zoom: 0.85 }] },
  { id: 'pankou2', make: panKou, pos: [3.85, FLOOR.hs, 0.72], rot: 0.6, name: '青瓷盘口壶', room: '后室北壁中部', facts: ['盘口、细颈、鼓腹，肩有双系。'], cert: 'estimated' },
  // 棺内 (inside the coffin, on the 垫板; head end assumed towards the rear wall)
  { id: 'dianban', make: dianban, pos: [4.57, 0.06, 0.01], rot: 0, name: '垫板', room: '棺内', facts: ['长 2.55、宽 0.43、厚 0.06 米，穿有七个小孔。', '棺内底有漆纹。'], cert: 'documented', inCoffin: true },
  { id: 'jing', make: jing, pos: [5.55, 0.12, -0.12], rot: 0, name: '铜镜', room: '棺内', facts: ['圆纽，规矩形龙凤纹镜。', '背面朝上放着。'], cert: 'estimated', inCoffin: true,
    clues: [{ id: 'face', how: 'side', n: DOWNN, dot: 0.4 }] },
  { id: 'zan', make: zan, pos: [5.62, 0.12, 0.06], rot: 0.2, name: '发簪', room: '棺内', facts: ['发簪 10 件。', '报告：簪上粘有毛发。'], cert: 'estimated', inCoffin: true,
    clues: [{ id: 'hair', how: 'zoom', pts: [[-0.02, 0.01, 0], [-0.05, 0.01, 0], [0.01, 0.01, 0]], n: UP, zoom: 0.55 }] },
  { id: 'shu', make: () => shuBi(true), pos: [5.4, 0.12, 0.14], rot: 0.3, name: '木梳', room: '棺内', facts: ['半圆形梳背，齿较疏。'], cert: 'estimated', inCoffin: true },
  { id: 'bi', make: () => shuBi(false), pos: [5.38, 0.12, -0.02], rot: -0.4, name: '木篦', room: '棺内', facts: ['齿极细密，用于篦发。'], cert: 'estimated', inCoffin: true },
  { id: 'lian', make: lian, pos: [5.1, 0.12, 0.12], rot: 0, name: '漆奁', room: '棺内', facts: ['盛放梳妆用品的圆盒，红里黑外。'], cert: 'estimated', inCoffin: true },
  { id: 'zanhe', make: zanhe, pos: [4.92, 0.12, -0.11], rot: 0.5, name: '漆攒盒', room: '棺内', facts: ['扇形分格盒，外黑内红。'], cert: 'estimated', inCoffin: true },
  { id: 'yantai', make: yantai, pos: [3.75, 0.12, 0.05], rot: 0, name: '漆砚台', room: '棺内', facts: ['红漆长方形砚板，嵌黑色研墨面，旁有圆孔、方孔。', '砚面是干的。'], cert: 'estimated', inCoffin: true },
  { id: 'mo', make: mo, pos: [3.95, 0.12, -0.12], rot: 0.4, name: '墨块', room: '棺内',
    facts: ['松烟墨，扁圆条状，刻着花纹。', '由松烟经墨模压印成型，可直接用手把握在砚上研磨，不需另备研石。'], cert: 'estimated', inCoffin: true,
    clues: [{ id: 'zoom', how: 'zoom', pts: [[0.02, 0.02, 0], [-0.02, 0.02, 0], [0, 0.02, 0]], n: UP, zoom: 0.55 }] },
  { id: 'zhan', make: zhan, pos: [3.6, 0.12, -0.12], rot: 0, name: '青瓷盏', room: '棺内', facts: ['小盏一件。'], cert: 'estimated', inCoffin: true },
  { id: 'zhuL', make: huashizhu, pos: [4.6, 0.12, 0.17], rot: 0.3, name: '滑石猪', room: '棺内', facts: ['滑石雕成，惟妙惟肖。', '报告：似为一种丧葬风俗。'], cert: 'estimated', inCoffin: true },
  { id: 'zhuR', make: huashizhu, pos: [4.6, 0.12, -0.17], rot: -0.2, name: '滑石猪', room: '棺内', facts: ['滑石雕成，惟妙惟肖。', '报告：似为一种丧葬风俗。'], cert: 'estimated', inCoffin: true },
  { id: 'qian_g1', make: () => coin('daquan', true), pos: [4.35, 0.12, 0.08], rot: 0.5, name: '铜钱', room: '棺内', facts: ['个头比一般的铜钱大，锈得厉害。'], cert: 'estimated', inCoffin: true,
    clues: [{ id: 'text', how: 'rub' }] },   // 11-22：抹掉泥锈就看清了，不用再放大
  { id: 'qian_g2', make: () => coin('daquan', true), pos: [4.4, 0.12, -0.05], rot: 1.5, name: '铜钱', room: '棺内', facts: ['个头比一般的铜钱大，锈得厉害。'], cert: 'estimated', inCoffin: true,
    clues: [{ id: 'text', how: 'rub' }] },   // 11-22：抹掉泥锈就看清了，不用再放大
  { id: 'qian_g3', make: () => coin('wuzhu'), pos: [4.3, 0.12, -0.12], rot: 0.2, name: '铜钱 · 五铢', room: '棺内', facts: ['五铢钱，中间凿空了，只剩一个圈。'], cert: 'estimated', inCoffin: true },
  { id: 'qian_g4', make: () => coin('wuzhu'), pos: [4.48, 0.12, 0.1], rot: 2.0, name: '铜钱 · 五铢', room: '棺内', facts: ['五铢钱，中间凿空了，只剩一个圈。'], cert: 'estimated', inCoffin: true },
];
export const SOURCE_NOTE = tr(SRC);
// What the player reads while playing is only what can be seen on the object. Report citations, findspots and
// reconstruction caveats move to `record` and are shown in the archive after the game is cleared.
const RECORD = /^(报告|位置|出土于|此处|出自四系罐内)|测绘图|推定|推测|未见照片/;
for (const it of CATALOGUE) {
  it.record = it.facts.filter(f => RECORD.test(f));
  it.facts = it.facts.filter(f => !RECORD.test(f)).map(f => f.replace('（报告作“长 2.47”）', ''));
  for (const c of it.clues || []) c.key = kindOf(it.id) + '.' + c.id;
  if (it.id === 'mingciA') it.record.push('报告作“长 2.47”，按 24.7 厘米理解。');
  if (isEN) { it.name = tr(it.name); it.room = tr(it.room); it.facts = it.facts.map(tr); it.record = it.record.map(tr); }   // English version (lang.js)
}

export function makeArtifact(id) { return CATALOGUE.find(c => c.id === id).make(); }

/* Build all artifacts; returns [{root, item}] with root added to `parent`. Clipping planes are applied to every material. */
export function buildArtifacts(parent, clippingPlanes = []) {
  const out = [];
  for (const item of CATALOGUE) {
    const root = item.make(); root.position.set(...item.pos); root.rotation.y = item.rot || 0; root.name = 'artifact:' + item.id;
    root.traverse(o => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { m.clippingPlanes = clippingPlanes; }); o.userData.artifact = item; } });
    root.userData.artifact = item; parent.add(root); out.push({ root, item });
  }
  return out;
}
