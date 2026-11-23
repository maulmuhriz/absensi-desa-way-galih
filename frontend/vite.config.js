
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
      'absen-desa-waygalih.up.railway.app',
      'valiant-purpose-production-08631bcc.up.railway.app',
      '.up.railway.app',
    ],
  },

  preview: {
    allowedHosts: [
      'absen-desa-waygalih.up.railway.app',
      'valiant-purpose-production-08631bcc.up.railway.app',
      '.up.railway.app',
    ],
  },
})

