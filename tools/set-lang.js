'use strict'

// 用法：node tools/set-lang.js zh|en
// 把构建语言写进 LX 渲染层与控制台，保证两套包各自单语。
const fs = require('node:fs')
const path = require('node:path')

const lang = process.argv[2] === 'en' ? 'en' : 'zh'
const root = path.join(__dirname, '..')

const lxFile = path.join(root, 'vendor', 'lx-music-desktop', 'src', 'common', 'buildLang.ts')
fs.writeFileSync(lxFile, [
  '// 构建期语言：由 tools/set-lang.js 在打包前写入',
  '// zh-cn = 简体中文版，en-us = 英文版',
  `export const BUILD_LANG: 'zh-cn' | 'en-us' = '${lang === 'en' ? 'en-us' : 'zh-cn'}'`,
  '',
].join('\n'), 'utf8')

const consoleFile = path.join(root, 'console', 'src', 'buildLang.json')
fs.writeFileSync(consoleFile, JSON.stringify({ lang }, null, 2) + '\n', 'utf8')

const videoFile = path.join(root, 'video', 'src', 'buildLang.json')
fs.writeFileSync(videoFile, JSON.stringify({ lang }, null, 2) + '\n', 'utf8')

console.log('[phoenix] build language =', lang)
