import { computed, defineComponent, reactive, type PropType, type Ref } from 'vue'
import { createContext, cx } from '../core'
import s from './Form.module.scss'

/**
 * Form —— 转译自 Base UI `Form`。
 *
 * Base UI 的 Form 只做三件事（这里严格对齐，不造自己的表单状态机）：
 *  1. 收集：提交时用原生 FormData 把控件值收成对象（重名 → 数组）
 *  2. 校验回调：校验交给 `useFormValidation` / 业务侧，Form 不内置规则
 *  3. 错误分发：`errors` 受控，Field.Root 通过 name 自动取到自己的那条错误
 *
 * 因此 Form 本身对「什么时候算错」一无所知，它只负责把错误送到字段上。
 */

/** 字段名 → 错误文案（数组用于一个字段多条错误） */
export type FormErrors = Record<string, string | string[] | undefined>

export interface FormContextValue {
  errors: Readonly<Ref<FormErrors>>
  /** 清除某字段（或全部）的错误，对应 Base UI 的 onClearErrors */
  clearError: (name?: string) => void
}

export const FormCtx = createContext<FormContextValue>('Form')

/** 从原生表单读取值：同名字段（多选、复选框组）聚成数组 */
export function collectFormValues(form: HTMLFormElement): Record<string, unknown> {
  const data = new FormData(form)
  const out: Record<string, unknown> = {}

  for (const [key, value] of data.entries()) {
    if (!(key in out)) {
      out[key] = value
      continue
    }
    const prev = out[key]
    out[key] = Array.isArray(prev) ? [...prev, value] : [prev, value]
  }

  return out
}

export const Form = defineComponent({
  name: 'UIForm',
  inheritAttrs: false,
  props: {
    /** 受控错误集合（通常来自 useFormValidation().errors） */
    errors: { type: Object as PropType<FormErrors>, default: () => ({}) },
    onClearErrors: {
      type: Function as PropType<(name?: string) => void>,
      default: undefined,
    },
    onSubmit: {
      type: Function as PropType<(values: Record<string, unknown>, event: Event) => void>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
  },
  emits: {
    submit: (_values: Record<string, unknown>, _event: Event) => true,
  },
  setup(props, { slots, attrs, emit }) {
    FormCtx.provide({
      errors: computed(() => props.errors ?? {}),
      clearError: (name) => props.onClearErrors?.(name),
    })

    const handleSubmit = (event: Event): void => {
      // 始终接管提交：校验由业务侧决定，不能让浏览器导航走
      event.preventDefault()
      if (props.disabled) return

      const values = collectFormValues(event.currentTarget as HTMLFormElement)
      props.onSubmit?.(values, event)
      emit('submit', values, event)
    }

    return () => (
      <form
        {...attrs}
        novalidate
        class={cx(s.form, attrs.class as string)}
        aria-disabled={props.disabled || undefined}
        onSubmit={handleSubmit}
      >
        {slots.default?.()}
      </form>
    )
  },
})

/* ============================================================================
   useFormValidation —— 轻量校验，与 Form / Field 解耦
   ========================================================================= */

export interface ValidationRule<V = unknown, T = Record<string, unknown>> {
  /** 必填（空串 / null / 空数组 / false 都算空） */
  required?: boolean
  /** 数值比较大小；字符串 / 数组比较长度 */
  min?: number
  max?: number
  pattern?: RegExp
  /** 统一覆盖默认文案 */
  message?: string
  /** 自定义校验：返回文案表示失败，返回空表示通过 */
  validator?: (value: V, values: T) => string | null | void | Promise<string | null | void>
}

export type FormRuleMap<T> = {
  [K in keyof T]?: ValidationRule<T[K], T> | Array<ValidationRule<T[K], T>>
}

export interface UseFormValidationOptions<T extends Record<string, unknown>> {
  initialValues?: Partial<T>
  rules?: FormRuleMap<T>
}

export interface UseFormValidationReturn<T extends Record<string, unknown>> {
  /** 当前值（reactive，可直接 v-model 绑定） */
  values: T
  /** 字段名 → 错误文案（无错误时该键不存在） */
  errors: Partial<Record<keyof T, string>>
  validate: () => Promise<boolean>
  validateField: (name: keyof T) => Promise<string | undefined>
  reset: (next?: Partial<T>) => void
  clearErrors: (name?: keyof T) => void
  setFieldValue: <K extends keyof T>(name: K, value: T[K]) => void
  setValues: (next: Partial<T>) => void
}

function isBlank(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === false ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

function defaultMessage(kind: 'required' | 'min' | 'max' | 'pattern', limit?: number, numeric = false): string {
  switch (kind) {
    case 'required':
      return '该字段为必填项'
    case 'min':
      return numeric ? `不能小于 ${limit}` : `长度不能少于 ${limit}`
    case 'max':
      return numeric ? `不能大于 ${limit}` : `长度不能超过 ${limit}`
    default:
      return '格式不正确'
  }
}

async function runRule(
  rule: ValidationRule<any, any>,
  value: unknown,
  values: Record<string, unknown>,
): Promise<string | undefined> {
  if (rule.required && isBlank(value)) return rule.message ?? defaultMessage('required')
  // 非必填且为空时，其余规则没有意义（避免空值触发 minLength 之类的误报）
  if (isBlank(value)) return undefined

  const numeric = typeof value === 'number'
  const size = numeric ? (value as number) : Array.isArray(value) || typeof value === 'string' ? value.length : undefined

  if (rule.min !== undefined && size !== undefined && size < rule.min) {
    return rule.message ?? defaultMessage('min', rule.min, numeric)
  }
  if (rule.max !== undefined && size !== undefined && size > rule.max) {
    return rule.message ?? defaultMessage('max', rule.max, numeric)
  }
  if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
    return rule.message ?? defaultMessage('pattern')
  }
  if (rule.validator) {
    const result = await rule.validator(value, values)
    if (result) return result
  }
  return undefined
}

/**
 * 轻量表单校验。刻意不做「字段注册 / 依赖联动 / 触发表单重渲染」那一套，
 * 只暴露 values + errors + 三个方法，调用方想怎么组合都行。
 */
export function useFormValidation<T extends Record<string, unknown>>(
  options: UseFormValidationOptions<T> = {},
): UseFormValidationReturn<T> {
  const initial = { ...(options.initialValues ?? {}) } as T
  const values = reactive({ ...initial }) as T
  const errors = reactive<Record<string, string>>({}) as Partial<Record<keyof T, string>>

  function normalize(name: keyof T): Array<ValidationRule<any, T>> {
    const rule = options.rules?.[name]
    if (!rule) return []
    return Array.isArray(rule) ? rule : [rule]
  }

  async function validateField(name: keyof T): Promise<string | undefined> {
    const list = normalize(name)
    for (const rule of list) {
      const message = await runRule(rule, values[name], values)
      if (message) {
        errors[name] = message
        return message
      }
    }
    delete errors[name]
    return undefined
  }

  async function validate(): Promise<boolean> {
    const names = Object.keys(options.rules ?? {}) as Array<keyof T>
    const results = await Promise.all(names.map((name) => validateField(name)))
    return results.every((message) => message === undefined)
  }

  function clearErrors(name?: keyof T): void {
    if (name === undefined) {
      for (const key of Object.keys(errors)) delete errors[key as keyof T]
      return
    }
    delete errors[name]
  }

  function setFieldValue<K extends keyof T>(name: K, value: T[K]): void {
    values[name] = value
    // 改动即清掉该字段的旧错误，避免用户改完了还看到红字
    clearErrors(name)
  }

  function setValues(next: Partial<T>): void {
    Object.assign(values, next)
  }

  function reset(next?: Partial<T>): void {
    for (const key of Object.keys(values)) delete (values as Record<string, unknown>)[key]
    Object.assign(values, { ...initial, ...(next ?? {}) })
    clearErrors()
  }

  return { values, errors, validate, validateField, reset, clearErrors, setFieldValue, setValues }
}

/** 给自定义控件读取表单级错误（例如把 Field 换成别的实现时） */
export const useFormContext = (): FormContextValue => FormCtx.inject()
