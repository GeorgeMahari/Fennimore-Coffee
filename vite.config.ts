import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { colors, shops } from './src/content.ts'

const vars = (theme: 'light' | 'dark') =>
  [...Object.entries(colors[theme]), ...shops.map((s) => [s.id, s.color[theme]])].map(([name, value]) => `--c-${name}:${value}`).join(';')

// BASE_PATH is set by the deploy workflow to "/<repository>/".
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      // Colours come from content.ts and reach the CSS as variables.
      name: 'brand-colors',
      transformIndexHtml: (html) =>
        html.replace('<!--brand-->', `<style>:root{${vars('light')}}[data-theme=dark]{${vars('dark')}}</style>`)
          .replaceAll('%LIGHT%', colors.light.ground).replaceAll('%DARK%', colors.dark.ground),
    },
  ],
  worker: { format: 'es' },
  build: { target: 'es2022', assetsInlineLimit: 2048 },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
})
