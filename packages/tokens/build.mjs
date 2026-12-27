import { mkdirSync, writeFileSync } from 'node:fs'
import { compile } from 'sass'

const out = 'packages/tokens/dist/'
mkdirSync(out, { recursive: true })
const css = (file) => compile('src/' + file + '.scss', { style: 'expanded' }).css
const mist = css('styles/mist')
const colors = [...mist.matchAll(/\.theme-mist\s*\{([^}]+)\}/g)].map((match) =>
  Object.fromEntries(
    [...match[1].matchAll(/--mist-([\w-]+):\s*(#[\da-f]{6})/gi)].map(([, key, value]) => [
      key,
      value.toUpperCase(),
    ]),
  ),
)
const [light, dark] = colors
if (Object.keys(light).length !== 19 || Object.keys(light).some((key) => !dark[key]))
  throw Error('MIST 色表不完整')

const tokens = {
  light,
  dark,
  android: {
    spaceDp: [4, 8, 12, 16, 20, 24, 32, 48],
    radiusDp: [8, 12, 18, 24],
    fontSp: { caption: 13, body: 17, heading: 22, display: 34 },
    minTouchDp: 48,
    motionMs: { feedback: 150, panel: 300, reduced: 0 },
  },
}
const json = JSON.stringify(tokens, null, 2)
writeFileSync(out + 'android.json', json)
writeFileSync(out + 'index.js', 'export const tokens = ' + json)
writeFileSync(out + 'index.d.ts', 'export declare const tokens: ' + json)
writeFileSync(
  out + 'theme.css',
  [css('styles/tokens'), css('ui/styles/base'), mist, css('styles/platforms')].join('\n'),
)
writeFileSync('packages/ui/dist/table.css', css('ui/styles/vxe-theme'))
const luminance = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .reduce((sum, byte, i) => {
      const c = parseInt(byte, 16) / 255
      return (
        sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      )
    }, 0)
for (const mode of ['light', 'dark']) {
  const pairs = [
    'primary/on-primary',
    'hover/on-primary',
    'pressed/on-primary',
    ...['canvas', 'card', 'well'].flatMap((bg) =>
      ['text', 'muted', 'link', 'success', 'warning', 'info', 'danger', 'focus', 'outline'].map(
        (fg) => fg + '/' + bg,
      ),
    ),
  ]
  for (const pair of pairs) {
    const [a, b] = pair.split('/').map((key) => luminance(tokens[mode][key]))
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    const min = /^(outline|focus)/.test(pair) ? 3 : 4.5
    if (ratio < min) throw Error(mode + ' ' + pair + ' ' + ratio)
    if (pair === 'primary/on-primary') console.log(mode, pair, ratio.toFixed(2))
  }
  console.log(mode, pairs.length, 'contrast checks passed')
}
