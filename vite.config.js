import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // base relatif supaya tetap jalan kalau di-host di subpath (mis. GitHub Pages)
  base: './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'Sunda Simulator',
        short_name: 'Sunda Sim',
        description: 'Life sim komedi Indonesia: mancing, judi, dan keluarga.',
        theme_color: '#1a1510',
        background_color: '#1a1510',
        lang: 'id',
        display: 'standalone',
        orientation: 'any',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // pisahkan three.js supaya bundle game tidak satu file besar
        manualChunks: { three: ['three'] },
      },
    },
  },
});
