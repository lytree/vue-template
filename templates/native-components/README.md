# 三端组件实验室

文档入口 `/#components/lab`。真实 Web 组件提供可操作的平台预览：Web 32–40px 紧凑工具条、Android 48dp（浏览器近似 48CSS px）和 iOS 44pt（浏览器近似 44CSS px）触控目标；移动端用顶部导航与底部标签。跨端切换保留同一组输入、勾选、设置和进度。全局「配色与动效」可即时切换和自定义颜色。

| 分类 | 真实 Web 组件与场景 |
|---|---|
| 导航、按钮与状态 | Button、Tag、Badge、Avatar、顶部工具条、移动标签 |
| 搜索与筛选 | Input、Segmented、Checkbox、筛选后的分组列表 |
| 设置 | Switch、Slider、Progress |
| 状态与反馈 | Alert、Empty、SkeletonItem、错误重试、离线、Toast |
| 弹层 | Dialog，真实焦点恢复与确认操作 |

Web 另有 [组件库](../../COMPONENT-GUIDE.md)、[VXE 第三方组件](../integrations/README.md)。Android [原生 XML/Compose](../android-native/README.md) 和 iOS [SwiftUI](../ios-native/README.md) 则各自复用系统原生组件，不调用网页或 WebView；与浏览器预览共享颜色、动效和可访问语义。浏览器外观不是 Android/iOS 安装包或真机验收。

验收：真实 Edge 24/24（12 布局组合 + 12 主交互），0 JS 异常；Vitest 2/2。Android 390px 48dp 命中、iOS 44pt 命中；视觉勾选图形单独缩小为 20px，点击区保持。

## Ant Design Mobile 功能对照（保持 Apple HIG 视觉）

统一组件库中的原生平台目录：[Android](https://lytree.github.io/vue-template/#components/android) / [iOS](https://lytree.github.io/vue-template/#components/ios)，参考 [Ant Design Mobile 官方组件](https://ant-design-mobile.antgroup.com/zh) 与 [公开组件出口](https://github.com/ant-design/ant-design-mobile/blob/master/src/index.ts)。82 项逐组件介绍覆盖通用与布局、导航列表、表单选择、弹层反馈及媒体。浏览器示例提供基本可操作的功能与 Android 48dp / iOS 44pt 触控布局；仅是设计预览，不是 React 组件移植或原生安装包。

- Android：[原生组件 API 和 Gallery](../android-native/README.md)，Material3/Foundation 及 Apple HIG 令牌；新增 32 个独立 Compose API，四组扩展示例，隔离原生编译及 27 个 JVM 逻辑断言通过。
- iOS：[SwiftUI API 和 Gallery](../ios-native/README.md)，新增 25 个接口、5 个可操作 Gallery，静态源码校验通过。Windows 不具备 Xcode/iOS SDK，未执行原生编译或设备验证。
- 功能映射是原生控件、封装及宿主接口的组合，不承诺与 82 项 Web 组件 API 逐一兼容。原生样板使用系统导航、系统选择器及无障碍语义；业务权限、文件上传和服务端分页由宿主实现。
