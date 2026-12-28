import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  type PropType,
  type Ref,
} from 'vue'
import {
  createContext,
  dataAttr,
  useControllableState,
  useFocusTrap,
  usePresence,
  useScrollLock,
  cx,
  type PresenceStatus,
} from '../core'
import { Portal } from '../core/Portal'
import s from './Dialog.module.scss'

/**
 * Dialog —— 转译自 Base UI `Dialog` / `Alert Dialog`。
 *
 * 结构严格对齐 Base UI 的 part 拆分：
 *   Root → Trigger → Portal → Backdrop → Popup → Title / Description / Close
 *
 * 交互语义（这是转译的重点，不是样式）：
 *  • 模态打开后焦点被困在 Popup 内，Tab / Shift+Tab 循环
 *  • 关闭后焦点回到触发元素
 *  • Esc 关闭；Backdrop 点击关闭（由 closeOnBackdrop 控制）
 *  • 打开期间锁 body 滚动
 *  • Title 自动成为 aria-labelledby 目标，Description 成为 aria-describedby
 *
 * Alert Dialog 的区别只有两点：不可点遮罩关闭、Esc 关闭受控。
 * 所以它复用同一套实现，只改默认值，而不是复制一份代码。
 */

interface DialogContextValue {
  open: Readonly<Ref<boolean>>
  setOpen: (next: boolean, event?: Event, reason?: string) => void
  mounted: Readonly<Ref<boolean>>
  status: Readonly<Ref<PresenceStatus>>
  modal: Readonly<Ref<boolean>>
  popupRef: Ref<HTMLElement | null>
  initialFocusRef: Ref<HTMLElement | null>
  titleId: string
  descriptionId: string
  hasTitle: Ref<boolean>
  hasDescription: Ref<boolean>
}

const DialogCtx = createContext<DialogContextValue>('Dialog')

const Root = defineComponent({
  name: 'UIDialogRoot',
  props: {
    /** 受控值；不传则为非受控 */
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    /** 关闭时是否允许点遮罩 / 按 Esc（AlertDialog 传 false） */
    dismissible: { type: Boolean, default: true },
    modal: { type: Boolean, default: true },
    onOpenChange: {
      type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
      default: undefined,
    },
  },
  setup(props, { slots }) {
    const [open, setOpenState] = useControllableState<boolean>({
      prop: () => props.open,
      defaultProp: props.defaultOpen,
    })

    function setOpen(next: boolean, event?: Event, reason?: string): void {
      if (next === open.value) return
      if (!next && !props.dismissible && reason !== 'close-press' && reason !== 'imperative-action') {
        return
      }
      setOpenState(next)
      props.onOpenChange?.(next, event, reason)
    }

    const popupRef = ref<HTMLElement | null>(null)
    const initialFocusRef = ref<HTMLElement | null>(null)
    const hasTitle = ref(false)
    const hasDescription = ref(false)

    const { mounted, status } = usePresence(open, popupRef)

    useScrollLock(computed(() => open.value && props.modal))
    useFocusTrap({
      open,
      container: popupRef,
      initialFocus: initialFocusRef,
      returnFocus: props.modal,
    })

    DialogCtx.provide({
      open,
      setOpen,
      mounted,
      status,
      modal: computed(() => props.modal),
      popupRef,
      initialFocusRef,
      titleId: useId(),
      descriptionId: useId(),
      hasTitle,
      hasDescription,
    })

    return () => slots.default?.()
  },
})

const Trigger = defineComponent({
  name: 'UIDialogTrigger',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = DialogCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          aria-haspopup="dialog"
          aria-expanded={ctx.open.value}
          aria-disabled={props.disabled || undefined}
          data-state={ctx.open.value ? 'open' : 'closed'}
          data-disabled={dataAttr(props.disabled)}
          onClick={(event: MouseEvent) => {
            if (props.disabled) {
              event.preventDefault()
              return
            }
            ctx.setOpen(!ctx.open.value, event, 'trigger-press')
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const DialogPortal = defineComponent({
  name: 'UIDialogPortal',
  props: {
    to: { type: [String, Object] as PropType<string | HTMLElement>, default: 'body' },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => (
      <Portal to={props.to} disabled={props.disabled}>
        {slots.default?.()}
      </Portal>
    )
  },
})

const Backdrop = defineComponent({
  name: 'UIDialogBackdrop',
  setup(_, { attrs }) {
    const ctx = DialogCtx.inject()

    // 注意：判断必须写在 render 函数里。若在 setup 顶层提前 return，
    // 返回的是一个静态 null 渲染函数，mounted 之后也不会更新。
    return () =>
      ctx.mounted.value ? (
        <div
          {...attrs}
          class={cx(s.backdrop, attrs.class as string)}
          data-open={dataAttr(ctx.open.value)}
          data-closed={dataAttr(!ctx.open.value)}
          data-starting-style={dataAttr(ctx.status.value === 'starting')}
          data-ending-style={dataAttr(ctx.status.value === 'ending')}
          onClick={(event: MouseEvent) => {
            if (event.target !== event.currentTarget) return
            ctx.setOpen(false, event, 'outside-press')
          }}
        />
      ) : null
  },
})

const Popup = defineComponent({
  name: 'UIDialogPopup',
  inheritAttrs: false,
  props: {
    /** 弹窗宽度预设 */
    size: { type: String as PropType<'sm' | 'md' | 'lg' | 'full'>, default: 'md' },
  },
  setup(props, { slots, attrs }) {
    const ctx = DialogCtx.inject()

    return () =>
      ctx.mounted.value ? (
        <div class={s.wrapper}>
          <div
            {...attrs}
            ref={(el: unknown) => {
              ctx.popupRef.value = el as HTMLElement | null
            }}
            role="dialog"
            onKeydown={(event: KeyboardEvent) => {
              if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
              event.stopPropagation()
              ctx.setOpen(false, event, 'escape-key')
            }}
            aria-modal={ctx.modal.value || undefined}
            aria-labelledby={ctx.hasTitle.value ? ctx.titleId : undefined}
            aria-describedby={ctx.hasDescription.value ? ctx.descriptionId : undefined}
            tabindex={-1}
            class={cx(s.popup, s[`size-${props.size}`], attrs.class as string)}
            data-open={dataAttr(ctx.open.value)}
            data-closed={dataAttr(!ctx.open.value)}
            data-starting-style={dataAttr(ctx.status.value === 'starting')}
            data-ending-style={dataAttr(ctx.status.value === 'ending')}
          >
            {slots.default?.()}
          </div>
        </div>
      ) : null
  },
})

const Title = defineComponent({
  name: 'UIDialogTitle',
  props: { as: { type: String, default: 'h2' } },
  setup(props, { slots, attrs }) {
    const ctx = DialogCtx.inject()
    onMounted(() => {
      ctx.hasTitle.value = true
    })
    onBeforeUnmount(() => {
      ctx.hasTitle.value = false
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} id={ctx.titleId} class={cx(s.title, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Description = defineComponent({
  name: 'UIDialogDescription',
  props: { as: { type: String, default: 'p' } },
  setup(props, { slots, attrs }) {
    const ctx = DialogCtx.inject()
    onMounted(() => {
      ctx.hasDescription.value = true
    })
    onBeforeUnmount(() => {
      ctx.hasDescription.value = false
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp {...attrs} id={ctx.descriptionId} class={cx(s.description, attrs.class as string)}>
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Close = defineComponent({
  name: 'UIDialogClose',
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'button' },
  },
  setup(props, { slots, attrs }) {
    const ctx = DialogCtx.inject()

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          onClick={(event: MouseEvent) => {
            ctx.setOpen(false, event, 'close-press')
          }}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

/** 声明式写法：把整组 part 组合导出，TSX 里可直接 `<Dialog.Root>` */
export const Dialog = {
  Root,
  Trigger,
  Portal: DialogPortal,
  Backdrop,
  Popup,
  Title,
  Description,
  Close,
} as const

/** AlertDialog：行为等价，默认阻止遮罩/Esc 关闭 */
export const AlertDialog = {
  ...Dialog,
  Root: defineComponent({
    name: 'UIAlertDialogRoot',
    props: {
      open: { type: Boolean, default: undefined },
      defaultOpen: { type: Boolean, default: false },
      onOpenChange: {
        type: Function as PropType<(open: boolean, event?: Event, reason?: string) => void>,
        default: undefined,
      },
    },
    setup(props, { slots }) {
      return () => (
        <Root
          open={props.open}
          defaultOpen={props.defaultOpen}
          dismissible={false}
          modal
          onOpenChange={props.onOpenChange}
        >
          {slots}
        </Root>
      )
    },
  }),
} as const

/** 给自定义 part 使用（例如把 Switch 当成 Dialog 的开关） */
export const useDialogContext = (): DialogContextValue => DialogCtx.inject()
