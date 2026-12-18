import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type ProxyOptions } from 'vite'

// In development the API runs in `wrangler dev` on port 3001. The Worker only accepts
// same-origin writes and reads its host from the Host header, so keep the browser's Host.
const apiProxy: ProxyOptions = {
  target: 'http://127.0.0.1:3001',
  changeOrigin: false,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: { proxy: { '/api': apiProxy } },
  preview: { proxy: { '/api': apiProxy } },
})
