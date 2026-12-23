import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DEMO } from '../data';
import { asset } from '../lib/image';

/** Estudio de fotos hecho con paneles de luz: de acá salen los reflejos del metal y los plásticos. */
function studioEnv(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x24211d);
  const panel = (w: number, h: number, c: number, k: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(5, 6, 0xfff6ea, 7, -6, 3.5, 4);
  panel(1.4, 7, 0xffe6bf, 11, 6.5, 2, 1.5);
  panel(8, 4, 0xffffff, 3.2, 0, 7.5, 0.5);
  panel(1.6, 6, 0xffcf87, 9, -5, 2, -6);
  panel(1.2, 6, 0xffffff, 7, 4, 2, -7);
  panel(9, 1.4, 0xffffff, 1.6, 0, -1.2, 8);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.025, 0.1, 40).texture;
  pm.dispose();
  s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  return env;
}

export interface Stage { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; size(): { w: number; h: number }; run(frame: (dt: number, t: number) => void): void; dispose(): void }

/** Renderer con cámara, tamaño automático y un bucle que solo corre cuando el lienzo está a la vista. */
export function createStage(canvas: HTMLCanvasElement, onResize?: (w: number, h: number) => void): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  let w = 1, h = 1, raf = 0, visible = false, last = 0, frame: ((dt: number, t: number) => void) | null = null;

  const resize = () => {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 2 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    onResize?.(w, h);
    camera.updateProjectionMatrix();
    if (frame) { frame(0, last / 1000); renderer.render(scene, camera); }
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    frame!(dt, now / 1000);
    renderer.render(scene, camera);
  };
  const sync = () => {
    const on = visible && !!frame && !document.hidden;
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const ro = new ResizeObserver(resize), io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '80px' });
  document.addEventListener('visibilitychange', sync);
  return {
    renderer, scene, camera, size: () => ({ w, h }),
    run(f) { frame = f; resize(); ro.observe(canvas); io.observe(canvas); },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', sync);
      scene.environment?.dispose(); renderer.dispose();
    },
  };
}

const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Group>>();
const bytes = (b64: string) => { const t = atob(b64), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; };
const json = async (src: string) => { const r = await fetch(asset(src)); if (!r.ok) throw new Error('No se pudo cargar ' + src); return r.json(); };

/** Copia con materiales propios, para poder teñirla sin tocar a las demás. */
function own(scene: THREE.Object3D) {
  const m = scene.clone(true), mats = new Map<THREE.Material, THREE.Material>();
  m.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const src = mesh.material as THREE.MeshPhysicalMaterial;
    if (!mats.has(src)) {
      const c = src.clone();
      // el vidrio real pide un segundo render por cuadro; con transparencia alcanza y en el celular se nota
      if (c.transmission > 0) { c.transmission = 0; c.transparent = true; c.opacity = c.name === 'vidrio' ? 0.24 : 0.05; c.depthWrite = false; c.roughness = 0.04; }
      // superficies planas y negras: con la luz de frente se verían grises
      if (c.name === 'esfera negra' || c.name === 'pantalla') { c.clearcoat = 0.12; c.envMapIntensity = 0.3; }
      mats.set(src, c);
    }
    mesh.material = mats.get(src)!;
  });
  return m;
}

/** Modelo en calidad completa. En la vista previa los .glb viajan en base64 dentro de un .json. */
export async function loadModel(src: string) {
  if (!cache.has(src)) {
    const p = (DEMO && src.startsWith('modelos/')
      ? json(src.replace('.glb', '.json')).then((d) => loader.parseAsync(bytes(d.glb), ''))
      : loader.loadAsync(asset(src))).then((g) => g.scene);
    p.catch(() => cache.delete(src));
    cache.set(src, p);
  }
  return own(await cache.get(src)!);
}

/** Todos los productos de muestra en baja, en un solo archivo: es lo que se ve de lejos. */
let lite: Promise<Record<string, string>> | null = null;
export async function loadLite(src: string) {
  lite ||= json('modelos/linea.json').catch(() => ({}));
  const b = (await lite)[src.replace(/^modelos\/|\.glb$/g, '')];
  return b ? own((await loader.parseAsync(bytes(b), '')).scene) : null;
}

/** Producto sin modelo 3D: su foto parada, como una figura de cartón. */
export async function standee(photo: string) {
  const t = await new THREE.TextureLoader().setCrossOrigin('anonymous').loadAsync(asset(photo));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const r = t.image.width / t.image.height, h = Math.min(1.9, 1.9 / r), g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * r, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false }));
  m.position.y = h / 2; g.add(m);
  return g;
}

/** Qué materiales cambian con el color elegido. El primer color es el del modelo. */
const TINT: Record<string, string[]> = {
  auriculares: ['marfil', 'marfil satinado'], parlante: ['tela'], smartwatch: ['acero oscuro'],
  valija: ['aluminio champagne'], lentes: ['carey'], botella: ['negro mate'],
};
export function tint(model: THREE.Object3D, src: string, hex: string | null) {
  const names = TINT[src.replace(/^.*\/|\.glb.*$/g, '')];
  if (!names) return;
  model.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || !names.includes(m.name)) return;
    m.userData.base ||= { c: m.color.clone(), metal: m.metalness, rough: m.roughness };
    if (hex) { m.color.set(hex); if (hex === '#c9a13b') { m.metalness = 1; m.roughness = 0.32; } else { m.metalness = m.userData.base.metal; m.roughness = m.userData.base.rough; } }
    else { m.color.copy(m.userData.base.c); m.metalness = m.userData.base.metal; m.roughness = m.userData.base.rough; }
  });
}

let shadowTex: THREE.Texture | null = null;
/** Sombra de apoyo: un degradado, sin mapas de sombra. */
export function contactShadow(model: THREE.Object3D, strength = 0.5) {
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.35, 'rgba(0,0,0,.62)'); r.addColorStop(0.7, 'rgba(0,0,0,.16)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const b = new THREE.Box3().setFromObject(model), s = b.getSize(new THREE.Vector3());
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: strength, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002;
  m.scale.set(s.x * 1.55 + 0.25, Math.max(s.z, 0.32) * 1.7 + 0.3, 1);
  return m;
}
/** Resorte amortiguado: llega sin rebotar y se puede interrumpir en cualquier momento. */
export const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
