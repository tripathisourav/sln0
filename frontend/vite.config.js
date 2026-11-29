import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'


// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    hmr: {
      // Stablise HMR - prevents reloads triggered by unrelated socket errors .
      clientPort: 5173,
    },
    proxy: {
      // REST API - forwarded to backend/ingress
      "/api": {
        target: "http://127.0.0.1:80",
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on('error', (err) => console.log('proxy error', err))
          proxy.on('proxyReq', (_, req) => console.log('proxying:', req.method, req.url))
          proxy.on('proxyRes', (res, req) => console.log('got response:', res.statusCode, req.url))
        }
      },
      "/sandbox-agent": {
        target: "http://127.0.0.1:80",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/sandbox-agent\/[^/]+/, '') || '/',
        bypass: (req) => {
          const match = req.url.match(/^\/sandbox-agent\/([\da-f-]{36})(?:\/|$)/i)
          if (!match) return '/404'
          req.headers['x-sandbox-id'] = match[1]
        },
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            const sandboxId = req.headers['x-sandbox-id']
            if (typeof sandboxId === 'string') {
              proxyReq.setHeader('host', `${sandboxId}.agent.127.0.0.1.nip.io`)
              proxyReq.removeHeader('x-sandbox-id')
            }
          })
        }
      }
    }
  }
})
