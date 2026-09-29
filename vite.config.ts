import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { contentIndexPlugin } from './build/contentIndexPlugin.ts'

export default defineConfig({
  plugins: [
    react(),
    contentIndexPlugin(fileURLToPath(new URL('./src/content', import.meta.url))),
  ],
  base: process.env.VITE_BASE ?? '/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  // Vite 8 起打包器换成 Rolldown：manualChunks 对象形式已移除，
  // 改用 rolldownOptions.output.codeSplitting
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 20,
            },
            {
              name: 'anim',
              test: /[\\/]node_modules[\\/](motion|framer-motion|gsap|@gsap)[\\/]/,
              priority: 15,
            },
            {
              // 全站背景在 load + idle 后加载，OGL 不进入首屏依赖。
              name: 'background',
              test: /[\\/]node_modules[\\/]ogl[\\/]/,
              priority: 16,
            },
            {
              name: 'markdown',
              test: /[\\/]node_modules[\\/](react-markdown|remark-gfm|rehype-highlight|rehype-slug|highlight\.js)[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
