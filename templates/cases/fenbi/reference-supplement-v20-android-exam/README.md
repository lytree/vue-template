# V20 专属设计候选 · Android 原生普通作答、资料分屏、单选与独立纸质混合卷

基于 V19 7306aa1dbee17ec149e1bf16ad661bb7a2f73a9d、实际 Fenbi V1.X ebe8c6d006474332456d3d7e0705b2012e69aa6e 的 ExamActivity.kt / SplitPaneController.kt / MaterialPopupActivity.kt、StructuredAnswerView、PrivatePaperPracticeActivity.kt。

- Android-3-3 普通答题及 Android-5-5 单选题：属于同一个真实 ExamActivity/题型渲染路径，没有虚构新导航或另一个实现；直接设计入口分别使用无共享材料的合成混合题组、独立单选题样本。圆形单选字母状态、方形多选和其他已有交互不改。由真实模板试卷目录选卷进入统一作答时仍使用选定卷型及原始既有路径。
- Android-4-4 材料左右分屏：复用已有同材料节点不重挂、题目导航方向及选中状态；补原生 MaterialPopupActivity 对应的合成独立阅读，返回同一卷面。窄屏原有响应方式保留；未声称实际Native滚动位置或设备验收。
- Android-10-10 混合卷练习：真实专门不限时纸质答卷入口单独作图，合成能力默认未开放、模拟同账号离线保留、未核对中心禁止纸页收件或交卷、模拟账号变化隐藏原草稿。仅固定合成题组，系统选择、待发、确认收件、移除、顺序与交卷确认均为内存占位；混合卷每道主观题至少一页完整收件且无待发/选择才显示合成冻结结果。不读取任何原稿、文件、系统权限、身份、授权、签名或正式成绩，不执行真实上传、加密、评分或提交。

2027-01-01 20:25 初次 Vitest 3/4，私有纸卷条件 Fragment 切换在 Vue 3.6 RC 触发 insertBefore null。保留原断言，改为稳定 key 的实体 DOM 容器（会话、题型、核对、模态），20:26 原四项复测 4/4，TypeScript tsc --noEmit exit 0。新增4个源码设计上下文，V4–V20累计44。未抓图、未生产 build、未接受真实Android设备/权限/原稿/数据测试，不计产品通过。冻结V1–V3、原109清单、57/109实际候选与严格0/109不变。