import * as THREE from 'three';
import { contactShadow, createStage, damp, loadLite, loadModel, standee, tint } from './studio';
import { reduced } from '../lib/hooks';

/*
 * La S del isotipo, acostada en el piso, es la tienda entera: una sola línea con
 * todos los productos parados encima, en el orden del catálogo.
 *
 *   zoom 0  se ve el logo completo, dorado sobre negro
 *   zoom 1  la cámara está parada al lado de la línea y el dorado llena la pantalla
 *   at      en qué producto estamos (continuo: 3,5 es a mitad de camino entre el 4.º y el 5.º)
 */
export interface Stop { id: string; model: string; photo: string; cat: string }
export interface Goal { zoom: number; at: number; item: boolean }

/** Trazo de la S y de las líneas del globo, con las mismas coordenadas que el logo. */
export const S_PATH = 'M66 22C40 14 30 34 50 46s10 38-18 32';
const GOLD = new THREE.Color('#c9a043'), BLACK = new THREE.Color('#000000');
const W = 2.7, GAP = 2.2, GAP_CAT = 1.1, FOV = 28, TAN = Math.tan((FOV * Math.PI) / 360);
const cl = (k: number) => Math.min(1, Math.max(0, k)), ease = (k: number) => k * k * (3 - 2 * k), mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function createLine(canvas: HTMLCanvasElement, stops: Stop[], labels: Record<string, HTMLElement>, on: { ready(): void; hover(i: number): void; pick(i: number): void; abierta(): void }, intro = false) {
  const still = reduced(), N = stops.length;
  const st = createStage(canvas), { scene, camera } = st;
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

  /* ---------- la cinta ---------- */
  const CAP = 16, SEG = 300 + CAP * 2, H = -0.16, prof = [[-1, H, -1, 0], [-1, -0.05, -1, 0], [-1, -0.05, -0.7, 0.7], [-0.965, 0, -0.7, 0.7], [-0.965, 0, 0, 1], [0.965, 0, 0, 1], [0.965, 0, 0.7, 0.7], [1, -0.05, 0.7, 0.7], [1, -0.05, 1, 0], [1, H, 1, 0]];
  // tono de cada cara cuando se ve de cerca: costado, canto y piso
  const tone = [0, 0, 1, 1, 2, 2, 1, 1, 0, 0].map((n) => new THREE.Color(['#a9832f', '#f0d38c', '#dfb95f'][n]));
  /** Más cortes en las puntas, para que queden redondas. */
  const cut = (i: number) => { const r = W / 2, j = SEG - i; return i <= CAP ? r * (1 - Math.cos((i / CAP) * Math.PI / 2)) : j <= CAP ? len - r * (1 - Math.cos((j / CAP) * Math.PI / 2)) : r + ((i - CAP) / (SEG - CAP * 2)) * (len - W); };
  const vp: number[] = [], vn: number[] = [], vc: number[] = [], ix: number[] = [], q = prof.length;
  for (let i = 0; i <= SEG; i++) {
    const d = cut(i), p = P(d), a = side(d), nx = Math.sin(a), nz = Math.cos(a);
    const e = Math.min(d, len - d), r = W / 2, w = e < r ? Math.sqrt(Math.max(0, r * r - (r - e) ** 2)) : r; // puntas redondas
    prof.forEach((_, j) => vc.push(tone[j].r, tone[j].g, tone[j].b));
    for (const [x, y, mx, my] of prof) { vp.push(p.x + nx * x * w, y, p.z + nz * x * w); vn.push(nx * mx, my, nz * mx); }
    if (i < SEG) for (let j = 0; j < q; j += 2) { const o = i * q + j; ix.push(o, o + q, o + 1, o + 1, o + q, o + q + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(vn, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); geo.setIndex(ix);
  // de lejos es metal con luz de estudio; de cerca, un plano apenas más claro que el fondo
  const metal = new THREE.MeshStandardMaterial({ color: '#e0b252', roughness: 0.46, metalness: 0.35, side: THREE.DoubleSide });
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide });
  const top = new THREE.Mesh(geo, flat); top.renderOrder = 1; scene.add(new THREE.Mesh(geo, metal), top);

  /* ---------- las líneas del globo ---------- */
  const wires = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.4 });
  const wire = (pts: [number, number][]) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => v(x, y).multiplyScalar(k).setY(-0.4))); scene.add(new THREE.Line(g, wires)); };
  const turn = (rx: number, ry: number) => Array.from({ length: 129 }, (_, i) => [50 + rx * Math.cos((i * Math.PI) / 64), 50 + ry * Math.sin((i * Math.PI) / 64)] as [number, number]);
  const arc = (y: number, c: number) => Array.from({ length: 49 }, (_, i) => { const t = i / 48; return [12 + 76 * t, y + 2 * t * (1 - t) * c] as [number, number]; });
  wire(turn(46, 46)); wire(turn(22, 46)); wire([[4, 50], [96, 50]]); wire(arc(28, 12)); wire(arc(72, -12));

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
  const key = new THREE.DirectionalLight(0xfff1dc, 1.2); key.position.set(-6, 10, 7); scene.add(key);

  /* ---------- el nombre de cada categoría, pintado en el piso como en una calle ---------- */
  const pinturas: { d: number; m: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  document.fonts.load('200px Marcellus').catch(() => null).then(() => {
    if (dead) return;
    stops.forEach((s, i) => {
      const texto = labels[s.cat]?.textContent; if (!texto || (i && stops[i - 1].cat === s.cat)) return;
      const cv = document.createElement('canvas'), g = cv.getContext('2d')!, font = '200px Marcellus, serif';
      g.font = font; cv.width = Math.ceil(g.measureText(texto).width) + 20; cv.height = 270;
      g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(texto, 10, 200);
      const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
      const w = Math.min(2.6, cv.width / 200 * 0.62), mat = new THREE.MeshBasicMaterial({ map: tex, color: '#5d430d', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.3).rotateX(-Math.PI / 2), mat), d = Math.max(0.2, pos[i] - 2.35);
      P(d, m.position).setY(0.012); m.rotation.y = side(d); m.renderOrder = 2; scene.add(m); pinturas.push({ d, m, mat });
    });
  });

  /** Con pocos productos la línea queda vacía de lejos: se muestran más grandes. */
  const few = Math.min(1.9, Math.max(1, 12 / Math.max(1, N)));
  /* ---------- los productos ---------- */
  const items = stops.map((s, i) => {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin); g.visible = false; scene.add(g);
    return { s, i, g, spin, low: null as THREE.Object3D | null, high: null as THREE.Object3D | null, asked: false, face: side(pos[i]), h: 1.5, far: few, born: 0, salto: 0 };
  });
  let ready = false, color: { id: string; hex: string | null } = { id: '', hex: null };
  const put = (it: (typeof items)[0], m: THREE.Object3D) => {
    const b = new THREE.Box3().setFromObject(m); it.h = b.max.y; it.far = Math.min(few, Math.max(1, (W * 0.95) / Math.max(0.1, Math.min(b.max.x - b.min.x, b.max.z - b.min.z)))); it.g.add(contactShadow(m, 0.5)); it.low = m; it.spin.add(m); it.g.visible = true;
  };
  const full = async (it: (typeof items)[0]) => {
    if (it.asked || !it.s.model) return; it.asked = true;
    try { const m = await loadModel(it.s.model); if (dead) return; if (it.low) it.spin.remove(it.low); else { put(it, m); it.spin.remove(m); } it.high = m; it.spin.add(m); if (color.id === it.s.id) tint(m, it.s.model, color.hex); } catch { it.asked = false; }
  };
  // las versiones livianas vienen todas en un archivo: conviene recién con varios modelos
  const varios = stops.filter((x) => x.model).length > 5;
  (async () => {
    await Promise.all(items.map(async (it) => {
      try { const m = it.s.model ? (varios ? await loadLite(it.s.model) : null) : it.s.photo ? await standee(it.s.photo) : null; if (dead) return; if (m) put(it, m); else if (it.s.model) await full(it); } catch { /* queda el lugar vacío */ }
    }));
    if (!dead) { ready = true; on.ready(); }
  })();

  /* ---------- puntero: elegir de lejos, girar de cerca ---------- */
  const xy = stops.map(() => new THREE.Vector2(-999, -999));
  // la intro: 0 es el logo plano visto desde arriba, 1 es la tienda; "paso" es cuánta línea ya tiene productos
  let abre = intro ? 0 : 1, vel = 0, paso = 0, avisada = !intro;
  let draw = still || intro ? 1 : 0, hover = -1, held = false, moved = 0, px = 0, py = 0, vy = 0, yaw = 0, tilt = 0, mx = 0, tmx = 0;
  let goal: Goal = { zoom: 0, at: 0, item: false }, zoom = 0, at = 0, near = 0, first = true;
  const hit = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, m = e.pointerType === 'mouse' ? 44 : 54; xy.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < m) { m = d; b = i; } }); return b; };
  canvas.addEventListener('pointerdown', (e) => { held = true; moved = 0; px = e.clientX; py = e.clientY; if (goal.item) canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    tmx = e.pointerType === 'mouse' ? e.clientX / innerWidth - 0.5 : 0;
    if (held) { moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); if (goal.item) { vy = (e.clientX - px) * 0.0095; yaw += vy; tilt = Math.min(0.7, Math.max(-0.22, tilt + (e.clientY - py) * 0.005)); } px = e.clientX; py = e.clientY; }
    else if (e.pointerType === 'mouse') { const h = zoom < 0.4 ? hit(e) : -1; if (h !== hover) { hover = h; on.hover(h); canvas.style.cursor = h >= 0 ? 'pointer' : ''; } }
  });
  canvas.addEventListener('pointerup', (e) => { held = false; if (moved < 8 && zoom < 0.5) { const h = hit(e); if (h >= 0) on.pick(h); } });
  canvas.addEventListener('pointercancel', () => { held = false; });
  canvas.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; on.hover(-1); } });

  /* ---------- cuadro a cuadro ---------- */
  const box = new THREE.Box3(new THREE.Vector3(Infinity, 0, Infinity), new THREE.Vector3(-Infinity, 0, -Infinity));
  for (let i = 0; i <= 60; i++) box.expandByPoint(P((i / 60) * len));
  const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).addScalar(W);
  const dist = (i: number) => { if (!N) return len / 2; const a = Math.max(0, Math.min(N - 1, Math.floor(i))), b = Math.min(N - 1, a + 1); return mix(pos[a], pos[b], i - a); };
  const look = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Color();

  st.run((dt, now) => {
    const { w, h } = st.size(), tall = h / w > 1.02, asp = w / h;
    if (ready) draw = Math.min(1, draw + dt / 2.1);
    if (first && ready) { zoom = goal.zoom; at = goal.at; near = goal.item ? 1 : 0; if (goal.zoom > 0.5) draw = 1; first = false; }
    const f = still ? 1e3 : 1;
    zoom = damp(zoom, goal.zoom, 4.2 * f, dt || 0.016); at = damp(at, goal.at, (goal.item ? 3.4 : 6.5) * f, dt || 0.016); near = damp(near, goal.item ? 1 : 0, 4 * f, dt || 0.016); mx = damp(mx, tmx, 3, dt);
    if (!held) { yaw += vy; vy *= Math.exp(-4 * dt); if (!goal.item) { yaw = damp(yaw, 0, 4, dt); tilt = damp(tilt, 0, 4, dt); } }

    if (vel && abre < 1) abre = Math.min(1, abre + (dt / 2.3) * vel);
    if (abre >= 1 && !avisada) { avisada = true; on.abierta(); }
    const o = 1 - ease(cl(abre)); // cuánto queda del logo plano
    const z = ease(cl(zoom)), rev = 1 - (1 - draw) ** 2.2;
    geo.setDrawRange(0, Math.floor(rev * SEG) * (q / 2) * 6);

    paso = intro ? Math.max(paso, abre > 0.3 ? Math.min(1, paso + dt / 1.7) : 0) : rev;
    // cámara: se interpola en ángulo y distancia, así baja describiendo una curva
    const d = dist(at), cur = Math.round(Math.max(0, Math.min(N - 1, at))), face = side(d), hh = mix(items[Math.floor(at)]?.h ?? 1.5, items[Math.min(N - 1, Math.ceil(at))]?.h ?? 1.5, at % 1);
    const e0 = tall ? 0.98 : 0.84, farH = size.z * Math.sin(e0) + 2.6, room = tall ? 0.62 : 0.85;
    const lado = Math.min(0.62 * w, 0.37 * h); // tamaño del logo de la intro, igual que en el CSS
    const D0 = Math.max(farH / (2 * TAN * room), (size.x + 2.4) / (2 * TAN * asp * (tall ? 0.8 : 0.5)));
    const D1 = mix(Math.max(tall ? 10.8 : 10.4, 2.75 / (2 * TAN * asp)), Math.max(tall ? 9.2 : 7.4, 2.5 / (2 * TAN * asp * (tall ? 1 : 0.5))), near);
    const D = Math.exp(mix(mix(Math.log(D0), Math.log((k * 50 * h) / (TAN * lado)), o), Math.log(D1), z)), el = mix(mix(e0, Math.PI / 2 - 0.002, o), 0.2 + near * 0.03 + tilt * near, z), az = face * z + mx * mix(0.05, 0.1, z) * (1 - o) - Math.sin(o * Math.PI) * 0.42;
    // caminando, la línea queda siempre a la misma altura; en la ficha se centra el producto
    look.copy(mid).multiplyScalar(1 - o).lerp(P(d, t).setY(mix(0.95, hh * 0.5, near)), z);
    camera.position.set(look.x + Math.sin(az) * Math.cos(el) * D, look.y + Math.sin(el) * D, look.z + Math.cos(az) * Math.cos(el) * D);
    camera.lookAt(look);
    const ox = tall ? 0 : mix(-0.17 * (1 - o), mix(0, 0.2, near), z), oy = tall ? mix(mix(0.105, 0.06, o), mix(0.075, 0.2, near), z) : mix(mix(-0.01, 0.06, o), mix(0.07, 0.03, near), z);
    camera.setViewOffset(w, h, ox * w, oy * h, w, h);

    // del negro al dorado
    c.copy(BLACK).lerp(GOLD, z);
    (bg.uniforms.c.value as THREE.Color).copy(c); bg.uniforms.glow.value = z; bg.uniforms.at.value.set(0.5 - ox, 0.55 + oy); bg.uniforms.ratio.value = asp;
    fog.color.copy(c); fog.near = mix(D * 2, D1 + 5, z); fog.far = mix(D * 4, D1 + 26, z);
    flat.opacity = z; top.visible = z > 0.01;
    wires.opacity = 0.45 * cl(draw * 1.6) * (1 - z);

    for (const { d: x, m, mat } of pinturas) { mat.opacity = 0.9 * cl(z * 3 - 2) * (1 - near) * cl((5.5 - Math.abs(x - d)) / 2); m.visible = mat.opacity > 0.01; }

    for (const it of items) {
      const o = it.i - at, ab = Math.abs(o);
      if (z > 0.35 && ab < 1.7) full(it);
      if (!it.g.visible) continue;
      it.born = Math.min(1, it.born + (paso * len > pos[it.i] ? dt * 2.4 : 0) + (still || (first === false && z > 0.6) ? 1 : 0));
      const b = 1 - (1 - it.born) ** 3, hid = 1 - z * cl((ab - 2.1) / 0.5);
      // de cerca los vecinos se corren para dejarle aire al que se mira
      P(pos[it.i] + Math.sign(o) * Math.min(1, ab) * mix(tall ? 1.6 : 2, 2.8, near) * z, it.g.position);
      const big = mix(1.14 * it.far, mix(1, 0.86, cl(ab)), z) * (it.i === hover && z < 0.4 ? 1.22 : 1);
      const sc = Math.max(0.0001, b * hid * big), was = it.g.scale.x; it.g.scale.setScalar(it.i === hover || Math.abs(was - sc) < 0.3 ? damp(was, sc, 12, dt || 1) : sc);
      const mine = it.i === cur ? 1 : 0;
      // una foto siempre mira de frente; un modelo se muestra de tres cuartos y se puede girar
      it.spin.rotation.y = !it.s.model ? az * z + (still ? 0 : (1 - b) * -1.6) : it.face * z - 0.5 + mine * z * (yaw + (still ? 0 : Math.sin(now * 0.5) * 0.22 * (1 - near))) + (still ? 0 : (1 - b) * -1.6) + (it.i === hover ? 0.5 : 0);
      // al sumarlo al pedido, salta en su lugar
      if (it.salto) { it.salto = it.salto + dt / 0.72; if (it.salto >= 1) it.salto = 0; }
      it.spin.position.y = 3.4 * it.salto * (1 - it.salto); if (it.s.model) it.spin.rotation.y += ease(it.salto) * Math.PI * 2;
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
      else t.x += ((left ? -1 : 1) * W * 0.74) / Math.max(0.62, nx);
      t.project(camera);
      el2.style.opacity = String(cl(1 - z * 4) * cl((paso * len - pos[j]) / 2)); el2.style.visibility = z > 0.25 ? 'hidden' : 'visible';
      el2.style.transform = `translate(${(((t.x + 1) / 2) * w).toFixed(1)}px, ${(((1 - t.y) / 2) * h).toFixed(1)}px) translate(${ax}, -50%)`;
    }
  });

  return {
    go(g: Goal, jump = false) { if (g.at !== goal.at) { vy = 0; if (g.item) { yaw = 0; tilt = 0; } } goal = g; if (jump) { zoom = g.zoom; at = g.at; near = g.item ? 1 : 0; draw = 1; } },
    paint(id: string, hex: string | null) { color = { id, hex }; const it = items.find((x) => x.s.id === id); if (it) for (const m of [it.low, it.high]) if (m) tint(m, it.s.model, hex); },
    nudge(d: number) { vy = d; },
    /** Abre la intro; si la persona la saltea, va más rápido. */
    abrir(rapido = false) { vel = rapido ? 3.4 : Math.max(vel, 1); },
    ancho: W / k,
    salta(id: string) { const it = items.find((x) => x.s.id === id); if (it && !still) it.salto = it.salto || 0.001; },
    dispose() { dead = true; for (const { m, mat } of pinturas) { m.geometry.dispose(); mat.map!.dispose(); mat.dispose(); } geo.dispose(); st.dispose(); },
  };
}
