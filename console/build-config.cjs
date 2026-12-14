'use strict'

// 控制台打包配置：按 PHOENIX_LANG=zh|en 输出中英两套包
const fs = require('node:fs')
const path = require('node:path')

const lang = process.env.PHOENIX_LANG === 'en' ? 'en' : 'zh'
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'))

module.exports = {
  appId: 'studio.phoenix.console',
  productName: 'Phoenix Console',
  copyright: 'Copyright (c) 2026 Phoenix Studio',
  directories: {
    output: path.join(__dirname, 'dist'),
  },
  files: [
    'src/**/*',
    'package.json',
  ],
  extraResources: [
    { from: 'modules', to: 'modules' },
    { from: '../licenses', to: 'licenses' },
  ],
  asar: true,
  npmRebuild: false,
  win: {
    icon: '../vendor/lx-music-desktop/resources/icons/icon.ico',
    legalTrademarks: 'Phoenix Studio',
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    shortcutName: 'Phoenix Console',
    language: lang === 'en' ? '1033' : '2052',
    artifactName: `Phoenix Console-v\${version}-Setup-${lang}.\${ext}`,
  },
  portable: {
    artifactName: `Phoenix Console-v\${version}-portable-${lang}.\${ext}`,
  },
}
