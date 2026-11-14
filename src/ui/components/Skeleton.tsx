import { computed, defineComponent, type PropType } from 'vue'
import { cx, dataAttr } from '../core'
import s from './Skeleton.module.scss'

export type SkeletonVariant = 'text' | 'rect' | 'circle' | 'button'
export type SkeletonAnimation = 'wave' | 'pulse'
export type SkeletonSize = number | string

export interface SkeletonParagraphConfig {
  rows?: number
  /** 单值时作用于最后一行；数组时逐行对应 */
  width?: SkeletonSize | SkeletonSize[]
}

export interface SkeletonTitleConfig {
  width?: SkeletonSize
}

export interface SkeletonAvatarConfig {
  size?: SkeletonSize
  shape?: 'circle' | 'square'
}

/** SCSS Modules 配置为 camelCaseOnly：`variant-text` → `variantText` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

const toSize = (value?: SkeletonSize): string | undefined =>
  typeof value === 'number' ? `${value}px` : value

/**
 * SkeletonItem —— 单个占位块。
 *
 * 独立可用（`<SkeletonItem variant="circle" />`），也是 `<Skeleton>` 内部的原子。
 * 尺寸既接受数字（自动补 px）也接受任意 CSS 长度。
 */
export const SkeletonItem = defineComponent({
  name: 'UISkeletonItem',
  props: {
    variant: { type: String as PropType<SkeletonVariant>, default: 'text' },
    width: { type: [String, Number] as PropType<SkeletonSize>, default: undefined },
    height: { type: [String, Number] as PropType<SkeletonSize>, default: undefined },
    round: { type: Boolean, default: false },
    animated: { type: Boolean, default: false },
    animation: { type: String as PropType<SkeletonAnimation>, default: 'wave' },
  },
  setup(props, { attrs }) {
    return () => (
      <div
        {...attrs}
        class={cx(
          s.item,
          s[`variant${camel(props.variant)}`],
          props.round && s.round,
          props.animated && props.animation === 'wave' && s.wave,
          props.animated && props.animation === 'pulse' && s.pulse,
          attrs.class as string,
        )}
        style={[
          { width: toSize(props.width), height: toSize(props.height) },
          attrs.style as any,
        ]}
        aria-hidden="true"
        data-variant={props.variant}
      />
    )
  },
})

/**
 * Skeleton —— 骨架屏。
 *
 * 两种用法：
 *  • 简单块：`<Skeleton variant="circle" width={48} height={48} />`
 *  • 复合结构：`avatar` / `title` / `paragraph`（最后一行 60% 宽）
 *
 * `loading === false` 时**不渲染任何占位**，直接透出默认插槽的真实内容，
 * 这让「加载中 → 已加载」的切换只需要改一个 prop。
 */
export const Skeleton = defineComponent({
  name: 'UISkeleton',
  props: {
    loading: { type: Boolean, default: true },
    animated: { type: Boolean, default: false },
    animation: { type: String as PropType<SkeletonAnimation>, default: 'wave' },
    variant: { type: String as PropType<SkeletonVariant>, default: 'text' },
    width: { type: [String, Number] as PropType<SkeletonSize>, default: undefined },
    height: { type: [String, Number] as PropType<SkeletonSize>, default: undefined },
    /** > 0 时按文本行渲染（无需开启 paragraph） */
    rows: { type: Number, default: 0 },
    round: { type: Boolean, default: false },
    avatar: {
      type: [Boolean, Object] as PropType<boolean | SkeletonAvatarConfig>,
      default: false,
    },
    title: {
      type: [Boolean, Object] as PropType<boolean | SkeletonTitleConfig>,
      default: false,
    },
    paragraph: {
      type: [Boolean, Object] as PropType<boolean | SkeletonParagraphConfig>,
      default: false,
    },
  },
  setup(props, { slots, attrs }) {
    const avatarConfig = computed<SkeletonAvatarConfig>(() =>
      typeof props.avatar === 'object' ? props.avatar : {},
    )
    const titleConfig = computed<SkeletonTitleConfig>(() =>
      typeof props.title === 'object' ? props.title : {},
    )
    const paragraphConfig = computed<SkeletonParagraphConfig>(() =>
      typeof props.paragraph === 'object' ? props.paragraph : {},
    )

    const rowsCount = computed(() => {
      if (props.paragraph) return paragraphConfig.value.rows ?? props.rows ?? 3
      return props.rows
    })

    const hasComposite = computed(
      () =>
        Boolean(props.avatar) ||
        Boolean(props.title) ||
        Boolean(props.paragraph) ||
        props.rows > 0,
    )

    function rowWidth(index: number): SkeletonSize | undefined {
      const width = paragraphConfig.value.width
      if (Array.isArray(width)) return width[index]
      // 单值宽度只作用于最后一行，其余行撑满
      if (index === rowsCount.value - 1) return width ?? '60%'
      return undefined
    }

    const itemCommon = computed(() => ({
      animated: props.animated,
      animation: props.animation,
    }))

    return () => {
      if (!props.loading) return slots.default?.() ?? null

      const avatarSize = toSize(avatarConfig.value.size ?? 40)
      const avatarShape = avatarConfig.value.shape ?? 'circle'

      const content = (
        <div class={s.content}>
          {props.title ? (
            <SkeletonItem
              class={s.title}
              variant="text"
              width={toSize(titleConfig.value.width ?? '38%')}
              height={20}
              {...itemCommon.value}
            />
          ) : null}

          {rowsCount.value > 0 ? (
            <div class={s.paragraph}>
              {Array.from({ length: rowsCount.value }, (_, index) => (
                <SkeletonItem
                  key={index}
                  variant="text"
                  width={toSize(rowWidth(index))}
                  {...itemCommon.value}
                />
              ))}
            </div>
          ) : null}

          {!hasComposite.value ? (
            <SkeletonItem
              variant={props.variant}
              width={toSize(props.width)}
              height={toSize(props.height)}
              round={props.round}
              {...itemCommon.value}
            />
          ) : null}
        </div>
      )

      return (
        <div
          {...attrs}
          class={cx(s.skeleton, attrs.class as string)}
          aria-busy="true"
          aria-live="polite"
          data-animated={dataAttr(props.animated)}
          data-animation={props.animation}
        >
          {props.avatar ? (
            <SkeletonItem
              class={s.avatar}
              variant={avatarShape === 'square' ? 'rect' : 'circle'}
              width={avatarSize}
              height={avatarSize}
              {...itemCommon.value}
            />
          ) : null}
          {content}
        </div>
      )
    }
  },
})
