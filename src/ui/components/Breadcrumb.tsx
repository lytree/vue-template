import { defineComponent, type PropType, type VNodeChild } from 'vue'
import { cx } from '../core'
import s from './Breadcrumb.module.scss'

/**
 * Breadcrumb —— 面包屑导航。
 *
 * items 只描述数据，渲染交给 itemRender；最后一律视为「当前页」，
 * 不生成链接（aria-current="page"），这也是 AntD / Base UI 的共同约定。
 */

export interface BreadcrumbItem {
  title: VNodeChild
  /** 链接地址；有 path 才渲染 <a> */
  path?: string
  icon?: VNodeChild
  target?: string
  onClick?: (event: MouseEvent) => void
}

export type BreadcrumbItemRender = (
  item: BreadcrumbItem,
  index: number,
  items: BreadcrumbItem[],
) => VNodeChild

export const Breadcrumb = defineComponent({
  name: 'UIBreadcrumb',
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<BreadcrumbItem[]>, default: () => [] },
    separator: { type: String, default: '/' },
    itemRender: {
      type: Function as PropType<BreadcrumbItemRender>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    function renderSeparator(index: number): any {
      if (index >= props.items.length - 1) return null
      return (
        <span class={s.separator} aria-hidden="true">
          {slots.separator ? slots.separator() : props.separator}
        </span>
      )
    }

    function renderItem(item: BreadcrumbItem, index: number): any {
      if (props.itemRender) return props.itemRender(item, index, props.items)

      const isLast = index === props.items.length - 1
      const content = (
        <>
          {item.icon ? (
            <span class={s.icon} aria-hidden="true">
              {item.icon}
            </span>
          ) : null}
          {item.title}
        </>
      )

      if (isLast) {
        return (
          <span class={s.current} aria-current="page">
            {content}
          </span>
        )
      }

      if (item.path) {
        return (
          <a
            class={s.link}
            href={item.path}
            target={item.target}
            onClick={item.onClick}
          >
            {content}
          </a>
        )
      }

      if (item.onClick) {
        return (
          <button
            type="button"
            class={cx(s.link, s.button)}
            onClick={item.onClick}
          >
            {content}
          </button>
        )
      }

      return <span class={s.link}>{content}</span>
    }

    return () => (
      <nav {...attrs} aria-label="Breadcrumb" class={cx(s.breadcrumb, attrs.class as string)}>
        <ol class={s.list}>
          {props.items.map((item, index) => (
            <li key={item.path ?? index} class={s.item}>
              {renderItem(item, index)}
              {renderSeparator(index)}
            </li>
          ))}
        </ol>
      </nav>
    )
  },
})
