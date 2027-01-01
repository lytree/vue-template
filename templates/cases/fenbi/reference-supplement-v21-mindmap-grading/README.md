# V21 专属设计候选 · Android 原生导图、Web 评分任务

基于 V20 cc830438d0a158e8d757cb5c9cbba6d647b50473、实际 Fenbi V1.X ebe8c6d006474332456d3d7e0705b2012e69aa6e 的 MindMapGraphView.kt、WorkspaceStudyView.kt 和 LearningGradingBatch.tsx、GradingJobList.tsx、GradingJobsPanel.tsx。

- Android-31-11 思维导图：真实宿主 WorkspaceStudyView 设置 onPickPath，图中节点点击选中并同步到大纲，不另造图中折叠规则；大纲同一分支再次点击才折叠/展开，选中与详情保持，切换恢复大纲滚动。左根右支、曲线、图谱平移、缩放、适应屏幕/1:1 的浏览器合成近似；夜间沿主题令牌。固定九节点，不读取或修改任何实际知识点，不声称真实多指手势/LOD/原生布局性能。
- Web-74-5 评分任务：按真实 GradingJobList 六态展示固定合成记录、终态进度、逐题状态；仅合成待执行题可取消，执行中或已完成结果不撤；失败/中断入口只展示重新预览提示，不发请求、不执行自动重试。报告模式与关联材料、整卷预览、有效建议状态确认仅UI语义，不含真实作答、模型授权、调用、API、凭据、建议内容、正式分数和任务写入。模拟账号变更/能力关闭隐藏任务。

2027-01-01 20:28 单文件 Vitest 3/3（大纲及导图选择、任务状态及合成约束、真实模板稳定ID入口），TypeScript tsc --noEmit exit 0。新增2源码状态，V4–V21累计46。未抓图、未生产 build、未执行实际设备与产品任务回归。冻结V1–V3、原109清单、57/109真实候选及严格产品验收0/109不变。