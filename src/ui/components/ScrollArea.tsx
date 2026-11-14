import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  type PropType,
} from 'vue'
import { cx, dataAttr } from '../core'
import s from './ScrollArea.module.scss'

/**
 * ScrollArea —— 转译自 Base UI `ScrollArea`。
 *
 * 关键点：**只隐藏原生滚动条，不接管滚动**。
 *  • viewport 仍然是原生 `overflow: auto` 容器
 *  • wheel / 触控板 / 触屏 / 键盘 / 惯性滚动全部由浏览器负责
 *  • 自定义滚动条只是「指示器 + 拖动代理」，拖动时写 scrollTop / scrollLeft
 *
 * 尺寸变化（内容增减、容器缩放）由 ResizeObserver + MutationObserver
 * 双重监听，溢出消失时滚动条自动隐藏。
 */

export type ScrollAreaType = 'auto' | 'always' | 'hover'

type Axis = 'x' | 'y'

const MIN_THUMB = 24

interface Metrics {
  vOverflow: boolean
  hOverflow: boolean
  vSize: number
  hSize: number
  vOffset: number
  hOffset: number
}

export const ScrollArea = defineComponent({
  name: 'UIScrollArea',
  inheritAttrs: false,
  props: {
    /** auto：滚动/悬浮时出现；always：常驻；hover：仅悬浮出现 */
    type: { type: String as PropType<ScrollAreaType>, default: 'auto' },
    /** 停止滚动后滚动条延迟隐藏（auto 模式） */
    scrollHideDelay: { type: Number, default: 600 },
    /** 让 viewport 可聚焦，从而支持原生键盘滚动 */
    focusable: { type: Boolean, default: false },
    /** 给 viewport 的额外 class（用于定制内边距等） */
    viewportClass: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const rootRef = ref<HTMLElement | null>(null)
    const viewportRef = ref<HTMLElement | null>(null)
    const contentRef = ref<HTMLElement | null>(null)

    const metrics = ref<Metrics>({
      vOverflow: false,
      hOverflow: false,
      vSize: 0,
      hSize: 0,
      vOffset: 0,
      hOffset: 0,
    })
    const hovering = ref(false)
    const scrolling = ref(false)
    const dragging = ref<Axis | null>(null)

    let hideTimer: number | undefined
    let resizeObserver: ResizeObserver | null = null
    let mutationObserver: MutationObserver | null = null

    function update(): void {
      const el = viewportRef.value
      if (!el) return
      const { scrollHeight, clientHeight, scrollTop, scrollWidth, clientWidth, scrollLeft } = el
      const maxY = scrollHeight - clientHeight
      const maxX = scrollWidth - clientWidth
      const vOverflow = maxY > 1
      const hOverflow = maxX > 1
      const vSize = vOverflow
        ? Math.min(clientHeight, Math.max(MIN_THUMB, (clientHeight / scrollHeight) * clientHeight))
        : 0
      const hSize = hOverflow
        ? Math.min(clientWidth, Math.max(MIN_THUMB, (clientWidth / scrollWidth) * clientWidth))
        : 0

      metrics.value = {
        vOverflow,
        hOverflow,
        vSize,
        hSize,
        vOffset: maxY > 0 ? (scrollTop / maxY) * Math.max(0, clientHeight - vSize) : 0,
        hOffset: maxX > 0 ? (scrollLeft / maxX) * Math.max(0, clientWidth - hSize) : 0,
      }
    }

    function onScroll(): void {
      update()
      if (props.type === 'always') return
      scrolling.value = true
      if (hideTimer !== undefined) window.clearTimeout(hideTimer)
      hideTimer = window.setTimeout(() => {
        scrolling.value = false
      }, props.scrollHideDelay)
    }

    function startDrag(axis: Axis) {
      return (event: PointerEvent): void => {
        if (event.button !== 0) return
        const el = viewportRef.value
        if (!el) return
        event.preventDefault()
        event.stopPropagation()

        dragging.value = axis
        const startPos = axis === 'y' ? event.clientY : event.clientX
        const startScroll = axis === 'y' ? el.scrollTop : el.scrollLeft
        const max = axis === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth
        const track = axis === 'y' ? el.clientHeight : el.clientWidth
        const thumb = axis === 'y' ? metrics.value.vSize : metrics.value.hSize
        const ratio = max / Math.max(1, track - thumb)

        const onMove = (moveEvent: PointerEvent): void => {
          const delta = (axis === 'y' ? moveEvent.clientY : moveEvent.clientX) - startPos
          const next = startScroll + delta * ratio
          if (axis === 'y') el.scrollTop = next
          else el.scrollLeft = next
        }

        const onUp = (): void => {
          dragging.value = null
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onUp)
        }

        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
      }
    }

    function jumpTo(axis: Axis) {
      return (event: PointerEvent): void => {
        if (event.target !== event.currentTarget) return
        const el = viewportRef.value
        if (!el) return
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
        const ratio =
          axis === 'y'
            ? (event.clientY - rect.top) / Math.max(1, rect.height)
            : (event.clientX - rect.left) / Math.max(1, rect.width)
        const max = axis === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth
        const next = Math.max(0, Math.min(max, ratio * max))
        if (axis === 'y') el.scrollTop = next
        else el.scrollLeft = next
      }
    }

    const showV = computed(() => {
      if (!metrics.value.vOverflow) return false
      if (props.type === 'always') return true
      if (dragging.value === 'y') return true
      if (props.type === 'hover') return hovering.value
      return hovering.value || scrolling.value
    })

    const showH = computed(() => {
      if (!metrics.value.hOverflow) return false
      if (props.type === 'always') return true
      if (dragging.value === 'x') return true
      if (props.type === 'hover') return hovering.value
      return hovering.value || scrolling.value
    })

    onMounted(() => {
      update()
      nextTick(update)

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => update())
        if (viewportRef.value) resizeObserver.observe(viewportRef.value)
        if (contentRef.value) resizeObserver.observe(contentRef.value)
      }
      if (typeof MutationObserver !== 'undefined' && contentRef.value) {
        mutationObserver = new MutationObserver(() => update())
        mutationObserver.observe(contentRef.value, {
          childList: true,
          subtree: true,
          characterData: true,
        })
      }
      window.addEventListener('resize', update)
    })

    onBeforeUnmount(() => {
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
      window.removeEventListener('resize', update)
      if (hideTimer !== undefined) window.clearTimeout(hideTimer)
    })

    return () => (
      <div
        {...attrs}
        ref={rootRef}
        class={cx(s.root, attrs.class as string)}
        data-type={props.type}
        data-dragging={dataAttr(dragging.value !== null)}
        onPointerenter={() => {
          hovering.value = true
        }}
        onPointerleave={() => {
          if (!dragging.value) hovering.value = false
        }}
      >
        <div
          ref={viewportRef}
          class={cx(s.viewport, props.viewportClass)}
          tabindex={props.focusable ? 0 : undefined}
          onScroll={onScroll}
        >
          <div ref={contentRef} class={s.content}>
            {slots.default?.()}
          </div>
        </div>

        <div
          class={s.barY}
          data-visible={dataAttr(showV.value)}
          data-dragging={dataAttr(dragging.value === 'y')}
          onPointerdown={jumpTo('y')}
          aria-hidden="true"
        >
          <div
            class={s.thumbY}
            style={{
              height: `${metrics.value.vSize}px`,
              transform: `translateY(${metrics.value.vOffset}px)`,
            }}
            onPointerdown={startDrag('y')}
          />
        </div>

        <div
          class={s.barX}
          data-visible={dataAttr(showH.value)}
          data-dragging={dataAttr(dragging.value === 'x')}
          onPointerdown={jumpTo('x')}
          aria-hidden="true"
        >
          <div
            class={s.thumbX}
            style={{
              width: `${metrics.value.hSize}px`,
              transform: `translateX(${metrics.value.hOffset}px)`,
            }}
            onPointerdown={startDrag('x')}
          />
        </div>
      </div>
    )
  },
})
