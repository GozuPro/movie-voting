/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/movie-voting/',
  plugins: [react()],
  // Firebase and React in their own files: they change rarely, so the phone keeps them in cache between updates
  build: { rolldownOptions: { output: { advancedChunks: { groups: [{ name: 'firebase', test: /node_modules[\\/](@firebase|firebase)/ }, { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ }] } } } },
  test: { globals: true, environment: 'jsdom', setupFiles: ['src/test-setup.ts'] },
})
