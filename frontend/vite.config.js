
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  server: {
    allowedHosts: [
      'valiant-purpose-production-08631bcc.up.railway.app',
    ],
  },

  preview: {
    allowedHosts: [
      'valiant-purpose-production-08631bcc.up.railway.app',
    ],
  },
})

