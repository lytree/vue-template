import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type VNode,
} from 'vue'
import { cx, dataAttr } from '../core'
import s from './Carousel.module.scss'

export type CarouselEffect = 'slide' | 'fade'

export interface CarouselItemData {
  key?: string | number
  src?: string
  alt?: string
  content?: string | VNode
}

/**
 * Carousel —— 走马灯。
 *
 * 位移用 transform 实现（slide），fade 则叠放 + 透明度。
 * 首尾循环时不克隆节点，而是**临时关闭过渡**做一次瞬跳（`noTransition`）：
 * 这样既不会从最后一张反向滑过整条轨道，也不需要额外的占位节点。
 */
export const Carousel = defineComponent({
  name: 'UICarousel',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<CarouselItemData[]>, default: undefined },
    autoplay: { type: Boolean, default: false },
    interval: { type: Number, default: 3000 },
    pauseOnHover: { type: Boolean, default: true },
    dots: { type: Boolean, default: true },
    arrows: { type: Boolean, default: false },
    loop: { type: Boolean, default: true },
    vertical: { type: Boolean, default: false },
    effect: { type: String as PropType<CarouselEffect>, default: 'slide' },
    initialIndex: { type: Number, default: 0 },
    height: { type: [Number, String] as PropType<number | string>, default: undefined },
    onChange: {
      type: Function as PropType<(index: number) => void>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    const active = ref(Math.max(0, props.initialIndex))
    const hovering = ref(false)
    const instant = ref(false)
    let timer: number | undefined
    /** 默认插槽的页数：插槽不是响应式来源，只能在渲染时读取 */
    let slotCount = 0

    const itemCount = computed(() => props.items?.length ?? 0)

    function getCount(): number {
      return props.items ? props.items.length : slotCount
    }

    function clearTimer(): void {
      if (timer !== undefined) {
        window.clearInterval(timer)
        timer = undefined
      }
    }

    function startTimer(): void {
      clearTimer()
      if (!props.autoplay || getCount() <= 1) return
      const delay = Math.max(1000, props.interval)
      timer = window.setInterval(() => {
        if (props.pauseOnHover && hovering.value) return
        next()
      }, delay)
    }

    function setIndex(next: number, jump = false): void {
      const total = getCount()
      if (total === 0) return

      const target = ((next % total) + total) % total
      if (target === active.value) return

      if (jump) instant.value = true
      active.value = target
      props.onChange?.(target)

      if (jump) {
        // 等这一帧把新 transform 应用上去，再恢复过渡
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            instant.value = false
          })
        })
      }
    }

    function next(): void {
      const total = getCount()
      if (total === 0) return
      if (!props.loop && active.value >= total - 1) return
      const isWrap = active.value >= total - 1
      setIndex(active.value + 1, isWrap)
    }

    function prev(): void {
      const total = getCount()
      if (total === 0) return
      if (!props.loop && active.value <= 0) return
      const isWrap = active.value <= 0
      setIndex(active.value - 1, isWrap)
    }

    watch(itemCount, (total) => {
      if (total === 0) {
        active.value = 0
        return
      }
      if (active.value >= total) active.value = 0
      startTimer()
    })

    watch(
      () => [props.autoplay, props.interval] as const,
      () => startTimer(),
    )

    onMounted(startTimer)
    onBeforeUnmount(clearTimer)

    const heightStyle = computed(() =>
      props.height === undefined
        ? undefined
        : { height: typeof props.height === 'number' ? `${props.height}px` : props.height },
    )

    function renderItems(): Array<{ key: string | number; node: any }> {
      if (props.items) {
        return props.items.map((item, index) => ({
          key: item.key ?? index,
          node: item.src ? (
            <img src={item.src} alt={item.alt ?? ''} draggable={false} />
          ) : (
            item.content ?? null
          ),
        }))
      }
      const nodes = slots.default?.() ?? []
      slotCount = nodes.length
      return nodes.map((node, index) => ({ key: index, node }))
    }

    return () => {
      const slides = renderItems()
      const total = getCount()
      // 插槽页数变化时避免越界（不在这里改 active，保持渲染纯函数）
      const current = total > 0 && active.value >= total ? 0 : active.value
      const isFade = props.effect === 'fade'
      const offset = props.vertical ? 'Y' : 'X'
      const trackStyle = isFade
        ? undefined
        : { transform: `translate${offset}(-${current * 100}%)` }

      const userEnter = attrs.onMouseenter as ((event: MouseEvent) => void) | undefined
      const userLeave = attrs.onMouseleave as ((event: MouseEvent) => void) | undefined

      return (
        <div
          {...attrs}
          role="region"
          aria-roledescription="carousel"
          tabindex={0}
          data-effect={props.effect}
          data-vertical={dataAttr(props.vertical)}
          class={cx(
            s.root,
            props.vertical && s.vertical,
            isFade && s.fade,
            instant.value && s.noTransition,
            attrs.class as string,
          )}
          style={[heightStyle.value, attrs.style as any]}
          onMouseenter={(event: MouseEvent) => {
            hovering.value = true
            userEnter?.(event)
          }}
          onMouseleave={(event: MouseEvent) => {
            hovering.value = false
            userLeave?.(event)
          }}
          onKeydown={(event: KeyboardEvent) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
              event.preventDefault()
              prev()
            } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
              event.preventDefault()
              next()
            }
          }}
        >
          <div class={s.viewport}>
            <div class={s.track} style={trackStyle}>
              {slides.map((slide, index) => (
                <div
                  key={slide.key}
                  class={s.slide}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} / ${total}`}
                  aria-hidden={index !== current || undefined}
                  data-active={dataAttr(index === current)}
                >
                  {slide.node}
                </div>
              ))}
            </div>
          </div>

          {props.arrows && total > 1 ? (
            <>
              <button
                type="button"
                class={cx(s.arrow, s.arrowPrev)}
                aria-label="上一张"
                onClick={prev}
              >
                <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                  <path
                    d="M10 3L5 8l5 5"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                class={cx(s.arrow, s.arrowNext)}
                aria-label="下一张"
                onClick={next}
              >
                <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" aria-hidden="true">
                  <path
                    d="M6 3l5 5-5 5"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </>
          ) : null}

          {props.dots && total > 1 ? (
            <div class={s.dots} role="group" aria-label="轮播分页">
              {slides.map((slide, index) => (
                <button
                  key={slide.key}
                  type="button"
                  aria-label={`第 ${index + 1} 张`}
                  aria-current={index === current ? 'true' : undefined}
                  data-active={dataAttr(index === current)}
                  class={s.dot}
                  onClick={() => setIndex(index)}
                />
              ))}
            </div>
          ) : null}
        </div>
      )
    }
  },
})
