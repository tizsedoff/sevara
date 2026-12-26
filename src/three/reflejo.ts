import * as THREE from 'three';

/** Un dibujo a pantalla completa sobre un lienzo aparte: la base de todos los pases de abajo. */
const camaraPlana = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export class Pase {
  mat: THREE.ShaderMaterial; private quad: THREE.Mesh; private escena = new THREE.Scene();
  constructor(fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: THREE.ShaderMaterialParameters = {}) {
    this.mat = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;\n' + fragmentShader, ...extra });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.escena.add(this.quad);
  }
  /** Le pide a la placa que lo prepare ya, para no esperarla en el primer uso. */
  listo(r: THREE.WebGLRenderer, destino: THREE.WebGLRenderTarget | null) { r.setRenderTarget(destino); r.compile(this.escena, camaraPlana); r.setRenderTarget(null); return this; }
  a(r: THREE.WebGLRenderer, destino: THREE.WebGLRenderTarget | null) { r.setRenderTarget(destino); r.render(this.escena, camaraPlana); }
  dispose() { this.mat.dispose(); this.quad.geometry.dispose(); }
}
export const DIFUMINADO = `uniform sampler2D t; uniform vec2 d;
  void main(){ vec4 c = texture2D(t, v) * .227027;
    c += (texture2D(t, v + d * 1.3846) + texture2D(t, v - d * 1.3846)) * .316216;
    c += (texture2D(t, v + d * 3.2308) + texture2D(t, v - d * 3.2308)) * .070270; gl_FragColor = c; }`;
export const lienzo = (w: number, h: number, type: THREE.TextureDataType = THREE.HalfFloatType, extra: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, ...extra });

/** Capa en la que se dibuja lo que se refleja: los productos y sus luces, sin piso ni sombras. */
export const CAPA = 1;

/**
 * El piso de la línea es un espejo satinado: se vuelven a mirar los productos desde abajo, y esa
 * imagen se apaga y se difumina a medida que el objeto se aleja del oro, como en un metal real.
 */
export function crearReflejo(r: THREE.WebGLRenderer) {
  // se pide con los mismos colores que la pantalla (three lo permite solo para visores): así cada producto usa
  // un único programa para la vista y para el reflejo. Después se deshace al leerlo.
  const crudo = lienzo(4, 4, THREE.HalfFloatType, { depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4), colorSpace: THREE.SRGBColorSpace }); Object.assign(crudo, { isXRRenderTarget: true });
  const cerca = lienzo(4, 4), a = lienzo(2, 2), b = lienzo(2, 2);
  const inv = { value: new THREE.Matrix4() }, cam = new THREE.PerspectiveCamera(), espejo = new THREE.Matrix4().makeScale(1, -1, 1), sesgo = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; cam.layers.set(CAPA);
  /** Lo comparten todos los materiales del piso. */
  const u = { tR: { value: cerca.texture as THREE.Texture }, tB: { value: b.texture as THREE.Texture }, uTM: { value: new THREE.Matrix4() }, uRef: { value: 0 } };
  const apagar = new Pase(`uniform sampler2D t, z; uniform mat4 inv;
    vec3 luz(vec3 c){ c = mix(pow(c * .9478672986 + .0521327014, vec3(2.4)), c * .0773993808, vec3(lessThanEqual(c, vec3(.04045))));
      float n = max(c.r, max(c.g, c.b)); return n > .76 ? c * min(6., .0576 / (1.0001 - min(n, 1.)) + .52) / n : c; }
    void main(){ vec4 c = texture2D(t, v); float d = texture2D(z, v).x; if (d >= 1. || c.a < .01) { gl_FragColor = vec4(0.); return; }
      vec4 p = inv * vec4(vec3(v, d) * 2. - 1., 1.); float k = exp(-max(0., p.y / p.w) * 1.05);
      gl_FragColor = vec4(luz(c.rgb), min(1., c.a)) * k; }`, { t: { value: crudo.texture }, z: { value: crudo.depthTexture }, inv });
  const suave = new Pase(DIFUMINADO, { t: { value: null }, d: { value: new THREE.Vector2() } });
  apagar.listo(r, cerca); suave.listo(r, a);
  let w = 0, h = 0;
  return {
    u,
    medida(nw: number, nh: number) {
      nw = Math.max(8, Math.round(nw)); nh = Math.max(8, Math.round(nh)); if (nw === w && nh === h) return; w = nw; h = nh;
      crudo.setSize(w, h); cerca.setSize(w, h); a.setSize(w >> 1, h >> 1); b.setSize(w >> 1, h >> 1);
    },
    dibujar(escena: THREE.Scene, c: THREE.PerspectiveCamera) {
      c.updateMatrixWorld();
      // la misma cámara, del otro lado del piso
      cam.matrixWorld.copy(espejo).multiply(c.matrixWorld).multiply(espejo); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.copy(c.projectionMatrix); cam.projectionMatrix.elements[9] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      u.uTM.value.copy(sesgo).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
      r.setRenderTarget(crudo); r.render(escena, cam);
      apagar.a(r, cerca);
      const q = suave.mat.uniforms, W = w >> 1, H = h >> 1;
      q.t.value = cerca.texture; q.d.value.set(1.2 / W, 0); suave.a(r, a); q.t.value = a.texture; q.d.value.set(0, 1.6 / H); suave.a(r, b);
      q.t.value = b.texture; q.d.value.set(2.2 / W, 0); suave.a(r, a); q.t.value = a.texture; q.d.value.set(0, 3 / H); suave.a(r, b);
      r.setRenderTarget(null);
    },
    dispose() { crudo.depthTexture?.dispose(); for (const x of [crudo, cerca, a, b]) x.dispose(); apagar.dispose(); suave.dispose(); },
  };
}
export type Reflejo = ReturnType<typeof crearReflejo>;
/** Color reflejado en un punto del piso: nítido donde el producto apoya, difuso más arriba. Ya viene multiplicado por su opacidad. */
export const GLSL_REFLEJO = `uniform sampler2D tR, tB; uniform mat4 uTM; uniform float uRef;
  vec4 reflejo(vec3 p){ vec4 q = uTM * vec4(p.x, 0., p.z, 1.); vec2 s = q.xy / q.w; vec4 a = texture2D(tR, s), b = texture2D(tB, s); return mix(b, a, smoothstep(.5, .92, a.a) * .85) * uRef; }`;

/** Resplandor: lo más brillante del cuadro se desborda apenas, como en una foto de joyería. */
export function crearBrillo(r: THREE.WebGLRenderer) {
  let cuadro = new THREE.FramebufferTexture(4, 4), w = 0, h = 0;
  const a = lienzo(2, 2, THREE.UnsignedByteType), b = lienzo(2, 2, THREE.UnsignedByteType), t = { value: cuadro as THREE.Texture };
  const alto = new Pase('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = (texture2D(t, v + d).rgb + texture2D(t, v - d).rgb + texture2D(t, v + d * vec2(1., -1.)).rgb + texture2D(t, v - d * vec2(1., -1.)).rgb) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.86, 1., l), 1.); }', { t, d: { value: new THREE.Vector2() } });
  const suave = new Pase(DIFUMINADO, { t: { value: null }, d: { value: new THREE.Vector2() } });
  const suma = new Pase('uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(texture2D(t, v).rgb * k, 0.); }', { t: { value: b.texture }, k: { value: 0 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  alto.listo(r, a); suma.listo(r, null);
  return {
    dibujar(k: number) {
      if (k < 0.01) return;
      const nw = r.domElement.width, nh = r.domElement.height;
      if (nw !== w || nh !== h) { w = nw; h = nh; cuadro.dispose(); t.value = cuadro = new THREE.FramebufferTexture(w, h); cuadro.minFilter = cuadro.magFilter = THREE.LinearFilter; a.setSize(w >> 2, h >> 2); b.setSize(w >> 2, h >> 2); }
      r.copyFramebufferToTexture(cuadro);
      alto.mat.uniforms.d.value.set(1 / w, 1 / h); alto.a(r, a);
      const q = suave.mat.uniforms, W = w >> 2, H = h >> 2;
      for (const s of [1, 2.4, 5]) { q.t.value = a.texture; q.d.value.set(s / W, 0); suave.a(r, b); q.t.value = b.texture; q.d.value.set(0, s / H); suave.a(r, a); }
      suma.mat.uniforms.t.value = a.texture; suma.mat.uniforms.k.value = k;
      const auto = r.autoClear; r.autoClear = false; suma.a(r, null); r.autoClear = auto;
    },
    dispose() { cuadro.dispose(); a.dispose(); b.dispose(); alto.dispose(); suave.dispose(); suma.dispose(); },
  };
}

/** Sombra de apoyo real: la silueta del producto vista desde abajo, más oscura donde toca el piso. */
export function crearSombras(r: THREE.WebGLRenderer) {
  const N = 192, a = lienzo(N, N, THREE.UnsignedByteType, { depthBuffer: true }), b = lienzo(N, N, THREE.UnsignedByteType), c = lienzo(N, N, THREE.UnsignedByteType);
  const mat = new THREE.ShaderMaterial({
    uniforms: { centro: { value: new THREE.Vector4() }, alto: { value: 1 } }, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'uniform vec4 centro; uniform float alto; varying float y; void main(){ vec4 p = modelMatrix * vec4(position, 1.); y = max(0., p.y); gl_Position = vec4((p.xz - centro.xy) / centro.zw, y / alto * 1.9 - .95, 1.); }',
    fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(1., 1., 1., 1.) * (exp(-y * 5.5) * .8 + exp(-y * 1.3) * .34); }',
  });
  const suave = new Pase(DIFUMINADO, { t: { value: null }, d: { value: new THREE.Vector2() } });
  const junta = new Pase('uniform sampler2D t, s; void main(){ vec2 m = smoothstep(0., .09, min(v, 1. - v)); float k = texture2D(t, v).r * .62 + texture2D(s, v).r * .74; gl_FragColor = vec4(vec3(min(1., k) * m.x * m.y), 1.); }', { t: { value: b.texture }, s: { value: c.texture } });
  const cam = new THREE.OrthographicCamera(-90, 90, 90, -90, -90, 90), esc = new THREE.Scene(); esc.overrideMaterial = mat; junta.listo(r, c);
  const paso = (de: THREE.WebGLRenderTarget, x: number, y: number, al: THREE.WebGLRenderTarget) => { suave.mat.uniforms.t.value = de.texture; suave.mat.uniforms.d.value.set(x, y); suave.a(r, al); };
  return {
    de(m: THREE.Object3D) {
      const caja = new THREE.Box3().setFromObject(m), hx = (caja.max.x - caja.min.x) / 2 + 0.55, hz = (caja.max.z - caja.min.z) / 2 + 0.55, cx = (caja.max.x + caja.min.x) / 2, cz = (caja.max.z + caja.min.z) / 2;
      mat.uniforms.centro.value.set(cx, cz, hx, hz); mat.uniforms.alto.value = Math.max(0.2, caja.max.y);
      const antes = m.parent; esc.add(m); m.updateMatrixWorld(true);
      r.setRenderTarget(a); r.render(esc, cam); esc.remove(m); antes?.add(m);
      const px = 0.012 / hx, pz = 0.012 / hz; // el difuminado mide lo mismo en todos los productos
      paso(a, px, 0, c); paso(c, 0, pz, b); paso(b, px * 4.5, 0, a); paso(a, 0, pz * 4.5, c); paso(c, px * 9, 0, a); paso(a, 0, pz * 9, c);
      const fin = lienzo(N, N, THREE.UnsignedByteType); junta.a(r, fin); r.setRenderTarget(null);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([cx - hx, 0, cz - hz, cx + hx, 0, cz - hz, cx - hx, 0, cz + hz, cx + hx, 0, cz + hz], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
      return { g, map: fin.texture, dispose: () => { g.dispose(); fin.dispose(); } };
    },
    dispose() { for (const x of [a, b, c]) x.dispose(); mat.dispose(); suave.dispose(); junta.dispose(); },
  };
}
