import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  outDir: "dist",
  manifest: {
    permissions: [],
    name: '贝壳知价',
    version: '2.1.4',
    description: '获取贝壳二手房各方面价格(税费、中介费等)，快速评估购房成本',
    host_permissions: ["https://*.ke.com/ershoufang/*"],
    action: {
      default_title: 'Click to open panel',
    },
  },
  vite: () => ({
    esbuild: {
      jsxInject: 'import { h, Fragment } from "@/core/jsx-runtime"',
    },
  }),
})
