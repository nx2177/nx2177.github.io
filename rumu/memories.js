// 记忆的模糊画面（设计第五节）：尽量用游戏里现有的器物模型摆成当年的场景。器物是新的、完整的、有颜色的；
// 人物只给剪影或背影，不给脸。景深很浅，边缘发虚，偏暖的旧色调。以后可以请美术重画。
import * as THREE from 'three';
import { makeArtifact } from './artifacts.js';

const W = 720, H = 440;
let renderer = null;
const cache = {};
function rend() {
  if (renderer) return renderer;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.8;
  return renderer;
}
const mat = (c, r = 0.8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
function art(id, s = 1) { const g = makeArtifact(id); g.scale.setScalar(s); return g; }
// a figure seen from behind or as a shadow: robe, head, hair gathered in a knot
function figure(robe = 0x2a2018, { kneel = false, knot = true } = {}) {
  const g = new THREE.Group(), r = mat(robe, 0.95), hair = mat(0x0b0806, 1);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, kneel ? 0.35 : 0.7, 6, 16), r); body.position.y = kneel ? 0.38 : 0.55; body.scale.set(1.15, 1, 0.85); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), hair); head.position.y = kneel ? 0.88 : 1.25; g.add(head);
  if (knot) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), hair); k.position.set(0, head.position.y + 0.12, 0); g.add(k); g.knot = k; }
  return g;
}
function hand(skin = 0xb98a62, len = 0.16) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, len, 6, 12), mat(skin, 0.7)); palm.rotation.z = Math.PI / 2; palm.scale.set(1, 1, 0.55); g.add(palm);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.4, 14), mat(0x2b2119, 0.95)); sleeve.rotation.z = Math.PI / 2; sleeve.position.x = len / 2 + 0.22; g.add(sleeve);
  return g;
}
function flame(x, y, z, s = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 40, 2, 32, 34, 30); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,180,80,.7)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sp.position.set(x, y, z); sp.scale.set(0.18 * s, 0.26 * s, 1); return sp;
}
function lamp(scene, x, y, z, i = 3) {
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.04, 16), mat(0x5a4a30, 0.5, { metalness: 0.5 })); stand.position.set(x, y - 0.03, z); scene.add(stand);
  scene.add(flame(x, y + 0.06, z));
  const L = new THREE.PointLight(0xffb060, i, 5, 1.6); L.position.set(x, y + 0.1, z); scene.add(L);
}
function wallBack(scene, c = 0x2a1c12, z = -1.2) { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), mat(c, 1)); w.position.set(0, 1.5, z); scene.add(w); }
function floor(scene, c = 0x2b1e14) { const f = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat(c, 0.9)); f.rotation.x = -Math.PI / 2; scene.add(f); }

// one function per picture: fills the scene and places the camera
const SCENES = {
  m1: [(sc, cam) => {   // 冠礼: a young man kneeling, from behind; an old pair of hands with the first pin over his knot
    wallBack(sc); floor(sc); lamp(sc, -0.7, 0.35, -0.4, 4);
    const f = figure(0x3a2a1c, { kneel: true }); sc.add(f);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.012), mat(0x6a4a2a, 0.5)); pin.position.set(0.02, 1.02, 0.02); pin.rotation.z = 0.15; sc.add(pin);
    for (const s of [1, -1]) { const hd = hand(0x9a7458, 0.12); hd.position.set(0.18 * s, 1.07, 0.02); hd.rotation.z = s > 0 ? -0.5 : Math.PI + 0.5; sc.add(hd); }
    const elder = figure(0x1c140e, { knot: true }); elder.position.set(0.05, 0, -0.55); elder.scale.setScalar(1.05); sc.add(elder);
    sc.add(new THREE.AmbientLight(0x402a18, 0.6));
    cam.position.set(0.15, 1.05, 1.5); cam.lookAt(0, 0.85, 0);
  }],
  m2: [(sc, cam) => {   // 门外: a shut gate in the rain, steps running with water; a hand holding a name card
    sc.background = new THREE.Color(0x1b1a18);
    const wood = mat(0x2e2016, 0.8);
    for (const s of [-1, 1]) { const d = box(0.9, 2.2, 0.08, wood); d.position.set(0.46 * s, 1.5, -1.6); sc.add(d);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20), mat(0x6a5a3a, 0.4, { metalness: 0.7 })); ring.position.set(0.12 * s, 1.4, -1.55); sc.add(ring); }
    for (let i = 0; i < 4; i++) { const st = box(2.4, 0.12, 0.35, mat(0x4a463e, 0.25, { metalness: 0.1 })); st.position.set(0, 0.06 + i * 0.12 + 0.0, -0.25 - i * 0.35); sc.add(st); }
    const card = art('mingciA', 2.2); card.ink.opacity = 0.9; card.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI / 2 + 0.1); card.position.set(0.55, 0.95, 0.8); sc.add(card);
    const hd = hand(0xae8460, 0.12); hd.position.set(0.72, 0.72, 0.85); hd.rotation.z = -0.4; sc.add(hd);
    sc.add(new THREE.HemisphereLight(0x8f9aa8, 0x2a221a, 0.9)); const L = new THREE.DirectionalLight(0xffe2b0, 1.2); L.position.set(2, 3, 2); sc.add(L);
    cam.position.set(0.3, 1.1, 1.9); cam.lookAt(0, 0.9, -0.8);
  }],
  m3: [(sc, cam) => {   // 大钱: a bed curtain, three big coins on a red cord from the hook; a thin hand pointing at them
    wallBack(sc, 0x24180f); floor(sc);
    const cloth = mat(0x8a7656, 0.95, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 2.0, 1, 8), cloth); c.position.set(-0.9 + i * 0.12, 1.1, -0.3 + i * 0.05); c.rotation.y = 0.5 + Math.sin(i) * 0.2; sc.add(c); }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 16, Math.PI * 1.4), mat(0x6a5a3a, 0.4, { metalness: 0.7 })); hook.position.set(-0.25, 1.65, 0); sc.add(hook);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.55, 6), mat(0xa0201a, 0.6)); cord.position.set(-0.25, 1.36, 0); sc.add(cord);
    for (let i = 0; i < 3; i++) { const c = art('qian_erhi', 4); c.rotation.x = Math.PI / 2; c.position.set(-0.25, 1.2 + i * 0.12, 0.02); sc.add(c); }
    const hd = hand(0x9c7a5c, 0.2); hd.position.set(0.32, 0.92, 0.25); hd.rotation.z = 0.55; hd.scale.set(1, 0.8, 0.8); sc.add(hd);
    const quilt = box(1.6, 0.25, 0.9, mat(0x3a2a20, 1)); quilt.position.set(0.6, 0.6, 0.2); sc.add(quilt);
    lamp(sc, 0.9, 0.85, -0.3, 3); sc.add(new THREE.AmbientLight(0x3a2618, 0.6));
    cam.position.set(0.25, 1.35, 1.4); cam.lookAt(-0.1, 1.25, 0);
  }],
  m4: [(sc, cam) => {   // 大瓠 (v3.5): his own hall at lamp-time; on a low table the family's lacquer cups, compartment tray and platter, new and bright;
    // in front a hand holding the lacquer ladle over a cup; across the table, guests as shadows, laughing (heads tilted back)
    wallBack(sc, 0x2a1a10, -1.6); floor(sc);
    const frame = mat(0x1a0e08, 0.5);
    const table = box(1.3, 0.06, 0.6, mat(0x1c0f08, 0.35)); table.position.set(0, 0.32, 0.2); sc.add(table);
    for (const x of [-0.6, 0.6]) for (const z of [-0.05, 0.45]) { const l = box(0.04, 0.3, 0.04, frame); l.position.set(x, 0.15, z); sc.add(l); }
    const tray = art('tuopan1', 1.5); tray.position.set(0.05, 0.35, 0.1); sc.add(tray);
    const cup = art('erbei', 2.4); cup.position.set(-0.3, 0.35, 0.32); cup.rotation.y = 0.4; sc.add(cup);
    const cup2 = art('erbei', 2.4); cup2.position.set(0.12, 0.37, 0.08); cup2.rotation.y = -0.6; sc.add(cup2);
    const ge = art('ge1', 1.6); ge.position.set(0.42, 0.35, 0.3); ge.rotation.y = -0.2; sc.add(ge);
    const ladle = art('shao', 2.2); ladle.position.set(-0.18, 0.5, 0.28); ladle.rotation.set(0.1, 0.9, -0.35); sc.add(ladle);
    const hd = hand(0xae8460, 0.1); hd.scale.setScalar(0.75); hd.position.set(0.06, 0.6, 0.3); hd.rotation.z = -0.3; sc.add(hd);
    for (const [x, s] of [[-0.55, 0.9], [0, 0.95], [0.55, 0.88]]) { const g = figure(0x0c0806); g.position.set(x, -0.3, -0.55); g.scale.setScalar(s); g.rotation.x = -0.12; sc.add(g); }
    lamp(sc, 0.7, 0.4, 0.45, 2.8); lamp(sc, -0.75, 0.4, -0.1, 2); sc.add(new THREE.AmbientLight(0x3a2416, 0.7));
    cam.position.set(0, 0.9, 1.55); cam.lookAt(0, 0.45, -0.1);
  }],
  m5: [(sc, cam) => {   // 归去: a winter lake shore with the water gone down, a low hill far off; near by, his armrest-table with a cup, an inkstone, an ink stick, an open scroll. Nobody.
    sc.background = new THREE.Color(0x2a2218);
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#cfc6b0'); sky.addColorStop(1, '#e6dcc4'); g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#5f685e'; g.beginPath(); g.moveTo(0, 250); g.bezierCurveTo(260, 200, 420, 215, 620, 236); g.bezierCurveTo(800, 252, 900, 230, 1024, 244); g.lineTo(1024, 290); g.lineTo(0, 290); g.fill();   // the low hill
    g.fillStyle = '#b9bcb0'; g.fillRect(0, 286, 1024, 46);                                              // the lake, low in winter
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { const y = 292 + i * 4, x = (i * 173) % 900; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70, y); g.stroke(); }
    const shore = g.createLinearGradient(0, 330, 0, 512); shore.addColorStop(0, '#9c8a68'); shore.addColorStop(1, '#6c5a3e'); g.fillStyle = shore; g.fillRect(0, 330, 1024, 182);   // the bare shore where the water was
    g.fillStyle = 'rgba(120,130,90,.6)'; for (let i = 0; i < 60; i++) { const x = (i * 97) % 1024, y = 340 + (i * 37) % 150; g.fillRect(x, y, 3, -6 - (i % 4) * 2); }   // dry grass
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: t })); back.position.set(0, 0.55, -2.2); sc.add(back);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), mat(0x6c5a3e, 1)); ground.rotation.x = -Math.PI / 2; sc.add(ground);
    const desk = box(0.9, 0.04, 0.42, mat(0x2a180c, 0.45)); desk.position.set(0, 0.3, 0.1); sc.add(desk);
    for (const x of [-0.4, 0.4]) { const l = box(0.04, 0.3, 0.36, mat(0x24140a, 0.5)); l.position.set(x, 0.15, 0.1); sc.add(l); }
    const ji = art('pingji', 1.6); ji.position.set(-0.55, 0, 0.35); ji.rotation.y = 0.6; sc.add(ji);
    const zhan = art('zhan', 2.2); zhan.position.set(-0.28, 0.32, 0.18); sc.add(zhan);
    const yan = art('yantai', 1.1); yan.position.set(0.18, 0.32, 0.12); sc.add(yan);
    const mo = art('mo', 2.6); mo.position.set(0.36, 0.33, 0.24); mo.rotation.y = 0.5; sc.add(mo);
    const scroll = box(0.34, 0.006, 0.16, mat(0xd8c8a0, 0.9)); scroll.position.set(0.05, 0.325, -0.02); sc.add(scroll);
    for (const x of [-0.17, 0.27]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), mat(0x5a3a20, 0.5)); r.rotation.x = Math.PI / 2; r.position.set(x - 0.05, 0.33, -0.02); sc.add(r); }
    sc.add(new THREE.AmbientLight(0x8a7a60, 1.0)); const L = new THREE.DirectionalLight(0xffeccc, 1.3); L.position.set(-1, 2, 1.5); sc.add(L);
    cam.position.set(0.05, 0.95, 1.25); cam.lookAt(0, 0.3, -0.4);
  }],
  m6: [(sc, cam) => {   // 镜: the open lacquer box with ten pins, comb, fine comb and the mirror
    floor(sc, 0x231710);
    const L = art('lian', 2.2); L.children[1].position.set(0.3, 0.05, 0.12); L.children[1].rotation.x = 0.3; L.position.set(0, 0, 0); sc.add(L);
    const zan = art('zan', 2.2); zan.position.set(-0.32, 0.01, 0.18); zan.rotation.y = 0.4; sc.add(zan);
    const shu = art('shu', 2.2); shu.position.set(0.12, 0.23, 0.02); sc.add(shu);
    const bi = art('bi', 2.2); bi.position.set(-0.12, 0.23, -0.04); bi.rotation.y = 0.5; sc.add(bi);
    const j = art('jing', 2.4); j.position.set(0.05, 0.02, 0.36); j.rotation.x = -0.15; sc.add(j);
    lamp(sc, -0.6, 0.15, -0.3, 2.5); sc.add(new THREE.AmbientLight(0x4a3018, 0.8));
    const key = new THREE.DirectionalLight(0xffd8a0, 1.2); key.position.set(1, 2, 1.5); sc.add(key);
    cam.position.set(0.05, 0.85, 0.95); cam.lookAt(0, 0.08, 0.05);
  }, (sc, cam) => {     // the last morning: a blurred face in the bronze, hair gone white, eyes still on the door
    sc.background = new THREE.Color(0x120c08);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), c = 256;
    const bg = g.createRadialGradient(c, c * 0.9, 10, c, c, c); bg.addColorStop(0, '#5a4630'); bg.addColorStop(1, '#120c07'); g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
    g.filter = 'blur(11px)';
    g.fillStyle = '#5e4632'; g.beginPath(); g.moveTo(c - 150, 512); g.quadraticCurveTo(c - 120, c + 150, c - 40, c + 120); g.lineTo(c + 40, c + 120); g.quadraticCurveTo(c + 120, c + 150, c + 150, 512); g.fill();   // shoulders, robe
    g.fillStyle = '#8a6a50'; g.beginPath(); g.ellipse(c, c + 6, 80, 104, 0, 0, 7); g.fill();                 // the face, no features
    g.fillStyle = '#b8b2a6'; g.beginPath(); g.ellipse(c, c - 52, 86, 58, 0, Math.PI, 0); g.fill();           // grey-white hair
    g.beginPath(); g.ellipse(c, c - 118, 30, 24, 0, 0, 7); g.fill();                                       // the knot
    g.strokeStyle = 'rgba(110,80,50,.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(c - 52, c - 124); g.lineTo(c + 54, c - 112); g.stroke();   // the pin
    g.fillStyle = 'rgba(30,20,12,.55)'; g.beginPath(); g.ellipse(c - 30, c + 2, 14, 5, 0, 0, 7); g.ellipse(c + 30, c + 2, 14, 5, 0, 0, 7); g.fill();
    g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(200,170,110,.9)'; g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshBasicMaterial({ map: t })); sc.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 12, 64), mat(0x4b5541, 0.5, { metalness: 0.6 })); sc.add(rim);
    sc.add(new THREE.AmbientLight(0xffffff, 0.8));
    cam.position.set(0, 0, 1.25); cam.lookAt(0, 0, 0);
  }],
  m7: [(sc, cam) => {   // 高地 (v3.5): a door half open; inside, a desk with a wooden seal on it; in front a hand passing a name card in; a gentle rise of land beyond the window
    sc.background = new THREE.Color(0x1d140c);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), mat(0x2a1c12, 1)); wall.position.set(0, 1, -1.2); sc.add(wall);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300; const g = cv.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#d8c8a0'); sky.addColorStop(1, '#b8a070'); g.fillStyle = sky; g.fillRect(0, 0, 512, 300);
    g.fillStyle = '#6a7048'; g.beginPath(); g.moveTo(0, 210); g.bezierCurveTo(140, 150, 300, 160, 512, 190); g.lineTo(512, 300); g.lineTo(0, 300); g.fill();
    g.fillStyle = '#545a3a'; g.beginPath(); g.moveTo(0, 250); g.bezierCurveTo(200, 210, 360, 230, 512, 240); g.lineTo(512, 300); g.lineTo(0, 300); g.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), new THREE.MeshBasicMaterial({ map: t })); win.position.set(0.55, 1.2, -1.18); sc.add(win);
    const wood = mat(0x2e2016, 0.8);
    const leaf = box(0.7, 2.0, 0.06, wood); leaf.position.set(-0.75, 1.0, 0.1); leaf.rotation.y = 1.1; sc.add(leaf);   // the door, swung half open
    const post = box(0.08, 2.1, 0.12, wood); post.position.set(-0.45, 1.05, 0.35); sc.add(post);
    const desk = box(0.9, 0.05, 0.5, mat(0x1e120a, 0.4)); desk.position.set(0.25, 0.45, -0.6); sc.add(desk);
    for (const x of [-0.15, 0.65]) { const l = box(0.04, 0.42, 0.4, mat(0x1a0e08, 0.5)); l.position.set(x, 0.22, -0.6); sc.add(l); }
    const seal = box(0.07, 0.06, 0.07, mat(0x8a6a44, 0.6)); seal.position.set(0.3, 0.5, -0.58); sc.add(seal);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), mat(0x8a6a44, 0.6)); knob.position.set(0.3, 0.55, -0.58); sc.add(knob);
    const card = art('mingciA', 2.2); card.ink.opacity = 0.9; card.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI / 2 + 0.1); card.position.set(0.0, 0.92, 0.75); sc.add(card);
    const hd = hand(0xae8460, 0.12); hd.position.set(0.17, 0.69, 0.8); hd.rotation.z = -0.4; sc.add(hd);
    sc.add(new THREE.AmbientLight(0x5a4028, 0.9)); const L = new THREE.DirectionalLight(0xffe0b0, 1.4); L.position.set(0.6, 2, -1); sc.add(L);
    cam.position.set(-0.3, 1.05, 1.6); cam.lookAt(0.1, 0.75, -0.5);
  }],
};
export const frames = id => SCENES[id]?.length || 0;

// render one picture and treat it like an old, half-remembered image: soft edges, sharp only near the middle, warm and faded
// Some memories use a painted picture instead of a scene built from the models (11-21: Nan's picture for 「字」).
// It gets the same treatment as the rendered scenes: soft blur at the edges, a clearer middle, warm old colour, dark corners.
const PICTURES = { 'm1:0': { src: 'img/m1.jpg', focusY: 0.38 } };
function paintedPicture(pic) {
  return new Promise(res => { const im = new Image(); im.onload = () => {
    const W2 = 1440, H2 = 880, out = document.createElement('canvas'); out.width = W2; out.height = H2; const g = out.getContext('2d');
    const s = Math.max(W2 / im.width, H2 / im.height), w = im.width * s, h = im.height * s, x = (W2 - w) / 2, y = Math.min(0, Math.max(H2 - h, H2 / 2 - h * pic.focusY));
    g.filter = 'blur(14px) sepia(.45) saturate(1.1) brightness(1.05)'; g.drawImage(im, x, y, w, h);
    const mid = document.createElement('canvas'); mid.width = W2; mid.height = H2; const m = mid.getContext('2d');
    m.filter = 'blur(2.2px) sepia(.3) saturate(1.05)'; m.drawImage(im, x, y, w, h); m.filter = 'none';
    m.globalCompositeOperation = 'destination-in';
    const gr = m.createRadialGradient(W2 / 2, H2 / 2, H2 * 0.18, W2 / 2, H2 / 2, H2 * 0.7); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = gr; m.fillRect(0, 0, W2, H2);
    g.filter = 'none'; g.drawImage(mid, 0, 0);
    const v = g.createRadialGradient(W2 / 2, H2 / 2, H2 * 0.32, W2 / 2, H2 / 2, W2 * 0.62); v.addColorStop(0, 'rgba(40,24,10,0)'); v.addColorStop(1, 'rgba(20,12,6,.82)');
    g.fillStyle = v; g.fillRect(0, 0, W2, H2);
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,190,110,.3)'; g.fillRect(0, 0, W2, H2);
    res(out.toDataURL('image/jpeg', 0.85)); }; im.onerror = () => res(null); im.src = pic.src; });
}
export function memoryPicture(id, frame = 0) {
  const key = id + ':' + frame;
  if (cache[key]) return cache[key];
  if (PICTURES[key]) return cache[key] = paintedPicture(PICTURES[key]);
  return cache[key] = new Promise(res => requestAnimationFrame(() => {
    try {
      const r = rend(), sc = new THREE.Scene(); sc.background = new THREE.Color(0x140d08);
      const cam = new THREE.PerspectiveCamera(42, W / H, 0.01, 30);
      SCENES[id][frame](sc, cam);
      r.render(sc, cam);
      const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
      g.filter = 'blur(9px) sepia(.55) saturate(1.2) brightness(1.2)'; g.drawImage(r.domElement, 0, 0);
      const mid = document.createElement('canvas'); mid.width = W; mid.height = H; const m = mid.getContext('2d');
      m.filter = 'blur(1.6px) sepia(.45) saturate(1.15) brightness(1.15)'; m.drawImage(r.domElement, 0, 0); m.filter = 'none';
      m.globalCompositeOperation = 'destination-in';
      const gr = m.createRadialGradient(W / 2, H / 2, H * 0.12, W / 2, H / 2, H * 0.62); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      m.fillStyle = gr; m.fillRect(0, 0, W, H);
      g.filter = 'none'; g.drawImage(mid, 0, 0);
      const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(40,24,10,0)'); v.addColorStop(1, 'rgba(20,12,6,.85)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,190,110,.35)'; g.fillRect(0, 0, W, H);
      sc.traverse(o => { o.geometry?.dispose(); });
      res(out.toDataURL('image/jpeg', 0.82));
    } catch (e) { console.warn('memory picture', id, e); res(null); }
  }));
}
