# Android 原生 HIG 接入

本目录补齐 Android 原生设计交接，不是 iOS 模仿器。Web 模板预览由 AndroidShell 提供。原生设计遵循 Android 返回手势、TalkBack、48dp 触控、系统字号 sp、窗口 inset；不嵌入 SF Pro 或 SF Symbols、不模拟系统状态栏。Apple HIG 提供视觉语言，颜色可替换。

- 运行 `pnpm run build:ui`，取 `packages/tokens/dist/android/res` 合并到 Android 项目 `app/src/main/res`。values/values-night 自动响应系统主题；色板和 Web 的 theme-apple 来自同一 Sass 角色。
- XML：`mist_apple_settings.xml` 示例，使用 Android framework View 与颜色、字号、按钮状态资源。需由项目 Activity 绑定事件、Insets（edge-to-edge）和数据；资源名以 mist_apple_ 开头。
- Compose：同目录 compose/MistAppleTokens.kt 与 MistAppleSettings.kt 是 Jetpack Compose Material3 接入示例，按需复制到工程并调整包名。依赖由宿主提供；保持系统字号与明暗，状态持久化由宿主负责。
- 移动端 48dp 命中、52dp 主导航、60dp 底部 Tab + 系统 inset；17sp 正文、34sp 大标题、22sp 标题、13sp 说明。平板按可用空间使用双栏而非固定设备像素。
- 必须实际验收 TalkBack、字号 200%、RTL、返回手势、旋转/折叠和真实设备暗色。此 Web 模板不提供 Android APK；资源可通过 AAPT2 验证，Compose 由宿主的实际依赖矩阵编译。

## 产品状态面板

新增 `mist_apple_state_panel.xml` 与 `MistAppleStatePanel.kt`，共享日夜资源、48dp 按钮与动态字号。XML 默认展示请求失败和重试形态（宿主绑定状态、进度可见性和按钮回调）；Compose 使用 Loading / Ready / Empty / Error / Offline / Forbidden，离线只允许宿主提供安全缓存，禁止态不渲染任何内容。面板为设计接入示例，不负责请求、鉴权、计时或实施数据写入。Android 本地化可按宿主语言扩展字符串资源；Compose 的示例文案在接入真实项目时交由 stringResource。

## 动效交接

`mist_apple_motion.xml` 与 `MistAppleMotion` 共享 Web 触控反馈 120ms、内容切换 200ms、面板 260ms，减少动画为 0ms。宿主负责对接 Android 系统 Animator duration scale，不对题面材料、滚动位置、固定工具栏或后台业务状态做整页位移；仅过渡需要反馈的内容。

## 可复用组件 API（Material3 Compose）

将构建输出 `compose/MistAppleTokens.kt`、`MistAppleComponents.kt`、`MistAppleMobileModels.kt`、`MistAppleMobileComponents.kt`、`MistAppleMobileGallery.kt`、`MistAppleComponentDemo.kt` 复制至宿主 Kotlin source set，保留 package `mist.apple.design`（或统一修改包名）。推荐宿主已使用 Compose Material3 1.3+、Compose Foundation/UI/Runtime（含 runtime-saveable）；不增加第三方图标、Apple 私有资源、WebView 或另一个 Gradle app。

| API | 场景与契约 |
|---|---|
| `MistAppleComponentTheme(darkTheme, palette, content)` | 默认为 Android 系统深浅色；可传通过对比度校验的宿主语义调色板，自定义色只影响当前组合树。所有文字采用 sp，系统字号不被固定。 |
| `MistAppleScaffold`、`MistAppleHeader`、`MistAppleBottomNavigation`、`MistAppleTab` | 带安全区、IME 避让、原生标签语义的导航布局。建议底部 3–5 个短本地化标签；宿主拥有导航栈、系统 Back/手势与 ViewModel。 |
| `MistAppleSection`、`MistAppleDivider`、`MistAppleListRow` | Inset 分组、标题、列表、提示尾注；少量静态 leading/trailing 插槽。大型数据列表应在宿主 LazyColumn 中复用行组件，带稳定 key。 |
| `MistAppleButton`、`MistAppleIconButton`、`MistAppleButtonKind` | 主要、次要、文字、危险操作、禁用；图标按钮必须提供实际本地化 label，图标由宿主传入。 |
| `MistAppleInput`、`MistAppleSearch` | 受控输入/多行/只读/禁用/错误提示、原生键盘搜索与清空。真实验证、焦点流、提交及权限由宿主管理。 |
| `MistAppleSegmented`、`MistAppleFilterRow`、`MistAppleChoice` | 单选分段及横向可滚动多选筛选，窄宽度或 130%+ 字体时分段自动纵向排列。 |
| `MistAppleSwitchRow`、`MistAppleChoiceRow`、`MistAppleChoiceGroup` | 开关、单选、复选；整行一个交互目标，避免子控件重复 TalkBack 聚焦，提供 checked/selected 原生语义。 |
| `MistAppleFeedback`、`MistAppleFeedbackTone` | 信息、成功、警告、失败及可选重试，状态使用文字且 polite live region，不能仅依赖色彩。 |
| `MistAppleConfirmDialog` | 原生 AlertDialog，系统返回/外侧点击均执行 onDismiss，确认与取消分开；危险操作要求宿主真实业务确认。 |
| `MistAppleProgress` | 确定进度（0–1）或 null 不定进度，Material3 progress semantics；小数安全裁剪，不承担真实任务。 |
| `MistAppleComponentDemo` | 四个实际可交互组件页：组件、表单、列表、反馈。输入、搜索、筛选、选择、表单验证、确认/取消、进度和清空操作仅改变合成示例状态。 |

最小接入（宿主已有 Compose Activity / Fragment / NavHost）：

```kotlin
MistAppleComponentDemo(onBack = { navController.popBackStack() })
```

或独立组合：

```kotlin
MistAppleComponentTheme {
    MistAppleSection(title = "设置") {
        MistAppleSwitchRow(
            label = "通知提醒",
            checked = notificationsEnabled,
            onCheckedChange = viewModel::setNotificationPreference
        )
    }
}
```

生产接入时，示例中文字符串改为 `stringResource` / 调用方本地化文本；同一根不重复消费安全区。不要用固定行高压缩 200% 系统字号，也不要将按钮圆角视觉尺寸与实际 48dp 可点击范围混淆。长标题、RTL、系统手势返回、键盘和折叠屏须在宿主测试。组件库没有强制业务导航执行或权限请求。

## XML framework View 组件交接

- `mist_apple_component_demo.xml`：布局样例（搜索/输入/主次按钮/原生 Switch、RadioButton 和 CheckBox/进度/状态），实际控件自动继承深浅色资源，使用 `labelFor`、accessibilityHeading/liveRegion、48dp 最小动作与 sp。宿主通过 ID 绑定事件、错误提示、进度及系统 insets。
- `mist_apple_component_strings.xml`、`mist_apple_component_styles.xml`：本地化字符串和输入、次要按钮、选择、开关、进度的样式。
- `mist_apple_component_secondary_background.xml`：drawable 选择器，包含禁用、按压、焦点和默认状态。
- `mist_apple_component_secondary_text.xml`、`mist_apple_component_input_tint.xml`、`mist_apple_component_choice_tint.xml`：color 选择器，包含禁用、焦点、选中状态。
- 验证：用本机 Android SDK build-tools 35.0.0 的 AAPT2 与 android-35/android.jar，临时目录完整资源（20 个 XML）compile/link 均成功。仅验证资源结构与引用，不生成业务 APK，不安装、不运行真机。
- Compose 为原生可移植源代码。本轮已使用独立 Android library 工程进行 Kotlin/Compose 编译；未安装 APK，实际 TalkBack、字号、触屏、系统导航须在宿主设备验收。

## Ant Design Mobile 功能对应（原生 Android，视觉仍为 Apple HIG）

参考 [Ant Design Mobile 官方组件目录](https://ant-design-mobile.antgroup.com/zh) 与 [公开 API 索引](https://github.com/ant-design/ant-design-mobile/blob/master/src/index.ts) 中的功能分类和交互意图，不依赖其 React/CSS 实现。新增 32 个公开 Compose 控件函数，继续使用 MistAppleComponentTheme 与原有 17sp/48dp/语义色、系统浅色/深色及 native Material3/Foundation 控件。不会引入 WebView、Apple 私有资源或第三方图标框架。

| 功能类别（参考组件） | Android 可复用 API |
|---|---|
| Avatar、Badge、Card、Tag、Grid、NoticeBar | MistAppleAvatar、MistAppleBadge、MistAppleCard、MistAppleTagRow、MistAppleGrid、MistAppleNoticeBar |
| Selector、Segmented、CheckList、Switch、Radio、Checkbox | 沿用 MistAppleChoiceGroup、MistAppleSegmented、MistAppleFilterRow、MistAppleSwitchRow（单选/多选可复用） |
| NavBar、TabBar、Tabs、CapsuleTabs、Steps、Swiper、PageIndicator | 原 MistAppleScaffold/Header/BottomNavigation；新增 MistAppleTabs、MistAppleSteps、MistAppleCarousel（手势翻页与可操作上一页/下一页，不自动播放） |
| Picker / PickerView、CascadePicker / Cascader / TreeSelect | MistApplePicker、MistAppleCascadePicker；提交前只修改草稿，取消不改变确认值，禁用节点不可选择，仅完整叶节点路径提交 |
| Calendar / DatePicker / CalendarPicker | MistAppleCalendar、MistAppleDatePicker、MistAppleDateRange；月切换、单日期/日期范围、最小最大日期、LocalDate、周起始可配置；窄屏及超大字号切换成线性列表 |
| TextArea、Stepper、Slider、Rate、PasscodeInput / NumberKeyboard | MistAppleTextArea、MistAppleStepper、MistAppleSlider、MistAppleRating、MistApplePasscodeInput；字符限制按 Unicode code point，数值范围保护，数字输入使用系统 IME、不截获宿主凭证 |
| List、IndexBar、SwipeAction、PullToRefresh、InfiniteScroll | 原 MistAppleListRow；新增 MistAppleIndexedList、MistAppleSwipeAction、MistAppleRefreshList；可见操作按钮替代滑动，列表懒布局，避免每次重新组合重复分页 |
| ActionSheet、Popup、CenterPopup、Modal、Mask、Dropdown / PopoverMenu、Toast | MistAppleActionSheet、MistAppleBottomSheet、MistAppleCenteredPopup、MistAppleDropdown、MistAppleToastHost，原 MistAppleConfirmDialog；原生模态遮罩、焦点与系统 Back |
| Empty、ErrorBlock、Result、Loading、Skeleton、ProgressBar、ProgressCircle | MistAppleResult、MistAppleLoading、MistAppleSkeleton、MistAppleCircularProgress，原 MistAppleProgress/Feedback/StatePanel；状态明确可读，不仅依靠色彩；reduceMotion 时使用静态加载提示 |
| Image、ImageUploader、ImageViewer、FloatingBubble | MistAppleMediaItem/Grid/Viewer、MistAppleFloatingAction，宿主提供 Image/bitmap/图片加载器与系统 Photo Picker；示例只增加/移除合成占位，未接入上传、权限或实际文件 |
| SafeArea、Divider、Space、Form、Input、SearchBar | 使用现有 Scaffold Insets、MistAppleDivider、Compose Arrangement/Spacer、MistAppleInput/Search 与宿主表单状态和校验 |

这里选择原生能力的等价交互，而非逐个复制全部 Web API。例如，级联共用路径模型，不额外复制三种 CSS 级联 DOM；数字键盘使用系统 IME；滚动标签可复用 Tabs。专门的拖动浮球位置、浮层拖拽锚点、多图捏合缩放、瀑布流及水印需要真实宿主/特定布局，**未声称实现**。ImageGrid 不直接申请权限或读文件，DatePicker 支持 API 26+，若宿主低于 API 26，请启用 java.time core-library desugaring。业务网络、可分页数据、登录/验证码真实校验、上传、权限及本地化由宿主提供。

### 使用新增界面

MistAppleMobileGallery 已挂载于原 MistAppleComponentDemo 的“组件 / 表单 / 列表 / 反馈”四个标签。示例支持实际切换、拖动、弹层确认/取消、添加/删除占位、手动/下拉刷新、分页失败重试、通知关闭等本地合成状态。宿主需要 Compose Foundation/UI/Runtime 1.7.5+、Material3 1.3.1+ 及 Kotlin Compose compiler；标准 Material3 原生 PullToRefreshBox、HorizontalPager 和 ModalBottomSheet 取代自建滚动/弹层框架。

```kotlin
MistAppleComponentDemo(reduceMotion = reduceMotionEnabled)
```

父容器保证纵向滚动及安全区时也能单独使用：

```kotlin
MistAppleComponentTheme {
    var quantity by remember { mutableIntStateOf(2) }
    MistAppleStepper(
        label = "数量",
        value = quantity,
        onChange = { quantity = it },
        decrementLabel = "减一",
        incrementLabel = "加一",
        minimum = 1, maximum = 9,
    )
}
```

MistAppleMobileModels.kt 的纯模型测试可直接在 JVM 执行：将该文件与 MistAppleMobileModelsTest.kt 编译为 jar，再运行 main（测试源不进入发布包）。27 项覆盖步进整数溢出、禁用级联路径、闰年与周起点、日期越界/重新选择、非 ASCII 数字、emoji 截断。Compose 的系统字号、RTL、48dp、键盘焦点、TalkBack 和动画缩放需在实际宿主环境最终验收；不要把 JVM 模型测试当成 Android 触屏验收。

### 本轮原生编译验收

- 独立临时 Android library（不依赖业务项目）：Gradle 8.11.1 / AGP 8.7.3 / Kotlin + Compose compiler 2.0.21 / Foundation 1.7.5 / Material3 1.3.1 / compileSdk 35 / minSdk 26。复制生成令牌、既有原生 Compose 文件及扩展三份 Kotlin 源码，执行 compileDebugKotlin；最终离线重编 **BUILD SUCCESSFUL**。
- Kotlin JVM 2.0.20 执行 27/27 纯模型断言通过。复测命令示例：

```bash
kotlinc MistAppleMobileModels.kt MistAppleMobileModelsTest.kt -include-runtime -d mist-mobile-models-test.jar
java -jar mist-mobile-models-test.jar
```

- 只验证原生源码、类型、Compose compiler 与纯模型逻辑，未安装 APK、未触碰真实业务工程/数据或 MuMu 模拟器；真机手势、TalkBack、字号、RTL 和旋转仍需宿主测试。
