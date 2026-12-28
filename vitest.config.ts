import { defineConfig } from 'vitest/config'
import { createRequire } from 'node:module'
import vueJsx from 'vue-jsx/vite'
import { fileURLToPath, URL } from 'node:url'

/**
 * vue-jsx 会向编译产物注入 `/vue-jsx/vdom`、`/vue-jsx/props` 等虚拟模块 id，
 * 由 vue-jsx 插件的 resolveId/load 负责就地内联。Vite 管道（dev/build）没问题，
 * 但 vitest 的 SSR 转换管道不会调用它的 rolldown 风格过滤钩子，
 * 导致测试内引用 tsx 组件时报 "file:///vue-jsx/vdom" 解析错误。
 * 这里用普通函数式钩子补一个等价 shim。
 */
const req = createRequire(import.meta.url)
const runtimeRaw = req(
  createRequire(req.resolve('vue-jsx/package.json')).resolve('@vue-jsx/runtime/raw'),
) as Record<string, string>

const HELPER_CODE: Record<string, string> = {
  [runtimeRaw.vdomHelperId]: runtimeRaw.vdomHelperCode,
  [runtimeRaw.propsHelperId]: runtimeRaw.propsHelperCode,
  [runtimeRaw.ssrHelperId]: runtimeRaw.ssrHelperCode,
  [runtimeRaw.vaporHelperId]: runtimeRaw.vaporHelperCode,
}

const HELPER_PREFIX = '\0vue-jsx-helper:'

const vueJsxHelperShim = {
  name: 'vue-jsx-helper-shim',
  enforce: 'pre' as const,
  resolveId(id: string) {
    if (HELPER_CODE[id] === undefined) return null
    return HELPER_PREFIX + id
  },
  load(id: string) {
    if (!id.startsWith(HELPER_PREFIX)) return null
    return HELPER_CODE[id.slice(HELPER_PREFIX.length)] ?? null
  },
}

export default defineConfig({
  // 测试文件用 happy-dom（DOM 环境）
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}', 'templates/cases/**/*.{test,spec}.{ts,tsx}', 'templates/patterns/**/*.{test,spec}.{ts,tsx}', 'apps/docs/**/*.{test,spec}.{ts,tsx}', 'templates/integrations/**/*.{test,spec}.{ts,tsx}', 'templates/native-components/**/*.{test,spec}.{ts,tsx}'],
    css: false, // 测试不引入 vanilla-extract CSS 编译
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    vueJsxHelperShim,
    // 项目用 vue-jsx（不是 plugin-vue）—— TSX 文件需要它
    vueJsx({ vapor: false }),
  ],
})