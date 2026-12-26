import * as THREE from 'three';
import { CAPA } from './reflejo';

/*
 * Los modelos no llevan texturas: cada material es un puñado de números. En vez de un material por
 * pieza, cada producto se funde en una sola malla y cada vértice dice qué fila de la paleta le toca.
 * Así toda la tienda comparte un solo programa de la placa, que se prepara una vez, y cada producto
 * es un dibujo por cuadro en lugar de ocho.
 */

/** Retoques de material para la luz del estudio: cuánto refleja cada uno (e), qué tan pulido está (r) y su barniz (c, cr). */
const PULIDO: Record<string, { r?: number; e?: number; c?: number; cr?: number }> = {
  oro: { r: 0.17, e: 1.2 }, 'oro satinado': { r: 0.34, e: 1.15 }, acero: { r: 0.2, e: 1.15 }, 'acero oscuro': { r: 0.26, e: 1.4 }, conector: { r: 0.18 }, 'aluminio champagne': { r: 0.29, e: 1.12 }, 'aluminio negro': { r: 0.3, e: 1.5 }, espejado: { e: 1.1 },
  marfil: { r: 0.36, c: 0.45, cr: 0.16 }, 'marfil satinado': { c: 0.5, cr: 0.14 }, 'plastico blanco': { r: 0.3, c: 0.5, cr: 0.12 }, 'negro mate': { r: 0.42, e: 1.35, c: 0.22, cr: 0.34 }, 'negro suave': { e: 1.25 }, grafito: { e: 1.3, c: 0.3, cr: 0.25 },
  jade: { r: 0.12, c: 1, cr: 0.05 }, 'jade claro': { r: 0.12, c: 1, cr: 0.05 }, carey: { c: 1, cr: 0.04, e: 1.2 }, lente: { c: 1, cr: 0.02, e: 1.3 }, madera: { r: 0.42, c: 0.25, cr: 0.3 }, cuero: { r: 0.46, c: 0.18, cr: 0.4, e: 1.2 }, 'cuero claro': { c: 0.18, cr: 0.4 },
  tela: { r: 0.6, e: 2.1 }, 'cristal zafiro': { e: 0.42 }, 'esfera negra': { e: 0.3, c: 0.12 }, pantalla: { e: 0.45, c: 0.3, cr: 0.03 },
};

const FILAS = 256, datos = new Float32Array(FILAS * 3 * 4), ids = new Map<string, number>();
const paleta = new THREE.DataTexture(datos, FILAS, 3, THREE.RGBAFormat, THREE.FloatType); paleta.needsUpdate = true;
/** La fila de la paleta de un material; si no estaba, la agrega. */
function fila(m: THREE.MeshPhysicalMaterial) {
  const k = PULIDO[m.name], c = m.color, e = m.emissive, x = m.emissiveIntensity, vidrio = m.transmission > 0;
  const v = [c.r, c.g, c.b, vidrio ? 0.04 : k?.r ?? m.roughness, m.metalness, k?.c ?? m.clearcoat ?? 0, k?.cr ?? m.clearcoatRoughness ?? 0, k?.e ?? (vidrio ? 1.3 : 1), e.r * x, e.g * x, e.b * x, m.name === 'vidrio' ? 0.14 : 0.03];
  const id = v.map((n) => n.toFixed(4)).join(); let i = ids.get(id);
  if (i === undefined) { i = Math.min(ids.size, FILAS - 1); ids.set(id, i); v.forEach((n, q) => { datos[((q >> 2) * FILAS + i!) * 4 + (q & 3)] = n; }); paleta.needsUpdate = true; }
  return i;
}

export interface Fundido { opaco: THREE.BufferGeometry | null; vidrio: THREE.BufferGeometry | null }
/** Junta todas las piezas de un modelo en una malla opaca y, si tiene, otra de vidrio. */
export function fundir(raiz: THREE.Object3D): Fundido {
  raiz.updateMatrixWorld(true);
  const piezas: THREE.Mesh[] = []; raiz.traverse((o) => { if ((o as THREE.Mesh).isMesh) piezas.push(o as THREE.Mesh); });
  const mat = (m: THREE.Mesh) => m.material as THREE.MeshPhysicalMaterial, p = new THREE.Vector3(), nm = new THREE.Matrix3();
  const [opaco, vidrio] = [false, true].map((v) => {
    const ms = piezas.filter((m) => (mat(m).transmission > 0) === v); if (!ms.length) return null;
    let nv = 0, ni = 0; for (const m of ms) { nv += m.geometry.attributes.position.count; ni += m.geometry.index?.count ?? m.geometry.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), M = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0;
    for (const m of ms) {
      const a = m.geometry.attributes.position, n = m.geometry.attributes.normal, ix = m.geometry.index, w = m.matrixWorld, espejada = w.determinant() < 0; nm.getNormalMatrix(w);
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(w).toArray(P, (v0 + i) * 3); p.fromBufferAttribute(n, i).applyNormalMatrix(nm).toArray(N, (v0 + i) * 3); }
      M.fill(fila(mat(m)), v0, v0 + a.count);
      const cuantos = ix?.count ?? a.count;
      for (let i = 0; i < cuantos; i++) { const j = espejada ? i - (i % 3) + [0, 2, 1][i % 3] : i; I[i0 + i] = v0 + (ix ? ix.getX(j) : j); }
      v0 += a.count; i0 += cuantos;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aM', new THREE.BufferAttribute(M, 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
    return g;
  });
  return { opaco, vidrio };
}

/** Los dos únicos materiales de los productos. */
export function crearMateriales(env: THREE.Texture, giro: THREE.Euler) {
  const S = THREE.ShaderChunk, base = { side: THREE.DoubleSide, envMap: env, roughness: 1, metalness: 1, clearcoat: 1 };
  const parche = (vidrio: boolean) => (s: THREE.WebGLProgramParametersWithUniforms) => {
    s.uniforms.uPal = { value: paleta };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM; uniform highp sampler2D uPal; flat out vec4 mA, mB, mC;')
      .replace('#include <begin_vertex>', 'int fila = int(aM + .5); mA = texelFetch(uPal, ivec2(fila, 0), 0); mB = texelFetch(uPal, ivec2(fila, 1), 0); mC = texelFetch(uPal, ivec2(fila, 2), 0);\n#include <begin_vertex>');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nflat in vec4 mA, mB, mC;')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 diffuseColor = vec4(mA.rgb, ${vidrio ? 'mC.a' : '1.'});`)
      .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = mC.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mA.a;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mB.x;')
      .replace('#include <envmap_physical_pars_fragment>', S.envmap_physical_pars_fragment.replace(/\* envMapIntensity;/g, '* envMapIntensity * mB.w;'))
      .replace('#include <lights_physical_fragment>', S.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = mB.y;').replace('material.clearcoatRoughness = clearcoatRoughness;', 'material.clearcoatRoughness = mB.z;'));
    // el vidrio real pide un segundo render por cuadro; con transparencia alcanza, y se marca en los bordes como el de verdad
    if (vidrio) f = f.replace('#include <opaque_fragment>', 'float borde = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.6); diffuseColor.a = clamp(max(mix(diffuseColor.a, .8, borde), dot(outgoingLight, vec3(.3)) * .55 - .1), 0., 1.);\n#include <opaque_fragment>');
    s.fragmentShader = f;
  };
  const opaco = new THREE.MeshPhysicalMaterial(base), vidrio = new THREE.MeshPhysicalMaterial({ ...base, transparent: true, depthWrite: false, forceSinglePass: true });
  opaco.onBeforeCompile = parche(false); vidrio.onBeforeCompile = parche(true); opaco.envMapRotation = vidrio.envMapRotation = giro;
  // dos programas distintos aunque el texto de la función sea el mismo
  opaco.customProgramCacheKey = () => 'producto'; vidrio.customProgramCacheKey = () => 'producto de vidrio';
  return {
    armar(f: Fundido) {
      const g = new THREE.Group();
      for (const [geo, mat, orden] of [[f.opaco, opaco, 0], [f.vidrio, vidrio, 6]] as const) if (geo) { const m = new THREE.Mesh(geo, mat); m.renderOrder = orden; m.layers.enable(CAPA); g.add(m); }
      return g;
    },
    /** Una malla invisible con cada material, para que la placa los prepare antes de que haga falta. */
    muestra() {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(3, 1)); g.setIndex([0, 1, 2]);
      const m = this.armar({ opaco: g, vidrio: g }); m.visible = false; return m;
    },
    dispose() { opaco.dispose(); vidrio.dispose(); },
  };
}
export type Materiales = ReturnType<typeof crearMateriales>;
