import { computed, ref, type CSSProperties, type Ref } from 'vue'
import { arrow, autoUpdate, flip, hide, offset, shift, size, useFloating } from '@floating-ui/vue'
import type { Placement } from '@floating-ui/dom'
import type { Align, Side } from './types'

export interface PositionOptions {
  open: Readonly<Ref<boolean>>
  side?: Ref<Side>
  align?: Ref<Align>
  sideOffset?: Ref<number>
  alignOffset?: Ref<number>
  /** 与视口边缘的最小间距 */
  collisionPadding?: Ref<number>
  /** 是否跟随参考元素滚动/缩放（默认开） */
  followReference?: Ref<boolean>
  /** Match the anchor width while respecting the collision boundary. */
  matchReferenceWidth?: boolean
}

export interface PositionReturn {
  reference: Ref<HTMLElement | null>
  floating: Ref<HTMLElement | null>
  arrowEl: Ref<HTMLElement | null>
  /** 实际生效的边（flip 之后可能与请求的不同） */
  side: Readonly<Ref<Side>>
  align: Readonly<Ref<Align>>
  floatingStyles: Readonly<Ref<CSSProperties>>
  arrowStyles: Readonly<Ref<CSSProperties>>
  isPositioned: Readonly<Ref<boolean>>
  /** 参考元素被滚动容器完全遮挡时为 true → 对应 data-anchor-hidden */
  anchorHidden: Readonly<Ref<boolean>>
  update: () => void
}

const STATIC_SIDE: Record<Side, Side> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right',
}

/**
 * 定位层 —— 转译 Base UI 依赖 Floating UI 的定位逻辑。
 *
 * 刻意设置 `transform: false`：让 Floating UI 输出 `left/top` 而不是 `transform`。
 * 原因是 transform 要留给各弹层的进场动画（scale / translate），
 * 两者挤在同一个属性上会导致动画覆盖定位，弹层直接被甩到 (0,0)。
 */
export function usePosition(options: PositionOptions): PositionReturn {
  const reference = ref<HTMLElement | null>(null)
  const floating = ref<HTMLElement | null>(null)
  const arrowEl = ref<HTMLElement | null>(null)

  const side = options.side ?? ref<Side>('bottom')
  const align = options.align ?? ref<Align>('center')
  const sideOffset = options.sideOffset ?? ref(8)
  const alignOffset = options.alignOffset ?? ref(0)
  const collisionPadding = options.collisionPadding ?? ref(8)
  const followReference = options.followReference ?? ref(true)

  const placement = computed<Placement>(() =>
    align.value === 'center' ? side.value : (`${side.value}-${align.value}` as Placement),
  )

  const middleware = computed(() => [
    offset({ mainAxis: sideOffset.value, crossAxis: alignOffset.value }),
    flip({ padding: collisionPadding.value, fallbackAxisSideDirection: 'end' as const }),
    shift({ padding: collisionPadding.value }),
    size({
      padding: collisionPadding.value,
      apply({ availableWidth, availableHeight, elements, rects }) {
        Object.assign(elements.floating.style, {
          maxWidth: `${Math.max(0, availableWidth)}px`,
          maxHeight: `${Math.max(0, availableHeight)}px`,
          ...(options.matchReferenceWidth ? {
            width: `${Math.max(0, Math.min(rects.reference.width, availableWidth))}px`,
          } : {}),
        })
        if (options.matchReferenceWidth) {
          elements.floating.style.setProperty('--ui-available-height', `${Math.max(0, availableHeight)}px`)
        }
      },
    }),
    arrowEl.value ? arrow({ element: arrowEl.value, padding: 6 }) : undefined,
    hide({ strategy: 'referenceHidden' }),
  ].filter(Boolean) as never)

  const { floatingStyles, placement: actualPlacement, middlewareData, isPositioned, update } = useFloating(
    reference,
    floating,
    {
      placement,
      middleware,
      strategy: 'fixed',
      transform: false,
      whileElementsMounted: followReference.value ? autoUpdate : undefined,
    },
  )

  const actualSide = computed<Side>(() => actualPlacement.value.split('-')[0] as Side)
  const actualAlign = computed<Align>(() => (actualPlacement.value.split('-')[1] as Align | undefined) ?? 'center')

  const arrowStyles = computed<CSSProperties>(() => {
    const data = middlewareData.value.arrow
    if (!data) return {}
    const style: CSSProperties = { position: 'absolute' }
    if (data.x != null) style.left = `${data.x}px`
    if (data.y != null) style.top = `${data.y}px`
    // 把「贴边的那条边」压到容器外沿，箭头才能露出来
    style[STATIC_SIDE[actualSide.value]] = 'calc(var(--ui-arrow-size, 10px) / -2)'
    return style
  })

  const anchorHidden = computed(() => Boolean(middlewareData.value.hide?.referenceHidden))

  return {
    reference,
    floating,
    arrowEl,
    side: actualSide,
    align: actualAlign,
    floatingStyles: floatingStyles as Readonly<Ref<CSSProperties>>,
    arrowStyles,
    isPositioned,
    anchorHidden,
    update,
  }
}
