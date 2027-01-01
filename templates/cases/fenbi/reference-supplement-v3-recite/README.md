# V3 补充参考 · 背诵工作集与聚焦背诵

独立上一版 02df4d563ece89e83e96fb0fc264211a9cfb6323。本批真实设计源 e89fec77c3eb339f826ed133a8903d54a83bf72c，tree 2cab9cc97968cbcc9b8a8206b228ae1ad448a782。仅 Web-62-16、Web-63-17 原稳定ID改用共用 ReciteWorkflow；不改变 Fenbi 产品、正式数据、Android 原入口、模板主分支及冻结V1/V2。

业务来源：Fenbi 0f23e81fb83a37aa1332a09f4e5a0c1383f1d245 的 frontend/src/components/workspace/WorkspacePage.tsx 学习目录/条目筛选、LearningRecite.tsx、ReciteDrill.tsx、features/workspace/recite-model.ts。工作集目录显示真实可理解的合成掌握/总数、收藏及复习条目；学习侧条目搜索、收藏/待复习/已掌握独立状态。聚焦会话冻结当前筛选的条目ID，显示/隐藏答案、常显/自测、前后移动、收藏、自我评价和本轮小结；“只练还不熟”仅对应本轮标记未熟项，再背一遍保留原scope。标记已背/还不熟不会改变本轮名单，跳过不计评价，主观评估不计考试成绩。目录归档/恢复仅一次合成会话。此处刻意不模拟正式下载、同步或设备持久化，不伪造已同步、真实掌握率或考试成绩；未覆盖实际长期持久化、长按窥视/滑动手势、真实工作集的多媒体/协作编辑。

| 原 ID | 冻结V1问题 | V3拟参考实际状态 |
| --- | --- | --- |
| Web-62-16 背诵工作集 | 通用library | 我的工作集两组、掌握1/3与0/2、收藏及复习计数、归档入口；两主题自然设备1179×621 |
| Web-63-17 背诵练习 | 通用drill | 直接聚焦合成工作集第1/3条、增长率卡片默认隐藏答案、显示/常显/收藏/自评控件；两主题自然设备1179×621 |

专项2/2通过，完整模板 **36文件227/227**（限2 worker、未修改测试超时）。UI129模块、MIST30/Apple39每主题token检查、docs2639模块生产构建通过。本轮实际修复聚焦卡片/小结同标签DOM复用问题：索引边界正确但首次测试小结未刷新，改用稳定卡片/小结key及固定容器后原断言通过。

真实隔离Edge，1440×900 DPR1浅深主题，按原稳定ID进入实际模板案例。48项检查通过、0 JS异常/0外网，10张实际PNG均逐图核对IHDR尺寸及SHA256且连续两帧哈希稳定。4拟参考（目录/隐藏答案各浅深），6辅助（条目筛选、当前轮小结、答案揭示各浅深）；两目标每主题去标题状态指纹不同。实际验证目录归档恢复、复习2条/search空态，第一题标记背会不跳过第二题，第二题未熟后只练该稳定ID，退出目录保留掌握；直接聚焦自测/常显、收藏独立、跳过未评价、回原scope。真实49868静态服务已关闭。

证据ZIP含10 PNG + manifest.json，380507 bytes，SHA256 31E22E357920CCBBF9240D82010E81A533960E33EEBA808A70BCC7BC31BCCEEE；manifest SHA256 8E65F149C7985E366C7E0EC46330DE29E00ADBC4DD8EDC1A600AD079D2053A90。无浏览器profile或正式数据。冻结V1 baseline-index SHA256 9A0F93493FFD8305521E0DFD7F74FB43E3AC47B9ACC99308FC9A9869A547D7D7，V2 manifest SHA256 9E841E7D8032369F485F578B5598681E70CCE0EA06EA102B2B347260C786885B，均未变。

复现：精确设计源已独立构建，设置 FENBI_SOURCE 为以上e89fec7，运行 node templates/cases/fenbi/reference-supplement-v3-recite/capture.mjs。两旧诊断ID形成V3拟参考，不将原109状态或V1/V2图重命名，不宣称真实产品严格像素验收通过。未合并、未推送。
