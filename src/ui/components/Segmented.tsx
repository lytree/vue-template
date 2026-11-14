import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Segmented.module.scss'

/**
 * Segmented —— 分段控制器。
 *
 * 滑块指示器不靠百分比猜测：用 offsetLeft / offsetWidth 实测每一项，
 * 再用 transform + width 过渡，因此「图标 + 文案」宽度不固定也能对齐。
 * 容器尺寸变化（响应式、字体加载完成）会重新测量。
 *
 * 无障碍：容器 role="radiogroup"，每项 role="radio" + roving tabindex，
 * 方向键移动并同步选中（与原生 radio 一致的交互模型）。
 */

export type SegmentedValue = string | number

export interface SegmentedOption {
  label?: VNodeChild
  value: SegmentedValue
  icon?: VNodeChild
  disabled?: boolean
}

export type SegmentedOptionInput = SegmentedOption | string | number

export const Segmented = defineComponent({
  name: 'UISegmented',
  inheritAttrs: false,
  props: {
    options: { type: Array as PropType<SegmentedOptionInput[]>, default: () => [] },
    value: { type: [String, Number] as PropType<SegmentedValue>, default: undefined },
    defaultValue: { type: [String, Number] as PropType<SegmentedValue>, default: undefined },
    block: { type: Boolean, default: false },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    disabled: { type: Boolean, default: false },
    onChange: { type: Function as PropType<(value: SegmentedValue) => void>, default: undefined },
  },
  emits: {
    'update:value': (_value: SegmentedValue) => true,
  },
  setup(props, { attrs, emit }) {
    const [value, setValue] = useControllableState<SegmentedValue | undefined>({
      prop: () => props.value,
      defaultProp: props.defaultValue,
    })

    const rootRef = ref<HTMLElement | null>(null)
    const itemEls = new Map<string, HTMLElement>()
    const thumb = ref({ left: 0, width: 0, ready: false })
    let resizeObserver: ResizeObserver | null = null

    const items = computed<SegmentedOption[]>(() =>
      props.options.map((option) =>
        typeof option === 'object' && option !== null ? option : { label: String(option), value: option },
      ),
    )

    const enabledItems = computed(() => items.value.filter((item) => !item.disabled))

    const activeValue = computed<SegmentedValue | undefined>(() => {
      const current = value.value
      if (current !== undefined && enabledItems.value.some((item) => item.value === current)) {
        return current
      }
      return enabledItems.value[0]?.value
    })

    function measure(): void {
      const key = value.value === undefined ? null : String(value.value)
      const el = key ? itemEls.get(key) : null
      if (!el) {
        thumb.value = { left: 0, width: 0, ready: false }
        return
      }
      thumb.value = { left: el.offsetLeft, width: el.offsetWidth, ready: true }
    }

    function select(option: SegmentedOption): void {
      if (props.disabled || option.disabled) return
      if (option.value === value.value) return
      setValue(option.value)
      props.onChange?.(option.value)
      emit('update:value', option.value)
    }

    function focusValue(next: SegmentedValue): void {
      nextTick(() => itemEls.get(String(next))?.focus())
    }

    function onKeydown(event: KeyboardEvent): void {
      if (props.disabled) return
      const list = enabledItems.value
      if (!list.length) return
      const index = Math.max(
        0,
        list.findIndex((item) => item.value === activeValue.value),
      )

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown': {
          event.preventDefault()
          const next = list[(index + 1) % list.length]!
          select(next)
          focusValue(next.value)
          return
        }
        case 'ArrowLeft':
        case 'ArrowUp': {
          event.preventDefault()
          const next = list[(index - 1 + list.length) % list.length]!
          select(next)
          focusValue(next.value)
          return
        }
        case 'Home': {
          event.preventDefault()
          const next = list[0]!
          select(next)
          focusValue(next.value)
          return
        }
        case 'End': {
          event.preventDefault()
          const next = list[list.length - 1]!
          select(next)
          focusValue(next.value)
          return
        }
        case 'Enter':
        case ' ': {
          event.preventDefault()
          const next = list[index]
          if (next) select(next)
          return
        }
        default:
          return
      }
    }

    watch(value, () => {
      nextTick(measure)
    })

    watch(items, () => {
      nextTick(measure)
    })

    onMounted(() => {
      measure()
      nextTick(measure)

      if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
        resizeObserver = new ResizeObserver(() => measure())
        resizeObserver.observe(rootRef.value)
      }
      window.addEventListener('resize', measure)

      // 字体加载完成会改变文案宽度，重新量一次
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        document.fonts.ready.then(() => measure()).catch(() => undefined)
      }
    })

    onBeforeUnmount(() => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', measure)
    })

    return () => (
      <div
        {...attrs}
        ref={rootRef}
        role="radiogroup"
        aria-disabled={props.disabled || undefined}
        class={cx(
          s.segmented,
          s[`size${props.size.charAt(0).toUpperCase()}${props.size.slice(1)}`],
          props.block && s.block,
          props.disabled && s.disabled,
          attrs.class as string,
        )}
        onKeydown={onKeydown}
      >
        <span
          class={s.thumb}
          aria-hidden="true"
          data-ready={dataAttr(thumb.value.ready)}
          style={{
            width: `${thumb.value.width}px`,
            transform: `translateX(${thumb.value.left}px)`,
          }}
        />

        {items.value.map((item) => {
          const checked = value.value !== undefined && item.value === value.value
          const tabbable = item.value === activeValue.value
          const itemDisabled = props.disabled || Boolean(item.disabled)

          return (
            <button
              key={String(item.value)}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-disabled={itemDisabled || undefined}
              disabled={itemDisabled}
              tabindex={tabbable && !itemDisabled ? 0 : -1}
              class={s.item}
              data-checked={dataAttr(checked)}
              data-disabled={dataAttr(itemDisabled)}
              ref={(el: unknown) => {
                const element = el as HTMLElement | null
                const key = String(item.value)
                if (element) itemEls.set(key, element)
                else itemEls.delete(key)
              }}
              onClick={() => select(item)}
            >
              {item.icon ? (
                <span class={s.icon} aria-hidden="true">
                  {item.icon}
                </span>
              ) : null}
              {item.label !== undefined ? <span class={s.label}>{item.label}</span> : null}
            </button>
          )
        })}
      </div>
    )
  },
})
