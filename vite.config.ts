import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
 import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(),
  tailwindcss(),],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  css: {
    postcss: './postcss.config.js',  // Explicit: Ensures Tailwind PostCSS pipeline
  },
  server: {
    proxy: {
      // Proxy API calls to backend (bypasses CORS in dev)
      '/patients': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/appointments': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/token': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      // Add more endpoints (e.g., '/history') as needed
    },
  },
})
