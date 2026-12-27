import { createApp, h, type Component } from 'vue'
import { ToastProvider } from '@mist/ui'
import '@mist/tokens/theme.css'
import '@mist/ui/style.css'
import { selection } from './catalog'

async function start() {
  const [route, ...rest] = location.hash.slice(1).split('/')
  const id = rest.join('/')
  const preview = route === 'preview'
  const page = selection(id)
  const html = document.documentElement
  html.classList.toggle(
    'dark',
    (localStorage.getItem('mist-demo') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark',
  )
  if (preview) {
    html.classList.toggle('theme-mist', new URLSearchParams(location.search).get('palette') === 'mist')
    html.classList.add('platform-' + page.preset)
  }
  const pages = import.meta.glob<{ default: Component }>('../../templates/*/*.tsx')
  const Root = preview
    ? (await pages['../../templates/' + page.id + '.tsx']()).default
    : (await import('./site')).default
  const app = createApp({ render: () => <ToastProvider>{h(Root)}</ToastProvider> })
  if (!preview || page.id === 'saas/table') {
    const { default: table } = await import('./table')
    app.use(table)
  }
  app.mount('#app')
}
void start()
