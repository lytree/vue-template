import {
  computed,
  defineComponent,
  nextTick,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import { cx, dataAttr, useControllableState } from '../core'
import s from './Tree.module.scss'

/**
 * Tree —— 数据驱动的树形控件（对齐 AntD Tree 的常用能力）。
 *
 *  • 受控 / 非受控：expandedKeys、checkedKeys、selectedKeys 三组都支持
 *  • checkable：父子联动。内部把「勾选父节点」规范化成「连同全部后代」，
 *    因此输入只给父 key 也能正确显示成整棵子树全选
 *  • filterable：保留命中节点及其祖先，命中节点自动展开，标题做关键字高亮
 *  • draggable：HTML5 拖放，支持 before / inside / after 三种落点
 *  • 键盘：上下移动、左右展开收起/进出层级、Home/End、Enter/Space
 *
 * 展开动画用 `grid-template-rows: 0fr → 1fr`，不需要测量高度，
 * 收起后节点仍挂在 DOM 上（键盘导航用 visible 列表过滤，不会误入折叠项）。
 */

export type TreeKey = string | number

export interface TreeNodeData {
  key: TreeKey
  title?: VNodeChild
  children?: TreeNodeData[]
  disabled?: boolean
  disableCheckbox?: boolean
  icon?: VNodeChild
  isLeaf?: boolean
}

export interface TreeCheckInfo {
  node: TreeNodeData
  checked: boolean
  halfCheckedKeys: TreeKey[]
}

export interface TreeSelectInfo {
  node: TreeNodeData
  selected: boolean
  event?: Event
}

export interface TreeExpandInfo {
  node: TreeNodeData
  expanded: boolean
}

export interface TreeDropInfo {
  dragKey: TreeKey
  dropKey: TreeKey
  dropPosition: 'before' | 'inside' | 'after'
  dropToGap: boolean
}

interface FlatEntry {
  key: string
  raw: TreeNodeData
  level: number
  parentKey: string | null
  children: string[]
}

function cloneNodes(nodes: TreeNodeData[]): TreeNodeData[] {
  return nodes.map((node) => ({
    ...node,
    children: node.children ? cloneNodes(node.children) : undefined,
  }))
}

function textOf(node: TreeNodeData): string {
  if (typeof node.title === 'string') return node.title
  if (typeof node.title === 'number') return String(node.title)
  return ''
}

function removeNode(nodes: TreeNodeData[], key: string): TreeNodeData | null {
  const index = nodes.findIndex((node) => String(node.key) === key)
  if (index >= 0) return nodes.splice(index, 1)[0] ?? null
  for (const node of nodes) {
    if (!node.children) continue
    const found = removeNode(node.children, key)
    if (found) return found
  }
  return null
}

function findNode(nodes: TreeNodeData[], key: string): TreeNodeData | null {
  for (const node of nodes) {
    if (String(node.key) === key) return node
    if (node.children) {
      const found = findNode(node.children, key)
      if (found) return found
    }
  }
  return null
}

export const Tree = defineComponent({
  name: 'UITree',
  inheritAttrs: false,
  props: {
    nodes: { type: Array as PropType<TreeNodeData[]>, default: () => [] },
    expandedKeys: { type: Array as PropType<TreeKey[]>, default: undefined },
    defaultExpandedKeys: { type: Array as PropType<TreeKey[]>, default: () => [] },
    defaultExpandAll: { type: Boolean, default: false },
    checkedKeys: { type: Array as PropType<TreeKey[]>, default: undefined },
    defaultCheckedKeys: { type: Array as PropType<TreeKey[]>, default: () => [] },
    selectedKeys: { type: Array as PropType<TreeKey[]>, default: undefined },
    defaultSelectedKeys: { type: Array as PropType<TreeKey[]>, default: () => [] },
    checkable: { type: Boolean, default: false },
    selectable: { type: Boolean, default: true },
    /** 多选：为 false 时每次只选中一个节点 */
    multiple: { type: Boolean, default: false },
    filterable: { type: Boolean, default: false },
    filterPlaceholder: { type: String, default: '搜索节点' },
    showLine: { type: Boolean, default: false },
    draggable: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** 每一级的缩进像素 */
    indent: { type: Number, default: 24 },
    onExpand: { type: Function as PropType<(keys: TreeKey[], info: TreeExpandInfo) => void>, default: undefined },
    onCheck: { type: Function as PropType<(keys: TreeKey[], info: TreeCheckInfo) => void>, default: undefined },
    onSelect: { type: Function as PropType<(keys: TreeKey[], info: TreeSelectInfo) => void>, default: undefined },
    onDrop: { type: Function as PropType<(info: TreeDropInfo) => void>, default: undefined },
  },
  emits: {
    'update:expandedKeys': (_keys: TreeKey[]) => true,
    'update:checkedKeys': (_keys: TreeKey[]) => true,
    'update:selectedKeys': (_keys: TreeKey[]) => true,
  },
  setup(props, { attrs, emit }) {
    const treeData = shallowRef<TreeNodeData[]>(cloneNodes(props.nodes))
    const activeKey = ref<string | null>(null)
    const query = ref('')
    const dragKey = ref<string | null>(null)
    const dropTarget = ref<{ key: string; position: 'before' | 'inside' | 'after' } | null>(null)
    const nodeEls = new Map<string, HTMLElement>()
    let expandTouched = false

    function parentKeysOf(nodes: TreeNodeData[]): TreeKey[] {
      const out: TreeKey[] = []
      const walk = (list: TreeNodeData[]): void => {
        for (const node of list) {
          if (!node.children?.length) continue
          out.push(node.key)
          walk(node.children)
        }
      }
      walk(nodes)
      return out
    }

    const [expandedKeys, setExpandedKeys] = useControllableState<TreeKey[]>({
      prop: () => props.expandedKeys,
      defaultProp: props.defaultExpandAll
        ? parentKeysOf(props.nodes)
        : props.defaultExpandedKeys.slice(),
    })

    const [checkedKeys, setCheckedKeys] = useControllableState<TreeKey[]>({
      prop: () => props.checkedKeys,
      defaultProp: props.defaultCheckedKeys.slice(),
    })

    const [selectedKeys, setSelectedKeys] = useControllableState<TreeKey[]>({
      prop: () => props.selectedKeys,
      defaultProp: props.defaultSelectedKeys.slice(),
    })

    watch(
      () => props.nodes,
      (nodes) => {
        treeData.value = cloneNodes(nodes ?? [])
        if (props.defaultExpandAll && !expandTouched) {
          setExpandedKeys(parentKeysOf(treeData.value))
        }
      },
      { deep: true },
    )

    // ---------------- 索引 ----------------
    const index = computed(() => {
      const map = new Map<string, FlatEntry>()
      const build = (nodes: TreeNodeData[], level: number, parentKey: string | null): void => {
        for (const node of nodes) {
          const key = String(node.key)
          const children = node.children ?? []
          map.set(key, {
            key,
            raw: node,
            level,
            parentKey,
            children: children.map((child) => String(child.key)),
          })
          if (children.length) build(children, level + 1, key)
        }
      }
      build(treeData.value, 0, null)
      return map
    })

    function descendantKeys(key: string): string[] {
      const out: string[] = []
      const stack = [...(index.value.get(key)?.children ?? [])]
      while (stack.length) {
        const current = stack.pop()!
        out.push(current)
        const entry = index.value.get(current)
        if (entry) stack.push(...entry.children)
      }
      return out
    }

    // ---------------- 勾选 ----------------
    const checkedSet = computed(() => {
      const set = new Set(checkedKeys.value.map(String))
      for (const key of [...set]) {
        for (const child of descendantKeys(key)) set.add(child)
      }
      return set
    })

    const expandedSet = computed(() => new Set(expandedKeys.value.map(String)))

    function checkStateIn(set: Set<string>, key: string): 'checked' | 'indeterminate' | 'none' {
      const entry = index.value.get(key)
      if (!entry) return 'none'
      const self = set.has(key)
      if (!entry.children.length) return self ? 'checked' : 'none'
      let all = true
      let any = false
      for (const child of entry.children) {
        const state = checkStateIn(set, child)
        if (state !== 'checked') all = false
        if (state !== 'none') any = true
      }
      if (all) return 'checked'
      if (any) return 'indeterminate'
      return self ? 'checked' : 'none'
    }

    function checkState(key: string): 'checked' | 'indeterminate' | 'none' {
      return checkStateIn(checkedSet.value, key)
    }

    function halfCheckedKeysIn(set: Set<string>): TreeKey[] {
      const out: TreeKey[] = []
      for (const [key, entry] of index.value) {
        if (checkStateIn(set, key) === 'indeterminate') out.push(entry.raw.key)
      }
      return out
    }

    function commitChecked(set: Set<string>, node: TreeNodeData, checked: boolean): void {
      const keys: TreeKey[] = []
      for (const [key, entry] of index.value) {
        if (set.has(key)) keys.push(entry.raw.key)
      }
      setCheckedKeys(keys)
      // 半选列表基于「本次要提交的集合」计算，受控模式下不会读到旧 props
      props.onCheck?.(keys, { node, checked, halfCheckedKeys: halfCheckedKeysIn(set) })
      emit('update:checkedKeys', keys)
    }

    function toggleCheck(key: string): void {
      const entry = index.value.get(key)
      if (!entry) return
      if (props.disabled || entry.raw.disabled || entry.raw.disableCheckbox) return

      const full = checkState(key) === 'checked'
      const next = new Set(checkedSet.value)
      const affected = [key, ...descendantKeys(key)]
      for (const item of affected) {
        if (full) next.delete(item)
        else next.add(item)
      }

      // 自下而上修正祖先：全部子节点都在集合里才算勾选
      let parent = entry.parentKey
      while (parent) {
        const parentEntry = index.value.get(parent)
        if (!parentEntry) break
        if (parentEntry.children.every((child) => next.has(child))) next.add(parent)
        else next.delete(parent)
        parent = parentEntry.parentKey
      }

      commitChecked(next, entry.raw, !full)
    }

    // ---------------- 展开 ----------------
    function isExpanded(key: string): boolean {
      return expandedSet.value.has(key)
    }

    function setExpanded(key: string, next: boolean): void {
      const entry = index.value.get(key)
      const set = new Set(expandedSet.value)
      if (next) set.add(key)
      else set.delete(key)
      const keys: TreeKey[] = []
      for (const [itemKey, item] of index.value) {
        if (set.has(itemKey)) keys.push(item.raw.key)
      }
      expandTouched = true
      setExpandedKeys(keys)
      if (entry) props.onExpand?.(keys, { node: entry.raw, expanded: next })
      emit('update:expandedKeys', keys)
    }

    // ---------------- 选中 ----------------
    const selectedSet = computed(() => new Set(selectedKeys.value.map(String)))

    function toggleSelect(entry: FlatEntry, event?: Event): void {
      if (!props.selectable || props.disabled || entry.raw.disabled) return
      const next = new Set<string>()
      const willSelect = !selectedSet.value.has(entry.key)
      if (props.multiple) {
        const current = new Set(selectedSet.value)
        if (willSelect) current.add(entry.key)
        else current.delete(entry.key)
        current.forEach((key) => next.add(key))
      } else if (willSelect) {
        next.add(entry.key)
      }

      const keys: TreeKey[] = []
      for (const [key, item] of index.value) {
        if (next.has(key)) keys.push(item.raw.key)
      }
      setSelectedKeys(keys)
      props.onSelect?.(keys, { node: entry.raw, selected: willSelect, event })
      emit('update:selectedKeys', keys)
    }

    // ---------------- 过滤 ----------------
    const filterText = computed(() => (props.filterable ? query.value.trim() : ''))

    const filterKeep = computed<Set<string> | null>(() => {
      const keyword = filterText.value.toLowerCase()
      if (!keyword) return null
      const keep = new Set<string>()
      const visit = (nodes: TreeNodeData[]): boolean => {
        let matched = false
        for (const node of nodes) {
          const key = String(node.key)
          const self = textOf(node).toLowerCase().includes(keyword)
          const child = node.children ? visit(node.children) : false
          if (self || child) {
            keep.add(key)
            matched = true
          }
        }
        return matched
      }
      visit(treeData.value)
      return keep
    })

    function childrenFor(node: TreeNodeData): TreeNodeData[] {
      const children = node.children ?? []
      const keep = filterKeep.value
      if (!keep) return children
      return children.filter((child) => keep.has(String(child.key)))
    }

    // ---------------- 可见列表（键盘导航用） ----------------
    const visible = computed<FlatEntry[]>(() => {
      const out: FlatEntry[] = []
      const keep = filterKeep.value
      const walk = (nodes: TreeNodeData[], level: number, parentKey: string | null): void => {
        for (const node of nodes) {
          const key = String(node.key)
          if (keep && !keep.has(key)) continue
          const children = childrenFor(node)
          out.push({
            key,
            raw: node,
            level,
            parentKey,
            children: children.map((child) => String(child.key)),
          })
          if (children.length && (keep || isExpanded(key))) walk(children, level + 1, key)
        }
      }
      walk(treeData.value, 0, null)
      return out
    })

    watch(filterText, () => {
      activeKey.value = null
    })

    // ---------------- 键盘 ----------------
    function focusKey(key: string): void {
      activeKey.value = key
      nextTick(() => {
        nodeEls.get(key)?.focus()
      })
    }

    function onKeydown(event: KeyboardEvent): void {
      const list = visible.value
      if (!list.length) return
      const currentKey = activeKey.value ?? list[0]!.key
      const currentIndex = Math.max(
        0,
        list.findIndex((entry) => entry.key === currentKey),
      )
      const entry = list[currentIndex]

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          focusKey(list[Math.min(currentIndex + 1, list.length - 1)]!.key)
          return
        case 'ArrowUp':
          event.preventDefault()
          focusKey(list[Math.max(currentIndex - 1, 0)]!.key)
          return
        case 'Home':
          event.preventDefault()
          focusKey(list[0]!.key)
          return
        case 'End':
          event.preventDefault()
          focusKey(list[list.length - 1]!.key)
          return
        case 'ArrowRight': {
          if (!entry) return
          event.preventDefault()
          const children = childrenFor(entry.raw)
          if (!children.length) return
          if (!filterKeep.value && !isExpanded(entry.key)) setExpanded(entry.key, true)
          else {
            const next = list[currentIndex + 1]
            if (next && next.level > entry.level) focusKey(next.key)
          }
          return
        }
        case 'ArrowLeft': {
          if (!entry) return
          event.preventDefault()
          const children = childrenFor(entry.raw)
          if (children.length && !filterKeep.value && isExpanded(entry.key)) {
            setExpanded(entry.key, false)
            return
          }
          if (entry.parentKey) focusKey(entry.parentKey)
          return
        }
        case 'Enter':
        case ' ': {
          if (!entry) return
          event.preventDefault()
          if (props.selectable) toggleSelect(entry, event)
          else if (props.checkable) toggleCheck(entry.key)
          return
        }
        default:
          return
      }
    }

    // ---------------- 拖放 ----------------
    function onDragStart(key: string, event: DragEvent): void {
      const entry = index.value.get(key)
      if (!props.draggable || !entry || props.disabled || entry.raw.disabled) {
        event.preventDefault()
        return
      }
      dragKey.value = key
      event.dataTransfer?.setData('text/plain', key)
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
    }

    function onDragOver(key: string, event: DragEvent): void {
      const dragging = dragKey.value
      if (!dragging || dragging === key) return
      if (descendantKeys(dragging).includes(key)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      const ratio = (event.clientY - rect.top) / Math.max(1, rect.height)
      const position: 'before' | 'inside' | 'after' =
        ratio < 0.25 ? 'before' : ratio > 0.75 ? 'after' : 'inside'
      dropTarget.value = { key, position }
    }

    function onDragLeave(key: string): void {
      if (dropTarget.value?.key === key) dropTarget.value = null
    }

    function onDragEnd(): void {
      dragKey.value = null
      dropTarget.value = null
    }

    function onDrop(event: DragEvent): void {
      event.preventDefault()
      const dragging = dragKey.value
      const target = dropTarget.value
      onDragEnd()
      if (!dragging || !target || dragging === target.key) return
      if (descendantKeys(dragging).includes(target.key)) return

      const dragRaw = index.value.get(dragging)?.raw.key
      const dropRaw = index.value.get(target.key)?.raw.key
      const targetParent = index.value.get(target.key)?.parentKey ?? null

      const next = cloneNodes(treeData.value)
      const moved = removeNode(next, dragging)
      if (!moved) return

      if (target.position === 'inside') {
        const parent = findNode(next, target.key)
        if (!parent) return
        parent.children = [...(parent.children ?? []), moved]
        treeData.value = next
        if (!isExpanded(target.key)) setExpanded(target.key, true)
      } else {
        const siblings = targetParent ? findNode(next, targetParent)?.children : next
        if (!siblings) return
        const at = siblings.findIndex((node) => String(node.key) === target.key)
        if (at < 0) return
        siblings.splice(target.position === 'before' ? at : at + 1, 0, moved)
        treeData.value = next
      }

      if (dragRaw !== undefined && dropRaw !== undefined) {
        props.onDrop?.({
          dragKey: dragRaw,
          dropKey: dropRaw,
          dropPosition: target.position,
          dropToGap: target.position !== 'inside',
        })
      }
    }

    // ---------------- 渲染 ----------------
    function renderHighlighted(node: TreeNodeData): VNodeChild {
      const keyword = filterText.value
      if (!keyword) return node.title
      const text = textOf(node)
      if (!text) return node.title
      const lower = text.toLowerCase()
      const needle = keyword.toLowerCase()
      const nodes: VNodeChild[] = []
      let from = 0
      let at = lower.indexOf(needle)
      let index = 0
      while (at >= 0) {
        if (at > from) nodes.push(text.slice(from, at))
        nodes.push((
          <mark key={`mark-${index}`} class={s.highlight}>
            {text.slice(at, at + needle.length)}
          </mark>
        ) as VNodeChild)
        index += 1
        from = at + needle.length
        at = lower.indexOf(needle, from)
      }
      if (from < text.length) nodes.push(text.slice(from))
      return nodes
    }

    function renderNode(
      node: TreeNodeData,
      level: number,
      isLast: boolean,
    ): VNodeChild {
      const key = String(node.key)
      const children = childrenFor(node)
      const hasChildren = children.length > 0
      const expanded = hasChildren && (filterKeep.value ? true : isExpanded(key))
      const state = props.checkable ? checkState(key) : 'none'
      const selected = selectedSet.value.has(key)
      const disabled = props.disabled || Boolean(node.disabled)
      const tabbable = (activeKey.value ?? visible.value[0]?.key) === key
      const drop = dropTarget.value?.key === key ? dropTarget.value!.position : undefined
      const entry = index.value.get(key)

      return (
        <div
          key={key}
          class={s.node}
          role="treeitem"
          aria-level={level + 1}
          aria-expanded={hasChildren ? expanded : undefined}
          aria-selected={props.selectable ? selected : undefined}
          aria-checked={props.checkable ? (state === 'none' ? false : state === 'checked' ? true : 'mixed') : undefined}
          aria-disabled={disabled || undefined}
          tabindex={tabbable ? 0 : -1}
          data-key={key}
          data-expanded={dataAttr(expanded)}
          data-selected={dataAttr(selected)}
          data-checked={dataAttr(state === 'checked')}
          data-indeterminate={dataAttr(state === 'indeterminate')}
          data-disabled={dataAttr(disabled)}
          ref={(el: unknown) => {
            const element = el as HTMLElement | null
            if (element) nodeEls.set(key, element)
            else nodeEls.delete(key)
          }}
          onFocus={() => {
            activeKey.value = key
          }}
          onKeydown={onKeydown}
        >
          {props.showLine && level > 0 ? (
            <span
              class={s.guide}
              data-last={dataAttr(isLast)}
              style={{ insetInlineStart: `${level * props.indent + 11}px` }}
              aria-hidden="true"
            />
          ) : null}

          <div
            class={s.row}
            style={{ paddingInlineStart: `${level * props.indent + 4}px` }}
            draggable={props.draggable && !disabled ? 'true' : undefined}
            data-dragging={dataAttr(dragKey.value === key)}
            data-drop={drop}
            onDragstart={(event: DragEvent) => onDragStart(key, event)}
            onDragover={(event: DragEvent) => onDragOver(key, event)}
            onDragleave={() => onDragLeave(key)}
            onDrop={onDrop}
            onDragend={onDragEnd}
            onClick={(event: MouseEvent) => {
              activeKey.value = key
              if (entry) toggleSelect(entry, event)
            }}
          >
            {hasChildren ? (
              <span
                class={s.switcher}
                data-expanded={dataAttr(expanded)}
                aria-hidden="true"
                onClick={(event: MouseEvent) => {
                  event.stopPropagation()
                  setExpanded(key, !isExpanded(key))
                }}
              >
                <svg viewBox="0 0 8 12" aria-hidden="true">
                  <path
                    d="M2 2l4 4-4 4"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </span>
            ) : (
              <span class={s.switcherPlaceholder} aria-hidden="true" />
            )}

            {props.checkable ? (
              <span
                class={s.checkbox}
                role="checkbox"
                aria-checked={state === 'indeterminate' ? 'mixed' : state === 'checked'}
                aria-disabled={disabled || node.disableCheckbox || undefined}
                data-checked={dataAttr(state === 'checked')}
                data-indeterminate={dataAttr(state === 'indeterminate')}
                data-disabled={dataAttr(disabled || node.disableCheckbox)}
                onClick={(event: MouseEvent) => {
                  event.stopPropagation()
                  toggleCheck(key)
                }}
              >
                {state === 'checked' ? (
                  <svg class={s.checkIcon} viewBox="0 0 12 10" aria-hidden="true">
                    <path d="M1 5.2 4.4 8.6 11 1.4" fill="none" stroke="currentColor" stroke-width="2" />
                  </svg>
                ) : state === 'indeterminate' ? (
                  <span class={s.dash} aria-hidden="true" />
                ) : null}
              </span>
            ) : null}

            {node.icon ? (
              <span class={s.icon} aria-hidden="true">
                {node.icon}
              </span>
            ) : null}

            <span class={s.title}>{renderHighlighted(node)}</span>
          </div>

          {hasChildren ? (
            <div class={s.children} role="group" data-expanded={dataAttr(expanded)}>
              <div class={s.childrenInner}>
                {children.map((child, childIndex) =>
                  renderNode(child, level + 1, childIndex === children.length - 1),
                )}
              </div>
            </div>
          ) : null}
        </div>
      ) as VNodeChild
    }

    return () => {
      const keep = filterKeep.value
      const roots = keep ? treeData.value.filter((node) => keep.has(String(node.key))) : treeData.value

      return (
        <div
          {...attrs}
          class={cx(s.wrapper, props.showLine && s.showLine, attrs.class as string)}
          data-disabled={dataAttr(props.disabled)}
          data-draggable={dataAttr(props.draggable)}
        >
          {props.filterable ? (
            <div class={s.search}>
              <svg class={s.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4" />
                <path d="M10.5 10.5 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
              </svg>
              <input
                class={s.searchInput}
                value={query.value}
                placeholder={props.filterPlaceholder}
                aria-label={props.filterPlaceholder}
                onInput={(event: Event) => {
                  query.value = (event.target as HTMLInputElement).value
                }}
              />
              {query.value ? (
                <button
                  type="button"
                  class={s.searchClear}
                  aria-label="清除"
                  onClick={() => {
                    query.value = ''
                  }}
                >
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
                  </svg>
                </button>
              ) : null}
            </div>
          ) : null}

          <div role="tree" class={s.tree} aria-multiselectable={props.multiple || undefined}>
            {roots.length ? (
              roots.map((node, rootIndex) => renderNode(node, 0, rootIndex === roots.length - 1))
            ) : (
              <div class={s.empty}>{filterText.value ? '无匹配节点' : '暂无数据'}</div>
            )}
          </div>
        </div>
      )
    }
  },
})
