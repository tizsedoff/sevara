# SEVARA Global Group

Catálogo de productos con panel de administración.
React + TypeScript + Vite + Three.js (globo 3D) en el frontend. La API es de Express y corre en Vercel (carpeta `api/`) o en un servidor propio.

## Publicar en Vercel con Supabase

1. En [supabase.com](https://supabase.com) creá un proyecto (plan gratis).
2. Abrí **SQL Editor**, pegá el contenido de `supabase/schema.sql` y tocá **Run**. Crea las tablas, la carpeta de fotos y las categorías iniciales.
3. En Supabase → **Project Settings → API** copiá la **Project URL** y la clave **service_role** (o "secret").
4. En Vercel → tu proyecto → **Settings → Environment Variables** agregá:
   - `SUPABASE_URL` = la Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = la clave secreta
   - (opcional) `ADMIN_PASSWORD`; si no, la clave inicial es `sevara`
5. **Redeploy** y entrá a `/admin`. Cambiá la contraseña en **Ajustes** y cargá tu WhatsApp.

La clave secreta solo vive en el servidor (Vercel). Las tablas tienen RLS activado y sin políticas, así que nadie puede leerlas desde el navegador con la clave pública.

Sin Supabase, la web se ve con productos de ejemplo pero el panel no puede guardar cambios (te lo avisa).

## Desarrollo local

```bash
npm install
cp .env.example .env     # opcional
npm run dev              # web en http://localhost:5173 · API en :3001
```

En local los datos se guardan en `server/data/` y las fotos en `server/uploads/` (no se versionan).

## Panel de administración (`/admin`)

- **Productos:** crear, editar, duplicar, eliminar, ocultar, marcar agotado, hasta 6 fotos (se reducen solas antes de subir).
- **Categorías:** agregar, renombrar, ordenar y eliminar (si tiene productos, se mueven a otra).
- **Ajustes:** nombre, WhatsApp, email, Instagram, **título y texto de la portada**, aviso superior y contraseña.

La contraseña inicial es `sevara`. Cambiala antes de difundir la web.

## Estructura

- `src/` — frontend (páginas, componentes, estilos)
- `api/index.js` — función de Vercel que expone la API
- `server/app.js` — rutas de la API · `server/store.js` — guardado (Supabase o archivos locales) · `server/index.js` — servidor local
- `vercel.json` — rutas (la web de una sola página y `/api`)
- `supabase/schema.sql` — tablas y carpeta de fotos

## Importante

- En Vercel NO se guardan archivos: productos, categorías y ajustes van a Supabase (tablas) y las fotos al Storage de Supabase.
- Las sesiones del admin duran 12 horas.
