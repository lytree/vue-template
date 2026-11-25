import { computed, defineComponent, h, ref } from 'vue'
import { FileText, Upload, X } from '@lucide/vue'
import {
  Autocomplete,
  Button,
  CheckableTag,
  Checkbox,
  CheckboxButton,
  CheckboxGroup,
  Combobox,
  Form,
  FormItem,
  Input,
  NumberField,
  OTPField,
  Radio,
  RadioButton,
  RadioGroup,
  Rate,
  Segmented,
  Select,
  Slider,
  Switch,
  Tag,
  Textarea,
  Transfer,
  Tree,
  message,
  useFormValidation,
  type AutocompleteOption,
  type AutocompletePopupSlot,
  type ComboboxOption,
  type ComboboxPopupSlot,
} from '@/ui'

import PageContainer from '@/components/PageContainer'
import DemoBlock from '@/components/DemoBlock'
import * as u from '@/styles/utility'
import s from './form.module.scss'

interface FormModel extends Record<string, unknown> {
  name: string
  region: string
  agree: boolean
}

const CASCADER_OPTIONS = [
  {
    value: 'zhejiang',
    label: '浙江',
    children: [
      { value: 'hangzhou', label: '杭州' },
      { value: 'ningbo', label: '宁波' },
    ],
  },
  {
    value: 'jiangsu',
    label: '江苏',
    children: [
      { value: 'nanjing', label: '南京' },
      { value: 'suzhou', label: '苏州' },
    ],
  },
]

const CASCADER_TREE = CASCADER_OPTIONS.map((province) => ({
  key: province.value,
  title: province.label,
  children: province.children.map((city) => ({ key: city.value, title: city.label })),
}))

const TREE_DATA = [
  {
    key: 'frontend',
    title: '前端',
    children: [
      { key: 'vue', title: 'Vue' },
      { key: 'react', title: 'React' },
    ],
  },
  {
    key: 'backend',
    title: '后端',
    children: [
      { key: 'node', title: 'Node.js' },
      { key: 'go', title: 'Go' },
    ],
  },
]

const TRANSFER_DATA = Array.from({ length: 8 }, (_, index) => ({
  key: index + 1,
  label: `选项 ${index + 1}`,
}))

const SELECT_V2_OPTIONS = Array.from({ length: 200 }, (_, index) => ({
  label: `选项 ${index + 1}`,
  value: `v${index + 1}`,
}))

const AUTOCOMPLETE_POOL: AutocompleteOption[] = [
  { value: 'vue', label: 'Vue' },
  { value: 'vite', label: 'Vite' },
  { value: 'vitest', label: 'Vitest' },
  { value: 'vue-router', label: 'Vue Router' },
  { value: 'vueuse', label: 'VueUse' },
  { value: 'volar', label: 'Volar' },
]

const COMBOBOX_OPTIONS: ComboboxOption[] = [
  { value: 'vue', label: 'Vue' },
  { value: 'react', label: 'React' },
  { value: 'svelte', label: 'Svelte' },
  { value: 'solid', label: 'Solid' },
  { value: 'qwik', label: 'Qwik' },
  { value: 'angular', label: 'Angular', disabled: true },
]

const MENTION_POOL = ['林晚', '周予安', '许知遥', '陈墨']

const TIME_OPTIONS = (() => {
  const out: Array<{ label: string; value: string }> = []
  for (let minutes = 8 * 60 + 30; minutes <= 18 * 60 + 30; minutes += 30) {
    const hh = String(Math.floor(minutes / 60)).padStart(2, '0')
    const mm = String(minutes % 60).padStart(2, '0')
    const text = `${hh}:${mm}`
    out.push({ label: text, value: text })
  }
  return out
})()

const MAX_UPLOAD_FILES = 3

/** 表单页：自建 UI 表单族在 TSX 里的调用约定 */
export default defineComponent({
  name: 'ComponentsFormPage',
  setup() {
    /* ---------------- 表单校验 ---------------- */
    const form = useFormValidation<FormModel>({
      initialValues: { name: '', region: '', agree: false },
      rules: {
        name: [{ required: true, message: '请输入名称' }],
        region: [{ required: true, message: '请选择归属地区' }],
      },
    })

    async function handleSubmit() {
      const ok = await form.validate()
      if (ok) message.success('校验通过，已提交')
      else message.error('请先修正表单中的错误')
    }

    /* ---------------- 受控值 ---------------- */
    const text = ref('')
    const textarea = ref('')
    const number = ref(3)
    const tags = ref<string[]>(['Vue', 'Vite'])
    const tagDraft = ref('')
    const otp = ref('')
    const mention = ref('')
    const autocomplete = ref('')
    const combobox = ref<ComboboxOption['value'] | undefined>(undefined)
    const select = ref('')
    const selectMulti = ref<string[]>([])
    const selectV2 = ref('')
    const province = ref('')
    const city = ref('')
    const cascaderCities = ref<string[]>([])
    const cascaderPath = ref<string[]>(['zhejiang', 'hangzhou'])
    const checks = ref<string[]>(['vue'])
    const radio = ref('vue')
    const toggle = ref(true)
    const slider = ref(40)
    const sliderRange = ref<number[]>([20, 70])
    const rate = ref(3)
    const date = ref('')
    const dateRange = ref<string[]>(['', ''])
    const time = ref('')
    const timeRange = ref<string[]>(['', ''])
    const timeSelect = ref('')
    const color = ref('#1677ff')
    const transfer = ref<number[]>([1, 2])
    const treeValue = ref<string[]>([])
    const segmented = ref('日')
    const checkTag = ref(false)

    const cityOptions = computed(
      () => CASCADER_OPTIONS.find((item) => item.value === province.value)?.children ?? [],
    )

    const setText = (value?: unknown) => (text.value = String(value ?? ''))

    function addTag() {
      const next = tagDraft.value.trim()
      if (!next) return
      if (!tags.value.includes(next)) tags.value = [...tags.value, next]
      tagDraft.value = ''
    }

    function removeTag(tag: string) {
      tags.value = tags.value.filter((item) => item !== tag)
    }

    /* ---------------- 上传（不引入额外依赖的原生实现） ---------------- */
    const uploadInput = ref<HTMLInputElement | null>(null)
    const uploadFiles = ref<File[]>([])
    const dragOver = ref(false)

    function appendFiles(files: FileList | null) {
      if (!files) return
      const next = [...uploadFiles.value]
      for (const file of Array.from(files)) {
        if (next.length >= MAX_UPLOAD_FILES) break
        if (next.some((item) => item.name === file.name && item.size === file.size)) continue
        next.push(file)
      }
      uploadFiles.value = next
    }

    function removeFile(index: number) {
      uploadFiles.value = uploadFiles.value.filter((_, offset) => offset !== index)
    }

    return () => (
      <PageContainer
        title="表单组件"
        subtitle="自建 UI 表单族的 TSX 调用。核心约定：受控值拆成 value / modelValue 与对应的更新事件。"
      >
        {{
          default: () => (
            <div class={u.stackCol}>
              <DemoBlock
                title="Form / FormItem · 校验"
                desc="用 useFormValidation 管理 values / errors；提交时统一校验，错误通过 FormItem 的 error 回填。"
                block
              >
                <Form
                  class={u.maxWmd}
                  errors={form.errors}
                  onClearErrors={(name) => form.clearErrors(name as keyof FormModel)}
                  onSubmit={handleSubmit}
                >
                  <FormItem label="名称" name="name" required error={form.errors.name}>
                    <Input
                      modelValue={form.values.name}
                      {...{ placeholder: '请输入名称' }}
                      clearable
                      onUpdate:modelValue={(value: string) => form.setFieldValue('name', value)}
                    />
                  </FormItem>

                  <FormItem label="归属地区" name="region" required error={form.errors.region}>
                    <Select.Root
                      value={form.values.region || undefined}
                      onValueChange={(value) =>
                        form.setFieldValue('region', value ? String(value) : '')
                      }
                    >
                      <Select.Trigger placeholder="请选择" class={s.formSelectFull} />
                      <Select.Portal>
                        <Select.Positioner>
                          <Select.Popup>
                            {['浙江', '江苏', '广东'].map((item) => (
                              <Select.Item key={item} value={item} label={item}>
                                {item}
                              </Select.Item>
                            ))}
                          </Select.Popup>
                        </Select.Positioner>
                      </Select.Portal>
                    </Select.Root>
                  </FormItem>

                  <FormItem label="同意协议" name="agree">
                    <Checkbox
                      checked={form.values.agree}
                      onCheckedChange={(checked) => form.setFieldValue('agree', checked)}
                    >
                      我已阅读并同意
                    </Checkbox>
                  </FormItem>

                  <FormItem>
                    <Button type="submit" variant="solid" tone="primary">
                      提交校验
                    </Button>
                  </FormItem>
                </Form>
              </DemoBlock>

              <DemoBlock
                title="Input"
                desc="文本 / 多行 / 密码 / 前后缀 / 尺寸；前后缀是具名插槽，用对象字面量传入。"
                block
              >
                <div class={s.inputStack}>
                  <Input
                    modelValue={text.value}
                    onUpdate:modelValue={setText}
                    {...{ placeholder: '基础输入框' }}
                    clearable
                    class={u.maxWmd}
                  />
                  <Input
                    modelValue={text.value}
                    onUpdate:modelValue={setText}
                    {...{ placeholder: '带前后缀' }}
                    class={u.maxWmd}
                  >
                    {{
                      prefix: () => <span class={u.textTextTertiary}>@</span>,
                      suffix: () => <span class={u.textTextTertiary}>.com</span>,
                    }}
                  </Input>
                  <Textarea
                    modelValue={textarea.value}
                    onUpdate:modelValue={(value?: string) => (textarea.value = value ?? '')}
                    rows={3}
                    {...{ placeholder: '多行文本' }}
                    class={u.maxWmd}
                  />
                  <Input
                    modelValue={text.value}
                    onUpdate:modelValue={setText}
                    type="password"
                    {...{ placeholder: '密码' }}
                    class={u.maxWmd}
                  />
                  <Input
                    modelValue={text.value}
                    onUpdate:modelValue={setText}
                    size="sm"
                    {...{ placeholder: '小尺寸' }}
                    class={u.maxWmd}
                  />
                </div>
              </DemoBlock>

              <DemoBlock
                title="NumberField"
                desc="数字输入，min / max / step / precision 控制范围与精度。"
              >
                <NumberField.Root
                  value={number.value}
                  min={0}
                  max={10}
                  onValueChange={(value) => (number.value = value ?? 0)}
                >
                  <NumberField.Decrement />
                  <NumberField.Input />
                  <NumberField.Increment />
                </NumberField.Root>
                <NumberField.Root
                  value={number.value}
                  step={0.5}
                  precision={1}
                  onValueChange={(value) => (number.value = value ?? 0)}
                >
                  <NumberField.Decrement />
                  <NumberField.Input />
                  <NumberField.Increment />
                </NumberField.Root>
                <NumberField.Root value={number.value} disabled>
                  <NumberField.Decrement />
                  <NumberField.Input />
                  <NumberField.Increment />
                </NumberField.Root>
              </DemoBlock>

              <DemoBlock
                title="标签输入 · Input + Tag"
                desc="在输入框内回车生成标签，点击标签的关闭按钮移除；值仍是字符串数组。"
                block
              >
                <div class={s.tagInput}>
                  <div class={s.tagList}>
                    {tags.value.map((tag) => (
                      <Tag key={tag} closable onClose={() => removeTag(tag)}>
                        {tag}
                      </Tag>
                    ))}
                  </div>
                  <Input
                    modelValue={tagDraft.value}
                    onUpdate:modelValue={(value: string) => (tagDraft.value = value)}
                    {...{
                      placeholder: '回车添加标签',
                      onKeydown: (event: KeyboardEvent) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addTag()
                        }
                      },
                    }}
                  />
                </div>
              </DemoBlock>

              <DemoBlock
                title="OTPField"
                desc="一次性验证码输入框，length 控制位数；支持逐格输入与整段粘贴。"
              >
                <OTPField
                  value={otp.value}
                  length={6}
                  onValueChange={(value) => (otp.value = value)}
                />
                <OTPField
                  value={otp.value}
                  length={4}
                  onValueChange={(value) => (otp.value = value)}
                />
              </DemoBlock>

              <DemoBlock
                title="Input · 提及"
                desc="自建 UI 暂无 Mention，用带 @ 前缀和原生候选项的输入框模拟提及。"
                block
              >
                <Input
                  modelValue={mention.value}
                  onUpdate:modelValue={(value: string) => (mention.value = value)}
                  {...{ placeholder: '输入 @ 触发提及', list: 'mention-pool' }}
                  class={u.maxWmd}
                >
                  {{ prefix: () => <span class={u.textTextTertiary}>@</span> }}
                </Input>
                <datalist id="mention-pool">
                  {MENTION_POOL.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </DemoBlock>

              <DemoBlock
                title="Autocomplete"
                desc="输入 + 过滤候选列表；值就是输入框文本，支持不命中候选的自由输入，Popup 作用域插槽渲染过滤结果。"
                block
              >
                <Autocomplete.Root
                  value={autocomplete.value}
                  onValueChange={(value) => (autocomplete.value = value)}
                  items={AUTOCOMPLETE_POOL}
                >
                  <Autocomplete.Input
                    {...{ placeholder: '输入 Vue / Vite 试试' }}
                    class={u.maxWmd}
                  />
                  <Autocomplete.Portal>
                    <Autocomplete.Positioner>
                      <Autocomplete.Popup>
                        {({ options, isEmpty }: AutocompletePopupSlot) =>
                          isEmpty ? (
                            <Autocomplete.Empty>没有匹配的候选</Autocomplete.Empty>
                          ) : (
                            options.map((option) => (
                              <Autocomplete.Item
                                key={option.value}
                                value={option.value}
                                label={option.label}
                              >
                                {option.label}
                              </Autocomplete.Item>
                            ))
                          )
                        }
                      </Autocomplete.Popup>
                    </Autocomplete.Positioner>
                  </Autocomplete.Portal>
                </Autocomplete.Root>
                <div class={u.textTextTertiary}>当前文本：{autocomplete.value || '（空）'}</div>
              </DemoBlock>

              <DemoBlock
                title="Combobox"
                desc="可搜索下拉；值是选中的候选项，输入文本驱动过滤，clearable 时 Backspace 也能清空。"
                block
              >
                <Combobox.Root
                  value={combobox.value}
                  onValueChange={(value) => (combobox.value = value)}
                  items={COMBOBOX_OPTIONS}
                >
                  <Combobox.Input
                    {...{ placeholder: '搜索并选择框架' }}
                    clearable
                    class={u.importantW52}
                  />
                  <Combobox.Portal>
                    <Combobox.Positioner>
                      <Combobox.Popup>
                        {({ options, isEmpty }: ComboboxPopupSlot) =>
                          isEmpty ? (
                            <Combobox.Empty>没有匹配的候选</Combobox.Empty>
                          ) : (
                            options.map((option) => (
                              <Combobox.Item
                                key={String(option.value)}
                                value={option.value}
                                label={option.label}
                                disabled={option.disabled}
                              >
                                {option.label}
                              </Combobox.Item>
                            ))
                          )
                        }
                      </Combobox.Popup>
                    </Combobox.Positioner>
                  </Combobox.Portal>
                </Combobox.Root>
                <div class={u.textTextTertiary}>
                  当前选中：{combobox.value === undefined ? '（未选择）' : String(combobox.value)}
                </div>
              </DemoBlock>

              <DemoBlock
                title="Select / Select.Item / Select.Group"
                desc="选项通过 Select.Item 传入；分组用 Select.Group + Select.GroupLabel；多选时 value 是数组。"
                block
              >
                <div class={s.selectGroupRow}>
                  <Select.Root
                    value={select.value || undefined}
                    onValueChange={(value) => (select.value = value ? String(value) : '')}
                  >
                    <Select.Trigger placeholder="单选" class={u.importantW52} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          <Select.Item value="vue" label="Vue">
                            Vue
                          </Select.Item>
                          <Select.Item value="react" label="React">
                            React
                          </Select.Item>
                          <Select.Item value="svelte" label="Svelte">
                            Svelte
                          </Select.Item>
                          <Select.Item value="angular" label="Angular" disabled>
                            Angular
                          </Select.Item>
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>

                  <Select.Root
                    value={select.value || undefined}
                    onValueChange={(value) => (select.value = value ? String(value) : '')}
                  >
                    <Select.Trigger placeholder="带分组" class={u.importantW52} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          <Select.Group>
                            <Select.GroupLabel>前端框架</Select.GroupLabel>
                            <Select.Item value="vue" label="Vue">
                              Vue
                            </Select.Item>
                            <Select.Item value="react" label="React">
                              React
                            </Select.Item>
                          </Select.Group>
                          <Select.Group>
                            <Select.GroupLabel>构建工具</Select.GroupLabel>
                            <Select.Item value="vite" label="Vite">
                              Vite
                            </Select.Item>
                            <Select.Item value="webpack" label="Webpack">
                              Webpack
                            </Select.Item>
                          </Select.Group>
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>

                  <Select.Root
                    multiple
                    value={selectMulti.value}
                    onValueChange={(value) =>
                      (selectMulti.value = (Array.isArray(value) ? value : [value]).map(String))
                    }
                  >
                    <Select.Trigger placeholder="多选" class={u.importantW64} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          {['Vue', 'React', 'Svelte', 'Solid'].map((item) => (
                            <Select.Item key={item} value={item} label={item}>
                              {item}
                            </Select.Item>
                          ))}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Select · 海量选项"
                desc="同一套 Select 用 200 条选项演示大列表；自建 UI 暂未内置虚拟滚动。"
                block
              >
                <Select.Root
                  value={selectV2.value || undefined}
                  onValueChange={(value) => (selectV2.value = value ? String(value) : '')}
                >
                  <Select.Trigger placeholder="200 条选项" class={u.importantW72} />
                  <Select.Portal>
                    <Select.Positioner>
                      <Select.Popup>
                        {SELECT_V2_OPTIONS.map((option) => (
                          <Select.Item key={option.value} value={option.value} label={option.label}>
                            {option.label}
                          </Select.Item>
                        ))}
                      </Select.Popup>
                    </Select.Positioner>
                  </Select.Portal>
                </Select.Root>
              </DemoBlock>

              <DemoBlock
                title="级联选择 · 联动 Select"
                desc="自建 UI 暂无 Cascader，用「省份 → 城市」两个联动 Select 表达级联语义。"
                block
              >
                <div class={s.selectGroupRow}>
                  <Select.Root
                    value={province.value || undefined}
                    onValueChange={(value) => {
                      province.value = value ? String(value) : ''
                      city.value = ''
                    }}
                  >
                    <Select.Trigger placeholder="请选择省份" class={u.importantW52} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          {CASCADER_OPTIONS.map((option) => (
                            <Select.Item key={option.value} value={option.value} label={option.label}>
                              {option.label}
                            </Select.Item>
                          ))}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>

                  <Select.Root
                    value={city.value || undefined}
                    disabled={!province.value}
                    onValueChange={(value) => (city.value = value ? String(value) : '')}
                  >
                    <Select.Trigger placeholder="请选择城市" class={u.importantW52} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          {cityOptions.value.map((option) => (
                            <Select.Item key={option.value} value={option.value} label={option.label}>
                              {option.label}
                            </Select.Item>
                          ))}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>

                  <Select.Root
                    multiple
                    value={cascaderCities.value}
                    onValueChange={(value) =>
                      (cascaderCities.value = (Array.isArray(value) ? value : [value]).map(String))
                    }
                  >
                    <Select.Trigger placeholder="多选城市" class={u.importantW64} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          {CASCADER_OPTIONS.flatMap((option) =>
                            option.children.map((child) => (
                              <Select.Item
                                key={child.value}
                                value={child.value}
                                label={`${option.label} / ${child.label}`}
                              >
                                {`${option.label} / ${child.label}`}
                              </Select.Item>
                            )),
                          )}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                </div>
              </DemoBlock>

              <DemoBlock
                title="级联面板 · 内嵌 Tree"
                desc="不带弹出层的级联结果，用内嵌 Tree 展示同一份省市数据。"
                block
              >
                <Tree
                  nodes={CASCADER_TREE}
                  selectedKeys={cascaderPath.value}
                  onSelect={(keys) => (cascaderPath.value = keys.map(String))}
                  class={u.maxWmd}
                />
              </DemoBlock>

              <DemoBlock
                title="Checkbox / CheckboxButton / CheckboxGroup"
                desc="单个复选用 checked:boolean；成组交给 CheckboxGroup，值是一个数组。"
                block
              >
                <div class={s.inputStack}>
                  <div class={s.checkRow}>
                    <Checkbox
                      checked={checkTag.value}
                      onCheckedChange={(checked) => (checkTag.value = checked)}
                    >
                      单个复选
                    </Checkbox>
                    <Checkbox indeterminate>半选态</Checkbox>
                  </div>
                  <CheckboxGroup
                    value={checks.value}
                    onValueChange={(value) => (checks.value = value.map(String))}
                  >
                    <Checkbox value="vue">Vue</Checkbox>
                    <Checkbox value="react">React</Checkbox>
                    <Checkbox value="svelte">Svelte</Checkbox>
                  </CheckboxGroup>
                  <CheckboxGroup
                    value={checks.value}
                    onValueChange={(value) => (checks.value = value.map(String))}
                  >
                    <CheckboxButton value="vue">Vue</CheckboxButton>
                    <CheckboxButton value="react">React</CheckboxButton>
                    <CheckboxButton value="svelte">Svelte</CheckboxButton>
                  </CheckboxGroup>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Radio / RadioButton / RadioGroup"
                desc="单选用 RadioGroup 包一层，值写在 Radio 的 value 上。"
                block
              >
                <div class={s.radioStack}>
                  <RadioGroup
                    value={radio.value}
                    onValueChange={(value) => (radio.value = String(value))}
                  >
                    <Radio value="vue">Vue</Radio>
                    <Radio value="react">React</Radio>
                    <Radio value="svelte">Svelte</Radio>
                  </RadioGroup>
                  <RadioGroup
                    value={radio.value}
                    onValueChange={(value) => (radio.value = String(value))}
                  >
                    <RadioButton value="vue">Vue</RadioButton>
                    <RadioButton value="react">React</RadioButton>
                    <RadioButton value="svelte">Svelte</RadioButton>
                  </RadioGroup>
                </div>
              </DemoBlock>

              <DemoBlock
                title="Switch"
                desc="布尔开关；需要自定义取值时在业务侧把 boolean 映射成目标值。"
              >
                <Switch checked={toggle.value} onCheckedChange={(checked) => (toggle.value = checked)} />
                <div class={s.switchRow}>
                  <Switch checked={toggle.value} onCheckedChange={(checked) => (toggle.value = checked)} />
                  <span class={s.switchLabel}>{toggle.value ? 'Vue' : 'React'}</span>
                </div>
                <Switch checked={toggle.value} disabled />
              </DemoBlock>

              <DemoBlock title="Slider" desc="滑块；传数组即为范围模式。">
                <div class={s.sliderStack}>
                  <div class={s.sliderItem}>
                    <Slider
                      value={slider.value}
                      onValueChange={(value) => (slider.value = Number(value))}
                    />
                    <span class={s.sliderValue}>当前值：{slider.value}</span>
                  </div>
                  <div class={s.sliderItem}>
                    <Slider
                      value={sliderRange.value}
                      onValueChange={(value) =>
                        (sliderRange.value = Array.isArray(value) ? value : [value])
                      }
                    />
                    <span class={s.sliderValue}>当前区间：{sliderRange.value.join(' - ')}</span>
                  </div>
                  <Slider value={slider.value} disabled />
                </div>
              </DemoBlock>

              <DemoBlock title="Rate" desc="评分；allowHalf 支持半星。">
                <Rate value={rate.value} onChange={(value) => (rate.value = value)} />
                <div class={s.rateRow}>
                  <Rate
                    value={rate.value}
                    allowHalf
                    onChange={(value) => (rate.value = value)}
                  />
                  <span class={s.rateScore}>{rate.value} 分</span>
                </div>
                <Rate value={rate.value} disabled />
              </DemoBlock>

              <DemoBlock
                title="取色器 · 原生 input"
                desc="自建 UI 暂无 ColorPicker，用原生 input[type=color] 加色值展示。"
              >
                <input
                  type="color"
                  class={s.nativeColor}
                  value={color.value}
                  onInput={(event: Event) => (color.value = (event.target as HTMLInputElement).value)}
                />
                <div class={s.colorDisplay}>
                  当前：
                  <span class={s.colorSwatch} style={{ background: color.value }} />
                  <code class={s.colorCode}>{color.value}</code>
                </div>
              </DemoBlock>

              <DemoBlock
                title="日期选择 · 原生 input"
                desc="自建 UI 暂无 DatePicker，用原生 date / month 输入，值直接是格式化字符串。"
                block
              >
                <div class={s.dateRow}>
                  <input
                    type="date"
                    class={s.nativeField}
                    value={date.value}
                    onInput={(event: Event) => (date.value = (event.target as HTMLInputElement).value)}
                  />
                  <div class={s.nativeRange}>
                    <input
                      type="date"
                      class={s.nativeField}
                      value={dateRange.value[0]}
                      onInput={(event: Event) =>
                        (dateRange.value = [
                          (event.target as HTMLInputElement).value,
                          dateRange.value[1] ?? '',
                        ])
                      }
                    />
                    <span class={s.rangeSeparator}>至</span>
                    <input
                      type="date"
                      class={s.nativeField}
                      value={dateRange.value[1]}
                      onInput={(event: Event) =>
                        (dateRange.value = [
                          dateRange.value[0] ?? '',
                          (event.target as HTMLInputElement).value,
                        ])
                      }
                    />
                  </div>
                  <input
                    type="month"
                    class={s.nativeField}
                    value={date.value}
                    onInput={(event: Event) => (date.value = (event.target as HTMLInputElement).value)}
                  />
                </div>
              </DemoBlock>

              <DemoBlock title="时间选择 · 原生 input" desc="自建 UI 暂无 TimePicker，用原生 time 输入。">
                <div class={s.dateRow}>
                  <input
                    type="time"
                    step="1"
                    class={s.nativeField}
                    value={time.value}
                    onInput={(event: Event) => (time.value = (event.target as HTMLInputElement).value)}
                  />
                  <div class={s.nativeRange}>
                    <input
                      type="time"
                      step="1"
                      class={s.nativeField}
                      value={timeRange.value[0]}
                      onInput={(event: Event) =>
                        (timeRange.value = [
                          (event.target as HTMLInputElement).value,
                          timeRange.value[1] ?? '',
                        ])
                      }
                    />
                    <span class={s.rangeSeparator}>至</span>
                    <input
                      type="time"
                      step="1"
                      class={s.nativeField}
                      value={timeRange.value[1]}
                      onInput={(event: Event) =>
                        (timeRange.value = [
                          timeRange.value[0] ?? '',
                          (event.target as HTMLInputElement).value,
                        ])
                      }
                    />
                  </div>
                </div>
              </DemoBlock>

              <DemoBlock
                title="时间下拉 · Select"
                desc="从下拉列表里选时间，选项由 08:30 到 18:30 每 30 分钟生成。"
              >
                <Select.Root
                  value={timeSelect.value || undefined}
                  onValueChange={(value) => (timeSelect.value = value ? String(value) : '')}
                >
                  <Select.Trigger placeholder="选择时间" class={u.importantW52} />
                  <Select.Portal>
                    <Select.Positioner>
                      <Select.Popup>
                        {TIME_OPTIONS.map((option) => (
                          <Select.Item key={option.value} value={option.value} label={option.label}>
                            {option.label}
                          </Select.Item>
                        ))}
                      </Select.Popup>
                    </Select.Positioner>
                  </Select.Portal>
                </Select.Root>
              </DemoBlock>

              <DemoBlock
                title="Transfer"
                desc="穿梭框；dataSource 是数据源，targetKeys 是右侧已选项的 key 数组。"
                block
              >
                <Transfer
                  dataSource={TRANSFER_DATA}
                  targetKeys={transfer.value}
                  onChange={(keys) => (transfer.value = keys.map(Number))}
                />
              </DemoBlock>

              <DemoBlock
                title="Tree · 树形选择"
                desc="树形选择用内嵌 Tree 表达；nodes 传树结构，selectedKeys 保存选中路径。"
                block
              >
                <Tree
                  nodes={TREE_DATA}
                  selectedKeys={treeValue.value}
                  defaultExpandAll
                  onSelect={(keys) => (treeValue.value = keys.map(String))}
                  class={u.maxWmd}
                />
              </DemoBlock>

              <DemoBlock
                title="文件选择 · 原生 input"
                desc="自建 UI 暂无 Upload，用原生 input[type=file] 收集文件，只在本地展示、不发请求。"
                block
              >
                <div class={s.uploadBlock}>
                  <div
                    class={[s.uploadDrop, dragOver.value && s.uploadDropActive]}
                    role="button"
                    tabindex={0}
                    onClick={() => uploadInput.value?.click()}
                    onKeydown={(event: KeyboardEvent) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        uploadInput.value?.click()
                      }
                    }}
                    onDragover={(event: DragEvent) => {
                      event.preventDefault()
                      dragOver.value = true
                    }}
                    onDragleave={() => (dragOver.value = false)}
                    onDrop={(event: DragEvent) => {
                      event.preventDefault()
                      dragOver.value = false
                      appendFiles(event.dataTransfer?.files ?? null)
                    }}
                  >
                    <Upload size={32} class={u.textTextTertiary} />
                    <span>点击或拖拽文件到此处</span>
                    <span class={s.uploadHint}>最多 {MAX_UPLOAD_FILES} 个文件，仅本地演示</span>
                  </div>
                  <input
                    ref={uploadInput}
                    type="file"
                    multiple
                    class={s.uploadInput}
                    onChange={(event: Event) => {
                      const input = event.target as HTMLInputElement
                      appendFiles(input.files)
                      input.value = ''
                    }}
                  />
                  {uploadFiles.value.length ? (
                    <ul class={s.fileList}>
                      {uploadFiles.value.map((file, index) => (
                        <li key={`${file.name}-${index}`} class={s.fileItem}>
                          {h(FileText, { size: 16 })}
                          <span class={s.fileName}>{file.name}</span>
                          <button
                            type="button"
                            class={s.fileRemove}
                            aria-label={`移除 ${file.name}`}
                            onClick={() => removeFile(index)}
                          >
                            {h(X, { size: 16 })}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </DemoBlock>

              <DemoBlock title="Segmented" desc="分段控制器，options 支持字符串或 { label, value }。">
                <Segmented
                  value={segmented.value}
                  options={['日', '周', '月']}
                  onChange={(value) => (segmented.value = String(value))}
                />
                <Segmented
                  value={segmented.value}
                  options={[
                    { label: '按天', value: '日' },
                    { label: '按周', value: '周' },
                    { label: '按月', value: '月' },
                  ]}
                  onChange={(value) => (segmented.value = String(value))}
                />
              </DemoBlock>

              <DemoBlock
                title="CheckableTag"
                desc="标签式复选。受控值是 checked / onCheckedChange。"
              >
                <CheckableTag
                  checked={checkTag.value}
                  onCheckedChange={(checked) => (checkTag.value = checked)}
                >
                  可点击标签
                </CheckableTag>
                <CheckableTag checked tone="primary">
                  选中态
                </CheckableTag>
                <CheckableTag checked disabled>
                  禁用
                </CheckableTag>
              </DemoBlock>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
