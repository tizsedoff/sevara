import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DEMO } from '../data';
import { asset } from '../lib/image';
import { crearMateriales, fundir, type Fundido, type Materiales } from './fundir';
import { CAPA } from './reflejo';

/** Estudio de fotos hecho con cajas de luz de borde suave: de acá salen los reflejos del oro, los metales y los plásticos. */
function studioEnv(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x26221b);
  const caja = (w: number, h: number, c: number, k: number, x: number, y: number, z: number, borde = 0.3) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(c).multiplyScalar(k) }, b: { value: borde } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float b; void main(){ vec2 m = smoothstep(vec2(0.), vec2(b), min(v, 1. - v)); gl_FragColor = vec4(c, m.x * m.y); }',
    }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  caja(5.5, 6.5, 0xfff6ea, 7.5, -6, 3.6, 4); // principal, a la izquierda de la cámara
  caja(1.5, 8, 0xffe6bf, 13, 6.5, 2, 1.5, 0.22); // tira cálida a la derecha
  caja(8, 4, 0xffffff, 3, 0, 7.5, 0.5, 0.45); // cenital
  caja(7.5, 4.4, 0xfff1da, 3.4, 2, 6.4, -5.2, 0.5); caja(3, 1, 0xffffff, 8, -3.4, 5.4, -5.4, 0.4); // atrás y arriba: es la que se ve en la cara de la línea
  caja(1.7, 7, 0xffcf87, 12, -5, 2, -6, 0.2); caja(1.3, 7, 0xffffff, 10, 4, 2, -7, 0.2); // contraluces, dibujan el borde
  caja(9, 1.4, 0xffffff, 1.6, 0, -1.2, 8);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.012, 0.1, 40).texture;
  pm.dispose();
  s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  return env;
}
/** 2: todo. 1: sin resplandor y con menos resolución. 0: sin reflejos. Se acomoda sola a lo que da cada equipo. */
export type Nivel = 0 | 1 | 2;
export interface Stage {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; mats: Materiales; size(): { w: number; h: number }; nivel(): Nivel;
  preparar(): Promise<unknown>; run(frame: (dt: number, t: number) => void, despues: () => void): void; medir(): void; pausa(si: boolean): void; dispose(): void;
}
const fijo = () => { try { return ({ alta: 2, media: 1, baja: 0 } as Record<string, Nivel>)[localStorage.getItem('sevara_calidad') || '']; } catch { return undefined; } };

/** Renderer con cámara, tamaño automático y un bucle que solo corre cuando el lienzo está a la vista. */
export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // preguntar por errores frena a la placa mientras prepara los materiales
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), env = studioEnv(renderer), mats = crearMateriales(env, scene.environmentRotation);
  scene.environment = env; scene.add(mats.muestra());
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  let w = 1, h = 1, raf = 0, quieto = false, last = 0, frame: ((dt: number, t: number) => void) | null = null, despues = () => {};
  const f = fijo(); let nivel: Nivel = f ?? 2;

  const dibujar = (dt: number) => { frame!(dt, last / 1000); renderer.render(scene, camera); despues(); };
  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.35, w < 700 ? 2 : 1.75][nivel]));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (frame) dibujar(0);
  };

  /* ---------- fluidez: si el equipo no llega baja la calidad, y si le sobra la vuelve a subir ---------- */
  const tomas: number[] = [], fallos = [0, 0, 0]; let desde = Infinity, suma = 0, malas = 0, buenas = 0, antes = 0;
  const cambiar = (n: Nivel, now: number) => { nivel = n; malas = buenas = 0; desde = now + 900; resize(); };
  const medirCuadro = (ms: number, now: number) => {
    if (now < desde) return;
    tomas.push(ms); suma += ms; if (suma < 1500 || tomas.length < 8) return;
    // cuenta lo que tarda la mayoría de los cuadros: un tirón suelto, como al cargar un modelo, no dice nada del equipo
    const m = tomas.sort((a, b) => a - b)[Math.floor(tomas.length * 0.6)]; tomas.length = suma = 0;
    try { localStorage.setItem('sevara_medida', JSON.stringify({ n: nivel, fps: Math.round(1000 / m) })); } catch { /* sin memoria no se muestra en Ajustes */ }
    if (f !== undefined) return;
    // si bajar no lo hizo más rápido, el tope lo pone el equipo (ahorro de batería a 30): se vuelve atrás y listo
    if (antes) { const igual = m > antes * 0.92 && m < 36; antes = 0; if (igual) { cambiar((nivel + 1) as Nivel, now); desde = Infinity; return; } }
    if (m > 26) { buenas = 0; if ((++malas > 1 || m > 45) && nivel) { fallos[nivel]++; antes = m; cambiar((nivel - 1) as Nivel, now); } }
    else { malas = 0; if (m < 18.5 && nivel < 2 && fallos[nivel + 1] < 2) { if (++buenas > 2) cambiar((nivel + 1) as Nivel, now); } else buenas = 0; }
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const ms = now - last; last = now;
    if (ms > 0 && ms < 1000) medirCuadro(ms, now);
    dibujar(Math.min(0.05, ms / 1000 || 0));
  };
  const sync = () => {
    const on = !!frame && !quieto && !document.hidden && canvas.clientWidth > 0;
    if (on && !raf) { last = performance.now(); if (desde !== Infinity) desde = Math.max(desde, last + 600); raf = requestAnimationFrame(tick); }
    else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  // el lienzo ocupa toda la ventana o no está: con el tamaño alcanza para saber si se ve
  const ro = new ResizeObserver(() => { resize(); sync(); });
  document.addEventListener('visibilitychange', sync);
  return {
    renderer, scene, camera, mats, size: () => ({ w, h }), nivel: () => nivel,
    /** La placa prepara en paralelo todos los materiales de la escena, sin frenar lo que se está viendo. */
    preparar: () => renderer.compileAsync(scene, camera),
    run(fn, d) { frame = fn; despues = d; resize(); ro.observe(canvas); sync(); },
    /** Desde acá se mide la fluidez: antes estarían contando la carga y la intro. */
    medir() { desde = performance.now() + 1500; },
    pausa(si) { if (si !== quieto) { quieto = si; sync(); } },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', sync);
      mats.dispose(); env.dispose(); renderer.dispose();
    },
  };
}

const loader = new GLTFLoader();
const cache = new Map<string, Promise<Fundido>>();
const bytes = (b64: string) => { const t = atob(b64), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; };
const json = async (src: string) => { const r = await fetch(asset(src)); if (!r.ok) throw new Error('No se pudo cargar ' + src); return r.json(); };

/** Modelo en calidad completa. En la vista previa los .glb viajan en base64 dentro de un .json. */
export async function loadModel(src: string, mats: Materiales) {
  if (!cache.has(src)) {
    const p = (DEMO && src.startsWith('modelos/')
      ? json(src.replace('.glb', '.json')).then((d) => loader.parseAsync(bytes(d.glb), ''))
      : loader.loadAsync(asset(src))).then((g) => fundir(g.scene));
    p.catch(() => cache.delete(src));
    cache.set(src, p);
  }
  return mats.armar(await cache.get(src)!);
}

/** Todos los productos de muestra en baja, en un solo archivo: es lo que se ve de lejos. */
let lite: Promise<Record<string, string>> | null = null;
export async function loadLite(src: string, mats: Materiales) {
  lite ||= json('modelos/linea.json').catch(() => ({}));
  const b = (await lite)[src.replace(/^modelos\/|\.glb$/g, '')];
  return b ? mats.armar(fundir((await loader.parseAsync(bytes(b), '')).scene)) : null;
}

/** Producto sin modelo 3D: su foto parada, como una figura recortada. */
export async function standee(photo: string) {
  const t = await new THREE.TextureLoader().setCrossOrigin('anonymous').loadAsync(asset(photo));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true;
  const r = t.image.width / t.image.height, h = Math.min(1.9, 1.9 / r), g = new THREE.Group(), plano = new THREE.PlaneGeometry(h * r, h).translate(0, h / 2, 0);
  // a la vista va con los bordes suaves de la foto, y la niebla solo tiñe donde hay producto
  const vista = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  vista.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * gl_FragColor.a, smoothstep(fogNear, fogFar, vFogDepth));\n#endif'); };
  const a = new THREE.Mesh(plano, vista); a.renderOrder = 4;
  // para el reflejo se dibuja recortada, porque ahí hace falta saber a qué distancia está cada punto
  const b = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.55, side: THREE.DoubleSide, toneMapped: false })); b.layers.set(CAPA);
  g.add(a, b);
  // a qué altura del piso termina el producto en cada columna de la foto: de ahí sale la sombra
  try {
    const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(t.image, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data;
    g.userData.perfil = Array.from({ length: n }, (_, i) => { for (let j = n - 1; j >= 0; j--) if (d[(j * n + i) * 4 + 3] > 190) return ((n - 1 - j) / n) * h; return 9; });
  } catch { /* foto de otro sitio que no se puede leer: sombra pareja */ }
  return g;
}

/** Sombra de apoyo de una foto: más oscura donde el producto toca el piso. */
export function contactShadow(model: THREE.Object3D, strength = 0.5) {
  const s = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()), perfil = model.userData.perfil as number[] | undefined, W = 128, H = 64, M = 0.22;
  const peso = Array.from({ length: W }, (_, i) => { const u = (i / (W - 1)) * (1 + 2 * M) - M; return u < 0 || u > 1 ? 0 : Math.exp(-(perfil ? perfil[Math.min(perfil.length - 1, Math.floor(u * perfil.length))] : 0.04) * 9); });
  const suave = (v: number[], r: number) => v.map((_, i) => { let t = 0, k = 0; for (let j = -3 * r; j <= 3 * r; j++) { const g = Math.exp(-((j / r) ** 2)); t += (v[i + j] ?? 0) * g; k += g; } return t / k; });
  const toca = suave(peso, 2), halo = suave(peso, 9), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, im = g.createImageData(W, H);
  for (let j = 0; j < H; j++) { const z = (j / (H - 1)) * 2 - 1, fin = 1 - z ** 4; for (let i = 0; i < W; i++) im.data[(j * W + i) * 4 + 3] = 255 * Math.min(1, (Math.exp(-z * z * 30) * toca[i] * 0.95 + Math.exp(-z * z * 4.5) * halo[i] * 0.72) * fin); }
  g.putImageData(im, 0, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: strength, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002;
  m.scale.set(s.x * (1 + 2 * M), Math.min(1.5, s.x * 0.62) + 0.35, 1);
  return m;
}
/** Resorte amortiguado: llega sin rebotar y se puede interrumpir en cualquier momento. */
export const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
