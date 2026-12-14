'use strict'

// 视频模块打包配置：PHOENIX_LANG=zh|en 输出对应语言包
const fs = require('node:fs')
const path = require('node:path')

const lang = process.env.PHOENIX_LANG === 'en' ? 'en' : 'zh'
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'))

module.exports = {
  appId: 'studio.phoenix.subplayer',
  productName: 'Phoenix Sub Player',
  electronVersion: '43.8.13',
  copyright: 'Copyright (c) 2026 Phoenix Studio',
  directories: {
    output: path.join(__dirname, 'dist'),
  },
  files: ['src/**/*', 'assets/**/*', 'package.json'],
  extraResources: [
    {
      from: path.join(__dirname, '..', 'vendor', 'mpv'),
      to: 'mpv',
      filter: ['**/*', '!*.7z'],
    },
    {
      from: path.join(__dirname, '..', 'licenses'),
      to: 'licenses',
    },
  ],
  asar: true,
  npmRebuild: false,
  win: {
    icon: path.join(__dirname, '..', 'vendor', 'lx-music-desktop', 'resources', 'icons', 'icon.ico'),
    legalTrademarks: 'Phoenix Studio',
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    shortcutName: 'Phoenix Sub Player',
    language: lang === 'en' ? '1033' : '2052',
    artifactName: `Phoenix Sub Player-v\${version}-Setup-${lang}.\${ext}`,
  },
  portable: {
    artifactName: `Phoenix Sub Player-v\${version}-portable-${lang}.\${ext}`,
  },
}
