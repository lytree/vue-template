# 三端组件实验室

文档入口 `/#native`。真实 Web 组件提供可操作的平台预览：Web 32–40px 紧凑工具条、Android 48dp（浏览器近似 48CSS px）和 iOS 44pt（浏览器近似 44CSS px）触控目标；移动端用顶部导航与底部标签。跨端切换保留同一组输入、勾选、设置和进度。全局「配色与动效」可即时切换和自定义颜色。

| 分类 | 真实 Web 组件与场景 |
|---|---|
| 导航、按钮与状态 | Button、Tag、Badge、Avatar、顶部工具条、移动标签 |
| 搜索与筛选 | Input、Segmented、Checkbox、筛选后的分组列表 |
| 设置 | Switch、Slider、Progress |
| 状态与反馈 | Alert、Empty、SkeletonItem、错误重试、离线、Toast |
| 弹层 | Dialog，真实焦点恢复与确认操作 |

Web 另有 [组件库](../../COMPONENT-GUIDE.md)、[VXE 第三方组件](../integrations/README.md) 与 [业务状态样板](../patterns/README.md)。Android [原生 XML/Compose](../android-native/README.md) 和 iOS [SwiftUI](../ios-native/README.md) 则各自复用系统原生组件，不调用网页或 WebView；与浏览器预览共享颜色、动效和可访问语义。浏览器外观不是 Android/iOS 安装包或真机验收。

验收：真实 Edge 24/24（12 布局组合 + 12 主交互），0 JS 异常；Vitest 2/2。Android 390px 48dp 命中、iOS 44pt 命中；视觉勾选图形单独缩小为 20px，点击区保持。
