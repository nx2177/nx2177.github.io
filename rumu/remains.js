// What is left of him in the coffin (11-29). Both lie supine on the padding board, head at the mirror-and-hairpin end (+x):
//   skeleton(): a half-decayed skeleton, seen only in the instant the torch stutters by the coffin, before he knows who he is.
//   pile():     after he knows: a few rotten fragments, a dark stain, some teeth where the head was.
// The bones are our own models (scripts/skull.py, bones.py, 15_remains.py -> models/remains.bin).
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
        diffuseColor.rgb *= 0.9 + 0.2 * s;                                     // stained, pitted
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.08), smoothstep(0.66, 0.82, bn(vBP * 25.0 + 3.0)) * 0.35);   // silt clinging`);
  };
  m.customProgramCacheKey = () => 'bone3';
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

// a lump (vertebra, carpal, tooth, fragment)
function lump(sx, sy, sz, detail = 1) { const g = new THREE.IcosahedronGeometry(1, detail); g.scale(sx, sy, sz); return rough(g, 0.18, 9); }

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
// the bones themselves: modelled by us in scripts/skull.py, bones.py, laid out and aged by scripts/15_remains.py,
// stored in models/remains.bin; fetched once, shared by both forms
let built = null;
function ourBones() {
  return built || (built = fetch(new URL('./models/remains.bin', import.meta.url)).then(r => r.arrayBuffer()).then(buf => {
    const dv = new DataView(buf), hl = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    let o = 4 + hl; const out = {};
    for (const p of head.parts) {
      const q = new Uint16Array(buf, o, p.nv * 3); o += p.nv * 6; o += o % 4;
      const c = new Uint8Array(buf, o, p.nv * 3); o += p.nv * 3; o += (4 - o % 4) % 4;
      const ix = new Uint32Array(buf, o, p.nt * 3); o += p.nt * 12;
      const pos = new Float32Array(p.nv * 3), col = new Float32Array(p.nv * 3);
      for (let i = 0; i < p.nv * 3; i++) { const k = i % 3; pos[i] = p.min[k] + (p.max[k] - p.min[k]) * q[i] / 65535; col[i] = Math.pow(c[i] / 255, 2.2); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
      out[p.name] = g;
    }
    return out;
  }));
}

export function skeleton(roofPlane) {
  const g = new THREE.Group(), mat = boneMaterial(roofPlane);
  ourBones().then(b => { const m = new THREE.Mesh(b.skeleton, mat); m.castShadow = m.receiveShadow = true; g.add(m); });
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
  // teeth where the head was, two pieces of the skull vault, splinters of long bone
  ourBones().then(b => { const m = new THREE.Mesh(b.pile, mat); m.castShadow = m.receiveShadow = true; g.add(m); });
  for (let i = 0; i < 55; i++) { const t = rnd(), w = (rnd() + rnd() - 1) * 0.16 * (1 - 0.4 * t); addMesh(g, lump(rr(0.003, 0.01), rr(0.002, 0.004), rr(0.003, 0.007)), mat, v3(hx - 0.15 - t * 1.45, y0 + 0.002, z0 + w), [0, rr(0, 3), 0], rnd() < 0.75 ? DARK : BONE); }
  bake(g, mat); g.visible = false; g.name = 'Remains_Pile';
  return g;
}
