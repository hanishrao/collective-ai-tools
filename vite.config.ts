import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Custom SW (src/sw.js): SSR navigations stay network-first,
      // offline cat fallback, public API cache, private routes untouched.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      injectRegister: false,
      injectManifest: {
        globPatterns: ['**/*.{js,css,ico,png,svg,webp,html,webmanifest}'],
        globIgnores: ['**/README.md', '**/sitemap-pages.xml', '**/favicon.ico', '**/favicon-16x16.png', '**/favicon-32x32.png', '**/icons/icon-192x192.png', '**/icons/icon-512x512.png', '**/favicon.svg', '**/icons/cat-any.svg', '**/icons/cat-maskable.svg', '**/mascot/poster.webp', '**/mascot/sprite.webp', '**/mascot/intro.webp', '**/mascot/loop.webp'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      manifest: {
        id: '/',
        name: 'Collective AI Tools',
        short_name: 'Collective AI',
        description: 'The open index of AI tools and MCP servers. Pricing checked, no pay-to-rank.',
        lang: 'en',
        dir: 'ltr',
        start_url: '/?source=pwa',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#100e0a',
        background_color: '#100e0a',
        categories: ['productivity', 'developer', 'utilities'],
        icons: [
          { src: '/icons/cat-any-v2.svg', sizes: '192x192 512x512', type: 'image/svg+xml', purpose: 'any' },
          { src: '/icons/cat-maskable-v2.svg', sizes: '192x192 512x512', type: 'image/svg+xml', purpose: 'maskable' },
          { src: '/favicon-v2.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
        shortcuts: [
          { name: 'AI Tools', short_name: 'Tools', url: '/tools', icons: [{ src: '/icons/cat-any-v2.svg', sizes: '192x192', type: 'image/svg+xml' }] },
          { name: 'MCP Servers', short_name: 'MCP', url: '/mcp-catalog', icons: [{ src: '/icons/cat-any-v2.svg', sizes: '192x192', type: 'image/svg+xml' }] },
          { name: 'Leaderboard', short_name: 'Leaderboard', url: '/leaderboard', icons: [{ src: '/icons/cat-any-v2.svg', sizes: '192x192', type: 'image/svg+xml' }] },
          { name: 'Prompts', short_name: 'Prompts', url: '/prompts', icons: [{ src: '/icons/cat-any-v2.svg', sizes: '192x192', type: 'image/svg+xml' }] },
        ],
        screenshots: [
          { src: '/icons/cat-screenshot-narrow-v2.svg', sizes: '540x960', type: 'image/svg+xml', form_factor: 'narrow', label: 'Collective AI Tools cat' },
          { src: '/icons/cat-screenshot-wide-v2.svg', sizes: '960x540', type: 'image/svg+xml', form_factor: 'wide', label: 'Collective AI Tools cat' },
        ],
      },
    })
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})
