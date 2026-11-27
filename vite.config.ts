import { defineConfig } from 'vite'

export default defineConfig({
  // Relative base keeps the build portable: GitHub Pages /<repo>/ or any subfolder.
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,

  },
})
