import fs from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** La vista previa corre en un marco aislado: las tipografías van dentro del CSS y los archivos sin CORS. */
const aislado = (): Plugin => ({
  name: 'vista-previa',
  enforce: 'post',
  transformIndexHtml: (html) => html.replace(/ crossorigin/g, '').replace(/\s*<!-- web -->[\s\S]*<!-- \/web -->/, ''),
  generateBundle(_, files) {
    for (const f of Object.values(files)) {
      if (f.type !== 'asset' || !f.fileName.endsWith('.css')) continue;
      f.source = String(f.source).replace(/url\(["']?[^)"']*?(fuentes\/[\w-]+\.woff2)["']?\)/g, (_m, p) =>
        `url(data:font/woff2;base64,${fs.readFileSync('public/' + p).toString('base64')})`);
    }
  },
  // y los modelos como texto, que es lo que ese marco deja leer a cualquier visitante
  closeBundle() {
    for (const f of ['og.jpg', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'insignia.png', 'manifest.webmanifest', 'panel.webmanifest', 'robots.txt', 'sw.js']) fs.rmSync('dist-demo/' + f, { force: true });
    const dir = 'dist-demo/modelos/';
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.glb'))) {
      fs.writeFileSync(dir + f.replace('.glb', '.json'), JSON.stringify({ glb: fs.readFileSync(dir + f).toString('base64') }));
      fs.rmSync(dir + f);
    }
  },
});

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'demo' ? [aislado()] : [])],
  // la vista previa se sirve desde una carpeta cualquiera; la web real, desde la raíz
  base: mode === 'demo' ? './' : '/',
  build: {
    outDir: mode === 'demo' ? 'dist-demo' : 'dist',
    target: 'es2022',
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'] },
        ...(mode === 'demo' && { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' }),
      },
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001', '/uploads': 'http://localhost:3001' },
  },
}));
