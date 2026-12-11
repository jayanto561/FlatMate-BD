import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import path from 'node:path'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ['react', 'react-dom', 'firebase'],
    alias: {
      '@shared': path.resolve(import.meta.dirname, '../shared/src'),
    },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 6173, strictPort: true },
})
