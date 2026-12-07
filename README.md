# SEVARA Global Group

Catálogo de productos con panel de administración.
React + TypeScript + Vite + Three.js (globo 3D) en el frontend. La API es de Express y corre en Vercel (carpeta `api/`) o en un servidor propio.

## Publicar en Vercel (con el admin funcionando)

1. Subí este proyecto al repo y conectalo a Vercel (Framework: Vite).
2. En Vercel, entrá al proyecto → **Storage** → **Create Database** → **Upstash Redis** (plan gratis) → conectalo a este proyecto. Vercel agrega solo las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
3. (Opcional) En **Settings → Environment Variables** agregá `ADMIN_PASSWORD`. Si no, la clave inicial es `sevara`.
4. **Redeploy** el proyecto.
5. Entrá a `/admin`, cambiá la contraseña en **Ajustes** y cargá tu WhatsApp.

Sin la base Upstash, la web se ve con los productos de ejemplo pero el panel no puede guardar cambios (te lo avisa).

## Desarrollo local

```bash
npm install
cp .env.example .env     # opcional
npm run dev              # web en http://localhost:5173 · API en :3001
```

En local los datos se guardan en `server/data/` y las fotos en `server/uploads/` (no se versionan).

## Panel de administración (`/admin`)

- **Productos:** crear, editar, duplicar, eliminar, ocultar, marcar agotado, hasta 6 fotos (se reducen solas; máximo ~600 KB cada una).
- **Categorías:** agregar, renombrar, ordenar y eliminar (si tiene productos, se mueven a otra).
- **Ajustes:** nombre, WhatsApp, email, Instagram, **título y texto de la portada**, aviso superior y contraseña.

La contraseña inicial es `sevara`. Cambiala antes de difundir la web.

## Estructura

- `src/` — frontend (páginas, componentes, estilos)
- `api/index.js` — función de Vercel que expone la API
- `server/app.js` — rutas de la API · `server/store.js` — guardado (Upstash Redis o archivos) · `server/index.js` — servidor local
- `vercel.json` — rutas (la web de una sola página y `/api`)

## Importante

- En Vercel NO se guardan archivos: todo (productos, categorías, ajustes y fotos) va a Upstash Redis.
- Las sesiones del admin duran 12 horas.
