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

## Ant Design Mobile 功能参考 · SwiftUI 原生实现（2026-12-29）

参考 [Ant Design Mobile 组件目录](https://ant-design-mobile.antgroup.com/zh) 及其 [官方导出清单](https://github.com/ant-design/ant-design-mobile/blob/master/src/index.ts) 的功能分类，不引入 React、antd-mobile、WebView 或其 CSS，不照搬 AntD 视觉。优先以 SwiftUI / iOS 原生控件完成相同任务：系统字体、原生导航、Apple 语义色、SF Symbols、圆角控制与安全区，交互目标至少 44pt（不改变原生控件自身绘制尺寸）。

所有新增源码保留在既有 MistAppleComponents.swift 与 MistAppleGallery.swift 中，生成的 MistAppleTokens.swift 无需修改。打开 MistAppleGallery() 后的“组件”导航，可直接进入高级输入、展示与反馈、按索引定位、列表与分页、图像操作；原有输入选择、内容反馈、操作弹出和三标签导航仍保留。

| Ant Design Mobile 功能 | iOS 原生接口 / 复用组件 | 示例行为 |
| --- | --- | --- |
| Button、Icon、Card、List、Divider、Space、AutoCenter、SafeArea | MistAppleButtonStyle / MistAppleIconButton / MistAppleCard / MistAppleRow / VStack / HStack / List / Divider / SwiftUI 安全区 | 原有系统分组、按钮与响应式布局 |
| Avatar / Badge / Tag / Grid | MistAppleAvatar / MistAppleCountBadge / MistAppleTag / MistAppleGrid | 首字母、系统图标、99+ 计数上限、标签移除和恢复、自适应格子 |
| Input / Form / TextArea / SearchBar | MistAppleInput / MistAppleTextArea / MistAppleSearchField / SwiftUI Form | 受控输入、错误边框、限制字数、搜索、显式本地表单校验 |
| Checkbox / Radio / CheckList / Selector / Switch | MistAppleMultiSelector / MistAppleSelectionRow / MistAppleToggle | 单选和有数量上限的多选、选中标记不只依赖颜色 |
| Picker / PickerView / DatePicker / Calendar / CalendarPicker | Picker（wheel/menu）、DatePicker（graphical/compact）、MistAppleDateRange | 原生转轮、日历、日期时间及不会逆序的起止日期 |
| Cascader / CascadePicker / TreeSelect | MistAppleCascadePicker + MistAppleCascadeOption | 受控多级路径，上级改变后清除不适用的下级 |
| PasscodeInput / NumberKeyboard / VirtualInput | MistApplePasscode + 系统数字键盘 / oneTimeCode | 过滤非 ASCII 数字并限长，可选 SecureField；不会自行发送验证码 |
| Stepper / Rate / Slider | SwiftUI Stepper / Slider、MistAppleRating、MistAppleRangeSlider | 有界数量、星级评分、相互约束的双端范围（两条可访问原生 Slider，不伪造双指针） |
| Collapse / Ellipsis / WaterMark | MistAppleDisclosure / MistAppleExpandableText / mistAppleWatermark | 展开收起、长文显示、非拦截式标识水印（不是防复制机制） |
| Tabs / Segmented / TabBar / NavBar / SideBar | TabView / NavigationStack / NavigationLink / MistAppleSegmented，iPad 可用 NavigationSplitView | 原生导航、标题与标签，超长文案菜单回退 |
| Swiper / PageIndicator | MistApplePager / MistApplePageIndicator | 原生分页滑动、44pt 上下页、禁用边界、动态页数 |
| Steps / ProgressBar / ProgressCircle | MistAppleSteps / MistAppleProgress / MistAppleProgressRing | 步骤语义、范围保护、进度百分比与 VoiceOver |
| NoticeBar / Skeleton / Loading / Toast / Result / Empty / ErrorBlock | MistAppleNoticeBar / MistAppleSkeleton / ProgressView / mistAppleToast / MistAppleStatePanel / MistAppleNotice | 关闭/恢复通知、静态骨架、定时反馈、语音播报、重试和失败态 |
| IndexBar / PullToRefresh / InfiniteScroll / SwipeAction | MistAppleIndexedList / MistApplePagingList / List.refreshable / swipeActions | 索引跳转、刷新与触底单飞分页、错误重试、侧滑标记、删除确认及撤销 |
| Popup / Modal / Dialog / ActionSheet / Mask / FloatingPanel / Popover | sheet / presentationDetents / alert / confirmationDialog / popover / Menu | 使用系统呈现、遮罩及焦点管理，窄屏由系统适配；保留关键确认 |
| Image / ImageUploader / ImageViewer | MistApplePhotoInput + PhotosPicker / MistAppleImageViewer | 用户主动选择一张本地图像，（读取上限检查 20MB），预览、移除、双指缩放、滚动、按钮缩放；不上传 |
| Footer / FloatingBubble 等布局变体 | SwiftUI safeAreaInset / overlay / Button / NavigationStack | 由宿主按 Apple 设计组合布局，不移植第三方组件外观 |

接入范例：

~~~swift
@State private var tags: Set<String> = ["图片"]
@State private var code = ""
@State private var toast: MistAppleToastMessage? = nil

MistAppleSurface {
    VStack {
        MistAppleMultiSelector(title: "资源类型", options: ["图片", "视频", "文档"],
                               selection: $tags, maximum: 2)
        MistApplePasscode(title: "验证码", code: $code, length: 6)
        Button("确认") {
            toast = MistAppleToastMessage(title: "本地校验完成", status: .success)
        }.buttonStyle(MistAppleButtonStyle()).disabled(code.count != 6)
    }.padding().mistAppleToast($toast)
}
~~~

边界：这是功能映射和原生示例，不宣称 Ant Design Mobile API 逐项兼容或 1:1 移植。系统控件负责键盘、手势、导航、弹窗和语义；业务表单验证、验证码的签发验证、文件上传权限、分页 cursor/宿主网络由调用者负责。当前列表/照片示例不接入真实业务服务，照片仅由用户主动从系统 picker 选择且内存读取。Gallery 不应当以 Web 模拟结果代替原生设备验收。

新增原生验收清单（iOS 17+）：选择数量上限和级联切换清空后代、日期区间不逆序、验证码过滤及粘贴限长、长文本输入/禁用/错误恢复、星级和范围边界、分页首末页、索引锚点、侧滑取消/确认和撤销、滚动加载失败重试及刷新、Toast 被替换时旧计时器不关闭新反馈、照片取消/失败/清除/双指及按钮缩放；另验证 iPad、VoiceOver、Dynamic Type、深色及降低动态效果。Windows 仅进行源码静态检查，未安装 Xcode 或 iOS SDK；以上原生交互仍需真实 iOS 设备或模拟器验证。
