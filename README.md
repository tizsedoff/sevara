# SEVARA Global Group

Catálogo de productos de China con panel de administración.
React + TypeScript + Vite + Three.js (globo 3D) en el frontend y un servidor Express que guarda todo en archivos JSON.

## Puesta en marcha

```bash
npm install
cp .env.example .env     # poné ADMIN_PASSWORD
npm run dev              # web en http://localhost:5173 · API en :3001
```

## Producción

```bash
npm run build
ADMIN_PASSWORD=tu-clave PORT=3001 npm start   # sirve dist/ y la API
```

## Panel de administración (`/admin`)

- **Productos:** crear, editar, duplicar, eliminar, ocultar de la tienda, marcar agotado, hasta 6 fotos por producto (se reducen solas antes de subir).
- **Categorías:** agregar, renombrar, ordenar y eliminar (si tiene productos, se mueven a otra categoría).
- **Ajustes:** nombre de la tienda, WhatsApp, email, Instagram, aviso superior y cambio de contraseña.

La primera vez se entra con `ADMIN_PASSWORD`. Después conviene cambiarla desde Ajustes.

**Cargá tu WhatsApp en Ajustes:** sin ese dato, los botones “Consultar” no aparecen.

## Estructura

- `src/pages` — Catálogo (`/`), ficha de producto y `admin/`
- `src/components` — Globo 3D, Header, Footer, tarjeta de producto, animaciones, logo
- `src/styles.css` — todos los estilos
- `server/index.js` — API, login, imágenes
- `server/data/` — `products.json`, `categories.json`, `settings.json` (y `auth.json` si cambiás la contraseña; no se versiona)
- `server/uploads/` — fotos subidas (no se versiona)

## Importante

- En hosting con disco efímero (Vercel, Render gratis) los datos y las fotos se pierden en cada despliegue. Usá un VPS o un servicio con volumen persistente.
- Hacé copias de `server/data/` y `server/uploads/` de vez en cuando.
- Las sesiones del admin duran 12 horas y se cierran si el servidor se reinicia.
