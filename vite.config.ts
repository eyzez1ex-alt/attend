import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/')
          if (normalizedId.includes('/node_modules/firebase/') || normalizedId.includes('/node_modules/@firebase/')) return 'firebase-vendor'
          if (normalizedId.includes('/node_modules/leaflet/')) return 'maps-vendor'
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalizedId)) return 'react-vendor'
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(normalizedId)) return 'motion-vendor'
        },
      },
    },
  },
})
