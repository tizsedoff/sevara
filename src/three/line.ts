import * as THREE from 'three';
import { crearCinta } from './cinta';
import { CAPA, crearBrillo, crearReflejo, crearSombras } from './reflejo';
import { contactShadow, createStage, damp, loadLite, loadModel, standee } from './studio';
import { reduced } from '../lib/hooks';
import { marca } from '../lib/medir';

/*
 * La S del isotipo, acostada en el piso, es la tienda entera: una sola línea con
 * todos los productos parados encima, en el orden del catálogo.
 *
 *   zoom 0  se ve el logo completo, dorado sobre negro
 *   zoom 1  la cámara está parada al lado de la línea y el dorado llena la pantalla
 *   at      en qué producto estamos (continuo: 3,5 es a mitad de camino entre el 4.º y el 5.º)
 */
export interface Stop { id: string; model: string; photo: string; cat: string }
export interface Goal { zoom: number; at: number }

/** Trazo de la S y de las líneas del globo, con las mismas coordenadas que el logo. */
export const S_PATH = 'M66 22C40 14 30 34 50 46s10 38-18 32';
const GOLD = new THREE.Color('#c9a043'), BLACK = new THREE.Color('#000000');
const W = 2.7, GAP = 2.2, GAP_CAT = 1.1, FOV = 28, TAN = Math.tan((FOV * Math.PI) / 360);
const cl = (k: number) => Math.min(1, Math.max(0, k)), ease = (k: number) => k * k * (3 - 2 * k), mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function createLine(canvas: HTMLCanvasElement, stops: Stop[], labels: Record<string, HTMLElement>, on: { ready(): void; hover(i: number): void; pick(i: number): void; abierta(): void; girar(): void }, intro = false) {
  const still = reduced(), N = stops.length;
  const st = createStage(canvas), { scene, camera, renderer, mats } = st, reflejo = crearReflejo(renderer), brillo = crearBrillo(renderer), sombras = crearSombras(renderer);
  camera.fov = FOV; camera.near = 0.5; camera.far = 1400;

  let dead = false;
  /* ---------- la curva, medida para que entren todos ---------- */
  const v = (x: number, y: number) => new THREE.Vector3(x - 50, 0, y - 50);
  const curve = new THREE.CurvePath<THREE.Vector3>();
  curve.add(new THREE.CubicBezierCurve3(v(66, 22), v(40, 14), v(30, 34), v(50, 46)));
  curve.add(new THREE.CubicBezierCurve3(v(50, 46), v(70, 58), v(60, 84), v(32, 78)));
  curve.arcLengthDivisions = 400;
  const pos: number[] = [];
  const INI = 4.3; // lugar para que el nombre de la primera categoría entre antes del primer producto
  let len = INI;
  stops.forEach((s, i) => { if (i) len += GAP + (s.cat !== stops[i - 1].cat ? GAP_CAT : 0); pos.push(len); });
  len = Math.max(len + 1.9, 26);
  if (N > 1 && pos[N - 1] < len - 2) { const k = (len - INI - 1.9) / (pos[N - 1] - INI); pos.forEach((p, i) => (pos[i] = INI + (p - INI) * k)); }
  const k = len / curve.getLength();
  const P = (d: number, out = new THREE.Vector3()) => out.copy(curve.getPointAt(cl(d / len))).multiplyScalar(k);
  /** Hacia dónde mira la cámara en ese punto: siempre del mismo lado de la línea. */
  const side = (d: number) => { const t = curve.getTangentAt(cl(d / len)); return Math.atan2(t.z, -t.x); };

  /* ---------- la línea de oro ---------- */
  const cinta = crearCinta(P, side, len, W, reflejo), { vivo, cerca } = cinta; scene.add(cinta.g);

  /* ---------- las líneas del globo, con un destello que las recorre cada tanto ---------- */
  const hilos = new THREE.ShaderMaterial({ uniforms: { c: { value: GOLD }, f: { value: 0 }, s: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'attribute vec2 k; varying vec2 v; void main(){ v = k; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float f, s; void main(){ float d = v.x - (fract(s * .055 + v.y) * 1.5 - .25), b = exp(-d * d * (d > 0. ? 2600. : 90.)); gl_FragColor = vec4(mix(c, vec3(1., .82, .45), b), (.42 + b * .58) * f);\n#include <colorspace_fragment>\n}' });
  let hebra = 0;
  const wire = (pts: [number, number][]) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => v(x, y).multiplyScalar(k).setY(-0.4))), fase = (hebra++ * 0.37) % 1; g.setAttribute('k', new THREE.Float32BufferAttribute(pts.flatMap((_, i) => [i / (pts.length - 1), fase]), 2)); const l = new THREE.Line(g, hilos); l.renderOrder = -6; scene.add(l); };
  const turn = (rx: number, ry: number) => Array.from({ length: 193 }, (_, i) => [50 + rx * Math.cos((i * Math.PI) / 96), 50 + ry * Math.sin((i * Math.PI) / 96)] as [number, number]);
  const arc = (y: number, c: number) => Array.from({ length: 97 }, (_, i) => { const t = i / 96; return [12 + 76 * t, y + 2 * t * (1 - t) * c] as [number, number]; });
  wire(turn(46, 46)); wire(turn(22, 46)); wire(Array.from({ length: 65 }, (_, i) => [4 + (92 * i) / 64, 50])); wire(arc(28, 12)); wire(arc(72, -12));

  /* ---------- fondo ---------- */
  const bg = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { c: { value: BLACK.clone() }, glow: { value: 0 }, at: { value: new THREE.Vector2(0.5, 0.5) }, ratio: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 c; uniform vec2 at; uniform float glow, ratio;
      void main(){ float r = length((v - at) * vec2(ratio, 1.));
        vec3 k = mix(c + vec3(.17, .13, .06) * glow, c, smoothstep(0., .62, r)); k *= mix(1., .80, glow * smoothstep(.4, 1.3, r));
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 110.; }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bg); quad.frustumCulled = false; quad.renderOrder = -10; scene.add(quad);
  const fog = (scene.fog = new THREE.Fog(0x000000, 100, 200));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.35); key.layers.enable(CAPA); scene.add(key, key.target);
  // un foco chico que sigue al puntero: el oro lo devuelve como un brillo que se mueve con la mano
  const foco = new THREE.PointLight(0xffe2ad, 0, 60, 1.6); foco.layers.enable(CAPA); scene.add(foco);

  /* ---------- el nombre de cada categoría, pintado en el piso como en una calle ---------- */
  const pinturas: { i: number; m: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  const nombres = document.fonts.load('200px Marcellus').catch(() => null).then(() => {
    if (dead) return;
    stops.forEach((s, i) => {
      const texto = labels[s.cat]?.textContent; if (!texto || (i && stops[i - 1].cat === s.cat)) return;
      const cv = document.createElement('canvas'), g = cv.getContext('2d')!, font = '200px Marcellus, serif';
      g.font = font; cv.width = Math.ceil(g.measureText(texto).width) + 20; cv.height = 270;
      // grabado en el metal: el borde de abajo agarra la luz
      g.font = font; g.textBaseline = 'alphabetic'; g.fillStyle = '#fbe9b8'; g.fillText(texto, 10, 204); g.fillStyle = '#7a5815'; g.fillText(texto, 10, 200);
      const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
      const w = Math.min(2.6, cv.width / 200 * 0.62), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.3).rotateX(-Math.PI / 2), mat);
      m.renderOrder = 2; m.visible = false; scene.add(m); pinturas.push({ i, m, mat });
    });
  });

  /** Con pocos productos la línea queda vacía de lejos: se muestran más grandes. */
  const few = Math.min(1.9, Math.max(1, 12 / Math.max(1, N)));
  /* ---------- los productos ---------- */
  const items = stops.map((s, i) => {
    const g = new THREE.Group(), spin = new THREE.Group(), som = new THREE.Group(); g.add(spin, som); g.visible = false; scene.add(g);
    return { s, i, g, spin, som, tinta: null as THREE.MeshBasicMaterial | null, giro: 0, vg: 0, alza: 0, low: null as THREE.Object3D | null, high: null as THREE.Object3D | null, asked: false, face: side(pos[i]), h: 1.5, far: few, born: 0, salto: 0, fuerza: 1, fallas: 0 };
  });
  let ready = false; const limpiar: (() => void)[] = [];
  const put = (it: (typeof items)[0], m: THREE.Object3D) => {
    const b = new THREE.Box3().setFromObject(m); it.h = b.max.y; it.far = Math.min(few, Math.max(1, (W * 0.95) / Math.max(0.1, Math.min(b.max.x - b.min.x, b.max.z - b.min.z)))); 
    let sm: THREE.Mesh;
    if (it.s.model) {
      const q = sombras.de(m); limpiar.push(q.dispose);
      sm = new THREE.Mesh(q.g, new THREE.MeshBasicMaterial({ color: '#1c0f00', alphaMap: q.map, transparent: true, depthWrite: false, toneMapped: false })); sm.position.y = 0.004;
    } else sm = contactShadow(m, 0.8);
    sm.renderOrder = 3; it.tinta = sm.material as THREE.MeshBasicMaterial; it.som.add(sm); it.fuerza = it.tinta.opacity; it.low = m; it.spin.add(m); it.g.visible = true;
  };
  const full = async (it: (typeof items)[0]) => {
    if (it.asked || !it.s.model) return; it.asked = true;
    try { const m = await loadModel(it.s.model, mats); if (dead) return; if (it.low) it.spin.remove(it.low); else { put(it, m); it.spin.remove(m); } it.high = m; it.spin.add(m); } catch { if (++it.fallas < 3) setTimeout(() => { it.asked = false; }, it.fallas * 5000); /* sin conexión se reintenta un par de veces; mientras, queda el liviano */ }
  };
  // las versiones livianas vienen todas en un archivo: conviene recién con varios modelos
  const varios = stops.filter((x) => x.model).length > 5;
  const cargas = Promise.all(items.map(async (it) => {
    try { const m = it.s.model ? (varios ? await loadLite(it.s.model, mats) : null) : it.s.photo ? await standee(it.s.photo) : null; if (dead) return; if (m) put(it, m); else if (it.s.model) await full(it); } catch { /* queda el lugar vacío */ }
  }));
  /*
   * Arranque: mientras se dibuja el logo, la placa prepara los materiales en paralelo y llegan los
   * productos. El primer cuadro se dibuja con todo ya listo y tapado, así la intro empieza sin tirones.
   */
  const arrancar = async () => {
    const tope = new Promise((r) => setTimeout(r, 20000)), listo = () => Promise.race([st.preparar(), tope]);
    marca('inicio'); await Promise.all([listo().then(() => marca('materiales')), cargas.then(() => marca('productos')), nombres]); if (dead) return;
    await listo(); if (dead) return;
    ready = true; st.run(cuadro, () => brillo.dibujar(resplandor)); marca('primer cuadro');
    requestAnimationFrame(() => requestAnimationFrame(() => { if (dead) return; marca('a la vista'); if (!intro) st.medir(); on.ready(); }));
  };

  /* ---------- puntero: elegir un producto de lejos ---------- */
  const xy = stops.map(() => new THREE.Vector2(-999, -999));
  // la intro: 0 es el logo plano visto desde arriba, 1 es la tienda; "paso" es cuánta línea ya tiene productos
  let abre = intro ? 0 : 1, vel = 0, paso = 0, avisada = !intro;
  let draw = still || intro ? 1 : 0, hover = -1, held = false, moved = 0, px = 0, py = 0, mx = 0, tmx = 0, my = 0, tmy = 0, sx = -9999, sy = -9999, fk = 0, ritmo = 0, tramo: string | null = null, tk = 0;
  let goal: Goal = { zoom: 0, at: 0 }, zoom = 0, at = 0, first = true;
  const hit = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, m = e.pointerType === 'mouse' ? 44 : 54; xy.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < m) { m = d; b = i; } }); return b; };
  canvas.addEventListener('pointerdown', (e) => { held = true; moved = 0; px = e.clientX; py = e.clientY; });
  canvas.addEventListener('pointermove', (e) => {
    const raton = e.pointerType === 'mouse'; tmx = raton ? e.clientX / innerWidth - 0.5 : 0; tmy = raton ? e.clientY / innerHeight - 0.5 : 0; if (raton) { sx = e.clientX; sy = e.clientY; }
    // de cerca, arrastrar de costado hace girar el producto
    if (held && zoom > 0.6) { const it = items[Math.round(at)]; if (it?.s.model) { it.vg = (e.clientX - px) * 0.011; it.giro += it.vg; if (moved > 24) on.girar(); } }
    if (held) { moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); px = e.clientX; py = e.clientY; }
    else if (raton && zoom > 0.6) canvas.style.cursor = items[Math.round(at)]?.s.model ? 'grab' : '';
    else if (raton) { const h = zoom < 0.4 ? hit(e) : -1; if (h !== hover) { hover = h; on.hover(h); canvas.style.cursor = h >= 0 ? 'pointer' : ''; } }
  });
  canvas.addEventListener('pointerup', (e) => { held = false; if (moved < 8 && zoom < 0.5) { const h = hit(e); if (h >= 0) on.pick(h); } });
  canvas.addEventListener('pointercancel', () => { held = false; });
  canvas.addEventListener('pointerleave', () => { sx = sy = -9999; if (hover >= 0) { hover = -1; on.hover(-1); } });

  /* ---------- cuadro a cuadro ---------- */
  const box = new THREE.Box3(new THREE.Vector3(Infinity, 0, Infinity), new THREE.Vector3(-Infinity, 0, -Infinity));
  for (let i = 0; i <= 60; i++) box.expandByPoint(P((i / 60) * len));
  const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).addScalar(W);
  const dist = (i: number) => { if (!N) return len / 2; const a = Math.max(0, Math.min(N - 1, Math.floor(i))), b = Math.min(N - 1, a + 1); return mix(pos[a], pos[b], i - a); };
  const look = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Color(), ARRIBA = new THREE.Vector3(0, 1, 0);
  let resplandor = 0, par = false;

  const cuadro = (dt: number, now: number) => {
    // en una ventana ancha y baja (una notebook) la cámara se aleja un poco y sube la escena, para dejarle aire al texto
    const { w, h } = st.size(), tall = h / w > 1.02, asp = w / h, bajo = tall ? 0 : cl((asp - 1.7) / 0.7);
    if (ready) draw = Math.min(1, draw + dt / 2.1);
    if (first && ready) { zoom = goal.zoom; at = goal.at; if (goal.zoom > 0.5) draw = 1; first = false; }
    const f = still ? 1e3 : 1;
    zoom = damp(zoom, goal.zoom, 4.2 * f, dt || 0.016); const at0 = at; at = damp(at, goal.at, 6.5 * f, dt || 0.016); mx = damp(mx, tmx, 3, dt); my = damp(my, tmy, 3, dt);
    ritmo = damp(ritmo, dt && !still ? Math.min(1, Math.abs(at - at0) / dt / 1.6) : 0, 3.2, dt);

    if (vel && abre < 1) abre = Math.min(1, abre + (dt / 2.3) * vel);
    if (abre >= 1 && !avisada) { avisada = true; st.medir(); marca('abierta'); on.abierta(); }
    const o = 1 - ease(cl(abre)), o0 = o; // cuánto queda del logo plano
    const z = ease(cl(zoom)), rev = 1 - (1 - draw) ** 2.2;
    cinta.pon(rev, z, (1 - z) * (1 - o) * cl(rev * 2 - 0.4) * (0.92 + (still ? 0 : Math.sin(now * 0.7) * 0.08)));

    paso = intro ? Math.max(paso, abre > 0.3 ? Math.min(1, paso + dt / 1.7) : 0) : rev;
    // cámara: se interpola en ángulo y distancia, así baja describiendo una curva
    const d = dist(at), cur = Math.round(Math.max(0, Math.min(N - 1, at))), face = side(d);
    const e0 = tall ? 0.98 : 0.84, farH = size.z * Math.sin(e0) + 2.6, room = tall ? 0.62 : 0.85;
    const lado = Math.min(0.62 * w, 0.37 * h); // tamaño del logo de la intro, igual que en el CSS
    const D0 = Math.max(farH / (2 * TAN * room), (size.x + 2.4) / (2 * TAN * asp * (tall ? 0.8 : 0.5)));
    const D1 = Math.max(tall ? 10.8 : 10.4 + bajo * 1.5, 2.75 / (2 * TAN * asp));
    // al caminar la cámara se abre un poco y baja: se siente la velocidad
    const D = (1 + ritmo * 0.11 * z) * Math.exp(mix(mix(Math.log(D0), Math.log((k * 50 * h) / (TAN * lado)), o), Math.log(D1), z)), el = mix(mix(e0, Math.PI / 2 - 0.002, o), 0.2 - ritmo * 0.035 - my * 0.05, z) - my * 0.05 * (1 - z) * (1 - o), az = face * z + (mx * mix(0.07, 0.14, z) + (still ? 0 : Math.sin(now * 0.21) * 0.022 * (1 - z))) * (1 - o) - Math.sin(o * Math.PI) * 0.42;
    // caminando, la línea queda siempre a la misma altura
    look.copy(mid).multiplyScalar(1 - o).lerp(P(d, t).setY(0.95), z);
    camera.position.set(look.x + Math.sin(az) * Math.cos(el) * D, look.y + Math.sin(el) * D, look.z + Math.cos(az) * Math.cos(el) * D);
    camera.lookAt(look);
    camera.near = Math.max(0.5, (D - 14) * 0.35); // de lejos, más precisión para lo que está casi pegado al oro
    const ox = tall ? 0 : mix(-0.17 * (1 - o), 0, z), oy = tall ? mix(mix(0.105, 0.06, o), 0.075, z) : mix(mix(-0.01, 0.06, o), 0.07 + bajo * 0.055, z);
    camera.setViewOffset(w, h, ox * w, oy * h, w, h);

    // del negro al dorado
    c.copy(BLACK).lerp(GOLD, z);
    (bg.uniforms.c.value as THREE.Color).copy(c); bg.uniforms.glow.value = z; bg.uniforms.at.value.set(0.5 - ox, 0.55 + oy); bg.uniforms.ratio.value = asp;
    fog.color.copy(c); fog.near = mix(D * 2, D1 + 5, z); fog.far = mix(D * 4, D1 + 26, z);
    hilos.uniforms.f.value = cl(draw * 1.6) * (1 - z); hilos.uniforms.s.value = still ? 0 : now;

    // luces: el estudio gira con la cámara, y un poco más con el puntero
    scene.environmentRotation.y = az - 0.1 + mx * 0.9 + (still ? 0 : Math.sin(now * 0.33) * 0.16 * (1 - z)); scene.environmentRotation.x = my * 0.3 * (1 - z);
    key.target.position.copy(look); key.position.set(-6, 10, 7).applyAxisAngle(ARRIBA, az).add(look);
    const cu = cerca.uniforms; cu.uCam.value.copy(camera.position); P(d, cu.uFoco.value); cu.uLuz.value = mx + (still ? 0 : Math.sin(now * 0.4) * 0.12); cu.uLejos.value.set(D1 + 5, D1 + 26); cu.uFondo.value.copy(GOLD);
    // un brillo recorre la línea al abrir y después cada tanto
    const ciclo = (now % 8.5) / 2.6; vivo.uBarrido.value = still || o > 0 || ciclo > 1 ? -1 : (ciclo * 1.3 - 0.15);
    if (vivo.uOnda.value.w > 0) { vivo.uOnda.value.w += dt / 1.15; if (vivo.uOnda.value.w >= 1) vivo.uOnda.value.w = 0; }
    // el foco del puntero, apoyado justo encima del oro
    fk = damp(fk, sx > -999 && z < 0.3 && o === 0 ? 1 : 0, 5, dt); foco.intensity = fk * 42 * (1 - z);
    if (fk > 0.01 && sx > -999) { t.set((sx / w) * 2 - 1, 1 - (sy / h) * 2, 0.5).unproject(camera).sub(camera.position); const m = -(camera.position.y - 2.2) / t.y; if (m > 0) foco.position.copy(camera.position).addScaledVector(t, m); }
    // al señalar una categoría se enciende solo su tramo
    tk = damp(tk, tramo && z < 0.3 ? 1 : 0, 7, dt); vivo.uTramoK.value = tk;

    // de cerca los vecinos se corren para dejarle aire al que se mira
    const corrido = (i: number) => pos[i] + Math.sign(i - at) * Math.min(1, Math.abs(i - at)) * (tall ? 1.6 : 2) * z;
    // cada nombre va pintado justo antes del primer producto de su categoría, y se corre con él
    for (const { i, m, mat } of pinturas) { const x = Math.max(0.2, corrido(i) - 2.35); mat.opacity = 0.82 * cl(z * 7 - 6) * cl((5.8 - Math.abs(x - d)) / 1.6); m.visible = mat.opacity > 0.01; if (m.visible) { P(x, m.position).setY(0.012); m.rotation.y = side(x); } }

    for (const it of items) {
      const o = it.i - at, ab = Math.abs(o);
      if (z > 0.35 && ab < 1.7) full(it);
      if (!it.g.visible) continue;
      it.born = Math.min(1, it.born + (paso * len > pos[it.i] ? dt * 1.9 : 0) + (still || (first === false && z > 0.6) ? 1 : 0));
      const b = 1 - (1 - cl(it.born * 1.7)) ** 3, hid = (1 - z * cl((ab - 2.1) / 0.5)) * (it.i === cur ? 1 : 1 - z * cl((xy[it.i].y / h - 0.66) / 0.1)); // ni los lejanos ni los que caerían sobre el texto
      P(corrido(it.i), it.g.position);
      const big = mix(1.14 * it.far, mix(1, 0.86, cl(ab)), z) * (it.i === hover && z < 0.4 ? 1.2 : 1);
      const sc = Math.max(0.0001, b * hid * big), was = it.g.scale.x; it.g.scale.setScalar(it.i === hover || Math.abs(was - sc) < 0.3 ? damp(was, sc, 12, dt || 1) : sc);
      // de lejos, los productos se levantan al paso del puntero, y los de otra categoría se apagan
      const cercaP = sx > -999 && z < 0.4 && o0 === 0 ? Math.exp(-(((xy[it.i].x - sx) / 78) ** 2) - (((xy[it.i].y - sy) / 78) ** 2)) : 0;
      it.alza = damp(it.alza, Math.max(cercaP * 0.55, tramo && tramo === it.s.cat ? 0.42 : 0) * (1 - z), 9, dt);
      // una foto siempre mira de frente; un modelo gira a medida que se pasa caminando
      if (!held) { it.giro += it.vg; it.vg *= Math.exp(-3.2 * dt); if (ab > 0.6 || z < 0.5) it.giro = damp(it.giro, 0, 5, dt); }
      const vaiven = it.i === cur && !still ? Math.sin(now * 0.5) * 0.2 : 0;
      it.spin.rotation.y = (!it.s.model ? az * z : it.face * z - 0.5 + z * (Math.max(-1.3, Math.min(1.3, o)) * 0.95 + vaiven) + it.giro + it.alza * 1.1) + (still ? 0 : (1 - b) * -1.6);
      // caen sobre la línea al abrir, y al sumarlos al pedido saltan en su lugar
      if (it.salto) { it.salto += dt / 0.72; if (it.salto >= 1) { it.salto = 0; P(pos[it.i], t); vivo.uOnda.value.set(it.g.position.x, 0, it.g.position.z, 0.02); } }
      const cae = still ? 0 : it.born < 0.62 ? 1.7 * (1 - (it.born / 0.62) ** 2) : 0.16 * Math.sin(((it.born - 0.62) / 0.38) * Math.PI);
      const y = 3.4 * it.salto * (1 - it.salto) + it.alza + cae * (1 - z * 0.6);
      it.spin.position.y = y; if (it.s.model) it.spin.rotation.y += ease(it.salto) * Math.PI * 2;
      // de lejos se mira desde arriba: la foto se recuesta para que no se vea aplastada
      if (!it.s.model) it.spin.rotation.x = -el * 0.82 * (1 - z);
      it.som.rotation.y = it.spin.rotation.y; it.som.scale.setScalar(1 + y * 0.16); if (it.tinta) it.tinta.opacity = it.fuerza * (1 - cl(y / 2.6) * 0.8) * (1 - tk * (tramo === it.s.cat ? 0 : 0.6));
      t.copy(it.g.position).setY(it.h * 0.6).project(camera); xy[it.i].set(((t.x + 1) / 2) * w, ((1 - t.y) / 2) * h);
    }

    // carteles de categoría, del lado de afuera de la S
    for (const cat in labels) {
      const i = stops.findIndex((s) => s.cat === cat), el2 = labels[cat]; if (i < 0) continue;
      let j = i; while (j + 1 < N && stops[j + 1].cat === cat) j++;
      const m = (pos[i] + pos[j]) / 2, nx = Math.abs(Math.sin(side(m))), last = j === N - 1 && i > 0;
      const left = P(m, t).x < mid.x; let ax = left ? '-100%' : '0';
      if (i === 0) { P(0, t); if (tall) { t.z += W; ax = '-50%'; } else { t.x += W * 0.7; ax = '0'; } } // la primera, junto a la punta
      else if (last && tall) { t.z += W * 1.02; ax = '-50%'; } // la última, debajo en el celular
      else if (last) { let alto = 0; for (let x = i; x <= j; x++) alto = Math.max(alto, items[x].h * items[x].far * 1.14); t.y = alto + 3.3; ax = '-50%'; } // y arriba de sus productos en pantallas anchas
      else t.x += ((left ? -0.86 : 0.74) * W) / Math.max(0.62, nx);
      t.project(camera);
      el2.style.opacity = String((intro ? cl((abre - 0.72) / 0.28) : 1) * cl(1 - z * 4) * cl((paso * len - pos[j]) / 2)); el2.style.visibility = z > 0.25 ? 'hidden' : 'visible';
      el2.style.transform = `translate(${(((t.x + 1) / 2) * w).toFixed(1)}px, ${(((1 - t.y) / 2) * h).toFixed(1)}px) translate(${ax}, -50%)`;
    }

    // el reflejo se dibuja antes que el cuadro; el resplandor, después
    const n = st.nivel(); reflejo.u.uRef.value = n ? 1 : 0;
    if (n && (n === 2 || (par = !par))) { const pr = renderer.getPixelRatio(); reflejo.medida(w * pr * (n === 2 ? 0.6 : 0.45), h * pr * (n === 2 ? 0.6 : 0.45)); reflejo.dibujar(scene, camera); }
    resplandor = n === 2 && w >= 700 ? 0.5 * (1 - z) + 0.16 * z : 0;
  };
  arrancar();

  return {
    go(g: Goal) { goal = g; },
    /** Abre la intro; si la persona la saltea, va más rápido. */
    abrir(rapido = false) { vel = rapido ? 3.4 : Math.max(vel, 1); },
    ancho: W / k,
    salta(id: string) { const it = items.find((x) => x.s.id === id); if (it && !still) it.salto = it.salto || 0.001; },
    /** Enciende el tramo de una categoría y apaga el resto. */
    resaltar(cat: string | null) {
      if (cat) { const i = stops.findIndex((x) => x.cat === cat), j = i + stops.filter((x) => x.cat === cat).length - 1; if (i < 0) return; vivo.uTramo.value.set(i ? (pos[i - 1] + pos[i]) / 2 / len : -0.1, j < N - 1 ? (pos[j] + pos[j + 1]) / 2 / len : 1.1); }
      tramo = cat;
    },
    pausa: st.pausa,
    dispose() { dead = true; for (const f of limpiar) f(); reflejo.dispose(); brillo.dispose(); sombras.dispose(); for (const { m, mat } of pinturas) { m.geometry.dispose(); mat.map!.dispose(); mat.dispose(); } cinta.dispose(); hilos.dispose(); st.dispose(); },
  };
}
