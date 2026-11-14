import { inject, provide, type InjectionKey } from 'vue'

/**
 * 类型安全的上下文工厂，替代 Base UI 里 `React.createContext` 的角色。
 *
 * Base UI 的每个组件都遵循 `Root 提供状态 → 其余 part 消费状态` 的结构；
 * Vue 的 provide/inject 没有类型约束也不会在缺失时报错，所以这里把两者包一层：
 * `inject()` 在上下文缺失时**立即抛错**，避免 part 被放到 Root 外面时静默降级。
 *
 * ```ts
 * const DialogCtx = createContext<DialogContextValue>('Dialog')
 * DialogCtx.provide({ open, setOpen })
 * const ctx = DialogCtx.inject()      // 缺失 → throw
 * const ctx = DialogCtx.tryInject()   // 缺失 → null
 * ```
 */
export interface UIContext<T> {
  readonly key: InjectionKey<T>
  provide(value: T): void
  inject(): T
  tryInject(): T | null
}

export function createContext<T>(name: string): UIContext<T> {
  const key = Symbol(name) as InjectionKey<T>

  return {
    key,
    provide(value: T) {
      provide(key, value)
    },
    inject(): T {
      const value = inject(key, null as unknown as T)
      if (value === null || value === undefined) {
        throw new Error(`[ui] <${name}> 的 part 必须放在对应的 Root 内部使用。`)
      }
      return value
    },
    tryInject(): T | null {
      return inject<T | null>(key, null)
    },
  }
}
