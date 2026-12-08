import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { existsSync, renameSync } from 'node:fs'

function apkEntryPlugin(): Plugin {
  return {
    name: 'parsite-apk-entry',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/apk.html'
        }
        next()
      })
    },
    closeBundle() {
      const outDir = resolve(import.meta.dirname, 'dist-apk')
      const apkHtml = resolve(outDir, 'apk.html')
      const indexHtml = resolve(outDir, 'index.html')
      if (existsSync(apkHtml)) {
        renameSync(apkHtml, indexHtml)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    apkEntryPlugin(),
  ],
  server: {
    host: true,
    port: 5174,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4174,
    strictPort: true,
  },
  build: {
    outDir: 'dist-apk',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'apk.html'),
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react'
          }
          if (id.includes('node_modules/@supabase')) {
            return 'vendor-supabase'
          }
          if (id.includes('node_modules/@google/genai')) {
            return 'vendor-genai'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-lucide'
          }
        },
      },
    },
  },
})
