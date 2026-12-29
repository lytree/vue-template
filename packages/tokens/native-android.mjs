import { mkdirSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/** Generate native Android artifacts from the exact same Apple CSS palette used on Web.
 * Copy res/ into app/src/main/res; optional Kotlin source requires Compose UI.
 */
export function writeNativeAndroid(out, apple, spec) {
  const root = join(out, 'android')
  const write = (name, data) => {
    const path = join(root, name)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, data)
  }
  const xml = body => '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n' + body + '\n</resources>\n'
  const resName = name => 'mist_apple_' + name.replaceAll('-', '_')
  for (const [mode, colors] of Object.entries(apple)) {
    const dir = mode === 'dark' ? 'values-night' : 'values'
    write('res/' + dir + '/mist_apple_colors.xml', xml(Object.entries(colors).map(([name, value]) =>
      '    <color name="' + resName(name) + '">' + value + '</color>').join('\n')))
  }
  const sizes = [
    ...spec.spaceDp.map(n => ['space_'+n,n+'dp']),
    ...spec.radiusDp.map(n => ['radius_'+n,n+'dp']),
    ...Object.entries(spec.fontSp).map(([k,n])=>['font_'+k,n+'sp']),
    ...Object.entries(spec.lineHeightSp).map(([k,n])=>['line_'+k,n+'sp']),
    ['touch',spec.minTouchDp+'dp'],['nav',spec.navBarDp+'dp'],['tabbar',spec.tabBarDp+'dp'],
    ['gutter',spec.gutterDp+'dp'],['hairline','1dp']
  ]
  write('res/values/mist_apple_dimens.xml', xml(sizes.map(([k,v])=>'    <dimen name="'+resName(k)+'">'+v+'</dimen>').join('\n')))
  write('res/values/mist_apple_text_styles.xml', xml(Object.keys(spec.fontSp).map(k=>
    '    <style name="MistAppleText_'+k+'" parent="android:style/TextAppearance.Material.Body1">\n'+
    '        <item name="android:fontFamily">sans-serif</item>\n        <item name="android:textSize">@dimen/'+resName('font_'+k)+'</item>\n'+
    '        <item name="android:textColor">@color/'+resName(k==='caption'||k==='footnote'?'muted':'text')+'</item>\n'+
    '        <item name="android:textStyle">'+(['heading','display','headline'].includes(k)?'bold':'normal')+'</item>\n    </style>'
  ).join('\n')+'\n    <style name="MistApplePrimaryButton" parent="android:style/Widget.Material.Button">\n'+
    '        <item name="android:minHeight">@dimen/mist_apple_touch</item>\n        <item name="android:minWidth">@dimen/mist_apple_touch</item>\n'+
    '        <item name="android:textAllCaps">false</item>\n        <item name="android:background">@drawable/mist_apple_button_background</item>\n'+
    '        <item name="android:textColor">@color/mist_apple_button_text</item>\n    </style>'))
  write('res/values/mist_apple_motion.xml', xml(Object.entries(spec.motionMs).map(([name,value])=>'    <integer name="'+resName('motion_'+name)+'">'+value+'</integer>').join('\n')))
  const wrap = (tag,body)=>'<?xml version="1.0" encoding="utf-8"?>\n<'+tag+' xmlns:android="http://schemas.android.com/apk/res/android">\n'+body+'\n</'+tag+'>\n'
  const shape = (role,radius)=>'<shape android:shape="rectangle"><solid android:color="@color/'+resName(role)+'"/><corners android:radius="@dimen/'+resName('radius_'+radius)+'"/></shape>'
  write('res/drawable/mist_apple_card.xml', '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/mist_apple_card"/><corners android:radius="@dimen/mist_apple_radius_18"/></shape>\n')
  write('res/drawable/mist_apple_button_background.xml', wrap('selector',[
    ['android:state_enabled="false"','well'],['android:state_pressed="true"','pressed'],['android:state_focused="true"','hover'],['','primary']
  ].map(([state,role])=>'    <item '+state+'>'+shape(role,14)+'</item>').join('\n')))
  write('res/color/mist_apple_button_text.xml', wrap('selector','    <item android:state_enabled="false" android:color="@color/mist_apple_muted"/>\n    <item android:color="@color/mist_apple_on_primary"/>'))
  write('res/color/mist_apple_switch_track.xml', wrap('selector','    <item android:state_checked="true" android:color="@color/mist_apple_success"/>\n    <item android:color="@color/mist_apple_outline"/>'))
  write('res/color/mist_apple_switch_thumb.xml', wrap('selector','    <item android:state_checked="true" android:color="@color/mist_apple_on_primary"/>\n    <item android:color="@color/mist_apple_card"/>'))
  const kotlinProp = k => k.replace(/-([a-z])/g,(_,x)=>x.toUpperCase())
  const schema=Object.keys(apple.light)
  const palette = (name,colors)=> 'val '+name+' = MistApplePalette(\n'+schema.map(k=>'    '+kotlinProp(k)+' = Color(0xFF'+colors[k].slice(1).toUpperCase()+'),').join('\n')+'\n)\n'
  const kotlin = '// Generated from src/styles/apple-hig.scss; no Apple fonts or frameworks.\npackage mist.apple.design\n\n'+
    'import androidx.compose.ui.graphics.Color\nimport androidx.compose.ui.unit.dp\nimport androidx.compose.ui.unit.sp\n\n'+
    'data class MistApplePalette(\n'+schema.map(k=>'    val '+kotlinProp(k)+': Color,').join('\n')+'\n)\n\n'+
    palette('MistAppleLight',apple.light)+palette('MistAppleDark',apple.dark)+
    '\nobject MistAppleDimensions {\n    val minTouch = '+spec.minTouchDp+'.dp\n    val nav = '+spec.navBarDp+'.dp\n    val tabBar = '+spec.tabBarDp+'.dp\n    val gutter = '+spec.gutterDp+'.dp\n'+
    Object.entries(spec.fontSp).map(([k,n])=>'    val '+k+' = '+n+'.sp').join('\n')+'\n'+
    spec.radiusDp.map(n=>'    val radius'+n+' = '+n+'.dp').join('\n')+'\n}\n\nobject MistAppleMotion {\n'+Object.entries(spec.motionMs).map(([k,n])=>'    const val '+k+'Ms = '+n).join('\n')+'\n}\n'
  write('compose/MistAppleTokens.kt', kotlin)
  copyFileSync('templates/android-native/MistAppleSettings.kt',join(root,'compose/MistAppleSettings.kt'))
  copyFileSync('templates/android-native/MistAppleStatePanel.kt',join(root,'compose/MistAppleStatePanel.kt'))
  mkdirSync(join(root,'res/layout'),{recursive:true})
  copyFileSync('templates/android-native/mist_apple_settings.xml', join(root,'res/layout/mist_apple_settings.xml'))
  copyFileSync('templates/android-native/mist_apple_state_panel.xml', join(root,'res/layout/mist_apple_state_panel.xml'))
  copyFileSync('templates/android-native/mist_apple_state_strings.xml', join(root,'res/values/mist_apple_state_strings.xml'))
  // Reusable native component gallery and independent framework View counterparts.
  for (const entry of readdirSync('templates/android-native',{withFileTypes:true})) if(entry.isFile() && /^MistApple.*\.kt$/.test(entry.name) && !entry.name.endsWith('Test.kt')) copyFileSync('templates/android-native/'+entry.name,join(root,'compose',entry.name))
  for (const [folder, names] of [
    ['layout',['mist_apple_component_demo.xml']],
    ['values',['mist_apple_component_strings.xml','mist_apple_component_styles.xml']],
    ['drawable',['mist_apple_component_secondary_background.xml']],
    ['color',['mist_apple_component_secondary_text.xml','mist_apple_component_input_tint.xml','mist_apple_component_choice_tint.xml']]
  ]) for (const name of names) copyFileSync('templates/android-native/'+name,join(root,'res',folder,name))
  copyFileSync('templates/android-native/README.md',join(root,'README.md'))
}
