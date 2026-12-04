# SEVARA Global Group

Catálogo premium de productos de China con panel de administración.
Frontend en React + TypeScript + Vite, globo 3D con Three.js y servidor Express con almacenamiento en JSON.

## Puesta en marcha

```bash
npm install
cp .env.example .env     # editá ADMIN_PASSWORD y VITE_WHATSAPP
npm run dev              # web en http://localhost:5173 · API en :3001
```

## Producción

```bash
npm run build
ADMIN_PASSWORD=tu-clave PORT=3001 npm start   # sirve dist/ y la API
```

## Estructura

- `src/pages` — Home, Catálogo, Producto y Admin (`/admin`)
- `src/components` — Globo 3D, Header, tarjetas, animaciones de scroll
- `src/styles.css` — estilos (negro y dorado, según el logo)
- `server/index.js` — API REST, login por contraseña y subida de imágenes
- `server/data/products.json` — productos (se edita desde el panel)
- `server/uploads/` — imágenes subidas (no se versiona)

## Panel de administración

Entrá a `/admin` con la contraseña de `ADMIN_PASSWORD`. Podés crear, editar, ocultar, destacar y eliminar productos, y subir imágenes.

## Importante

- Cambiá `ADMIN_PASSWORD`; el valor por defecto no es seguro.
- En hosting con disco efímero (Vercel, Render gratis) `products.json` y `uploads/` se pierden en cada despliegue. Usá un servidor con disco persistente (VPS, Railway con volumen) o migrá a una base de datos.
- Las sesiones de admin viven en memoria: se cierran si el servidor se reinicia.
