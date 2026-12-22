import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  // 相對路徑：放在網域根目錄或 GitHub Pages 的子路徑都能運作
  base: './',
  plugins: [vue()],
})
