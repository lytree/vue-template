import { computed, defineComponent, type PropType, type VNodeChild } from 'vue'
import { cx } from '../core'
import s from './Timeline.module.scss'

/**
 * Timeline —— 时间轴。
 *
 * mode:
 *  • left      点与内容都在左侧（默认）
 *  • right     内容翻到左侧，点在右侧
 *  • alternate 奇偶交替
 *
 * tail（连线）由每项自己画到下一项，最后一项不画；pending 会被视为「还有下一项」。
 */

export type TimelineMode = 'left' | 'right' | 'alternate'

export interface TimelineItem {
  key?: string | number
  content: VNodeChild
  time?: VNodeChild
  /** CSS 颜色值 */
  color?: string
  dot?: VNodeChild
}

export const Timeline = defineComponent({
  name: 'UITimeline',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<TimelineItem[]>, default: () => [] },
    mode: { type: String as PropType<TimelineMode>, default: 'left' },
    pending: {
      type: [Boolean, String, Number, Object, Array] as PropType<boolean | VNodeChild>,
      default: false,
    },
    pendingDot: {
      type: [String, Number, Object, Array] as PropType<VNodeChild>,
      default: undefined,
    },
    reverse: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const list = computed(() => (props.reverse ? [...props.items].reverse() : props.items))

    function renderDot(item: TimelineItem, index: number): any {
      if (slots.dot) return slots.dot({ item, index })
      if (item.dot) return item.dot
      return (
        <span
          class={s.dot}
          style={item.color ? { borderColor: item.color } : undefined}
        />
      )
    }

    return () => (
      <ul
        {...attrs}
        class={cx(s.timeline, s[props.mode], attrs.class as string)}
        data-mode={props.mode}
      >
        {list.value.map((item, index) => {
          const hasNext = index < list.value.length - 1 || Boolean(props.pending)
          return (
            <li key={item.key ?? index} class={s.item} data-color={item.color}>
              <div class={s.rail}>
                {hasNext ? <span class={s.tail} aria-hidden="true" /> : null}
                {item.dot || slots.dot ? (
                  <span class={s.customDot}>{renderDot(item, index)}</span>
                ) : (
                  renderDot(item, index)
                )}
              </div>
              <div class={s.body}>
                <div class={s.content}>{item.content}</div>
                {item.time != null ? <div class={s.time}>{item.time}</div> : null}
              </div>
            </li>
          )
        })}

        {props.pending ? (
          <li class={cx(s.item, s.pending)}>
            <div class={s.rail}>
              {props.pendingDot ? (
                <span class={s.customDot}>{props.pendingDot}</span>
              ) : (
                <span class={s.spinner} aria-hidden="true" />
              )}
            </div>
            <div class={s.body}>
              <div class={s.content}>
                {props.pending === true ? 'Loading...' : props.pending}
              </div>
            </div>
          </li>
        ) : null}
      </ul>
    )
  },
})
