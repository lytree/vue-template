import {
  Comment,
  cloneVNode,
  computed,
  defineComponent,
  isVNode,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  type PropType,
  type Ref,
} from 'vue'
import { createContext, cx, dataAttr } from '../core'
import { FormCtx } from './Form'
import { FieldsetCtx } from './Fieldset'
import s from './Field.module.scss'

/**
 * Field —— 转译自 Base UI `Field`。
 *
 * 职责只有一个：把 label / control / description / error 用 id 正确串起来。
 * 具体连线条目（缺一不可）：
 *  • `<label for={controlId}>`             —— 点击 label 聚焦控件
 *  • 控件 `id={controlId}`                 —— label 的指向目标
 *  • 控件 `aria-describedby={description error}` —— 读屏能念出说明与错误
 *  • 控件 `aria-invalid`                   —— 错误态可被辅助技术感知
 *
 * `Field.Control` 是「插槽 + 注入」：把子节点克隆一份，补上 id / aria-*，
 * 因此它既支持 `<Field.Control><Input /></Field.Control>`，
 * 也支持不传子节点时自己渲染一个原生控件。
 */

export interface FieldContextValue {
  controlId: string
  labelId: string
  descriptionId: string
  errorId: string
  name: string | undefined
  invalid: Readonly<Ref<boolean>>
  disabled: Readonly<Ref<boolean>>
  required: Readonly<Ref<boolean>>
  errorMessage: Readonly<Ref<string | undefined>>
  hasDescription: Ref<boolean>
  hasError: Ref<boolean>
  describedBy: Readonly<Ref<string | undefined>>
  /** 非响应式引用：ref 回调在渲染期触发，写 Ref 会导致渲染循环 */
  controlRef: { current: HTMLElement | null }
  /** 控件事件计数，让 Validity 能重新读取原生 ValidityState */
  version: Ref<number>
}

export const FieldCtx = createContext<FieldContextValue>('Field')

interface ValiditySnapshot {
  valid: boolean
  invalid: boolean
  error: string | undefined
  value: string
  valueMissing: boolean
  patternMismatch: boolean
  tooShort: boolean
  tooLong: boolean
  customError: boolean
}

const Root = defineComponent({
  name: 'UIFieldRoot',
  inheritAttrs: false,
  props: {
    /** 与 Form.errors 的键对应；填了就能自动接收表单级错误 */
    name: { type: String, default: undefined },
    /** 覆盖自动生成的控件 id（label 的 for 会跟着走） */
    id: { type: String, default: undefined },
    /** 显式指定错误态；不传则由「有无错误文案」推导 */
    invalid: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    /** 直接给一条错误文案（与 Form.errors 二选一） */
    error: { type: String, default: undefined },
    orientation: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    const form = FormCtx.tryInject()
    const fieldset = FieldsetCtx.tryInject()

    const hasDescription = ref(false)
    const hasError = ref(false)
    const controlRef: { current: HTMLElement | null } = { current: null }
    const version = ref(0)

    const generatedId = useId()
    const controlId = props.id ?? generatedId
    const labelId = `${controlId}-label`
    const descriptionId = `${controlId}-description`
    const errorId = `${controlId}-error`

    /** Form.errors[name] 可能是字符串或数组，统一成一条可读文案 */
    const formError = computed<string | undefined>(() => {
      if (!props.name || !form) return undefined
      const raw = form.errors.value[props.name]
      if (raw === undefined || raw === null) return undefined
      return Array.isArray(raw) ? raw.filter(Boolean).join('；') || undefined : raw || undefined
    })

    const errorMessage = computed(() => props.error ?? formError.value)
    const invalid = computed(() => props.invalid ?? (Boolean(errorMessage.value) || hasError.value))
    const disabled = computed(() => props.disabled ?? fieldset?.disabled.value ?? false)
    const required = computed(() => props.required ?? false)

    const describedBy = computed(() => {
      const ids: string[] = []
      if (hasDescription.value) ids.push(descriptionId)
      if (hasError.value) ids.push(errorId)
      return ids.length > 0 ? ids.join(' ') : undefined
    })

    FieldCtx.provide({
      controlId,
      labelId,
      descriptionId,
      errorId,
      name: props.name,
      invalid,
      disabled,
      required,
      errorMessage,
      hasDescription,
      hasError,
      describedBy,
      controlRef,
      version,
    })

    return () => {
      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          class={cx(s.root, props.orientation === 'horizontal' && s.horizontal, attrs.class as string)}
          data-invalid={dataAttr(invalid.value)}
          data-disabled={dataAttr(disabled.value)}
          data-required={dataAttr(required.value)}
        >
          {slots.default?.()}
        </Comp>
      )
    }
  },
})

const Label = defineComponent({
  name: 'UIFieldLabel',
  inheritAttrs: false,
  props: {
    as: { type: String, default: 'label' },
    /** 不传则继承 Root 的 required */
    required: { type: Boolean, default: undefined },
    /** 必填星号，默认跟随 required */
    showRequiredMark: { type: Boolean, default: true },
    /** 只给读屏用（视觉隐藏） */
    srOnly: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const ctx = FieldCtx.inject()

    return () => {
      const Comp = props.as as any
      const isRequired = props.required ?? ctx.required.value

      return (
        <Comp
          {...attrs}
          for={ctx.controlId}
          id={ctx.labelId}
          class={cx(s.label, props.srOnly && s.srOnly, attrs.class as string)}
          data-required={dataAttr(isRequired)}
        >
          {slots.default?.()}
          {isRequired && props.showRequiredMark ? (
            <span class={s.asterisk} aria-hidden="true">
              *
            </span>
          ) : null}
        </Comp>
      )
    }
  },
})

/** 把 id / aria 注入到子节点上；子节点是组件时先进 attrs 再透传到原生控件 */
function controlProps(ctx: FieldContextValue): Record<string, unknown> {
  return {
    id: ctx.controlId,
    'aria-describedby': ctx.describedBy.value,
    'aria-invalid': ctx.invalid.value || undefined,
    'aria-required': ctx.required.value || undefined,
    disabled: ctx.disabled.value || undefined,
    required: ctx.required.value || undefined,
  }
}

function assignControl(ctx: FieldContextValue, el: unknown): void {
  const node = el as { $el?: unknown } | null
  const resolved = node && typeof node === 'object' && '$el' in node ? (node.$el as HTMLElement) : (el as HTMLElement | null)
  // 组件根节点可能是包装元素（如 Input 的外壳），继续下探取真正的表单控件
  const isElement = Boolean(resolved) && typeof (resolved as HTMLElement).querySelector === 'function'
  const control =
    isElement && !('validity' in (resolved as HTMLElement))
      ? (resolved as HTMLElement).querySelector<HTMLElement>('input, textarea, select')
      : resolved
  // 只写普通对象：ref 回调发生在 patch 期间，写响应式 Ref 会触发自身重渲染
  ctx.controlRef.current = control ?? resolved ?? null
}

const Control = defineComponent({
  name: 'UIFieldControl',
  inheritAttrs: false,
  props: {
    as: { type: [String, Object, Function] as PropType<string | object | Function>, default: 'input' },
  },
  setup(props, { slots, attrs }) {
    const ctx = FieldCtx.inject()
    const form = FormCtx.tryInject()

    return () => {
      const injected = controlProps(ctx)
      const children = slots.default?.() ?? []
      const child = children.length === 1 && isVNode(children[0]) ? children[0] : null

      if (child) {
        // cloneVNode 内部用 mergeProps 合并：class / style / onXxx 是叠加而不是覆盖
        return cloneVNode(
          child,
          {
            ...(attrs as Record<string, unknown>),
            ...injected,
            ref: (el: unknown) => assignControl(ctx, el),
            onInput: () => {
              ctx.version.value++
              // 值一变就清掉该字段的旧错误（对应 Base UI Form 的 onClearErrors）
              if (ctx.name) form?.clearError(ctx.name)
            },
            onBlur: () => {
              ctx.version.value++
            },
          },
          true,
        )
      }

      const Comp = props.as as any
      return (
        <Comp
          {...attrs}
          {...injected}
          ref={(el: unknown) => assignControl(ctx, el)}
          onInput={() => {
            ctx.version.value++
            if (ctx.name) form?.clearError(ctx.name)
          }}
          class={cx(s.control, attrs.class as string)}
        />
      )
    }
  },
})

const Description = defineComponent({
  name: 'UIFieldDescription',
  inheritAttrs: false,
  props: { as: { type: String, default: 'div' } },
  setup(props, { slots, attrs }) {
    const ctx = FieldCtx.inject()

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

const Error = defineComponent({
  name: 'UIFieldError',
  inheritAttrs: false,
  props: {
    as: { type: String, default: 'div' },
    /** 指定文案时优先于 Form.errors */
    message: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const ctx = FieldCtx.inject()

    onBeforeUnmount(() => {
      ctx.hasError.value = false
    })

    return () => {
      const Comp = props.as as any
      const message = props.message ?? ctx.errorMessage.value
      const children = slots.default?.()
      const present = message !== undefined || hasRenderableContent(children)

      // 状态回写推迟到渲染之后：渲染期间改响应式状态会触发递归更新
      if (present !== ctx.hasError.value) {
        void nextTick(() => {
          ctx.hasError.value = present
        })
      }

      if (!present) return null

      return (
        <Comp
          {...attrs}
          id={ctx.errorId}
          role="alert"
          aria-live="polite"
          class={cx(s.error, attrs.class as string)}
        >
          {message !== undefined ? message : children}
        </Comp>
      )
    }
  },
})

/** 插槽里是否真的有可见内容（`{cond && 'x'}` 这种空值不算） */
function hasRenderableContent(children: unknown[] | undefined): boolean {
  if (!children || children.length === 0) return false
  return children.some((child) => {
    if (child === null || child === undefined || typeof child === 'boolean') return false
    if (typeof child === 'string') return child.trim() !== ''
    if (isVNode(child)) return child.type !== Comment
    return true
  })
}

/** 校验状态出口：插槽参数形式（对应 Base UI 的 render prop） */
const Validity = defineComponent({
  name: 'UIFieldValidity',
  inheritAttrs: false,
  setup(_, { slots }) {
    const ctx = FieldCtx.inject()

    const snapshot = computed<ValiditySnapshot>(() => {
      // 依赖 version：控件输入 / 失焦后重新读取原生 ValidityState
      ctx.version.value
      const el = ctx.controlRef.current as HTMLInputElement | null
      const state = el?.validity

      return {
        valid: !ctx.invalid.value,
        invalid: ctx.invalid.value,
        error: ctx.errorMessage.value,
        value: el?.value ?? '',
        valueMissing: state?.valueMissing ?? false,
        patternMismatch: state?.patternMismatch ?? false,
        tooShort: state?.tooShort ?? false,
        tooLong: state?.tooLong ?? false,
        customError: state?.customError ?? false,
      }
    })

    return () => slots.default?.(snapshot.value) ?? null
  },
})

/** 便捷写法：label + 控件 + 说明 + 错误 + 必填星号，上下布局 */
export const FormItem = defineComponent({
  name: 'UIFormItem',
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    name: { type: String, default: undefined },
    required: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    description: { type: String, default: undefined },
    orientation: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
  },
  setup(props, { slots, attrs }) {
    return () => (
      <Root
        {...attrs}
        name={props.name}
        required={props.required}
        error={props.error}
        orientation={props.orientation}
        class={cx(s.item, attrs.class as string)}
      >
        {props.label ? <Label>{props.label}</Label> : null}
        <Control>{slots.default?.()}</Control>
        {props.description ? <Description>{props.description}</Description> : null}
        <Error message={props.error} />
      </Root>
    )
  },
})

export const Field = {
  Root,
  Label,
  Control,
  Description,
  Error,
  Validity,
} as const

export const FieldRoot = Root
export const FieldLabel = Label
export const FieldControl = Control
export const FieldDescription = Description
export const FieldError = Error
export const FieldValidity = Validity

export const useFieldContext = (): FieldContextValue => FieldCtx.inject()
