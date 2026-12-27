import { defineConfig } from 'vite'
import vueJsx from 'vue-jsx/vite'

export default defineConfig({
  plugins: [vueJsx({ vapor: false, optimize: true, mergeProps: true, hmr: false })],
  css: { modules: { localsConvention: 'camelCase', namedExports: true } },
  build: {
    outDir: 'packages/ui/dist',
    lib: {
      entry: { index: 'src/ui/public.ts', table: 'src/ui/components/Table.tsx' },
      formats: ['es'],
      fileName: (_, name) => name + '.js',
      cssFileName: 'style',
    },
    rolldownOptions: {
      external: ['vue', '@floating-ui/vue', '@floating-ui/dom', '@lucide/vue', 'vxe-table'],
    },
  },
})
