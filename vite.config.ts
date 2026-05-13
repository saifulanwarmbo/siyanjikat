
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  base: './', // Penting untuk Electron agar path file statis menjadi relatif
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-aceh-barat.png'],
      manifest: {
        name: 'SiYANJIKAT Aceh Barat',
        short_name: 'SiYANJIKAT',
        description: 'Sistem Layanan Kenaikan Gaji Berkala dan Kepangkatan Aceh Barat',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: 'logo-aceh-barat.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'logo-aceh-barat.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  server: {
    port: 3000,
    host: true, // Mengaktifkan akses jaringan lokal (0.0.0.0)
    strictPort: true
  }
})
