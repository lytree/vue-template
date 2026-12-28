import { mkdirSync, writeFileSync, copyFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

/** Generate SwiftUI source from existing, contrast-validated Web palette, not a second color source. */
export function writeNativeIos(out, apple, mist, androidSpec) {
  const root = join(out, 'ios')
  mkdirSync(root, { recursive: true })
  const role = k => k.replace(/-([a-z])/g, (_, x) => x.toUpperCase())
  const schema = Object.keys(apple.light)
  const color = hex => 'Color(red: '+[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255).toFixed(8)).join(', green: ').replace(/, green: ([\d.]+)$/, ', blue: $1')+')'
  const palette = (name,colors) => '    static let '+name+' = MistApplePalette(\n'+schema.map(k=>'        '+role(k)+': '+color(colors[k])).join(',\n')+'\n    )\n'
  const swift='// Generated from the shared Apple HIG / MIST palettes. iOS 17+ SwiftUI design handoff.\nimport SwiftUI\n\nstruct MistApplePalette {\n'+schema.map(k=>'    let '+role(k)+': Color').join('\n')+'\n}\n\nenum MistAppleTokens {\n'+palette('light',apple.light)+palette('dark',apple.dark)+palette('mistLight',mist.light)+palette('mistDark',mist.dark)+
    '    static let minTouch: CGFloat = 44\n'+
    '    static let gutter: CGFloat = 16\n    static let radius: CGFloat = 14\n'+
    Object.entries(androidSpec.motionMs).map(([k,v])=>'    static let motion'+k[0].toUpperCase()+k.slice(1)+': Double = '+(v/1000).toFixed(2)).join('\n')+
    '\n    static func palette(for scheme: ColorScheme, mist: Bool = false) -> MistApplePalette {\n        scheme == .dark ? (mist ? mistDark : dark) : (mist ? mistLight : light)\n    }\n}\n'
  writeFileSync(join(root,'MistAppleTokens.swift'),swift)
  // Source-only handoff; explicitly exclude local QA artifacts or temporary build output.
  const base='templates/ios-native'
  if(existsSync(base))for(const entry of readdirSync(base,{withFileTypes:true}))if(entry.isFile()&&(/\.swift$/.test(entry.name)||entry.name==='README.md'))copyFileSync(join(base,entry.name),join(root,entry.name))
  writeFileSync(join(root,'tokens.json'),JSON.stringify({apple,mist,minTouchPt:44,motionMs:androidSpec.motionMs},null,2))
}
