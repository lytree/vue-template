#!/usr/bin/env node
/**
 * 禁止 .vue 单文件组件
 *
 * 扫描项目内所有 .vue 文件，发现即报错并以退出码 1 结束。
 * 用法：node scripts/check-no-vue.mjs
 */

import { readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage'])

const found = []

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) walk(fullPath)
    } else if (entry.isFile() && entry.name.endsWith('.vue')) {
      found.push(relative(ROOT, fullPath))
    }
  }
}

walk(ROOT)

if (found.length > 0) {
  console.error('[check-no-vue] 项目禁止使用 .vue 文件，请改用 .tsx（vue-jsx）。发现：')
  for (const file of found) console.error(`  - ${file}`)
  process.exit(1)
}

console.log('[check-no-vue] 未发现 .vue 文件')
