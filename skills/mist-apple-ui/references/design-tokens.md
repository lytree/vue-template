# Apple HIG 独立语义令牌

Apple 标准示例由项目适配而非 Apple 私有色值。与宿主调色板正交，MIST 雾白紫可选。
| 角色 | 浅色 | 深色 |
|---|---|---|
| primary | #0062CE | #8FC4FF |
| hover | #0055B8 | #A6D1FF |
| pressed | #00479E | #79B6F1 |
| on-primary | #FFFFFF | #15202B |
| link | #005ABF | #8FC4FF |
| focus | #0062CE | #99C9FF |
| tint | #E3EFFD | #263B51 |
| highlight | #D8E7FA | #35495D |
| text | #1C1C1E | #F2F2F7 |
| muted | #58585F | #B9B9C0 |
| canvas | #F2F2F7 | #1C1C1E |
| card | #FFFFFF | #2C2C2E |
| well | #E5E5EA | #242426 |
| border | #D1D1D6 | #48484A |
| outline | #76767F | #8D8D96 |
| success | #176B40 | #9AD5AC |
| warning | #875300 | #F3C687 |
| danger | #B42331 | #F3A7AD |
| info | #0062CE | #A7C8FF |

构建从 `src/styles/apple-hig.scss` 同步 Web 的 --mist-*（历史模板别名）、--apple-*、--ui-* 及 Android resources/Compose。使用系统字体栈，正文 17sp/rem（桌面 13–14px），标题 22/28/34，说明 12/13，间距 4/8/12/16/20/24/32，圆角连续。正常文字对比 4.5:1，描边/焦点 3:1，实际组合须再验。
