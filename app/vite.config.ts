import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// GitHub Pages 주소가 https://<user>.github.io/git/ 이므로 base는 /git/
export default defineConfig({
  base: process.env.BASE_PATH ?? '/git/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: '.',
      filename: 'sw.ts',
      injectManifest: {
        globPatterns: ['**/*.{js,mjs,wasm,css,html,ico,png,svg,mp4}', 'guide-poses/**/*.webp', 'equipment-illustrations/**/*.webp', 'motion/**/*.glb', 'licenses/**/*.{txt,md}'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        globIgnores: ['**/*.jsep*.wasm'],
      },
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        name: '오운',
        short_name: '오운',
        description: '오늘의 운동을 안내하고 기록하는 운동 파트너',
        lang: 'ko',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#171a1e',
        theme_color: '#171a1e',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@core': fileURLToPath(new URL('../core/src/index.ts', import.meta.url)) } },
  server: { fs: { allow: ['..'] } },
});
