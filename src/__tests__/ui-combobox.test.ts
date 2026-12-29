/**
 * Autocomplete / Combobox 冒烟单测
 *
 * 覆盖点（happy-dom 环境，不依赖真实定位）：
 *  • Autocomplete：输入驱动过滤、点击候选项提交文本、Empty 分支
 *  • Combobox：输入过滤、点击候选项提交选中值、输入框回显选中项文案
 *
 * 注：不用 JSX 语法（vue-jsx 的 vdom runtime 在 vitest 里无法解析），
 * 统一用 h() + 插槽对象。
 */
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { Autocomplete, Combobox } from '@/ui'
import type { AutocompleteOption, ComboboxOption } from '@/ui'

const AC_OPTIONS: AutocompleteOption[] = [
  { value: 'vue', label: 'Vue' },
  { value: 'vite', label: 'Vite' },
]

const CB_OPTIONS: ComboboxOption[] = [
  { value: 'vue', label: 'Vue' },
  { value: 'solid', label: 'Solid' },
]

const flush = async (): Promise<void> => {
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('Autocomplete', () => {
  it('输入驱动过滤，点击候选项提交文本', async () => {
    const value = ref('')
    const App = defineComponent({
      name: 'AcTestApp',
      setup() {
        return () =>
          h(Autocomplete.Root, {
            value: value.value,
            onValueChange: (next: string) => (value.value = next),
            items: AC_OPTIONS,
          }, {
            default: () => [
              h(Autocomplete.Input, { placeholder: 'pick' }),
              h(Autocomplete.Portal, null, {
                default: () =>
                  h(Autocomplete.Positioner, null, {
                    default: () =>
                      h(Autocomplete.Popup, null, {
                        default: (scope: {
                          isEmpty: boolean
                          options: AutocompleteOption[]
                        }) =>
                          scope.isEmpty
                            ? [h(Autocomplete.Empty, null, { default: () => 'none' })]
                            : scope.options.map((option) =>
                                h(Autocomplete.Item, {
                                  key: option.value,
                                  value: option.value,
                                  label: option.label,
                                }, { default: () => option.label }),
                              ),
                      }),
                  }),
              }),
            ],
          })
      },
    })

    const wrapper = mount(App, { attachTo: document.body })
    const input = wrapper.find('input')
    expect(input.exists()).toBe(true)

    await input.setValue('vu')
    // 输入触发弹层打开，Portal 渲染到 body
    await flush()
    let options = document.querySelectorAll('[role="option"]')
    expect(options.length).toBe(1)
    // DOM reference must be registered with Floating UI; otherwise the popup stays hidden at (0,0).
    expect((document.querySelector('.ui-positioner') as HTMLElement | null)?.style.visibility).toBe('visible')
    expect(options[0]?.textContent).toContain('Vue')

    // 点击候选项 → 提交文本并关闭
    ;(options[0] as HTMLElement).click()
    await flush()
    expect(value.value).toBe('Vue')

    // 无匹配 → Empty 分支
    await input.setValue('zzz')
    await flush()
    options = document.querySelectorAll('[role="option"]')
    expect(options.length).toBe(0)
    expect(document.body.textContent).toContain('none')

    wrapper.unmount()
  })
})

describe('Combobox', () => {
  it('输入过滤候选项，点击提交选中值并回显文案', async () => {
    const value = ref<string | number | undefined>(undefined)
    const App = defineComponent({
      name: 'CbTestApp',
      setup() {
        return () =>
          h(Combobox.Root, {
            value: value.value,
            onValueChange: (next: string | number | undefined) => (value.value = next),
            items: CB_OPTIONS,
          }, {
            default: () => [
              h(Combobox.Input, { placeholder: 'pick', clearable: true }),
              h(Combobox.Portal, null, {
                default: () =>
                  h(Combobox.Positioner, null, {
                    default: () =>
                      h(Combobox.Popup, null, {
                        default: (scope: {
                          isEmpty: boolean
                          options: ComboboxOption[]
                        }) =>
                          scope.isEmpty
                            ? [h(Combobox.Empty, null, { default: () => 'none' })]
                            : scope.options.map((option) =>
                                h(Combobox.Item, {
                                  key: String(option.value),
                                  value: option.value,
                                  label: option.label,
                                }, { default: () => option.label }),
                              ),
                      }),
                  }),
              }),
            ],
          })
      },
    })

    const wrapper = mount(App, { attachTo: document.body })
    const input = wrapper.find('input')
    expect(input.exists()).toBe(true)

    await input.setValue('sol')
    await flush()
    const options = document.querySelectorAll('[role="option"]')
    expect(options.length).toBe(1)
    // DOM reference must be registered with Floating UI; otherwise the popup stays hidden at (0,0).
    expect((document.querySelector('.ui-positioner') as HTMLElement | null)?.style.visibility).toBe('visible')
    expect(options[0]?.textContent).toContain('Solid')

    ;(options[0] as HTMLElement).click()
    await flush()
    expect(value.value).toBe('solid')

    // 选中后输入框回显候选 label
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Solid')

    wrapper.unmount()
  })
})
