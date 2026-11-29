// What is left of him in the coffin (11-29). Two forms, both lying supine on the padding board, head at the mirror-and-hairpin
// end (+x), feet toward the ink stone:
//   skeleton(): a half-decayed skeleton — as excavated burials look in site and museum photographs: long bones mostly whole,
//               the ribcage collapsed flat and half gone, the skull crushed a little and turned aside, the jaw slipped off,
//               the small bones of hands and feet scattered; stained brown by the silt, half sunk in it.
//               Seen only in the instant the torch stutters by the coffin, before he knows who he is.
//   pile():     after he knows: a few rotten fragments in the shape of a body, a dark stain, and some teeth where the head was.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 1;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + (b - a) * rnd();
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function boneMaterial(roofPlane) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: roofPlane ? [roofPlane] : [] });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vBP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vBP;\nfloat bh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat bn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float s = bn(vBP * 60.0) * 0.6 + bn(vBP * 220.0) * 0.4;
        diffuseColor.rgb *= 0.72 + 0.45 * s;                                   // stained, pitted
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.08), smoothstep(0.62, 0.8, bn(vBP * 25.0 + 3.0)) * 0.6);   // silt clinging`);
  };
  m.customProgramCacheKey = () => 'bone1';
  return m;
}
// bone colour: yellow-brown, darker where it lay in the wet
const tint = (g, base) => {
  const c = new THREE.Color(), col = [], p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = rr(0.85, 1.1); c.setRGB(base[0] * k, base[1] * k, base[2] * k); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
};
const BONE = [0.40, 0.31, 0.19], DARK = [0.24, 0.17, 0.10], TOOTH = [0.50, 0.44, 0.32];

// rough up a geometry: pits and bumps, a little squash
function rough(g, amt, f = 60) {
  const p = g.attributes.position, s = rr(0, 100);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * f + s) * Math.sin(y * f * 1.3 + s * 2) * Math.sin(z * f * 0.9 + s * 3);
    const k = 1 + n * amt; p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals(); return g;
}

// a long bone: shaft with knobbed ends, along +y, length L
function longBone(L, r, knob = 1.9) {
  const pts = [];
  const prof = t => { const e = Math.min(t, 1 - t); return r * (1 + (knob - 1) * Math.pow(Math.max(0, 1 - e / 0.12), 2)) * (0.9 + 0.1 * Math.sin(t * 9)); };
  for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push(new THREE.Vector2(i === 0 || i === 18 ? 0.0001 : prof(t), t * L - L / 2)); }
  return rough(new THREE.LatheGeometry(pts, 9), 0.05, 140);
}
// a curved thin bone (rib, clavicle, jaw): a tube along a curve, flattened
function curvedBone(points, r, flat = 0.55) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, r, 6, false);
  g.scale(1, flat, 1); return rough(g, 0.08, 160);
}
// a lump (vertebra, carpal, tooth, fragment)
function lump(sx, sy, sz, detail = 1) { const g = new THREE.IcosahedronGeometry(1, detail); g.scale(sx, sy, sz); return rough(g, 0.18, 9); }

// the skull: a crushed ovoid, face up, with orbits, nose and teeth; local x toward the feet, y up
function skull() {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, d = new THREE.Vector3(), col = [];
  const face = v3(-0.45, 0.89, 0).normalize();                 // the face looks up, chin toward the feet
  const eyeL = v3(-0.35, 0.8, 0.42).normalize(), eyeR = v3(-0.35, 0.8, -0.42).normalize(), nose = v3(-0.62, 0.78, 0).normalize(), mouth = v3(-0.86, 0.48, 0).normalize();
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    let r = 1;
    const a = (c, w) => Math.exp(-Math.pow(Math.acos(Math.min(1, d.dot(c))) / w, 2));
    r -= 0.55 * (a(eyeL, 0.27) + a(eyeR, 0.27));
    r += 0.06 * (a(v3(-0.5, 0.86, 0.36).normalize(), 0.22) + a(v3(-0.5, 0.86, -0.36).normalize(), 0.22)) * 0;                 // orbits
    r -= 0.4 * a(nose, 0.12);                                   // nasal opening
    r += 0.12 * a(face, 0.5) * 0;                                // (face flat)
    r -= 0.1 * a(mouth, 0.3);
    r += 0.018 * Math.sin(d.x * 23) * Math.sin(d.z * 19);
    r -= 0.12 * Math.max(0, -d.y - 0.2);                         // flattened underneath where it lies          // uneven, broken
    const dark = Math.min(1, 1.9 * (a(eyeL, 0.25) + a(eyeR, 0.25) + a(nose, 0.13)) + 0.5 * a(mouth, 0.16));
    p.setXYZ(i, d.x * r * 0.095, d.y * r * 0.066, d.z * r * 0.07);   // 20 x 14 x 15 cm, squashed a little in the silt
    const k = rr(0.85, 1.1) * (1 - 0.85 * dark);
    col.push(BONE[0] * k, BONE[1] * k, BONE[2] * k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}

function addMesh(group, geo, mat, pos, rot = [0, 0, 0], base = BONE) {
  if (!geo.attributes.color) tint(geo, base);
  const m = new THREE.Mesh(geo, mat); m.position.copy(pos); m.rotation.set(...rot); m.castShadow = true; m.receiveShadow = true; group.add(m); return m;
}

// a few hundred small bones would be a few hundred draw calls: bake every bone mesh of a group into one
function bake(g, mat) {
  const geos = [], keep = [];
  g.updateMatrixWorld(true);
  for (const m of g.children) {
    if (m.material !== mat) { keep.push(m); continue; }
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k);
    geos.push(geo.applyMatrix4(m.matrix));
  }
  const one = new THREE.Mesh(mergeGeometries(geos), mat); one.castShadow = one.receiveShadow = true;
  g.clear(); g.add(one, ...keep); return g;
}

// head at x = hx, lying along -x; y0 = the board's top; the bones sink ~40% into the silt
export function skeleton(roofPlane, { hx = 5.6, y0 = 0.12, z0 = 0.0 } = {}) {
  seed = 7; const g = new THREE.Group(), mat = boneMaterial(roofPlane), Y = r => y0 + r * 0.55;
  // skull, turned to its left and tipped; the jaw slipped down beside it
  addMesh(g, skull(), mat, v3(hx - 0.02, Y(0.06), z0 + 0.02), [0.12, 0.35, 0.05]);
  addMesh(g, curvedBone([v3(0.01, 0.012, 0.042), v3(-0.035, 0, 0.038), v3(-0.06, 0, 0), v3(-0.035, 0, -0.038), v3(0.01, 0.012, -0.042)], 0.01, 0.7), mat, v3(hx - 0.1, Y(0.01), z0 - 0.04), [0, 0.45, 0]);   // the jaw, slipped off to one side
  for (let i = 0; i < 7; i++) addMesh(g, lump(0.004, 0.006, 0.004), mat, v3(hx - 0.155 + rr(-0.02, 0.02), Y(0.004), z0 - 0.02 + i * 0.012 + rr(-0.006, 0.006)), [rr(0, 3), rr(0, 3), 0], TOOTH);   // loose teeth
  // spine: neck to sacrum, some vertebrae gone, the line wavering
  const sx0 = hx - 0.2, sx1 = hx - 0.82;
  for (let i = 0; i < 22; i++) { if (rnd() < 0.22) continue; const t = i / 21, x = sx0 + (sx1 - sx0) * t, s = 0.013 + 0.012 * t;
    addMesh(g, lump(s * 0.8, s * 0.7, s * 1.4), mat, v3(x, Y(s * 0.6), z0 + Math.sin(t * 5) * 0.012 + rr(-0.006, 0.006)), [0, rr(-0.3, 0.3), 0]); }
  // ribs, collapsed flat to both sides, broken short, many gone
  for (let i = 0; i < 11; i++) for (const side of [1, -1]) {
    if (rnd() < 0.35) continue;
    const x = sx0 - 0.07 - i * 0.026, len = (0.12 + 0.07 * Math.sin(Math.PI * (i + 2) / 13)) * rr(0.45, 1);
    const R = len * 0.62, F = 1.75 * len / (R * 2.2) + 0.5, pts = [];
    for (let k = 0; k <= 6; k++) { const f = F * k / 6; pts.push(v3(-R * (1 - Math.cos(f)) * 0.9, 0, side * (0.015 + R * Math.sin(f)))); }
    addMesh(g, curvedBone(pts, 0.0042, 0.45), mat, v3(x + rr(-0.008, 0.008), Y(0.006), z0), [0, rr(-0.12, 0.12), 0]);
  }
  // clavicles, shoulder blades (flat, mostly hidden under the ribs)
  for (const side of [1, -1]) {
    addMesh(g, curvedBone([v3(0, 0, 0), v3(-0.02, 0, side * 0.06), v3(0.005, 0, side * 0.13)], 0.006), mat, v3(sx0 - 0.03, Y(0.008), z0 + side * 0.02), [0, rr(-0.2, 0.2), 0]);
    addMesh(g, rough(new THREE.CircleGeometry(0.05, 3).rotateX(-Math.PI / 2).scale(1.3, 1, 0.9), 0.15, 30), mat, v3(sx0 - 0.09, Y(-0.004), z0 + side * 0.11), [0, side * 0.5 + 0.3, 0], DARK);
  }
  // pelvis: two broken, flattened wings and the sacrum
  for (const side of [1, -1]) addMesh(g, rough(lump(0.075, 0.012, 0.05, 2), 0.2, 40), mat, v3(sx1 - 0.03, Y(0.012), z0 + side * 0.085), [0, side * 0.6, side * 0.25], DARK);
  addMesh(g, lump(0.05, 0.02, 0.04, 2), mat, v3(sx1 + 0.01, Y(0.015), z0), [0, 0, 0]);
  // arms down the sides; forearms a little apart; hand bones scattered by the hips
  for (const side of [1, -1]) {
    const sh = v3(sx0 - 0.06, 0, z0 + side * 0.19), el = v3(sx0 - 0.36, 0, z0 + side * 0.21), wr = v3(sx0 - 0.6, 0, z0 + side * 0.17);
    const put = (a, b, L, r, broken) => {
      const mid = a.clone().add(b).multiplyScalar(0.5), ang = Math.atan2(b.z - a.z, b.x - a.x);
      if (broken) { for (const f of [-1, 1]) { const geo = longBone(L * 0.46, r); addMesh(g, geo, mat, mid.clone().add(v3(Math.cos(ang) * f * L * 0.27, 0, Math.sin(ang) * f * L * 0.27 + rr(-0.01, 0.01))).setY(Y(r * 1.4)), [0, -ang + rr(-0.08, 0.08), Math.PI / 2]); } }
      else addMesh(g, longBone(L, r), mat, mid.setY(Y(r * 1.4)), [0, -ang, Math.PI / 2]);
    };
    put(sh, el, 0.3, 0.011, rnd() < 0.3);                                         // humerus
    put(el, wr, 0.24, 0.007, false); put(el.clone().add(v3(0, 0, side * 0.025)), wr.clone().add(v3(0, 0, side * 0.03)), 0.23, 0.006, rnd() < 0.4);   // radius, ulna
    for (let i = 0; i < 11; i++) addMesh(g, lump(rr(0.006, 0.013), 0.005, 0.005), mat, v3(wr.x - rr(0.02, 0.12), Y(0.004), wr.z + rr(-0.05, 0.05)), [0, rr(0, 3), 0]);
  }
  // legs: femurs, shins; feet bones loose
  for (const side of [1, -1]) {
    const hip = v3(sx1 - 0.06, 0, z0 + side * 0.08), kn = v3(sx1 - 0.48, 0, z0 + side * 0.09), an = v3(sx1 - 0.86, 0, z0 + side * 0.1);
    const put = (a, b, L, r) => { const mid = a.clone().add(b).multiplyScalar(0.5), ang = Math.atan2(b.z - a.z, b.x - a.x); addMesh(g, longBone(L, r), mat, mid.setY(Y(r * 1.4)), [0, -ang + rr(-0.03, 0.03), Math.PI / 2]); };
    put(hip, kn, 0.44, 0.015);                                                    // femur
    put(kn, an, 0.37, 0.012); if (rnd() < 0.6) put(kn.clone().add(v3(-0.02, 0, side * 0.03)), an.clone().add(v3(0, 0, side * 0.03)), 0.35, 0.006);   // tibia, fibula
    addMesh(g, lump(0.022, 0.01, 0.02), mat, v3(kn.x + 0.01, Y(0.008), kn.z + side * 0.01), [0, 0, 0]);                         // kneecap
    for (let i = 0; i < 14; i++) addMesh(g, lump(rr(0.007, 0.02), 0.007, 0.007), mat, v3(an.x - rr(0.01, 0.16), Y(0.005), an.z + side * rr(-0.02, 0.06)), [0, rr(0, 3), 0]);
  }
  bake(g, mat); g.visible = false; g.name = 'Remains_Skeleton';
  return g;
}

// after he knows: what really is left — a dark stain the shape of a body, crumbs and splinters of bone, teeth at the head
export function pile(roofPlane, { hx = 5.6, y0 = 0.12, z0 = 0.0 } = {}) {
  seed = 31; const g = new THREE.Group(), mat = boneMaterial(roofPlane);
  // the stain
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d');
  const grd = (x, y, r, a) => { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 256); };
  grd(32, 22, 20, 0.7); for (let i = 0; i < 9; i++) grd(32 + rr(-6, 6), 50 + i * 16, 26, 0.45); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) grd(32 + s * 10, 170 + i * 14, 12, 0.4);
  const tex = new THREE.CanvasTexture(cv);
  const stain = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.68), new THREE.MeshLambertMaterial({ color: 0x0a0604, transparent: true, alphaMap: tex, opacity: 1, depthWrite: false, clippingPlanes: roofPlane ? [roofPlane] : [] }));
  stain.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); stain.position.set(hx - 0.8, y0 + 0.0015, z0); stain.renderOrder = 2; g.add(stain);
  // a few teeth where the head was, a broken piece of the skull vault
  for (let i = 0; i < 9; i++) { if (i === 3 || i === 6) continue; const a = -1.1 + 2.2 * i / 8 + rr(-0.12, 0.12);   // what was a row of teeth, the jaw gone
    addMesh(g, lump(0.0045, 0.0065, 0.0042), mat, v3(hx - 0.085 + Math.cos(a) * -0.035 + rr(-0.006, 0.006), y0 + 0.005, z0 + 0.01 + Math.sin(a) * 0.035 + rr(-0.005, 0.005)), [rr(-0.9, 0.9), rr(0, 3), rr(0.8, 1.6)], TOOTH); }
  for (let i = 0; i < 2; i++) addMesh(g, lump(0.0045, 0.006, 0.004), mat, v3(hx - 0.02 + rr(-0.03, 0.03), y0 + 0.004, z0 + rr(-0.06, 0.06)), [rr(0, 3), rr(0, 3), 1.3], TOOTH);
  addMesh(g, rough(new THREE.SphereGeometry(0.075, 14, 8, 0, 2.2, 0, 0.7).scale(1, 0.5, 1), 0.12, 30), mat, v3(hx + 0.03, y0 - 0.012, z0 + 0.02), [0, 0.6, 0], BONE);   // a piece of the skull vault
  // what is left of the long bones: soft brown splinters, sunk, broken in many places; crumbs everywhere along the body
  const bits = [[hx - 0.75, 0.09, 0.42], [hx - 0.75, -0.09, 0.42], [hx - 1.15, 0.1, 0.36], [hx - 1.15, -0.1, 0.36], [hx - 0.35, 0.2, 0.28], [hx - 0.35, -0.2, 0.28]];
  for (const [x, z, L] of bits) { const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { if (rnd() < 0.25) continue; const l = L / n * rr(0.5, 0.85);
    addMesh(g, longBone(l, 0.009, 1.2), mat, v3(x + (k - n / 2) * L / n + rr(-0.02, 0.02), y0 + 0.004, z0 + z + rr(-0.015, 0.015)), [0, rr(-0.2, 0.2), Math.PI / 2], DARK); } }
  for (let i = 0; i < 55; i++) { const t = rnd(), w = (rnd() + rnd() - 1) * 0.16 * (1 - 0.4 * t); addMesh(g, lump(rr(0.003, 0.01), rr(0.002, 0.004), rr(0.003, 0.007)), mat, v3(hx - 0.15 - t * 1.45, y0 + 0.002, z0 + w), [0, rr(0, 3), 0], rnd() < 0.75 ? DARK : BONE); }
  bake(g, mat); g.visible = false; g.name = 'Remains_Pile';
  return g;
}
