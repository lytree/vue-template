import { defineComponent } from 'vue'
import { RouterView } from 'vue-router'
import { ToastProvider } from '@/ui'

export default defineComponent({
  name: 'App',
  setup() {
    return () => (
      <ToastProvider position="bottom-right">
        <RouterView />
      </ToastProvider>
    )
  },
})
