# 第三方组件适配 · VXE

统一组件库入口：#components（Web），其中 #components/third-party 为第三方 VXE 分类及 9 个独立介绍。旧 #integrations 网址自动重定向。复用现有 VXE PC UI 4.21.28 与 VXE Table 4.24.16，不新增依赖，不访问业务后端。

## 实际控件及用途

| 控件 | 设计案例 | 适用 |
|---|---|---|
| VxeDatePicker | 可清空日期、日历弹层、禁用 | 日期字段 |
| VxeDateRangePicker | 单字段范围、双日期弹层 | 时间范围筛选 |
| VxeSelect | 支持搜索的单选/多选、清空和禁用 | 查询条件与编辑表单 |
| VxeNumberInput | 整数、上下限、步进及禁用 | 数量、保留天数 |
| VxeCascader | 层级选项、可搜索 | 存储路径/类别 |
| VxeTree | 父子节点展开、复选及半选 | 目录、分类 |
| VxeColorPicker | 色相/透明度、局部颜色预览 | 标注色、业务颜色 |
| VxeGrid | 原生列排序和筛选、内置编辑单元格、键盘切换 | 紧凑管理表格 |

示例优先按实际安装包的 es/ 组件入口、types/components/ 类型，以及 lib/style.css 中的 CSS 变量核对。数据仅为合成记录。表格使用真实 VxeGrid 内置编辑器；实际输入值、日期/数值验证应由业务层按需求再接入，独立日期及数字组件均为真组件，不以模拟 HTML 控件冒充。

## 样式统一

- src/ui/styles/vxe-theme.scss 在 root 映射 VXE 4.21.28/4.24.16 使用的 --vxe-ui-* 到 --ui-* 语义变量；不新增固定强调色。日期选中、树选中、输入禁用、数字控件、弹层、焦点与主题一起变化。
- 真实 BODY teleport 弹层继承根配色；动态森林绿实测 VXE primary 与 --ui-primary 同值，选项实际 RGB 颜色和弹层背景实际 RGB 均与语义色吻合。
- CSS 聚焦轮廓不影响布局，hover/disabled 与现有系统一致；支持浅深、根 .hig-motion-off 与 prefers-reduced-motion。窄屏表单为单列，触控目标 44px，表格内部独立横向滚动。
- 直接 VxeTable + 声明式子 VxeColumn 在本项目 Vue 3.6 RC + JSX 组合下曾导致真实 Edge renderer 高 CPU；已二分定位并换成项目现有 Table 一样的 VxeGrid columns API，真实浏览器稳定。不得退回未验证的写法。

## 验收

- 从 template 根：pnpm exec vitest run --config templates/integrations/vitest.config.ts templates/integrations/integration.test.ts，2/2 基础安装组件与检索恢复。
- 真实 Edge 159，实际 #components/third-party 页面：1440 和 390 CSS px，无整页横向溢出，零 JS 异常；日期/范围弹层、BODY 传送、键盘 Escape、ArrowDown + Enter、数字步进、禁用状态、原生筛选及编辑（12 → 17，行搜索重置）、搜索型单/多选、级联、动态色板、明暗切换与 popup 计算颜色。
- edge-test.mjs 需要独立 docs 服务与独立无头 Edge CDP：设置 INTEGRATION_URL 与 INTEGRATION_CDP；可选 INTEGRATION_CAPTURE=1 生成桌面/移动截图。测试只使用本地合成记录。
- 未测试真实触笔/手机硬件、业务表单提交、远端数据或上传；本轮没有新增第三方上传组件，以免重复已有上传实现。其他高级 VXE 插件、数据量性能与全量 API 不属于此样例。
