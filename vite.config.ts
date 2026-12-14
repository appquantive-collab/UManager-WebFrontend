import { writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { renderSeoHead } from './src/lib/site-seo.ts'
import { renderSeoSitemap } from './src/lib/seo-assets.ts'

function developmentSitemap(): Plugin {
  return {
    name: 'development-sitemap',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== '/sitemap.xml') return next()
        response.setHeader('Content-Type', 'application/xml; charset=utf-8')
        response.end(renderSeoSitemap())
      })
    },
  }
}

// Stamps the hashed build outputs into the service worker's precache list so the
// app shell (HTML + JS + CSS) is fully available offline, not just index.html.
function precacheAssets(): Plugin {
  return {
    name: 'precache-assets',
    apply: 'build',
    writeBundle(options, bundle) {
      const outDir = options.dir ?? resolve('dist')
      const swPath = resolve(outDir, 'sw.js')

      const assets = Object.keys(bundle)
        .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
        .map((f) => `/${f}`)

      const shell = ['/', '/manifest.webmanifest', '/app-icon-192.png?v=namaste-badge-20261127', '/app-icon-512.png?v=namaste-badge-20261127', ...assets]

      const source = readFileSync(swPath, 'utf8')
      const stamped = source.replace(
        /const SHELL = \[[\s\S]*?\];/,
        `const SHELL = ${JSON.stringify(shell)};`
      )
      writeFileSync(swPath, stamped)

      // SPA fallback for `serve`, so refreshing a deep route doesn't 404.
      // Production hosts need their own equivalent rewrite rule.
      writeFileSync(
        resolve(outDir, 'serve.json'),
        JSON.stringify({ rewrites: [{ source: '**', destination: '/index.html' }] }, null, 2)
      )
    },
  }
}

// The dev server's API: the local backend, or the live one with DEV_API_TARGET=https://api.voicemunshi.com
// (real accounts and data, so anything done there is real).
const devApi = process.env.DEV_API_TARGET || 'http://127.0.0.1:4000';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), developmentSitemap(), { name: 'site-seo', transformIndexHtml: html => html.replace('<!-- vm:seo-head -->', renderSeoHead()) }, precacheAssets()],
  server: {
    host: '0.0.0.0',
    // Same-origin local API and live chat avoid browser CORS failures, even
    // when .env contains the public API URL used by production builds.
    proxy: {
      '/api': { target: devApi, changeOrigin: true },
      '/health': { target: devApi, changeOrigin: true },
      '/socket.io': { target: devApi, changeOrigin: true, ws: true },
      '/website-api': {
        target: devApi,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/website-api/, '/api'),
      },
    },
    // Lets the Cloudflare quick-tunnel (or any *.trycloudflare.com dev URL)
    // reach the dev server; Vite otherwise rejects unrecognized Host headers.
    allowedHosts: ['.trycloudflare.com'],
  },
})
