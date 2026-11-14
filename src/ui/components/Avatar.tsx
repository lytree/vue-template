import { computed, defineComponent, onMounted, ref, type PropType, type Ref, type VNode } from 'vue'
import { createContext, cx, dataAttr } from '../core'
import s from './Avatar.module.scss'

export type AvatarShape = 'circle' | 'square'
export type AvatarSize = 'sm' | 'md' | 'lg' | number
export type AvatarLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

interface AvatarContextValue {
  status: Ref<AvatarLoadingStatus>
  setStatus: (status: AvatarLoadingStatus) => void
  size: Ref<AvatarSize>
  shape: Ref<AvatarShape>
}

const AvatarCtx = createContext<AvatarContextValue>('Avatar')

/** 数字尺寸时字号按 40% 缩放（AntD 的视觉比例） */
function sizeStyleOf(size: AvatarSize) {
  if (typeof size !== 'number') return undefined
  return {
    width: `${size}px`,
    height: `${size}px`,
    fontSize: `${Math.round(size * 0.4)}px`,
  }
}

/**
 * Avatar —— 转译自 Base UI `Avatar`。
 *
 * part 结构：Root / Image / Fallback
 *  • Image 加载完成前 `opacity: 0`，Fallback 始终垫在下面 →
 *    加载过程中先看到文字/图标，不会闪白；加载失败则一直显示 Fallback
 *  • onError 自动把内部状态切到 `error`，并同步给外部 onLoadingStatusChange
 */
const AvatarRoot = defineComponent({
  name: 'UIAvatarRoot',
  props: {
    size: { type: [String, Number] as PropType<AvatarSize>, default: 'md' },
    shape: { type: String as PropType<AvatarShape>, default: 'circle' },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'span' },
  },
  setup(props, { slots, attrs }) {
    const status = ref<AvatarLoadingStatus>('idle')

    AvatarCtx.provide({
      status,
      setStatus: (next) => {
        status.value = next
      },
      size: computed(() => props.size),
      shape: computed(() => props.shape),
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          class={cx(
            s.avatar,
            typeof props.size === 'string' && s[`size${camel(props.size)}`],
            s[`shape${camel(props.shape)}`],
            attrs.class as string,
          )}
          style={[sizeStyleOf(props.size), attrs.style as any]}
          data-status={status.value}
          data-shape={props.shape}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const AvatarImage = defineComponent({
  name: 'UIAvatarImage',
  props: {
    src: { type: String, default: undefined },
    srcSet: { type: String, default: undefined },
    alt: { type: String, default: '' },
    crossOrigin: { type: String as PropType<'anonymous' | 'use-credentials' | ''>, default: undefined },
    referrerPolicy: { type: String, default: undefined },
    onLoadingStatusChange: {
      type: Function as PropType<(status: AvatarLoadingStatus) => void>,
      default: undefined,
    },
  },
  setup(props, { attrs }) {
    const ctx = AvatarCtx.inject()

    function report(next: AvatarLoadingStatus): void {
      ctx.setStatus(next)
      props.onLoadingStatusChange?.(next)
    }

    onMounted(() => {
      if (props.src) report('loading')
    })

    return () => {
      const userLoad = attrs.onLoad as ((event: Event) => void) | undefined
      const userError = attrs.onError as ((event: Event) => void) | undefined

      return (
        <img
          {...attrs}
          class={cx(s.image, attrs.class as string)}
          src={props.src}
          srcset={props.srcSet}
          alt={props.alt}
          crossorigin={props.crossOrigin}
          referrerpolicy={props.referrerPolicy as any}
          data-status={ctx.status.value}
          data-loaded={dataAttr(ctx.status.value === 'loaded')}
          data-error={dataAttr(ctx.status.value === 'error')}
          onLoad={(event: Event) => {
            userLoad?.(event)
            report('loaded')
          }}
          onError={(event: Event) => {
            userError?.(event)
            report('error')
          }}
        />
      )
    }
  },
})

const AvatarFallback = defineComponent({
  name: 'UIAvatarFallback',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'span' },
  },
  setup(props, { slots, attrs }) {
    const ctx = AvatarCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          class={cx(s.fallback, attrs.class as string)}
          data-status={ctx.status.value}
          aria-hidden={ctx.status.value === 'loaded' ? true : undefined}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

/**
 * AvatarGroup —— 头像组，重叠排列，超出 `max` 显示 `+N`。
 */
export const AvatarGroup = defineComponent({
  name: 'UIAvatarGroup',
  props: {
    max: { type: Number, default: 4 },
    size: { type: [String, Number] as PropType<AvatarSize>, default: 'md' },
    shape: { type: String as PropType<AvatarShape>, default: 'circle' },
    /** 重叠的像素数 */
    overlap: { type: Number, default: 8 },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const children = (slots.default?.() ?? []) as VNode[]
      const overflow = props.max > 0 && children.length > props.max
      const shown = overflow ? children.slice(0, Math.max(props.max - 1, 0)) : children
      const rest = children.length - shown.length
      const extra = overflow && rest > 0

      return (
        <div
          {...attrs}
          class={cx(
            s.group,
            typeof props.size === 'string' && s[`size${camel(props.size)}`],
            s[`shape${camel(props.shape)}`],
            attrs.class as string,
          )}
          style={[{ '--avatar-overlap': `${props.overlap}px` }, attrs.style as any]}
        >
          {shown.map((child, index) => (
            <span class={s.groupItem} key={index}>
              {child}
            </span>
          ))}
          {extra ? (
            <span class={cx(s.groupItem, s.groupRest)} title={`+${rest}`}>
              +{rest}
            </span>
          ) : null}
        </div>
      )
    }
  },
})

/** 声明式组合：`<Avatar.Root><Avatar.Image /><Avatar.Fallback /></Avatar.Root>` */
export const Avatar = {
  Root: AvatarRoot,
  Image: AvatarImage,
  Fallback: AvatarFallback,
} as const

export { AvatarRoot, AvatarImage, AvatarFallback }
