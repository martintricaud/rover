import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// https://vite.dev/config/
export default defineConfig({
  // Served from GitHub Pages at martintricaud.github.io/rover/.
  base: '/rover/',
  plugins: [svelte()],
})
