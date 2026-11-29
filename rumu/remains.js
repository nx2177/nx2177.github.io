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
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: roofPlane ? [roofPlane] : [] });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vBP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vBP;\nfloat bh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat bn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float s = bn(vBP * 60.0) * 0.6 + bn(vBP * 220.0) * 0.4;
        diffuseColor.rgb *= 0.85 + 0.25 * s;                                   // stained, pitted
        if (!gl_FrontFacing) diffuseColor.rgb *= 0.35;                          // inside a broken end
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.08), smoothstep(0.62, 0.8, bn(vBP * 25.0 + 3.0)) * 0.6);   // silt clinging`);
  };
  m.customProgramCacheKey = () => 'bone2';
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

// the real bones (scripts/14_remains.py, from BodyParts3D, (c) DBCLS, CC BY 4.0): fetched once, shared by both forms
let real = null;
function realBones(url) {
  return real || (real = fetch(url).then(r => r.arrayBuffer()).then(buf => {
    const dv = new DataView(buf), hl = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    let o = 4 + hl; const out = {};
    for (const p of head.parts) {
      const q = new Uint16Array(buf, o, p.nv * 3); o += p.nv * 6; o += o % 4;
      const c = new Uint8Array(buf, o, p.nv * 3); o += p.nv * 3; o += (4 - o % 4) % 4;
      const ix = new Uint32Array(buf, o, p.nt * 3); o += p.nt * 12;
      const pos = new Float32Array(p.nv * 3);
      for (let i = 0; i < p.nv * 3; i++) { const k = i % 3; pos[i] = p.min[k] + (p.max[k] - p.min[k]) * q[i] / 65535; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c).map(x => Math.pow(x / 255, 2.2)), 3));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
      out[p.name] = g;
    }
    return out;
  }));
}
const URL_BONES = new URL('./models/remains.bin', import.meta.url).href;

// head at x = hx, lying along -x; y0 = the board's top; the bones sink ~40% into the silt
export function skeleton(roofPlane) {
  const g = new THREE.Group(), mat = boneMaterial(roofPlane);
  realBones(URL_BONES).then(b => { const m = new THREE.Mesh(b.skeleton, mat); m.castShadow = m.receiveShadow = true; g.add(m); });
  g.visible = false; g.name = 'Remains_Skeleton';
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
  // teeth where the head was, pieces of the skull vault, splinters of long bone: real bone, from the file
  realBones(URL_BONES).then(b => { const m = new THREE.Mesh(b.pile, mat); m.castShadow = m.receiveShadow = true; g.add(m); });
  for (let i = 0; i < 55; i++) { const t = rnd(), w = (rnd() + rnd() - 1) * 0.16 * (1 - 0.4 * t); addMesh(g, lump(rr(0.003, 0.01), rr(0.002, 0.004), rr(0.003, 0.007)), mat, v3(hx - 0.15 - t * 1.45, y0 + 0.002, z0 + w), [0, rr(0, 3), 0], rnd() < 0.75 ? DARK : BONE); }
  bake(g, mat); g.visible = false; g.name = 'Remains_Pile';
  return g;
}
