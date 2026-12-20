import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({command}) => {
  return {
    base: command === 'build' ? process.env.VITE_BASE_PATH || './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds, and prepares GitHub Pages SPA fallback files.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.resolve(distDir, '.nojekyll'), '');
            const spaFallbackHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>KLYRO AI</title>
    <script>
      (function () {
        var l = window.location;
        var segs = l.pathname.split('/').filter(Boolean);
        var known = ['home','features','models','pricing','developers','api-docs','download','about','contact','privacy','terms','auth','app','admin'];
        var isProject = l.hostname.endsWith('.github.io') && segs.length > 0 && known.indexOf(segs[0]) === -1;
        var base = isProject ? '/' + segs[0] + '/' : '/';
        var route = isProject ? '/' + segs.slice(1).join('/') : l.pathname;
        if (!route || route === '/') {
          l.replace(l.origin + base);
          return;
        }
        l.replace(l.origin + base + '#' + route + l.search);
      })();
    </script>
  </head>
  <body style="background:#080810;color:#fff;margin:0"></body>
</html>
`;
            fs.writeFileSync(path.resolve(distDir, '404.html'), spaFallbackHtml);
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
