import { defineConfig } from 'vite'
import vueJsx from 'vue-jsx/vite'
import { fileURLToPath } from 'node:url'
const local = (file: string) => fileURLToPath(new URL(file, import.meta.url))

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [vueJsx({ vapor: false, optimize: true, mergeProps: true, hmr: command === 'serve' })],
  resolve: {
    alias: [
      { find: /^@\/ui$/, replacement: local('bridge.ts') },
      { find: '@', replacement: local('../../src') },
    ],
    dedupe: ['vue'],
  },
  css: { modules: { localsConvention: 'camelCase', namedExports: true } },
  server: { host: '127.0.0.1', port: 5180 },
  build: { chunkSizeWarningLimit: 1600 },
}))
