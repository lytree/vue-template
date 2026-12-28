# iOS 原生 SwiftUI 组件（Apple HIG）

这是模板项目的原生 iOS 设计交接，不是 WebView 或仿制 Android 界面。
面向 **iOS 17+ / SwiftUI**，不引入第三方运行时。共享生成的 Apple/MIST 语义色、独立浅深色、120ms/200ms/260ms 动效规范。
iOS 使用系统 NavigationStack、TabView、SF Symbols、UIKit/SwiftUI 原生交互语义；Android、Web 保持各自实现。

## 接入

1. 从设计令牌构建产物的 iOS 目录取出 `MistAppleTokens.swift`，并与 `MistAppleComponents.swift`、`MistAppleGallery.swift` 一并加入 Xcode 的 iOS 17+ App target。
2. 将示例视图作为窗口根视图或正常 SwiftUI 页面，不新增另一个 App 入口：

    ```swift
    import SwiftUI

    // 在已有应用的 WindowGroup 中：
    MistAppleGallery()
    ```

3. 业务页面使用 `MistAppleSurface { ... }` 或正常 SwiftUI 页面。每个复用组件默认通过系统 `colorScheme` 选择 `MistAppleTokens.light/dark`。
   示例可切换 Apple HIG / MIST 淡紫完整语义色板以及跟随系统 / 浅色 / 深色。如宿主已有通过对比度验证的自定义色板，可在页面层使用
   `.environment(\.mistApplePaletteOverride, validatedPalette)` 注入完整 `MistApplePalette`，
   不要仅替换 primary 而保留不兼容的 onPrimary/link/focus/tint。
   原生 ColorPicker 示例仅修改候选色块，不将任意未经验证的色值直接应用到业务色板。
4. 原生的 NavigationStack、TabView、Toggle、Picker、Menu、DatePicker、ProgressView 和系统弹窗保持系统控制机制与无障碍属性。
   自定义按钮、输入、搜索和选择行使用共享色板，最小触控目标 44pt。系统控件的内建尺寸、样式、文字区域由 SwiftUI 管理，大字号与长分段标签切换为原生菜单，不模拟系统状态栏。
5. 业务请求、账户状态、文件、删除、保存、恢复与权限判断由宿主负责。这里的所有操作都只更改内存示例状态，不访问网络、不写入业务。

## 组件与案例

| 分类 | 源接口或系统控件 | 示例操作 |
| --- | --- | --- |
| 页面与导航 | `MistAppleSurface` / NavigationStack / NavigationLink | 自适应系统导航栏及返回 |
| 标签导航 | TabView | 三个独立功能标签 |
| 组与容器 | `MistAppleCard` / List / Section | 分组、列表表面 |
| 按钮 | `MistAppleButtonStyle(tone:)` | 主要、次要、危险、禁用、按压反馈 |
| 图标按钮 | `MistAppleIconButton(title:systemImage:action:)` | 上一项、下一项、关闭、更多 |
| 列表行 | `MistAppleRow(title:subtitle:systemImage:)` | 名称、副标题、图标、导航 |
| 输入 | `MistAppleInput(title:placeholder:text:error:secure:)` | 必填校验、安全输入、焦点与禁用 |
| 搜索 | `MistAppleSearchField(query:prompt:)` | 本地实时过滤和清除 |
| 分段 | `MistAppleSegmented(title:options:selection:)` | 普通分段/大字号菜单适配 |
| 开关 | `MistAppleToggle(title:isOn:)` | 系统 Toggle |
| 选择行 | `MistAppleSelectionRow(title:selected:action:)` | 选中标记与辅助功能 |
| 数值步进和滑动 | Stepper / Slider | 有界数量、显示密度 |
| 日期 | DatePicker | 系统日期选择 |
| 候选色 | ColorPicker | 原生选色、色块预览；不直接应用未经验证的颜色 |
| 状态徽标 | `MistAppleBadge(status:title:)` | 文字 + 图标，不只依靠颜色 |
| 行内反馈 | `MistAppleNotice(status:title:message:)` | 成功、警告、错误、提示 |
| 内容状态 | `MistAppleStatePanel(state:actionTitle:action:)` | loading、empty、error、offline、ready、forbidden；重试 |
| 进度 | `MistAppleProgress(title:value:total:)` | 有界进度，无效数值回退为 0 |
| 菜单 | Menu | 列表/网格切换 |
| 弹层 | Sheet / NavigationStack | 原生高度、拖动条、关闭 |
| 确认 | Alert / confirmationDialog | 提示、明确取消和危险操作确认 |
| 内容切换 | 系统 withAnimation / transition | 上下项方向、仅内容动、系统减少动效即时切换 |

所有正文、标题、说明均采用系统语义字体，支持 Dynamic Type。装饰图标不重复朗读，操作图标提供 VoiceOver 名称，
状态使用文本和图标；没有强制固定行高、强制浅色、全屏闪烁与自动前进。配色注入与系统色彩模式可正交使用。
示例中的“恢复”仅用于合成数据，不意味着正式业务实现了撤销。

## 验收边界

当前源码交付在 Windows 上静态校对：两份 Swift 源括号/分隔符结构检查通过，使用的 16 个色彩字段与 7 个令牌属性均对照同步生成的 Swift 色板存在；本机没有 swiftc、Xcode 或 iOS SDK，**未进行 SwiftUI 编译、模拟器或真机测试**。
Web 预览只是设计对照，不可替代 iOS 原生验证。接入宿主后在 macOS/Xcode 对 iOS 17+ 构建，并验证：

- iPhone 窄屏、横屏、iPad 横竖屏，系统 Safe Area 和键盘出现后的布局；
- 浅/深色、最大 Dynamic Type、VoiceOver 导航与控制标签、系统 Reduce Motion；
- 搜索无结果/清除、表单必填/错误/禁用、原生日期与色彩、弹层/Alert/确认取消、重试与进度；
- 本地确认清空取消不修改示例，确认仅影响本视图，恢复示例可复原数据。
