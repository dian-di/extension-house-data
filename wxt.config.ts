import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  outDir: "dist",
  manifest: {
    permissions: [],
    name: '贝壳知价',
    version: '2.1.5',
    description: '获取贝壳二手房各方面价格(税费、中介费等)，快速评估购房成本',
    host_permissions: ["https://*.ke.com/ershoufang/*"],
    web_accessible_resources: [
      {
        resources: ['content-scripts/content.css', 'border.css'],
        matches: ['<all_urls>'],
      },
    ],
  },
  // 使用 hooks 移除 content.css 的自动注入
  hooks: {
    'build:before': () => {
      // 确保 content.css 被编译，但不会自动注入
    },
    // @ts-expect-error 'manifest:transform' is not typed in WxtHooks, but needed for workaround
    'manifest:transform': (entries: any[]) => {
      // 移除 content scripts 中的 content.css 自动注入
      // content.css 会在 Shadow DOM 中手动加载
      for (const entry of entries) {
        if (entry.type === 'content-script' && Array.isArray(entry.css)) {
          // 过滤掉 content.css，保留其他 CSS（如果有的话）
          entry.css = entry.css.filter((css: string | { path?: string }) => {
            const cssPath = typeof css === 'string' ? css : css.path || ''
            return !cssPath.includes('content.css')
          })
        }
      }
      return entries
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
    esbuild: {
      jsx: 'transform',
      jsxFactory: 'h',
      jsxFragment: 'Fragment',
    },
  }),
})
