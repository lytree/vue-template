import { mkdirSync, writeFileSync } from 'node:fs'
import { compile } from 'sass'
import { writeNativeAndroid } from './native-android.mjs'
import { writeNativeIos } from './native-ios.mjs'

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
const platformCss = css('styles/platforms')
const [appleLight, appleDark] = [...platformCss.matchAll(/\.theme-apple\s*\{([^}]+)\}/g)].map(match =>
  Object.fromEntries([...match[1].matchAll(/--mist-([\w-]+):\s*(#[\da-f]{6})/gi)].map(([,key,value])=>[key,value.toUpperCase()])))
if (!appleLight || !appleDark || Object.keys(appleLight).length !== 19 || Object.keys(appleLight).some(key=>!appleDark[key])) throw Error('Apple HIG 色表不完整')
if (Object.keys(light).length !== 19 || Object.keys(light).some((key) => !dark[key]))
  throw Error('MIST 色表不完整')

const tokens = {
  light,
  dark,
  apple: { light: appleLight, dark: appleDark },
  android: {
    spaceDp: [4, 8, 12, 16, 20, 24, 32, 48],
    radiusDp: [8, 10, 12, 14, 18, 24],
    fontSp: { caption: 12, footnote: 13, subhead: 15, body: 17, headline: 17, heading: 22, title: 28, display: 34 },
    lineHeightSp: { caption: 16, footnote: 18, subhead: 20, body: 22, headline: 22, heading: 28, title: 34, display: 41 },
    minTouchDp: 48, navBarDp: 52, tabBarDp: 60, gutterDp: 16,
    motionMs: { feedback: 120, content: 200, panel: 260, reduced: 0 },
  },
}
const json = JSON.stringify(tokens, null, 2)
writeFileSync(out + 'android.json', json)
writeNativeAndroid(out, tokens.apple, tokens.android)
writeNativeIos(out, tokens.apple, {light,dark}, tokens.android)
writeFileSync(out + 'index.js', 'export const tokens = ' + json)
writeFileSync(out + 'index.d.ts', 'export declare const tokens: ' + json)
writeFileSync(
  out + 'theme.css',
  [css('styles/tokens'), css('ui/styles/base'), mist, platformCss, css('styles/hig-motion')].join('\n'),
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
for (const [paletteName, palette] of [['MIST', tokens], ['Apple HIG', tokens.apple]]) {
for (const mode of ['light', 'dark']) {
  const pairs = [
    'primary/on-primary',
    'hover/on-primary',
    'pressed/on-primary',
    ...['canvas', 'card', 'well', ...(paletteName==='Apple HIG'?['tint']:[])].flatMap((bg) =>
      ['text', 'muted', 'link', 'success', 'warning', 'info', 'danger', 'focus', 'outline'].map(
        (fg) => fg + '/' + bg,
      ),
    ),
  ]
  for (const pair of pairs) {
    const [a, b] = pair.split('/').map((key) => luminance(palette[mode][key]))
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    const min = /^(outline|focus)/.test(pair) ? 3 : 4.5
    if (ratio < min) throw Error(mode + ' ' + pair + ' ' + ratio)
    if (pair === 'primary/on-primary') console.log(mode, pair, ratio.toFixed(2))
  }
  console.log(paletteName, mode, pairs.length, 'contrast checks passed')
}
}
