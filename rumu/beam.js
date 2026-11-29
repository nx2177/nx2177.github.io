// The torch beam you can see in the air (11-29). A beam is only visible where it lights something floating in the air: in the
// damp, dusty tomb that is a faint continuous haze inside the cone plus single motes that flash as they drift through it
// (Tyndall scattering). The haze is marched per pixel through the cone, stopped by the walls (scene depth) and by whatever
// throws a shadow (the torch's own shadow map); the motes are points lit by the same cone.
// The scene is drawn into a float target first; the haze is added and the picture tone-mapped here.
import * as THREE from 'three';

const MAXL = 3;
const COMMON = `
uniform vec3 lPos[${MAXL}]; uniform vec3 lDir[${MAXL}]; uniform vec3 lCol[${MAXL}]; uniform vec4 lCone[${MAXL}]; uniform int lN;
float spotW(int i, vec3 p, out vec3 toP, out float r){
  toP = p - lPos[i]; r = max(length(toP), 0.12);
  float c = dot(toP / r, lDir[i]);
  float cone = smoothstep(lCone[i].x, lCone[i].y, c);
  float fall = 1.0 / pow(r, lCone[i].w); fall *= pow(clamp(1.0 - pow(r / lCone[i].z, 4.0), 0.0, 1.0), 2.0);
  return cone * fall;
}`;

export function createBeam(renderer, scene, camera, { msaa = true } = {}) {
  const size = new THREE.Vector2();
  const depthTex = new THREE.DepthTexture(1, 1); depthTex.type = THREE.UnsignedIntType;
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: msaa ? 4 : 0, depthTexture: depthTex });
  const lights = { lPos: { value: Array.from({ length: MAXL }, () => new THREE.Vector3()) }, lDir: { value: Array.from({ length: MAXL }, () => new THREE.Vector3(0, 0, -1)) },
    lCol: { value: Array.from({ length: MAXL }, () => new THREE.Vector3()) }, lCone: { value: Array.from({ length: MAXL }, () => new THREE.Vector4(0.9, 0.95, 10, 0)) }, lN: { value: 0 } };
  const U = {
    ...lights, tColor: { value: rt.texture }, tDepth: { value: depthTex }, projInv: { value: new THREE.Matrix4() }, viewInv: { value: new THREE.Matrix4() },
    camPos: { value: new THREE.Vector3() }, time: { value: 0 }, haze: { value: 0.05 }, shadowMap: { value: null }, shadowMat: { value: new THREE.Matrix4() }, useShadow: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      #include <packing>
      varying vec2 vUv;
      uniform sampler2D tColor, tDepth, shadowMap; uniform mat4 projInv, viewInv, shadowMat; uniform vec3 camPos; uniform float time, haze, useShadow;
      ${COMMON}
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float lit0(vec3 p){
        if (useShadow < 0.5) return 1.0;
        vec4 sc = shadowMat * vec4(p, 1.0); sc.xyz /= sc.w;
        if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
        return step(sc.z - 0.003, unpackRGBAToDepth(texture2D(shadowMap, sc.xy)));
      }
      void main(){
        vec4 col = texture2D(tColor, vUv);
        float d = texture2D(tDepth, vUv).x;
        vec4 vp = projInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vp /= vp.w;
        vec3 wp = (viewInv * vp).xyz, rd = wp - camPos; float far = length(rd); rd /= far;
        far = min(far, 7.0);
        vec3 acc = vec3(0.0);
        if (lN > 0) {
          const int N = 22;
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          float dt = far / float(N);
          for (int s = 0; s < N; s++) {
            float t = (float(s) + j) * dt; vec3 p = camPos + rd * t;
            float dens = 0.45 + 1.1 * n3(p * 2.3 + vec3(0.0, time * 0.02, time * 0.013)) * n3(p * 0.8 - time * 0.01);   // drifting, uneven haze
            for (int i = 0; i < ${MAXL}; i++) {
              if (i >= lN) break;
              vec3 toP; float r; float w = spotW(i, p, toP, r);
              if (w <= 0.0) continue;
              if (i == 0) w *= lit0(p);
              w *= smoothstep(0.12, 0.7, r);                   // right at the lens the haze is out of focus and thin
              acc += lCol[i] * w * dens * dt;
            }
          }
        }
        gl_FragColor = vec4(col.rgb + acc * haze, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri, mat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // motes: a box of dust that travels with the eye (positions wrap round it), each drifting slowly on its own
  const NM = 2600, BOX = new THREE.Vector3(3.2, 2.4, 3.2);
  const pos = new Float32Array(NM * 3), seed = new Float32Array(NM * 4);
  for (let i = 0; i < NM; i++) { pos.set([Math.random() * BOX.x, Math.random() * BOX.y, Math.random() * BOX.z], i * 3); seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const dustU = { ...lights, camPos: U.camPos, time: U.time, box: { value: BOX }, motes: { value: 1 }, pxr: { value: 1 } };
  const dustMat = new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 seed; uniform vec3 camPos, box; uniform float time, motes, pxr; varying vec3 vC; varying float vA;
      ${COMMON}
      void main(){
        vec3 drift = vec3(sin(time * 0.05 + seed.x * 40.0) * 0.12, -time * (0.004 + 0.01 * seed.y) + sin(time * 0.07 + seed.z * 30.0) * 0.06, cos(time * 0.045 + seed.w * 50.0) * 0.12);
        vec3 rel = mod(position + drift - camPos + box * 0.5, box) - box * 0.5;
        vec3 p = camPos + rel;
        vec3 sum = vec3(0.0);
        for (int i = 0; i < ${MAXL}; i++) { if (i >= lN) break; vec3 toP; float r; sum += lCol[i] * spotW(i, p, toP, r); }
        float dCam = length(rel);
        float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * (0.6 + seed.x * 2.0) + seed.y * 60.0), 3.0);   // flakes turn and catch the light
        vA = motes * tw * smoothstep(0.18, 0.45, dCam) * (1.0 - smoothstep(1.2, 1.6, dCam)) * step(seed.w, 0.62);
        vC = sum;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((0.010 + 0.012 * seed.z) * 420.0 * pxr / -mv.z, 1.0, 9.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, r); a *= a; gl_FragColor = vec4(vC * vA * a * 0.05, 1.0); }`,
  });
  const dust = new THREE.Points(g, dustMat); dust.frustumCulled = false; dust.renderOrder = 10; dust.visible = false; scene.add(dust);

  const wp = new THREE.Vector3(), tp = new THREE.Vector3();
  // ls: [{ light: SpotLight, shadow: bool }] — the lights whose beams should show (first one may cast the shadow)
  function setLights(ls) {
    let n = 0;
    for (const { light } of ls) {
      if (n >= MAXL || !light.visible || light.intensity <= 0) continue;
      light.getWorldPosition(wp); light.target.getWorldPosition(tp);
      lights.lPos.value[n].copy(wp); lights.lDir.value[n].copy(tp).sub(wp).normalize();
      lights.lCol.value[n].set(light.color.r, light.color.g, light.color.b).multiplyScalar(light.intensity);
      lights.lCone.value[n].set(Math.cos(light.angle), Math.cos(light.angle * (1 - light.penumbra)), light.distance || 1e4, light.decay);
      n++;
    }
    lights.lN.value = n;
    const l0 = ls[0]?.light;
    U.useShadow.value = l0 && l0.castShadow && l0.shadow.map && n && ls[0].light === l0 && l0.visible && l0.intensity > 0 ? 1 : 0;
    if (U.useShadow.value) { U.shadowMap.value = l0.shadow.map.texture; U.shadowMat.value.copy(l0.shadow.matrix); }
    return n;
  }
  const clock = new THREE.Clock();
  return {
    dust, uniforms: U,
    // draw the frame: through the beam pass when a beam is on, straight to the screen otherwise
    render(ls, { haze = 0.05, motes = 1 } = {}) {
      U.time.value = clock.getElapsedTime();
      const n = setLights(ls);
      dust.visible = n > 0 && motes > 0;
      dustU.motes.value = motes; dustU.pxr.value = renderer.getPixelRatio();
      if (!n) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      camera.updateMatrixWorld();
      U.camPos.value.setFromMatrixPosition(camera.matrixWorld);
      U.projInv.value.copy(camera.projectionMatrixInverse); U.viewInv.value.copy(camera.matrixWorld);
      U.haze.value = haze;
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (U.useShadow.value) U.shadowMat.value.copy(ls[0].light.shadow.matrix);
      renderer.setRenderTarget(null); renderer.render(qScene, qCam);
    },
  };
}
