import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/guide/
export default defineConfig({
  plugins: [react()],
  // Relative URLs work both on the project Pages URL and on howareyou.pl.
  base: './',
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'report': ['./src/features/report/index'],
        },
      },
    },
    sourcemap: false,
    reportCompressedSize: true,
  },
  server: {
    headers: {
      // Dev-only relaxed CSP — production headers set at hosting layer
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    },
  },
})
