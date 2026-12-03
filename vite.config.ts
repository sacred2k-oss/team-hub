import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' makes the build work at any GitHub Pages path
// (e.g. https://you.github.io/your-repo/) without hardcoding the repo name.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        // Split big libraries into their own files so the browser can cache them.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          dnd: ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities'],
        },
      },
    },
  },
})
