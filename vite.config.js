import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/doodle-jump/',
  server: {
    port: 3456
  }
})
