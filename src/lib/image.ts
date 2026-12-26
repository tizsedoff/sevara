/** Achica una foto antes de subirla. Con fondo transparente, o liso y pedido con "fuerza", la guarda recortada. */
export async function prepareImage(file: File, max = 1200, fuerza = 0): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Subí una imagen JPG, PNG o WebP.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('No se pudo leer esa imagen.'); });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0, c.width, c.height);
    const esquinas = [[0, 0], [c.width - 1, 0], [0, c.height - 1], [c.width - 1, c.height - 1]];
    let recorte = file.type !== 'image/jpeg' && esquinas.filter(([x, y]) => g.getImageData(x, y, 1, 1).data[3] < 20).length >= 3;
    if (!recorte && fuerza) { const q = quitarFondo(g.getImageData(0, 0, c.width, c.height), fuerza); if (q) { g.putImageData(q, 0, 0); recorte = true; } }
    if (recorte) {
      // saca el aire de los costados para que el producto se apoye en la línea
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 160) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 > x0 && y1 > y0) { const t = document.createElement('canvas'); t.width = x1 - x0 + 2; t.height = y1 - y0 + 2; t.getContext('2d')!.drawImage(c, -x0, -y0); const w = t.toDataURL('image/webp', 0.88); return w.startsWith('data:image/webp') ? w : t.toDataURL('image/png'); }
      const w = c.toDataURL('image/webp', 0.88); return w.startsWith('data:image/webp') ? w : c.toDataURL('image/png');
    }
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}
/**
 * Saca un fondo liso (blanco, gris, de color): arranca desde los bordes y avanza mientras el color
 * se parezca al del fondo. En el contorno calcula cuánto hay de producto y cuánto de fondo, y
 * limpia el color, así no queda un halo. Devuelve null si el fondo no es parejo.
 */
export function quitarFondo(img: ImageData, fuerza = 1): ImageData | null {
  const { width: w, height: h, data: d } = img, n = w * h, borde: number[] = [];
  for (let x = 0; x < w; x += 2) borde.push(x, (h - 1) * w + x); for (let y = 0; y < h; y += 2) borde.push(y * w, y * w + w - 1);
  // color del fondo: la mediana del borde; ruido: cuánto se aparta el 80 % más parecido
  const med = (c: number) => { const v = borde.map((i) => d[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; }, F = [med(0), med(1), med(2)];
  const dist = (i: number) => Math.max(Math.abs(d[i * 4] - F[0]), Math.abs(d[i * 4 + 1] - F[1]), Math.abs(d[i * 4 + 2] - F[2]));
  const ds = borde.map(dist).sort((a, b) => a - b), ruido = ds[Math.floor(ds.length * 0.8)];
  if (ruido > 34) return null;
  const T = (Math.max(9, ruido * 1.7) + 3) * fuerza, marca = new Uint8Array(n), pila = new Int32Array(n); let p = 0;
  for (const i of borde) if (!marca[i] && dist(i) <= T) { marca[i] = 1; pila[p++] = i; }
  while (p) { // avanza por color parecido al fondo, sin cruzar un salto brusco
    const i = pila[--p], x = i % w;
    for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || marca[j] || dist(j) > T * 1.35) continue;
      if (Math.abs(d[i * 4] - d[j * 4]) + Math.abs(d[i * 4 + 1] - d[j * 4 + 1]) + Math.abs(d[i * 4 + 2] - d[j * 4 + 2]) > T * 1.1) continue;
      marca[j] = 1; pila[p++] = j;
    }
  }
  // huecos cerrados que son fondo (una manija, un aro) y puntos sueltos que quedaron afuera del producto
  const visto = new Uint8Array(n), casi = Math.max(5, ruido * 1.1 + 2) * fuerza;
  const grupo = (i0: number, va: (j: number) => boolean) => { let q = 0, k = 0; pila[q++] = i0; visto[i0] = 1; while (k < q) { const i = pila[k++], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !visto[j] && va(j)) { visto[j] = 1; pila[q++] = j; } } return q; };
  for (let i = 0; i < n; i++) if (!marca[i] && !visto[i] && dist(i) <= casi) { const q = grupo(i, (j) => !marca[j] && dist(j) <= T); let s = 0; for (let k = 0; k < q; k++) s += dist(pila[k]); if (q > n * 0.003 && s / q < casi * 0.8) for (let k = 0; k < q; k++) marca[pila[k]] = 1; }
  visto.fill(0);
  for (let i = 0; i < n; i++) if (!marca[i] && !visto[i]) { const q = grupo(i, (j) => !marca[j]); if (q < Math.max(30, n * 0.0007)) for (let k = 0; k < q; k++) marca[pila[k]] = 1; }
  let fuera = 0; for (let i = 0; i < n; i++) fuera += marca[i];
  if (fuera < n * 0.04 || fuera > n * 0.985) return null;
  const sal = new ImageData(new Uint8ClampedArray(d), w, h), o = sal.data;
  for (let i = 0; i < n; i++) {
    if (marca[i]) { o[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0; let toca = false, k = -1, lejos = 0;
    for (let b = -2; b <= 2 && !toca; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && marca[Y * w + X]) { toca = true; break; } }
    if (!toca) continue;
    // referencia: el píxel de producto más distinto del fondo, un poco más adentro
    for (let b = -4; b <= 4; b += 2) for (let a = -4; a <= 4; a += 2) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!marca[j]) { const e = dist(j); if (e > lejos) { lejos = e; k = j; } } }
    const al = k < 0 || lejos < 12 ? 1 : Math.min(1, Math.max(0, dist(i) / lejos)); if (al >= 0.97) continue;
    o[i * 4 + 3] = Math.round(al * 255);
    if (al > 0.04) for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.min(255, Math.max(0, (d[i * 4 + c] - F[c] * (1 - al)) / al));
  }
  return sal;
}
/** Vuelve a leer una foto ya cargada, le saca el fondo y la devuelve lista para subir. */
export async function sinFondo(src: string, fuerza = 1): Promise<string> {
  const r = await fetch(asset(src)).catch(() => null); if (!r?.ok) throw new Error('No se pudo leer esa foto.');
  const f = await r.blob(), x = await prepareImage(new File([f], 'foto', { type: f.type }), 1200, fuerza);
  if (!isCutout(x)) throw new Error('El fondo de esta foto no es parejo. Sacala sobre una superficie lisa de un solo color.');
  return x;
}
/** Las fotos con fondo transparente van sobre el color de la categoría; las demás ocupan todo el cuadro. */
export const isCutout = (src: string) => /\.(webp|png)(\?|$)|^data:image\/(webp|png)/.test(src);
/** Los archivos propios se piden relativos a la base del sitio. */
export const asset = (src: string) => (/^(https?:|data:|\/)/.test(src) ? src : import.meta.env.BASE_URL + src);
