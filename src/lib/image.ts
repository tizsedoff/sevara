/** Achica una foto antes de subirla. Si tiene fondo transparente la guarda en WebP y la tarjeta la muestra recortada. */
export async function prepareImage(file: File, max = 1200): Promise<string> {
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
    const recorte = file.type !== 'image/jpeg' && esquinas.filter(([x, y]) => g.getImageData(x, y, 1, 1).data[3] < 20).length >= 3;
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
/** Las fotos con fondo transparente van sobre el color de la categoría; las demás ocupan todo el cuadro. */
export const isCutout = (src: string) => /\.(webp|png)(\?|$)|^data:image\/(webp|png)/.test(src);
/** Los archivos propios se piden relativos a la base del sitio. */
export const asset = (src: string) => (/^(https?:|data:|\/)/.test(src) ? src : import.meta.env.BASE_URL + src);
