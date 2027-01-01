# V19 专属设计候选 · Web 历史原图、折纸盒、静态网格

基于 V18 a72c01a0b35cd0375f476acee9d74d75a6f801f9、实际 Fenbi V1.X ebe8c6d006474332456d3d7e0705b2012e69aa6e；学习端 VisualImageReview.tsx、VisualCubeReview.tsx、VisualMeshReview.tsx 及对应 features/learning 纯算法。模板 visual-review-pure 中只保留用户项目纯内存计算：visual-cube-net.ts 截至 verifyCubePayload 之前；visual-image-review.ts 截至 RecordGate 之前；visual-local-mesh.ts 截至本地候选基础校验、排除文件读取；visual-mesh-review.ts 从 meshProjector 开始、仅纯投影；visual-mesh-solid.ts 与 visual-mesh-prism.ts 全部为纯几何证明。没有复用实际记录绑定、URL、网络请求、哈希签名校验或题图读取。

- Web-65-19 图推图片：固定 SVG 合成原图/对照图，旋转90°、水平/垂直翻转、框选裁剪、线/笔迹、透明度/移动叠加、撤销/重做/复位；换图和关闭重置；模拟来源异常仅回退普通解析，不冒充历史图。
- Web-66-20 立体图形：源内固定正方体展开图六面和箭头，复用真实纯折叠计算、两轴旋转与手动滑杆/展开/折起/动画播放暂停；关闭或来源变化停止并恢复默认；仅合成固定示例，不是已验真实历史场景。
- Web-67-21 复杂静态模型：固定长方体、凹正交柱及开放网格，使用源内纯正交投影、闭合凸体/凹柱证明、视线消隐顺序；只有证明通过可切换实体消隐；不明确视角回退原线框，开放模型无实体消隐入口。仅合成样本，未验证、下载或发布真实网格。

2027-01-01 20:20 定向 Vitest 4/4（原图变换/裁剪、六面折叠、凸体/凹柱/开放网格的线框降级、实际模板稳定ID入口），TypeScript tsc --noEmit exit 0。新增3源码状态，V4–V19累计40个。未抓图、未生产 build、未使用实际历史题或原图、未做真实冻结验证或产品全量回归。冻结V1–V3、原109清单、57/109真实参考候选、严格产品验收0/109不变。