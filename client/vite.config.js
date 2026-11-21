import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Le proxy redirige les requêtes /api vers le backend
    // Ainsi, le frontend appelle simplement "/api/test" au lieu de "http://localhost:5000/api/test"
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
