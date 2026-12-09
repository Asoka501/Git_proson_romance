import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' keeps asset paths relative so the build works
// under a GitHub Pages project subpath (/<repo>/).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('@dimforge/rapier3d-compat') || id.includes('@react-three/rapier')) {
            return 'vendor-rapier'
          }
          if (id.includes('@react-three/drei') || id.includes('@react-three/fiber') || id.includes('three-stdlib')) {
            return 'vendor-r3f'
          }
          if (id.includes('/three/')) {
            return 'vendor-three'
          }
          if (id.includes('lucide-react')) {
            return 'vendor-icons'
          }
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
            return 'vendor-react'
          }
          return undefined
        },
      },
    },
  },
})
