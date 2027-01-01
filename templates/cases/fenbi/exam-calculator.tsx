import { defineComponent, ref } from 'vue'
import type { PropType } from 'vue'

/**
 * 数学卷/计算器面板使用的四则运算求值。
 *
 * 只接受数字、+ - * / × ÷ ( ) 与一元正负号，不执行任意脚本；非法输入返回
 * 明确错误，除零单独提示。
 */

export interface CalcResult {
  ok: boolean
  value?: number
  error?: string
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' }

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 }
const NUMBER_RE = /^\d+(\.\d+)?$|^\.\d+$/

/** 统一 × ÷ 与 Unicode 减号，去掉空白。 */
export function normalizeCalculatorInput(input: string): string {
  return (input ?? '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, '')
}

function tokenize(src: string): Token[] | null {
  const tokens: Token[] = []
  let i = 0
  let expectValue = true
  while (i < src.length) {
    const ch = src[i]
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let j = i
      while (j < src.length && ((src[j] >= '0' && src[j] <= '9') || src[j] === '.')) j++
      const raw = src.slice(i, j)
      if (!NUMBER_RE.test(raw)) return null
      tokens.push({ type: 'num', value: Number(raw) })
      i = j
      expectValue = false
      continue
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' })
      i += 1
      expectValue = true
      continue
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' })
      i += 1
      expectValue = false
      continue
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      if ((ch === '+' || ch === '-') && expectValue && (i === 0 || src[i - 1] === '(')) {
        let j = i + 1
        while (j < src.length && ((src[j] >= '0' && src[j] <= '9') || src[j] === '.')) j++
        const raw = src.slice(i + 1, j)
        if (!NUMBER_RE.test(raw)) return null
        tokens.push({ type: 'num', value: ch === '-' ? -Number(raw) : Number(raw) })
        i = j
        expectValue = false
        continue
      }
      if (expectValue) return null
      tokens.push({ type: 'op', value: ch })
      i += 1
      expectValue = true
      continue
    }
    return null
  }
  if (expectValue) return null
  return tokens
}

function applyOp(op: string, a: number, b: number): number | null {
  if (op === '+') return a + b
  if (op === '-') return a - b
  if (op === '*') return a * b
  if (op === '/') return b === 0 ? null : a / b
  return null
}

function reduceTop(values: number[], ops: string[]): CalcResult | null {
  const op = ops.pop()
  const b = values.pop()
  const a = values.pop()
  if (!op || a === undefined || b === undefined) return { ok: false, error: '算式格式有误' }
  const next = applyOp(op, a, b)
  if (next === null) return { ok: false, error: op === '/' ? '不能除以 0' : '算式格式有误' }
  values.push(next)
  return null
}

/** 求值并保留有限小数；失败时给出可读错误。 */
export function evaluateArithmetic(input: string): CalcResult {
  const src = normalizeCalculatorInput(input)
  if (!src) return { ok: false, error: '请输入算式' }
  const tokens = tokenize(src)
  if (!tokens) return { ok: false, error: '算式格式有误' }
  const values: number[] = []
  const ops: string[] = []
  for (const token of tokens) {
    if (token.type === 'num') {
      values.push(token.value)
    } else if (token.type === 'lparen') {
      ops.push('(')
    } else if (token.type === 'rparen') {
      while (ops.length && ops[ops.length - 1] !== '(') {
        const failed = reduceTop(values, ops)
        if (failed) return failed
      }
      if (!ops.length) return { ok: false, error: '括号不匹配' }
      ops.pop()
    } else {
      while (ops.length && ops[ops.length - 1] !== '(' &&
        PRECEDENCE[ops[ops.length - 1]] >= PRECEDENCE[token.value]) {
        const failed = reduceTop(values, ops)
        if (failed) return failed
      }
      ops.push(token.value)
    }
  }
  while (ops.length) {
    if (ops[ops.length - 1] === '(') return { ok: false, error: '括号不匹配' }
    const failed = reduceTop(values, ops)
    if (failed) return failed
  }
  if (values.length !== 1 || !Number.isFinite(values[0])) return { ok: false, error: '算式格式有误' }
  const rounded = Number(values[0].toPrecision(12))
  return { ok: true, value: Number.isFinite(rounded) ? rounded : values[0] }
}

const KEYS = [
  ['C', '(', ')', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '⌫', '='],
] as const

/**
 * 数学卷计算器面板：只在卷配置 `calculator: true` 时由学习端挂载。
 * 纯本地四则运算，不联网、不写答案或草稿。
 */
export default defineComponent({
  name: 'ExamCalculator',
  props: {
    onClose: { type: Function as PropType<() => void>, required: true },
  },
  setup(props) {
    const expr = ref('')
    const output = ref('')
    const error = ref(false)

    const reset = () => {
      expr.value = ''
      output.value = ''
      error.value = false
    }

    const press = (key: string) => {
      if (key === 'C') { reset(); return }
      if (key === '⌫') {
        expr.value = expr.value.slice(0, -1)
        output.value = ''
        return
      }
      if (key === '=') {
        const result = evaluateArithmetic(expr.value)
        if (result.ok && result.value !== undefined) {
          output.value = String(result.value)
          error.value = false
        } else {
          output.value = result.error ?? '算式格式有误'
          error.value = true
        }
        return
      }
      output.value = ''
      const isOperator = key === '+' || key === '−' || key === '×' || key === '÷'
      if (isOperator && /[+−×÷]$/.test(expr.value)) {
        expr.value = expr.value.slice(0, -1) + key
        return
      }
      expr.value += key
    }

    return () => (
      <section class="le-calc" role="dialog" aria-label="计算器">
        <div class="le-calc-head">
          <b>计算器</b>
          <span class="mini-hint">仅本地演算，不进入答案</span>
          <button type="button" class="fb-btn le-calc-close" aria-label="关闭计算器" onClick={props.onClose}>关闭</button>
        </div>
        <input
          class="le-calc-expr fb-input"
          onKeydown={e=>{if(e.key==='Enter')press('=')}}
          type="text"
          inputmode="text"
          aria-label="计算器算式"
          placeholder="输入算式，如 (12+8)×3"
          value={expr.value}
          onInput={(e) => {
            expr.value = (e.target as HTMLInputElement).value
            output.value = ''
            error.value = false
          }}
        />
        <output class={['le-calc-result', error.value && 'is-error']} role="status" aria-live="polite">
          {output.value || ' '}
        </output>
        <div class="le-calc-keys">
          {KEYS.flat().map((key) => (
            <button
              type="button"
              key={key}
              class={['fb-btn le-calc-key', key === '=' && 'fb-primary', (key === 'C' || key === '⌫') && 'is-clear']}
              aria-label={key === '⌫' ? '退格' : key === '=' ? '等于' : key}
              onClick={() => press(key)}
            >
              {key}
            </button>
          ))}
        </div>
      </section>
    )
  },
})
