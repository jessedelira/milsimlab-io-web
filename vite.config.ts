import solidPlugin from '@solidjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [solidPlugin(), tailwindcss()],
  server: { port: 3000 },
  build: { target: 'esnext' },
})
