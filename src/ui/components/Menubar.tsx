import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
  type Ref,
} from 'vue'
import { createContext, cx, dataAttr } from '../core'
import { Menu, useMenuContext } from './Menu'
import s from './Menubar.module.scss'
import '../styles/base.scss'

/**
 * Menubar —— 转译自 Base UI `Menubar`（桌面应用式横向菜单栏）。
 *
 *   Menubar.Root → Menubar.List → (Menubar.Menu → Trigger + Portal → Positioner → Popup → Item ...)
 *
 * 实现策略：弹层与菜单项全部复用 `Menu`（同一套 role / 键盘 / typeahead），
 * Menubar 只负责横向协调：
 *  • 同一时刻只允许一个菜单打开（activeId 集中管理）
 *  • 悬停已打开菜单旁边的 Trigger 时自动切换（桌面惯例）
 *  • 方向键跨菜单：菜单打开时 ArrowLeft/Right 关闭当前并打开相邻菜单（高亮首项）；
 *    全部关闭时 ArrowLeft/Right 只在 Trigger 之间移动焦点
 *
 * 用法：
 *   <Menubar.Root>
 *     <Menubar.List>
 *       <Menubar.Menu>
 *         <Menubar.Trigger>文件</Menubar.Trigger>
 *         <Menubar.Portal>
 *           <Menubar.Positioner>
 *             <Menubar.Popup>
 *               <Menubar.Item onSelect={...}>新建</Menubar.Item>
 *             </Menubar.Popup>
 *           </Menubar.Positioner>
 *         </Menubar.Portal>
 *       </Menubar.Menu>
 *     </Menubar.List>
 *   </Menubar.Root>
 */

interface MenubarEntry {
  readonly id: string
  /** menuCtx.triggerRef —— 兼作注册表查找键（Positioner 侧靠它找回自己的 entry） */
  readonly triggerRef: Ref<HTMLElement | null>
  openWithEdge: (edge: 'first' | 'last') => void
  close: () => void
  disabled: boolean
}

interface MenubarContextValue {
  activeId: Readonly<Ref<string | null>>
  register: (entry: MenubarEntry) => void
  unregister: (entry: MenubarEntry) => void
  activate: (id: string) => void
  deactivate: () => void
  openAdjacent: (entry: MenubarEntry, dir: 1 | -1) => void
  focusAdjacent: (entry: MenubarEntry, dir: 1 | -1) => void
  findByTrigger: (triggerRef: Ref<HTMLElement | null>) => MenubarEntry | undefined
}

const MenubarCtx = createContext<MenubarContextValue>('Menubar')

/** 每个 Menubar.Menu 单元的身份信息，Trigger / Positioner 共享 */
interface MenuUnitValue {
  readonly id: string
  readonly disabled: Readonly<Ref<boolean>>
}

const MenuUnitCtx = createContext<MenuUnitValue>('Menubar.MenuUnit')

const Root = defineComponent({
  name: 'UIMenubarRoot',
  setup(_, { slots }) {
    const activeId = ref<string | null>(null)
    // shallowRef：MenubarEntry 内含 Ref 字段，普通 ref 会把类型深解包掉
    const entries = shallowRef<MenubarEntry[]>([])

    function register(entry: MenubarEntry): void {
      if (entries.value.includes(entry)) return
      entries.value = [...entries.value, entry]
    }

    function unregister(entry: MenubarEntry): void {
      if (!entries.value.includes(entry)) return
      entries.value = entries.value.filter((item) => item !== entry)
      if (activeId.value === entry.id) activeId.value = null
    }

    function activate(id: string): void {
      activeId.value = id
    }

    function deactivate(): void {
      activeId.value = null
    }

    /** 从 entry 出发按 dir 找下一个可用菜单 */
    function neighborOf(entry: MenubarEntry, dir: 1 | -1): MenubarEntry | undefined {
      const list = entries.value
      if (list.length < 2) return undefined
      const index = list.findIndex((item) => item.id === entry.id)
      if (index < 0) return undefined
      for (let step = 1; step < list.length; step += 1) {
        const candidate = list[(((index + dir * step) % list.length) + list.length) % list.length]
        if (candidate && !candidate.disabled) return candidate
      }
      return undefined
    }

    function openAdjacent(entry: MenubarEntry, dir: 1 | -1): void {
      const target = neighborOf(entry, dir)
      if (!target) {
        entry.close()
        return
      }
      // 先改 activeId 再关旧的：旧菜单的 onOpenChange(false) 守卫会跳过 deactivate，
      // 避免「关 A 清空 activeId → B 刚被激活又被清掉」的竞态
      activeId.value = target.id
      entry.close()
      target.openWithEdge('first')
    }

    function focusAdjacent(entry: MenubarEntry, dir: 1 | -1): void {
      const target = neighborOf(entry, dir)
      target?.triggerRef.value?.focus({ preventScroll: true })
    }

    function findByTrigger(triggerRef: Ref<HTMLElement | null>): MenubarEntry | undefined {
      return entries.value.find((entry) => entry.triggerRef === triggerRef)
    }

    MenubarCtx.provide({
      activeId,
      register,
      unregister,
      activate,
      deactivate,
      openAdjacent,
      focusAdjacent,
      findByTrigger,
    })

    return () => slots.default?.()
  },
})

const List = defineComponent({
  name: 'UIMenubarList',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    return () => (
      <div
        {...attrs}
        role="menubar"
        class={cx(s.menubar, attrs.class as string)}
      >
        {slots.default?.()}
      </div>
    )
  },
})

const MenuUnit = defineComponent({
  name: 'UIMenubarMenu',
  props: {
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const mb = MenubarCtx.inject()
    const id = useId()
    const disabled = computed(() => props.disabled)

    MenuUnitCtx.provide({ id, disabled })

    const isOpen = computed(() => mb.activeId.value === id)

    return () => (
      <Menu.Root
        open={isOpen.value}
        onOpenChange={(next: boolean) => {
          if (next) {
            mb.activate(id)
            return
          }
          // activeId 已经切给别的菜单时不回写 null，避免打断 openAdjacent 的切换
          if (mb.activeId.value === id) mb.deactivate()
        }}
      >
        {slots.default?.()}
      </Menu.Root>
    )
  },
})

const Trigger = defineComponent({
  name: 'UIMenubarTrigger',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const mb = MenubarCtx.inject()
    const unit = MenuUnitCtx.inject()
    const menu = useMenuContext()

    const entry: MenubarEntry = {
      id: unit.id,
      triggerRef: menu.triggerRef,
      openWithEdge: (edge) => menu.openWithEdge(edge),
      close: () => menu.setOpen(false),
      disabled: unit.disabled.value,
    }

    onMounted(() => {
      entry.disabled = unit.disabled.value
      mb.register(entry)
    })
    onBeforeUnmount(() => mb.unregister(entry))

    // 挂载期间 disabled 变化：同步到注册表里的 entry（罕见场景）
    watch(unit.disabled, (next) => {
      entry.disabled = next
    })

    return () => (
      <button
        {...attrs}
        ref={(el: unknown) => {
          menu.triggerRef.value = el as HTMLElement | null
          if (menu.position) menu.position.reference.value = el as HTMLElement | null
        }}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={menu.open.value}
        aria-disabled={unit.disabled.value || undefined}
        data-state={menu.open.value ? 'open' : 'closed'}
        data-disabled={dataAttr(unit.disabled.value)}
        class={cx(s.trigger, attrs.class as string)}
        onClick={(event: MouseEvent) => {
          if (unit.disabled.value) {
            event.preventDefault()
            return
          }
          if (menu.open.value) menu.setOpen(false, event, 'trigger-press')
          else menu.openWithEdge('first')
        }}
        onPointerenter={() => {
          // 仅在「已有别的菜单打开」时悬停切换；平时悬停不弹（避免误触）
          if (unit.disabled.value) return
          if (mb.activeId.value && mb.activeId.value !== unit.id) menu.openWithEdge('first')
        }}
        onKeydown={(event: KeyboardEvent) => {
          if (unit.disabled.value) return
          switch (event.key) {
            case 'ArrowDown':
              event.preventDefault()
              menu.openWithEdge('first')
              return
            case 'ArrowUp':
              event.preventDefault()
              menu.openWithEdge('last')
              return
            case 'ArrowRight':
              event.preventDefault()
              if (menu.open.value) mb.openAdjacent(entry, 1)
              else mb.focusAdjacent(entry, 1)
              return
            case 'ArrowLeft':
              event.preventDefault()
              if (menu.open.value) mb.openAdjacent(entry, -1)
              else mb.focusAdjacent(entry, -1)
              return
            default:
              return
          }
        }}
      >
        {slots.default?.()}
      </button>
    )
  },
})

const Positioner = defineComponent({
  name: 'UIMenubarPositioner',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    const mb = MenubarCtx.inject()
    const menu = useMenuContext()

    function onKeydown(event: KeyboardEvent): void {
      if (!menu.open.value) return
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      const entry = mb.findByTrigger(menu.triggerRef)
      if (!entry) return
      event.preventDefault()
      mb.openAdjacent(entry, event.key === 'ArrowRight' ? 1 : -1)
    }

    // Menu.Positioner 未声明 props，TSX 直接传 onKeydown 过不了类型检查，
    // 这里用 h() 走宽松的 props 通道
    return () =>
      h(
        Menu.Positioner,
        { ...(attrs as Record<string, unknown>), onKeydown },
        { default: () => slots.default?.() },
      )
  },
})

/**
 * Menubar —— 命名空间出口。
 * Popup / Item / CheckboxItem / RadioGroup / RadioItem / Group / GroupLabel /
 * Separator / Arrow / Portal 直接复用 Menu 的同名部件。
 */
export const Menubar = {
  Root,
  List,
  Menu: MenuUnit,
  Trigger,
  Portal: Menu.Portal,
  Positioner,
  Popup: Menu.Popup,
  Item: Menu.Item,
  CheckboxItem: Menu.CheckboxItem,
  RadioGroup: Menu.RadioGroup,
  RadioItem: Menu.RadioItem,
  Group: Menu.Group,
  GroupLabel: Menu.GroupLabel,
  Separator: Menu.Separator,
  Arrow: Menu.Arrow,
} as const
