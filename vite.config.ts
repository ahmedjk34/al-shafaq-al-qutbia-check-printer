import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/Scanned Document*.pdf',
        '**/WhatsApp Image*.jpeg',
      ],
    },
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: { include: ['src/**/*.{ts,tsx}'] },
  },
})
