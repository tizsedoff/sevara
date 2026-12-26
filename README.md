# SEVARA

La tienda es una sola línea dorada con la forma de la S del logo: todos los productos están parados encima, en orden. Tiene catálogo por estantes, pedidos por WhatsApp y panel con métricas.
React + TypeScript + Vite + Three.js en el frontend. API de Express sobre Vercel. Base de datos y fotos en Supabase.

## Publicar

1. **Supabase:** abrí *SQL Editor*, pegá `supabase/schema.sql` y tocá *Run*. Sirve tanto para una base nueva como para la que ya tenías: agrega lo que falta y no borra nada.
2. **Vercel:** en *Settings → Environment Variables* tienen que estar
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (la clave secreta, nunca la pública)
   - `ADMIN_PASSWORD` (obligatoria: sin ella no se puede entrar al panel; en tu computadora la clave es `sevara`)
3. Volvé a desplegar, entrá a `/admin`, cambiá la contraseña y cargá tu WhatsApp en *Ajustes*.

Si la tienda está vacía, el panel ofrece cargar los 18 productos de ejemplo para arrancar.

## En tu computadora

```bash
npm install
npm run dev        # web en http://localhost:5173 y API en :3001
npm run build      # versión final en dist/
npm run build:demo # vista previa sin servidor, en dist-demo/
```

Sin Supabase configurado los datos se guardan en `server/data/` y las fotos en `server/uploads/`.

## Cómo está armado

| Carpeta | Qué tiene |
| --- | --- |
| `src/pages`, `src/components` | La tienda |
| `src/admin` | El panel |
| `src/three` | `line` (la S, la cámara y los productos), `cinta` (la barra de oro), `reflejo` (espejo del piso, sombras y resplandor), `fundir` (junta cada producto en una sola pieza) y `studio` (luces, carga de modelos y control de calidad) |
| `src/data` | `http` habla con la API; `demo` usa las mismas reglas en el navegador |
| `src/store` | Rutas, pedido y datos de la tienda |
| `shared` | Reglas de negocio y cálculo de métricas, sin HTTP ni base de datos |
| `server`, `api` | API de Express y función de Vercel |
| `public/modelos`, `public/fotos` | Modelos 3D (.glb) y fotos de los productos de ejemplo |

## Cosas para saber

- El precio de cada pedido se toma siempre de la base, nunca del navegador.
- El stock se descuenta al confirmar un pedido y vuelve si se cancela.
- Avisos de pedidos: se activan con un botón en el panel, en cada equipo donde los quieras (Ajustes, Avisos de pedidos). Llegan aunque la web esté cerrada. En iPhone hay que agregar antes el panel a la pantalla de inicio (iOS 16.4 o más nuevo). Las claves se generan solas y quedan en la tabla `settings`; no hay nada que cargar en Vercel. Lo manda `server/avisos.js` y lo muestra `public/sw.js`.
- "Ver en detalle" abre el catálogo de la categoría con ese producto arriba (`src/components/Ficha.tsx`). Cada producto tiene su propio enlace, `/producto/…`, para compartir.
- Las métricas arrancan en cero. El navegador con el que entrás al panel no suma visitas.
- Las visitas son contadores por hora. No se guardan datos personales ni se usan cookies.
- Las fotos con fondo transparente (PNG o WebP) se recortan solas y quedan paradas sobre la línea. Conviene usar siempre ese tipo de foto.
- Si la foto tiene un fondo liso, el panel lo quita solo al subirla (se puede apagar, y cada foto tiene *Quitar fondo* y *Volver a la original*). Está en `src/lib/image.ts`.
- Un producto sin modelo `.glb` también entra en la línea: se ve su foto parada, como una figura, con sombra y reflejo.
- La calidad del 3D se acomoda sola a cada equipo: baja si no llega a 38 cuadros por segundo y vuelve a subir si le sobra. En *Ajustes, El 3D en este equipo* se ve a cuánto anda y se puede fijar.
- Los modelos `.glb` no pueden llevar texturas: solo colores y materiales lisos. Todos comparten un mismo material para que la web sea liviana.
- El panel tiene modo oscuro y claro, los pedidos se ven en lista o en tablero (se arrastran de una etapa a otra), y Ctrl+K busca pedidos, productos y secciones.
- La intro se ve una vez por visita y solo al entrar por la portada. Se saltea con un toque, y no aparece si la persona pidió menos movimiento en su equipo. Está en `index.html`, `src/lib/intro.ts` y `src/styles/base.css`.
- Al compartir el enlace de un producto por WhatsApp o redes se ve su foto, su nombre y su precio (lo arma `server/app.js`). La imagen de la portada es `public/og.jpg`.
- Si pasás a un dominio propio, cambiá la dirección en `index.html` y en `public/robots.txt`, y cargá `SITE_URL` en Vercel.
- El resumen del panel avisa qué falta para vender: el WhatsApp y los productos ocultos sin precio, stock o foto.
- En la línea entran hasta 24 productos. Si hay más, se muestran los destacados; el catálogo los tiene a todos.
