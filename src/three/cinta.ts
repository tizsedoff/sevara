import * as THREE from 'three';
import { GLSL_REFLEJO, type Reflejo } from './reflejo';

const RUIDO = `float azar(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float veta(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(azar(i), azar(i + 1.), f); }`;
/** Lo que se mueve sobre el oro: el barrido de luz, el tramo resaltado y la onda al sumar un producto. */
const VIVO = `uniform float uBarrido, uTramoK; uniform vec2 uTramo; uniform vec4 uOnda; uniform float uW;
  float barrido(float a){ float d = a - uBarrido; return exp(-d * d * 260.); }
  float apagado(float a){ return 1. - uTramoK * (1. - smoothstep(uTramo.x - .02, uTramo.x + .02, a) * (1. - smoothstep(uTramo.y - .02, uTramo.y + .02, a))) * .72; }
  float onda(vec3 p){ if (uOnda.w <= 0.) return 0.; float r = length(p.xz - uOnda.xz), R = uOnda.w * 4.6; return exp(-pow((r - R) / (.10 + uOnda.w * .4), 2.)) * (1. - uOnda.w) * step(.01, uOnda.w); }`;

/**
 * La línea: una barra de oro maciza con la forma de la S, canto redondeado y puntas redondas.
 * De lejos es metal pulido con luz de estudio. De cerca es el piso de la vitrina: satinado, del
 * color de la marca, y refleja lo que tiene encima.
 */
export function crearCinta(P: (d: number, out?: THREE.Vector3) => THREE.Vector3, side: (d: number) => number, len: number, W: number, ref: Reflejo) {
  const r = W / 2, H = 0.24, F = 6, bisel = 0.075, M = 11, CAP = 18, SEG = 320 + CAP * 2, corona = 0.13;
  const cut = (i: number) => { const j = SEG - i; return i <= CAP ? r * (1 - Math.cos((i / CAP) * Math.PI / 2)) : j <= CAP ? len - r * (1 - Math.cos((j / CAP) * Math.PI / 2)) : r + ((i - CAP) / (SEG - CAP * 2)) * (len - W); };
  const vp: number[] = [], vn: number[] = [], vl: number[] = [], ix: number[] = [], hp: number[] = [], hk: number[] = [], hi: number[] = [];
  const q = (F + 2) * 2 + M - 2, fin = Math.PI / 2 - Math.atan(corona), p = new THREE.Vector3();
  for (let i = 0; i <= SEG; i++) {
    const d = cut(i), a = side(d), nx = Math.sin(a), nz = Math.cos(a), punta = d < r ? -1 : d > len - r ? 1 : 0, s = punta ? (r - Math.min(d, len - d)) / r : 0, c = Math.sqrt(Math.max(0, 1 - s * s));
    P(d, p);
    // hacia afuera de cada borde: en las puntas gira hasta apuntar en la dirección de la línea
    const E = [-nz * punta * s, nx * punta * s], N = [[-nx * c + E[0], -nz * c + E[1]], [nx * c + E[0], nz * c + E[1]]], O = [[p.x - nx * c * r, p.z - nz * c * r], [p.x + nx * c * r, p.z + nz * c * r]];
    const v = (l: number, o: number, y: number, nn: number, ny: number, x: number) => { vp.push(O[l][0] + N[l][0] * o, y, O[l][1] + N[l][1] * o); vn.push(N[l][0] * nn, ny, N[l][1] * nn); vl.push(d / len, x); };
    const canto = (l: number, k: number) => { const t = (k / F) * fin; v(l, -bisel + bisel * Math.cos(t), -bisel + bisel * Math.sin(t), Math.cos(t), Math.sin(t), l ? 1 : -1); };
    v(0, 0, -H, 1, 0, -1); for (let k = 0; k <= F; k++) canto(0, k);
    const A = O.map((o, l) => [o[0] - N[l][0] * bisel * (1 - Math.cos(fin)), o[1] - N[l][1] * bisel * (1 - Math.cos(fin))]);
    for (let k = 1; k < M - 1; k++) { const x = (k / (M - 1)) * 2 - 1, m = (x + 1) / 2, g = corona * x * Math.abs(x); vp.push(A[0][0] + (A[1][0] - A[0][0]) * m, 0, A[0][1] + (A[1][1] - A[0][1]) * m); const h = Math.hypot(1, g); vn.push((nx * g) / h, 1 / h, (nz * g) / h); vl.push(d / len, x); }
    for (let k = F; k >= 0; k--) canto(1, k); v(1, 0, -H, 1, 0, 1);
    if (i < SEG) for (let j = 0; j < q - 1; j++) { const o = i * q + j; ix.push(o, o + q, o + 1, o + 1, o + q, o + q + 1); }
    // el resplandor que la barra derrama sobre el piso negro
    for (const l of [0, 1]) for (const [o, k] of [[-0.3, 1], [1.1, 0.56], [3.2, 0.2], [6.4, 0]]) { hp.push(O[l][0] + N[l][0] * o, -H - 0.05, O[l][1] + N[l][1] * o); hk.push(k); }
    if (i < SEG) for (const l of [0, 4]) for (let j = 0; j < 3; j++) { const o = i * 8 + l + j; hi.push(o, o + 8, o + 1, o + 1, o + 8, o + 9); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(vn, 3)); geo.setAttribute('aL', new THREE.Float32BufferAttribute(vl, 2)); geo.setIndex(ix);

  const vivo = { uBarrido: { value: -1 }, uTramoK: { value: 0 }, uTramo: { value: new THREE.Vector2(0, 1) }, uOnda: { value: new THREE.Vector4() }, uW: { value: W } };
  const metal = new THREE.MeshStandardMaterial({ color: '#efc569', metalness: 1, roughness: 0.23 });
  metal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ref.u, vivo);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL; varying vec2 vL; varying vec3 vPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL; vPos = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vL; varying vec3 vPos;\n${RUIDO}\n${GLSL_REFLEJO}\n${VIVO}`)
      // cepillado a lo largo: rayas finísimas que cambian apenas cómo rebota la luz
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat rayas = veta(vL.y * 70.) * .6 + veta(vL.y * 190. + 7.) * .4; rayas = mix(rayas, .5, clamp(fwidth(vL.y) * 60., 0., 1.)); roughnessFactor *= .82 + rayas * .36;')
      .replace('#include <opaque_fragment>', `float piso = smoothstep(-.02, -.001, vPos.y); vec4 rf = reflejo(vPos) * piso;
        outgoingLight = outgoingLight * (1. - rf.a * .62) + rf.rgb * vec3(1., .82, .5) * .62;
        outgoingLight += vec3(1., .88, .62) * (barrido(vL.x) * 1.1 + onda(vPos) * .8);
        outgoingLight *= apagado(vL.x);
        #include <opaque_fragment>`);
  };
  const L = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  const cerca = new THREE.ShaderMaterial({
    uniforms: { ...ref.u, ...vivo, uZ: { value: 0 }, uFoco: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uLuz: { value: 0 }, uFondo: { value: new THREE.Color('#c9a043') }, uLejos: { value: new THREE.Vector2(16, 36) } }, transparent: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6,
    vertexShader: 'attribute vec2 aL; varying vec2 vL; varying vec3 vPos, vN; void main(){ vL = aL; vPos = position; vN = normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition; }',
    fragmentShader: `varying vec2 vL; varying vec3 vPos, vN; uniform float uZ, uLuz; uniform vec3 uFoco, uCam, uFondo; uniform vec2 uLejos;
      ${RUIDO} ${GLSL_REFLEJO} ${VIVO}
      void main(){
        vec3 n = normalize(vN), a = uCam - vPos; float lejos = length(a); a /= lejos;
        float arriba = clamp(n.y, 0., 1.), piso = smoothstep(-.02, -.001, vPos.y);
        vec3 c = mix(${L('#8f6a20')}, ${L('#deb75b')}, smoothstep(.05, .95, arriba));
        c *= mix(.72, 1., smoothstep(-.24, -.06, vPos.y));
        // la luz se concentra alrededor del producto que se mira
        vec2 q = vPos.xz - uFoco.xz; float r2 = dot(q, q); c *= .88 + .20 * exp(-r2 * .05);
        // cepillado del metal
        float ry = veta(vL.y * 60.) * .5 + veta(vL.y * 170. + 3.) * .5; ry = mix(ry, .5, clamp(fwidth(vL.y) * 45., 0., 1.)); c *= 1. + (ry - .5) * .07 * piso;
        // brillo ancho y satinado de la luz principal, que se corre con el puntero
        vec3 der = normalize(vec3(a.z, 0., -a.x)); float lado = dot(vPos - uFoco, der); c += vec3(1., .86, .56) * .10 * exp(-pow((lado + 1.6 - uLuz * 5.) / 1.5, 2.)) * piso * (.7 + ry * .6);
        // el canto redondeado atrapa la luz
        vec3 m = normalize(normalize(vec3(a.x * .7 - der.x * .35, 1.25, a.z * .7 - der.z * .35)) + a); c += vec3(1., .88, .62) * pow(max(0., dot(n, m)), 42.) * .85 * (1. - piso * .96);
        // lo que tiene encima, reflejado
        float rasante = pow(1. - clamp(a.y, 0., 1.), 2.); vec4 rf = reflejo(vPos) * piso * mix(.22, .88, rasante);
        c = c * (1. - rf.a) + toneMapping(rf.rgb) * vec3(1., .93, .78);
        c += vec3(1., .86, .55) * onda(vPos) * .5 * piso;
        c = mix(c, uFondo, smoothstep(uLejos.x, uLejos.y, lejos));
        gl_FragColor = vec4(c, uZ);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.Group(), base = new THREE.Mesh(geo, metal), top = new THREE.Mesh(geo, cerca); top.renderOrder = 1; base.frustumCulled = top.frustumCulled = false;

  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('k', new THREE.Float32BufferAttribute(hk, 1)); hg.setIndex(hi);
  const halo = new THREE.ShaderMaterial({ uniforms: { f: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute float k; varying float v; void main(){ v = k; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float v; uniform float f; void main(){ gl_FragColor = vec4(vec3(.135, .102, .042) * v * v * f, 1.); }' });
  const hm = new THREE.Mesh(hg, halo); hm.frustumCulled = false; hm.renderOrder = -5;
  g.add(hm, base, top);
  return {
    g, vivo, cerca, W,
    /** Cuánta línea se ve (0 a 1), qué tan cerca está la cámara y cuánto resplandor queda. */
    pon(rev: number, z: number, luz: number) {
      const i = Math.floor(rev * SEG); geo.setDrawRange(0, i * (q - 1) * 6); hg.setDrawRange(0, i * 36);
      cerca.uniforms.uZ.value = z; top.visible = z > 0.01; base.visible = z < 0.995;
      // mientras se funden, las dos capas ocupan el mismo lugar: la de arriba se adelanta un pelo y deja que la profundidad la escriba la otra
      cerca.polygonOffset = base.visible; cerca.depthWrite = !base.visible; halo.uniforms.f.value = luz; hm.visible = luz > 0.01;
    },
    dispose() { geo.dispose(); hg.dispose(); metal.dispose(); cerca.dispose(); halo.dispose(); },
  };
}
