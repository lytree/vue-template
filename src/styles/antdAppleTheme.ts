/**
 * AntD v5 ConfigProvider 主题映射：「AntD 组件设计方案 + 雾白紫苹果样式令牌」
 *
 * 本文件不依赖 antd 包（纯 TS 常量，Vue / React 工程均可直接 import）：
 *  - 后端若使用 React antd v5：
 *      import { ConfigProvider, theme as antdTheme } from 'antd'
 *      import { antdAppleTheme, antdAppleDarkOverrides } from './styles/antdAppleTheme'
 *      <ConfigProvider theme={{ ...antdAppleTheme, algorithm: isDark ? antdTheme.darkAlgorithm : undefined }}>
 *        <ConfigProvider theme={isDark ? antdAppleDarkOverrides : {}}>…</ConfigProvider>
 *      </ConfigProvider>
 *    （或直接合并 token / components，见 STYLE-SYSTEM.md §6）
 *  - 当前 Vue 模板自研组件 / vxe-table 使用同名映射生成的 CSS 变量
 *    （见 src/styles/platforms.scss 的 .platform-antd-saas）。
 *
 * 色调：亮色雾白（#F6F5F8 画布）+ 雾紫主色（#7664A0）；
 *       深色黑色暗底（#121212 画布、#212121 卡片）+ 淡紫强调色（#C0B2E5，深字 #23212B）。
 */

export const appleToken = {
  // 颜色（浅色雾白紫令牌）
  colorPrimary: '#7664a0',
  colorPrimaryHover: '#69568f',
  colorPrimaryActive: '#594777',
  colorInfo: '#7664a0',
  colorLink: '#5b4a83',
  colorLinkHover: '#5b4a83',
  colorLinkActive: '#594777',
  colorSuccess: '#176b50',
  colorWarning: '#8a5108',
  colorError: '#b33350',
  colorTextBase: '#23212b',
  colorText: '#23212b',
  colorTextSecondary: '#625c71',
  colorTextTertiary: '#80798d',
  colorBgLayout: '#f6f5f8', // 雾白画布
  colorBgContainer: '#ffffff',
  colorBgElevated: '#ffffff',
  colorBgSpotlight: '#3e354e',
  colorBorder: '#ded9e6',
  colorBorderSecondary: '#e7e3ee',
  colorFillSecondary: 'rgba(98, 92, 113, 0.08)',
  colorFillTertiary: 'rgba(98, 92, 113, 0.06)',
  colorPrimaryBg: '#f1ecfa',
  colorPrimaryBgHover: '#eee7f8',
  colorPrimaryBorder: '#dcd2ef',
  colorPrimaryTextHover: '#69568f',
  colorPrimaryTextActive: '#594777',
  // 字体 / 圆角 / 阴影 / 动效（苹果令牌）
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'PingFang SC', 'Noto Sans SC', sans-serif",
  borderRadius: 8,
  borderRadiusSM: 6,
  borderRadiusLG: 10,
  borderRadiusOuter: 8,
  boxShadow: '0 2px 8px rgba(35, 33, 43, 0.04), 0 8px 24px rgba(35, 33, 43, 0.04)',
  boxShadowSecondary: '0 12px 32px rgba(35, 33, 43, 0.09), 0 2px 8px rgba(35, 33, 43, 0.05)',
  boxShadowTertiary: '0 1px 2px rgba(35, 33, 43, 0.04)',
  motionDurationFast: '0.1s',
  motionDurationMid: '0.2s',
  motionDurationSlow: '0.3s',
  motionEaseInOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  motionEaseOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as const

/** AntD 组件规范尺寸（保持 AntD 原值，不套用 Apple 移动端 44px 控件） */
export const antdComponentMetrics = {
  controlHeight: 32,
  controlHeightSM: 24,
  controlHeightLG: 40,
  fontSize: 14,
  fontSizeLG: 16,
  fontSizeSM: 12,
  lineHeight: 22 / 14, // 1.57142857，AntD 原生行高比
  paddingXXS: 4,
  paddingXS: 8,
  paddingSM: 12,
  padding: 16,
  paddingMD: 20,
  paddingLG: 24,
  paddingXL: 32,
  marginXXS: 4,
  marginXS: 8,
  marginSM: 12,
  margin: 16,
  marginLG: 24,
  marginXL: 32,
} as const

export const antdAppleTheme = {
  token: {
    ...antdComponentMetrics,
    ...appleToken,
  },
  components: {
    Button: {
      controlHeight: 32,
      controlHeightSM: 24,
      controlHeightLG: 40,
      primaryShadow: 'none',
      defaultShadow: 'none',
      fontWeight: 400,
      borderRadius: 8,
    },
    Input: {
      activeShadow: '0 0 0 4px rgba(119, 96, 159, 0.18)', // 雾紫 focus ring
      hoverBorderColor: '#7664a0',
      activeBorderColor: '#7664a0',
      controlHeight: 32,
    },
    Table: {
      headerBg: '#f6f5f8', // 雾白表头
      headerColor: '#23212b',
      headerSplitColor: '#e7e3ee',
      rowHoverBg: 'rgba(118, 100, 160, 0.06)',
      borderColor: '#e7e3ee',
      cellPaddingBlock: 16,
      cellPaddingInline: 16,
      cellFontSize: 14,
    },
    Card: {
      paddingLG: 24,
      borderRadiusLG: 12, // 苹果卡片圆角
      boxShadowTertiary: '0 2px 8px rgba(35, 33, 43, 0.04)',
    },
    Modal: {
      borderRadiusLG: 14,
      titleFontSize: 17,
      paddingContentHorizontalLG: 24,
    },
    Drawer: {
      borderRadiusLG: 14,
      paddingLG: 24,
    },
    Menu: {
      itemBorderRadius: 8,
      itemSelectedBg: '#f1ecfa',
      itemSelectedColor: '#5b4a83',
      itemHoverBg: '#eeedf3',
      activeBarBorderWidth: 0, // 去掉 AntD 竖向亮条，改圆润淡紫底选中
      darkItemBg: '#121212',
      darkItemSelectedBg: '#3e354e',
      darkItemSelectedColor: '#d0c4ed',
    },
    Tabs: {
      itemSelectedColor: '#7664a0',
      inkBarColor: '#7664a0',
      horizontalMargin: '0 0 16px 0',
    },
    Form: {
      labelFontSize: 14,
      itemMarginBottom: 24,
      verticalLabelPadding: '0 0 8px 0',
    },
    Pagination: {
      itemSize: 32,
      borderRadius: 8,
      colorPrimary: '#7664a0',
    },
    Tag: {
      borderRadiusSM: 6,
      defaultBg: '#eeedf3',
    },
  },
} as const

/**
 * 深色（黑色暗底 + 淡紫强调色）覆盖项 —— 与 antdTheme.darkAlgorithm 搭配，
 * 需在 antdAppleTheme 之后再次传入 ConfigProvider 合并，保证覆盖算法生成的色值。
 * 注意：暗色主按钮为浅淡紫 #C0B2E5，必须把主按钮文字改为深雾墨 #23212B（primaryColor）。
 */
export const antdAppleDarkOverrides = {
  token: {
    colorPrimary: '#c0b2e5',
    colorPrimaryHover: '#d0c4ed',
    colorPrimaryActive: '#b0a0d9',
    colorPrimaryBg: '#3e354e',
    colorPrimaryBgHover: '#504263',
    colorPrimaryBorder: '#504263',
    colorLink: '#d0c4ed',
    colorLinkHover: '#d0c4ed',
    colorLinkActive: '#c0b2e5',
    colorInfo: '#c0b2e5',
    colorSuccess: '#7ad3b1',
    colorWarning: '#f4c279',
    colorError: '#ff9db1',
    colorText: '#ededed',
    colorTextSecondary: '#b8b3c4',
    colorTextTertiary: '#8d879b',
    colorBgLayout: '#121212',
    colorBgContainer: '#212121',
    colorBgElevated: '#2b2930',
    colorBorder: '#3e3948',
    colorBorderSecondary: '#2b2930',
  },
  components: {
    Button: {
      primaryColor: '#23212b', // 浅淡紫底必须配深雾墨字，对比度 8.11:1
      primaryShadow: 'none',
      defaultShadow: 'none',
      defaultBg: '#191919',
      defaultBorderColor: '#3e3948',
    },
    Table: {
      headerBg: '#121212',
      headerColor: '#ededed',
      headerSplitColor: '#2b2930',
      rowHoverBg: 'rgba(192, 178, 229, 0.12)',
      borderColor: '#2b2930',
    },
    Menu: {
      itemSelectedBg: '#3e354e',
      itemSelectedColor: '#d0c4ed',
      itemHoverBg: '#191919',
    },
    Tabs: {
      itemSelectedColor: '#d0c4ed',
      inkBarColor: '#c0b2e5',
    },
    Input: {
      activeShadow: '0 0 0 4px rgba(192, 178, 229, 0.22)',
      hoverBorderColor: '#c0b2e5',
      activeBorderColor: '#c0b2e5',
    },
  },
} as const

/**
 * 生成可直接传给 AntD v5 `<ConfigProvider theme={...}>` 的完整主题对象。
 * 不传 algorithm 参数时仅返回纯 token 配置；React 工程配合 antd 算法调用：
 *   theme={{ ...getAntdAppleTheme(isDark), algorithm: isDark ? theme.darkAlgorithm : undefined }}
 * 注意：algorithm 字段由调用方按需挂载（本文件零依赖 antd 包）。
 */
export function getAntdAppleTheme(isDark = false) {
  if (!isDark) return antdAppleTheme
  const darkComponents = antdAppleDarkOverrides.components as Record<string, Record<string, unknown>>
  const baseComponents = antdAppleTheme.components as Record<string, Record<string, unknown>>
  const mergedComponents: Record<string, Record<string, unknown>> = { ...baseComponents }
  for (const key of Object.keys(darkComponents)) {
    mergedComponents[key] = { ...baseComponents[key], ...darkComponents[key] }
  }
  return {
    token: { ...antdAppleTheme.token, ...antdAppleDarkOverrides.token },
    components: mergedComponents,
  }
}
