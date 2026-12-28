> **2026-12-29 现行设计**：全平台转为 Apple HIG，默认 Apple 标准示例、MIST 雾白紫为可选品牌主题；后台不再使用 AntD 作为新设计规范。当前实现、Android 原生交接及项目案例以 [STYLE-SYSTEM.md](STYLE-SYSTEM.md) 为准。下面保留此前 MIST/Fenbi 设计的历史取样和品牌依据，不能视作新默认要求。

# MIST 1.1 · 产品设计与品牌手册

各产品自行决定主色、背景和深浅主题。四端共享颜色的用途和可访问性规范，平台预设默认沿用宿主的语义令牌。设计时先写下页面的首要任务，再选组件和信息密度。使用 `pnpm run docs` 在本地打开组件、模板和色板。设计示例面向通用产品，数据、登录和下载均为本地演示。

## 粉笔 App 用色研究

2026-12-28（本地日期）通过 [Apple 产品查询](https://itunes.apple.com/lookup?id=584660358&country=cn) 获取中国区 [App Store](https://apps.apple.com/cn/app/id584660358) 图标和宣传图。查询返回版本 6.19.17，宣传图的实际客户端版本未标注。下表为 JPEG 解码后单点 RGB 近似值。坐标从图片左上角 (0, 0) 开始，依次为 x、y。只用于辨认色彩角色。

| 素材与位置 | 样本 | 对 MIST 的启发 |
| --- | --- | --- |
| [图标](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/b7/0e/c6/b70ec68d-2312-94f8-f6ed-7e566ed6701f/AppIcon-0-0-1x_U007emarketing-0-5-0-sRGB-85-220.png/512x512bb.jpg) 左上 (115,190)、右侧 (373,321)、留白 (20,20) | `#2671FF`、`#1B7CFF`、`#FFFFFF` | 一个高辨识度色相承担品牌识别，展示站采用花形与层叠图形 |
| [题库](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/0e/ba/e5/0ebae571-e56c-d200-dd5a-da4458461b56/_U82f9_U679c-iphone-1242_2688-1.png/320x480bb.jpg) 底栏选中 (50,434)、页头 (72,130)、列表 (95,305) | `#3A8DF7`、`#DFF1FF`、`#F5FAFE` | 当前导航用主色和选中标记，分组选用浅色底 |
| [添加考试](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/57/b5/a9/57b5a91b-f469-2fa0-270d-61af9f8bb221/_U82f9_U679c-iphone-1242_2688-2.png/320x480bb.jpg) 底部主按钮 (95,434)、(175,434) | `#0165FF`、`#3084FF` | 主按钮突出一个动作。MIST 使用实色主按钮，便于控制对比度 |
| [模考](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/b1/0c/07/b10c077d-9a3c-0218-0010-be3036cb7839/_U82f9_U679c-iphone-1242_2688-3.png/320x480bb.jpg) 报名按钮 (60,250)、(167,250)，分数环区域 (122,398) | `#0265FE`、`#2D81FE`、`#8CCBF7` | 数值和图形同时呈现。任务进度同时显示完成数、总数和进度条 |
| [选岗](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/d6/35/a3/d635a3da-e2d0-ae4b-04da-272c80c02c68/_U82f9_U679c-iphone-1242_2688-4.png/320x480bb.jpg) 功能图标 (51,162)、(82,161)、(112,160) | `#FFBA99`、`#34B87F`、`#4D77E7` | 分类色仅辅助查找入口，配合 Lucide 线性图标和文字，避开单靠颜色传义 |

[粉笔下载页](https://fenbi.com/page/download/fenbi) 的[站点公共 CSS](https://nodestatic.fbstatic.cn/weblts_spa_online/page/styles-IJJP6BJX.css) 中可见 `#1890FF`、`#40A9FF` 等通用组件样式。没有找到粉笔公开的品牌标准色表。站点样式和商店图片都不能确定 App 运行时的精确令牌、深色或按压色。项目不分发这些图片。

## 可选的雾白紫示例

以下数值仅供选择 `theme-mist` 的项目参考，可按产品需要更换。模板库可以切换宿主主题与示例色板。

| 场景 | 浅色 | 深色 | 规则 |
| --- | --- | --- | --- |
| 主操作 / 文字 | #7664A0 / #FFFFFF | #C0B2E5 / #23212B | 一个操作区域优先突出一项，次要操作用描边 |
| 悬停 / 按下 | #69568F / #594777 | #D0C4ED / #B0A0D9 | 触屏也提供按下反馈，关键动作不依赖悬停 |
| 画布 / 卡片 / 内嵌区 | #F6F5F8 / #FFFFFF / #EEEDF3 | #121212 / #212121 / #191919 | 先用间距建立层级，再按需加分组底色 |
| 正文 / 说明 | #23212B / #625C71 | #EDEDED / #B8B3C4 | 说明文字同样检查对比度 |
| 链接 / 焦点 | #5B4A83 / #77609F | #D0C4ED / #C0B2E5 | 文本链接带下划线，键盘焦点可见 |
| 成功 / 警告 / 错误 / 信息 | #176B50 / #8A5108 / #B33350 / #315E9C | #7AD3B1 / #F4C279 / #FF9DB1 / #A2C7FF | 状态配文字和形状，分类图标不充当状态判断 |

色源见 [mist.scss](src/styles/mist.scss)，完整 19 个角色从两套主题生成 CSS、可导入的 `tokens` 和 Android JSON。现有平台预设仍保留 `--apple-*` 与 `--ui-*` 兼容映射。页面用语义变量，不直接复制色值。主色文字对比度实测浅色 5.12∶1、深色 8.11∶1。构建时检查每套 30 个组合，文字目标 4.5∶1，焦点与控件边界目标 3∶1。

- **文字**优先系统字体，中文回退 PingFang SC、Microsoft YaHei。移动端展示、标题、正文、说明按 34 / 22 / 17 / 13 的层级开始，长文行高 1.65–1.95，数据列使用等宽数字。后台正文从 14px 起。
- **结构**用 4 的倍数安排间距，关联项 8–12，组内 16–24，区块间 32–48。卡片优先使用内边距和实色背景，阴影仅在浮层或明确的前后关系中使用。平台尺寸见 [四端规范](STYLE-SYSTEM.md)。
- **图标**统一使用 Lucide，文本旁常用 16–20，移动入口 24。图标按钮提供可访问名称。小图标的可点区域要比图形本身大。
- **动效**反馈建议 150ms，面板转场 300ms。减少动效时跳过装饰动画。半透明材质仅用于有需要的导航与工具层，增强对比、减少透明或不支持模糊时退回实色。
- **布局**按内容宽度切换。工具箱在窄屏用底栏，宽屏用侧栏。列表超宽时表格内部滚动，避免拖动整页。表单提交保留可恢复状态，失败时给出重试路径。

Apple 设计参考来自项目内 [apple-design 的 Web 指南](.agents/skills/apple-design/references/web-build.md) 的 Steps、Verify，以及 [Liquid Glass](.agents/skills/apple-design/references/hig/liquid-glass.md) 的 The two layers。上述配色、间距与 Android 尺度是项目选择。

## Android 交接

前端预览与原生应用分别按平台验证。如需参考示例色板，可读取 `@mist/tokens/android.json`，将 `light` 和 `dark` 中同名角色一一映射到主题。六位 RGB 按不透明色处理，主题随系统变化。

| JSON 字段 | 原生用途 |
| --- | --- |
| android.spaceDp / radiusDp | 间距与圆角，单位 dp |
| android.fontSp | 字体使用 sp，保留用户字体缩放，放大后允许换行和增高 |
| android.minTouchDp | 建议可点范围至少 48 × 48 dp，图标本身可以更小 |
| android.motionMs | 反馈和面板时长，减少动效时采用 reduced |

状态栏、导航栏、软键盘与屏幕缺口由原生窗口 Insets 处理。系统返回先收起输入法或顶层浮层，再返回上一级。底栏切换保留各页输入，返回列表时恢复查询和滚动位置。用大字体、横屏、触摸与读屏复核后再交付原生应用。当前仓库只提供 Web 预览。
