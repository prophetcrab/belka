import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // 只额外暴露共享星图，避免开发服务器读到后端数据库。
    fs: { allow: ['.', '../shared/map'] },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (err, _req, _res) => {
            console.error('[vite proxy error]', err.message)
          })
        },
      },
    },
    watch: {
      // Windows 下大图片文件容易 EBUSY，跳过 public 目录的文件监视
      ignored: ['**/public/**'],
    },
  },
})
