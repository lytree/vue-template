# V8 专属设计候选 · Android 设置、外观、练习

基于 V7 d142191b0ffc288954e41f7ef0bc180179ffccb3；当前 Fenbi V1.X ebe8c6d006474332456d3d7e0705b2012e69aa6e 的真实 `app/src/main/java/com/lytree/qbank/ui/settings/SettingsFragment.kt`、`SettingsAppearanceFragment.kt`、`SettingsPracticeFragment.kt`，以及 `ui/review/ReviewSettingsFragment.kt` 与各自原生 XML 布局。

- Android-38-5 设置首页：账号与题库、数据、偏好、更多四组状态摘要；账号/同步/数据/外观/练习/关于走现有模板页面，偏好改动在当前合成会话中回显。AI 仅未配置状态提示，不采集 API Key 或发起服务请求。真实账号/备份数量/版本均不冒充。
- Android-39-6 外观设置：小中大字号选择，夜间和多题连续浏览开关，显示合成阅读预览；实际 Android 产品夜间立即生效，字号、多题在下次答题页加载。模板全局明暗作为固定截图条件独立控制，不修改 localStorage；夜间小样本仅演示外观状态。源代码明示平板默认关闭多题，本合成初始以手机为例开启。
- Android-40-7 练习设置：真实 `SettingsPracticeFragment` 仅默认练习模式（正计时 / 考试倒计时）。`ReviewSettingsFragment` 源代码为另一个二级页，模板在稳定 ID 40 内以两个明确页签承载；含收藏搜索、取消单题、清空确认及部分正确计入薄弱、复习状态重建确认。所有数据纯内存，重建不删除收藏/作答，未添加不存在的自动跳题或分屏配置。

本批新增 3 个源码设计状态，V4–V8 合计 13 个。2027-01-01 19:47 单文件 Vitest 4/4（真实模板目录进入首页、外观、复习并验证跨页偏好；各子页定向交互），TypeScript `tsc --noEmit` exit 0。未生成生产 build、未抓图、未运行全量回归；这些延迟至用户指定的所有优先功能完成后集中验收。冻结 V1–V3、原109清单及原严格产品验收状态不变；本批不是新的真实参考图或通过的像素验收。
