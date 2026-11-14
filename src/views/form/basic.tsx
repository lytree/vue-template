import { defineComponent } from 'vue'
import {
  Button,
  Field,
  Form,
  FormItem,
  Input,
  NumberField,
  RadioGroup,
  RadioButton,
  Select,
  Switch,
  Textarea,
  message,
  useFormValidation,
} from '@/ui'
import PageContainer from '@/components/PageContainer'
import * as u from '@/styles/utility'
import s from './basic.module.scss'

interface FormModel extends Record<string, unknown> {
  name: string
  code: string
  owner: string
  type: string
  level: number
  enabled: boolean
  description: string
}

const OWNERS = ['林晚', '周予安', '许知遥', '陈墨']

const TYPES = [
  { label: '内部项目', value: 'internal' },
  { label: '对外项目', value: 'external' },
  { label: '混合', value: 'mixed' },
]

export default defineComponent({
  name: 'BasicFormPage',
  setup() {
    const form = useFormValidation<FormModel>({
      initialValues: {
        name: '',
        code: '',
        owner: '',
        type: 'internal',
        level: 1,
        enabled: true,
        description: '',
      },
      rules: {
        name: [
          { required: true, message: '请输入项目名称' },
          { min: 2, max: 24, message: '长度需在 2 到 24 个字符之间' },
        ],
        code: [
          { required: true, message: '请输入项目标识' },
          {
            pattern: /^[a-z][a-z0-9-]*$/,
            message: '只能以小写字母开头，包含小写字母、数字或短横线',
          },
        ],
        owner: [{ required: true, message: '请选择负责人' }],
        description: [{ max: 200, message: '最多 200 个字符' }],
      },
    })

    async function handleSubmit() {
      const ok = await form.validate()
      if (ok) message.success('校验通过，已提交（示例）')
      else message.error('请先修正表单中的错误')
    }

    function handleReset() {
      form.reset()
    }

    return () => (
      <PageContainer title="表单页" subtitle="基础表单与校验规则，演示自建 Field / Form 的用法。">
        {{
          default: () => (
            <div class={`${u.appCard} ${u.maxW3xl} ${u.p6}`}>
              <Form
                class={s.form}
                errors={form.errors}
                onClearErrors={(name) => form.clearErrors(name as keyof FormModel)}
                onSubmit={handleSubmit}
              >
                <FormItem label="项目名称" name="name" required error={form.errors.name}>
                  <Input
                    modelValue={form.values.name}
                    {...{ placeholder: '例如：订单中心' }}
                    clearable
                    onUpdate:modelValue={(value: string) => form.setFieldValue('name', value)}
                  />
                </FormItem>

                <FormItem label="项目标识" name="code" required error={form.errors.code}>
                  <Input
                    modelValue={form.values.code}
                    {...{ placeholder: '例如：order-center' }}
                    clearable
                    onUpdate:modelValue={(value: string) => form.setFieldValue('code', value)}
                  />
                </FormItem>

                <FormItem label="负责人" name="owner" required error={form.errors.owner}>
                  <Select.Root
                    value={form.values.owner || undefined}
                    onValueChange={(value) => form.setFieldValue('owner', value ? String(value) : '')}
                  >
                    <Select.Trigger placeholder="请选择负责人" class={s.selectFull} />
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          {OWNERS.map((name) => (
                            <Select.Item key={name} value={name} label={name}>
                              {name}
                            </Select.Item>
                          ))}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                </FormItem>

                <FormItem label="项目类型" name="type">
                  <RadioGroup
                    value={form.values.type}
                    onValueChange={(value) => form.setFieldValue('type', String(value))}
                  >
                    {TYPES.map((item) => (
                      <RadioButton key={item.value} value={item.value}>
                        {item.label}
                      </RadioButton>
                    ))}
                  </RadioGroup>
                </FormItem>

                <FormItem label="优先级" name="level">
                  <div class={s.inlineField}>
                    <NumberField.Root
                      value={form.values.level}
                      min={1}
                      max={5}
                      onValueChange={(value) => form.setFieldValue('level', value ?? 1)}
                    >
                      <NumberField.Decrement />
                      <NumberField.Input />
                      <NumberField.Increment />
                    </NumberField.Root>
                    <span class={s.priorityHint}>1 最低，5 最高</span>
                  </div>
                </FormItem>

                <FormItem label="立即启用" name="enabled">
                  <Switch
                    checked={form.values.enabled}
                    onCheckedChange={(checked) => form.setFieldValue('enabled', checked)}
                  />
                </FormItem>

                <FormItem
                  label="项目描述"
                  name="description"
                  error={form.errors.description}
                >
                  <Textarea
                    modelValue={form.values.description}
                    rows={4}
                    maxlength={200}
                    showCount
                    {...{ placeholder: '简要描述这个项目的目标与范围' }}
                    onUpdate:modelValue={(value: string) =>
                      form.setFieldValue('description', value)
                    }
                  />
                </FormItem>

                <Field.Root>
                  <div class={s.buttonRow}>
                    <Button type="submit" variant="solid" tone="primary">
                      提交
                    </Button>
                    <Button onClick={handleReset}>重置</Button>
                  </div>
                </Field.Root>
              </Form>
            </div>
          ),
        }}
      </PageContainer>
    )
  },
})
