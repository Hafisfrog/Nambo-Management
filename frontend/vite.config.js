// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// vite config สำหรับ React frontend (ไม่ผูกกับ Laravel)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,         // port dev server
    open: true,         // auto เปิด browser
  },
})
