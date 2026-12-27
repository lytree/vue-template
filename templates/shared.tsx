import { defineComponent, ref } from 'vue'
import { Button, Dialog } from '@mist/ui'
import { ArrowUpRight, Layers, Sun, Check, Circle } from '@lucide/vue'
import './shared.css'

export const Action = defineComponent({
  props: { label: { type: String, required: true }, title: String },
  setup(props, { slots }) {
    return () => (
      <Dialog.Root>
        <Dialog.Trigger class="mt-action">
          {props.label}
          <ArrowUpRight size={17} />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>{props.title || props.label}</Dialog.Title>
            <Dialog.Description>{slots.default?.()}</Dialog.Description>
            <Dialog.Close as={Button}>关闭</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    )
  },
})

export const Mast = () => (
  <div class="mt-row">
    <strong class="mt-line">
      <Layers size={22} /> MIST Studio
    </strong>
    <Action label="联系我们" title="一起做点新东西">
      设计合作 · hello@example.com（示例地址）
    </Action>
  </div>
)

export const Tasks = defineComponent({
  setup() {
    const items = ref(['整理本周灵感', '完成首页设计', '约一次设计评审'])
    const done = ref(['整理本周灵感'])
    const next = ref('')
    function toggle(item: string) {
      done.value = done.value.includes(item)
        ? done.value.filter((x) => x !== item)
        : [...done.value, item]
    }
    return () => (
      <section class="mt-card">
        <div class="mt-row">
          <strong class="mt-line">
            <Sun /> 今日清单
          </strong>
          <span>
            {done.value.length} / {items.value.length}
          </span>
        </div>
        <progress aria-label="任务完成度" max={items.value.length} value={done.value.length} />
        {items.value.map((item) => (
          <button
            key={item}
            class="mt-item"
            aria-pressed={done.value.includes(item)}
            onClick={() => toggle(item)}
          >
            {done.value.includes(item) ? <Check /> : <Circle />}
            {item}
          </button>
        ))}
        <form
          class="mt-line"
          onSubmit={(e) => {
            e.preventDefault()
            items.value.push(next.value.trim())
            next.value = ''
          }}
        >
          <input
            aria-label="新任务"
            placeholder="添加一项任务"
            maxlength={56}
            value={next.value}
            onInput={(e) => (next.value = (e.target as HTMLInputElement).value)}
          />
          <Button disabled={!next.value.trim() || items.value.includes(next.value.trim())} type="submit">
            添加
          </Button>
        </form>
      </section>
    )
  },
})
