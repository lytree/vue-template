import { cx } from './utils'

type PropsRecord = Record<string, unknown>

/**
 * 合并多组 props —— 转译 Base UI 的 `mergeProps` 工具。
 *
 * 语义差异（重要）：
 *  • class / className → 拼接
 *  • style              → 浅合并，后者覆盖前者
 *  • onXxx 事件         → 合并成数组（Vue 原生支持 handler 数组）
 *  • 其余同名键         → 后者覆盖前者（只要不是 undefined）
 *
 * 用途：`asChild`（把行为挂到调用方自己的元素上）时，
 * 组件内部的 props 与外部传入的 props 需要叠加而不是互相顶掉。
 */
export function mergeProps<T extends PropsRecord>(...sets: Array<Partial<T> | null | undefined>): T {
  const result: PropsRecord = {}

  for (const props of sets) {
    if (!props) continue

    for (const [key, value] of Object.entries(props)) {
      if (value === undefined) continue

      const existing = result[key]

      if (existing === undefined) {
        result[key] = value
        continue
      }

      if (key === 'class' || key === 'className') {
        result[key] = cx(existing as string, value as string)
        continue
      }

      if (key === 'style') {
        const prev = existing as Record<string, unknown> | string
        const next = value as Record<string, unknown> | string
        result[key] =
          typeof prev === 'string' || typeof next === 'string'
            ? `${String(prev)};${String(next)}`
            : { ...prev, ...next }
        continue
      }

      if (key.startsWith('on') && typeof value === 'function' && typeof existing === 'function') {
        const list = Array.isArray(existing) ? existing : [existing]
        result[key] = [...list, value]
        continue
      }

      result[key] = value
    }
  }

  return result as T
}
