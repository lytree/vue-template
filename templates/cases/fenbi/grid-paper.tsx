import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { PropType } from 'vue'

/**
 * 作文格纸的版面计算：按格宽（全角 1 格、ASCII 半格）估算行数，并提供段首缩进。
 *
 * 只做纯计算，不读写 DOM；Web 组件与测试共用，Android 侧按同一规则实现。
 */
const GRID_COLS_DEFAULT=20, GRID_COLS_MAX=40, GRID_COLS_MIN=10

export const GRID_INDENT = '\u3000\u3000'
export const GRID_CELL_MIN = 12
export const GRID_CELL_MAX = 24

/**
 * 每格像素：按容器宽度铺满每行 cols 格，但不小于 `GRID_CELL_MIN`。
 * 窄屏放不下正式列数时保持原列数（格纸横向滚动），不压缩到把 40 格挤成屏幕行，
 * 这样实际换行、格线与「已占行数」都使用同一列数。
 */
export function gridPaperCellSize(containerWidth: number, cols: unknown): number {
  const width = normalizeGridCols(cols)
  const available = Math.max(0, Math.floor(containerWidth) - 2)
  if (available <= 0) return 16
  return Math.max(GRID_CELL_MIN, Math.min(GRID_CELL_MAX, Math.floor(available / width)))
}

export function normalizeGridCols(value: unknown): number {
  const n = Number(value)
  return Number.isInteger(n) && n >= GRID_COLS_MIN && n <= GRID_COLS_MAX ? n : GRID_COLS_DEFAULT
}

const FULL_WIDTH = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/
const ZERO_WIDTH = /[\u0300-\u036F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F]/

/** 单个字素占用的格宽：全角 / 中文 1 格，ASCII 半格，组合符号 0 格。 */
export function gridCellWidth(ch: string): number {
  if (!ch) return 0
  if (ZERO_WIDTH.test(ch)) return 0
  if (FULL_WIDTH.test(ch)) return 1
  const code = ch.codePointAt(0) ?? 0
  if (code === 0x20 || (code >= 0x21 && code <= 0x7e)) return 0.5
  return 1
}

export interface GridPaperLayout {
  /** 按每行 cols 格换行后占用的总行数；空文本为 0。 */
  lines: number
  /** 全文字素占用的总格数（半格累计）。 */
  usedCells: number
  /** 最后一硬换行段的格数。 */
  lastLineCells: number
}

export function gridPaperLayout(text: string, cols = GRID_COLS_DEFAULT): GridPaperLayout {
  const width = normalizeGridCols(cols)
  const raw = text ?? ''
  if (!raw) return { lines: 0, usedCells: 0, lastLineCells: 0 }
  let lines = 0
  let usedCells = 0
  let lastLineCells = 0
  for (const hardLine of raw.split('\n')) {
    let cells = 0
    for (const ch of Array.from(hardLine)) cells += gridCellWidth(ch)
    usedCells += cells
    lines += Math.max(1, Math.ceil(cells / width))
    lastLineCells = cells
  }
  return { lines, usedCells, lastLineCells }
}

/** 在当前行行首插入两格全角缩进；该行已缩进时保持不变。 */
export function insertParagraphIndent(text: string, caret: number): { text: string; caret: number } {
  const raw = text ?? ''
  const pos = Math.min(Math.max(Number.isFinite(caret) ? Math.floor(caret) : raw.length, 0), raw.length)
  const lineStart = raw.lastIndexOf('\n', Math.max(pos - 1, 0)) + 1
  const nextBreak = raw.indexOf('\n', pos)
  const lineEnd = nextBreak < 0 ? raw.length : nextBreak
  const line = raw.slice(lineStart, lineEnd)
  if (line.startsWith(GRID_INDENT)) return { text: raw, caret: pos }
  return {
    text: raw.slice(0, lineStart) + GRID_INDENT + raw.slice(lineStart),
    caret: pos + GRID_INDENT.length,
  }
}

/**
 * 作文格纸写作区。
 *
 * 默认按每行 `cols` 格渲染：单元格尺寸随容器宽度自适应，中文全角占 1 格、ASCII 半格，
 * 文字对齐到格线；提供「段首缩进两格」与「切换普通输入」以便长按/读屏/输入法兼容。
 */
export default defineComponent({
  name: 'GridPaperTextarea',
  props: {
    modelValue: { type: String, default: '' },
    cols: { type: Number, default: 20 },
    disabled: { type: Boolean, default: false },
    ariaLabel: { type: String, default: '作文格纸作答' },
    placeholder: { type: String, default: '在格纸中作答' },
    plainClass: { type: String, default: '' },
    inputAttrs: { type: Object as PropType<Record<string, string>>, default: () => ({}) },
    minRows: { type: Number, default: 12 },
    onInput: { type: Function as PropType<(value: string, el: HTMLTextAreaElement) => void>, required: true },
    onBlur: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props) {
    const wrap = ref<HTMLElement | null>(null)
    const area = ref<HTMLTextAreaElement | null>(null)
    const gridOn = ref(true)
    const cell = ref(16)
    const containerWidth = ref(0)
    let observer: ResizeObserver | null = null

    const measure = () => {
      const width = wrap.value?.clientWidth ?? 0
      containerWidth.value = width
      if (width > 0) cell.value = gridPaperCellSize(width, props.cols)
    }
    onMounted(() => {
      measure()
      if (typeof ResizeObserver !== 'undefined' && wrap.value) {
        observer = new ResizeObserver(measure)
        observer.observe(wrap.value)
      }
    })
    onBeforeUnmount(() => { observer?.disconnect() })
    watch(() => props.cols, measure)

    const layout = computed(() => gridPaperLayout(props.modelValue, props.cols))
    const rows = computed(() => Math.max(props.minRows, layout.value.lines + 2))
    const gridWidth = computed(() => gridPaperCellSize(Math.max(containerWidth.value, 0), props.cols) * props.cols)
    const horizontallyScrollable = computed(() =>
      gridOn.value && containerWidth.value > 0 && gridWidth.value + 2 > containerWidth.value + 0.5)
    const meta = computed(() => {
      if (!gridOn.value) return '普通输入'
      const text = `已占 ${layout.value.lines} 行`
      // 窄屏保持每行正式格数时，格纸在框内横向滚动；屏幕可视行与稿纸行仍一一对应。
      return horizontallyScrollable.value ? `${text} · 窄屏可左右滑动查看整行` : text
    })
    const gridStyle = computed<Record<string, string>>(() => ({
      '--grid-cols': String(props.cols),
      '--grid-cell': `${cell.value}px`,
      '--grid-rows': String(rows.value),
    }))

    const handleInput = (e: Event) => {
      const el = e.target as HTMLTextAreaElement
      props.onInput(el.value, el)
    }

    const indent = () => {
      if (props.disabled) return
      const el = area.value
      const caret = el?.selectionStart ?? props.modelValue.length
      const next = insertParagraphIndent(props.modelValue, caret)
      if (next.text === props.modelValue || !el) return
      props.onInput(next.text, el)
      void nextTick(() => {
        const target = area.value
        if (!target) return
        target.focus()
        target.setSelectionRange(next.caret, next.caret)
      })
    }

    return () => (
      <div class={['grid-paper', !gridOn.value && 'is-plain']} ref={wrap}>
        <div class="grid-paper-bar">
          <span class="grid-paper-title">作文格纸 · 每行 {props.cols} 格</span>
          <span class="grid-paper-meta">{meta.value}</span>
          <button
            type="button"
            class="fb-btn grid-paper-indent"
            style={{ display: gridOn.value ? '' : 'none' }}
            disabled={props.disabled}
            onClick={indent}
          >段首缩进两格</button>
          <button
            type="button"
            class="fb-btn grid-paper-toggle"
            aria-pressed={gridOn.value}
            disabled={props.disabled}
            onClick={() => { gridOn.value = !gridOn.value }}
          >{gridOn.value ? '切换普通输入' : '切换作文格纸'}</button>
        </div>
        <div class={['grid-paper-scroll', horizontallyScrollable.value && 'is-scrollable']} data-grid-scroll>
          <textarea
            ref={area}
            class={gridOn.value ? 'grid-paper-input' : ['grid-paper-plain', props.plainClass].filter(Boolean).join(' ')}
            style={gridOn.value ? gridStyle.value : undefined}
            rows={gridOn.value ? rows.value : Math.max(6, props.minRows)}
            value={props.modelValue}
            disabled={props.disabled}
            spellcheck={false}
            aria-label={props.ariaLabel}
            placeholder={props.placeholder}
            {...props.inputAttrs}
            onInput={e=>{if(!(e as InputEvent).isComposing)handleInput(e)}}
            onCompositionend={handleInput}
            onBlur={() => props.onBlur?.()}
          ></textarea>
        </div>
      </div>
    )
  },
})
