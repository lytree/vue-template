import { defineComponent, type PropType } from 'vue'
import { cx } from '../core'
import s from './Empty.module.scss'

export type EmptySize = 'sm' | 'md' | 'lg'

/** SCSS Modules 配置为 camelCaseOnly：`size-sm` → `sizeSm` */
const camel = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

/** 默认空状态插画：纯内联 SVG，描边用 currentColor */
function EmptyIllustration() {
  return (
    <svg class={s.illustration} viewBox="0 0 88 64" fill="none" aria-hidden="true">
      <ellipse cx="44" cy="56" rx="28" ry="5" class={s.shadow} />
      <path
        class={s.box}
        d="M18 26l8-14h36l8 14v22a4 4 0 01-4 4H22a4 4 0 01-4-4V26z"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path class={s.box} d="M18 26h52" stroke-width="1.6" />
      <path class={s.box} d="M34 32h20l-3 6H37l-3-6z" stroke-width="1.4" stroke-linejoin="round" />
      <path class={s.accent} d="M30 15l-5-5M58 15l5-5" stroke-width="1.6" stroke-linecap="round" />
      <circle class={s.accent} cx="44" cy="9" r="2.2" stroke-width="1.4" />
      <path class={s.accent} d="M12 33h4M72 33h4" stroke-width="1.6" stroke-linecap="round" />
    </svg>
  )
}

/**
 * Empty —— 空状态。
 *
 * 默认插画是内联 SVG（无图片资源、无图标库依赖）；
 * `description` 传 `false` 可隐藏文案，底部操作区走默认插槽。
 */
export const Empty = defineComponent({
  name: 'UIEmpty',
  props: {
    description: { type: [String, Boolean] as PropType<string | false>, default: '暂无数据' },
    /** 自定义图片地址 */
    image: { type: String, default: undefined },
    imageAlt: { type: String, default: '' },
    size: { type: String as PropType<EmptySize>, default: 'md' },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const Comp = props.as as any
      const showDescription = props.description !== false
      const description =
        props.description === false
          ? null
          : slots.description
            ? slots.description()
            : props.description

      return (
        <Comp
          {...attrs}
          class={cx(s.empty, s[`size${camel(props.size)}`], attrs.class as string)}
          data-size={props.size}
        >
          <div class={s.image}>
            {slots.image ? (
              slots.image()
            ) : props.image ? (
              <img class={s.img} src={props.image} alt={props.imageAlt} />
            ) : (
              <EmptyIllustration />
            )}
          </div>

          {showDescription ? (
            <div class={s.description}>{description || '暂无数据'}</div>
          ) : null}

          {slots.default ? <div class={s.actions}>{slots.default()}</div> : null}
        </Comp>
      )
    }
  },
})
