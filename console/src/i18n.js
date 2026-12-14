'use strict'

// 控制台单语文案：lang 由 buildLang.json 决定，打包脚本按语言改写该文件。
const STRINGS = {
  zh: {
    htmlLang: 'zh-CN',
    sub: 'Phoenix Studio · 模块启动台（不内嵌音乐与视频）',
    roots: '模块目录 ',
    footerLeft: '音乐 / 视频 / 搜索 各自独立进程、独立目录、独立配置',
    running: '运行中',
    needsConfig: '待配置',
    offline: '未启动',
    extProgram: '外部程序：',
    specified: '已指定',
    unspecified: '未指定',
    noExe: '未找到可执行文件',
    launch: '启动',
    browse: '设置路径',
    open: '打开目录',
    noModules: '未发现模块目录',
    launchFail: '启动失败',
    launched: '已唤起：',
    pathUpdated: '路径已更新',
    readFail: '读取模块失败：',
    errNoModule: '模块不存在',
    errNoLauncher: '缺少启动脚本',
    errNeedPath: '未配置外部程序路径，请先在设置里指定',
    errNoExe: '未找到可执行文件，请在设置里指定路径',
    dlgTitle: '选择可执行文件',
    filterExe: '可执行文件',
    aboutOpen: '上游与许可',
    aboutTitle: '上游项目与开源许可',
    aboutNote: '完整许可证原文随安装包附于 resources\\licenses 目录；本控制台不内嵌任何播放模块。',
    close: '关闭',
    upstream: [
      { name: 'LX Music Desktop', author: 'lyswhut', license: 'Apache-2.0 · 音乐模块基座', url: 'https://github.com/lyswhut/lx-music-desktop' },
      { name: 'LX Music Mobile', author: 'lyswhut', license: 'Apache-2.0 · 移动端代码基础', url: 'https://github.com/lyswhut/lx-music-mobile' },
      { name: 'Any Listen', author: 'any-listen', license: 'AGPL-3.0 + 禁止商用附加条款 · 不并入，仅外部对接', url: 'https://github.com/any-listen/any-listen' },
      { name: 'musicdl', author: 'CharlesPikachu', license: 'PolyForm Noncommercial 1.0.0 · 仅非商业用途', url: 'https://github.com/CharlesPikachu/musicdl' },
      { name: 'Transub Player', author: 'dlsandy', license: '仓库未声明许可证（保留所有权利）· 仅作设计参考', url: 'https://github.com/dlsandy/Transub-Player' },
      { name: 'mpv', author: 'mpv-player', license: 'GPLv2 或更高 · 视频播放内核', url: 'https://github.com/mpv-player/mpv' },
      { name: 'mpv-winbuild-cmake', author: 'shinchiro', license: 'GPLv2 或更高 · Windows 预编译内核', url: 'https://github.com/shinchiro/mpv-winbuild-cmake' },
      { name: 'Electron', author: 'OpenJS Foundation', license: 'MIT · 桌面运行时', url: 'https://github.com/electron/electron' },
    ],
  },
  en: {
    htmlLang: 'en',
    sub: 'Phoenix Studio · module launcher (music and video are not embedded)',
    roots: 'Modules: ',
    footerLeft: 'Music / video / search run as separate processes with separate folders and settings',
    running: 'Running',
    needsConfig: 'Setup needed',
    offline: 'Not running',
    extProgram: 'External app: ',
    specified: 'set',
    unspecified: 'not set',
    noExe: 'Executable not found',
    launch: 'Launch',
    browse: 'Set path',
    open: 'Open folder',
    noModules: 'No module folders found',
    launchFail: 'Launch failed',
    launched: 'Launched: ',
    pathUpdated: 'Path updated',
    readFail: 'Failed to load modules: ',
    errNoModule: 'Module not found',
    errNoLauncher: 'Launch script missing',
    errNeedPath: 'External app path is not configured yet',
    errNoExe: 'Executable not found, please set its path',
    dlgTitle: 'Select executable',
    filterExe: 'Executables',
    aboutOpen: 'Upstream & licenses',
    aboutTitle: 'Upstream projects and open-source licenses',
    aboutNote: 'Full license texts ship in resources\\licenses of the installer; this console embeds no playback module.',
    close: 'Close',
    upstream: [
      { name: 'LX Music Desktop', author: 'lyswhut', license: 'Apache-2.0 · base of the music module', url: 'https://github.com/lyswhut/lx-music-desktop' },
      { name: 'LX Music Mobile', author: 'lyswhut', license: 'Apache-2.0 · mobile code base', url: 'https://github.com/lyswhut/lx-music-mobile' },
      { name: 'Any Listen', author: 'any-listen', license: 'AGPL-3.0 + no-commercial addendum · not bundled, external service only', url: 'https://github.com/any-listen/any-listen' },
      { name: 'musicdl', author: 'CharlesPikachu', license: 'PolyForm Noncommercial 1.0.0 · non-commercial use only', url: 'https://github.com/CharlesPikachu/musicdl' },
      { name: 'Transub Player', author: 'dlsandy', license: 'No license declared (all rights reserved) · design reference only', url: 'https://github.com/dlsandy/Transub-Player' },
      { name: 'mpv', author: 'mpv-player', license: 'GPLv2 or later · video playback engine', url: 'https://github.com/mpv-player/mpv' },
      { name: 'mpv-winbuild-cmake', author: 'shinchiro', license: 'GPLv2 or later · prebuilt Windows engine', url: 'https://github.com/shinchiro/mpv-winbuild-cmake' },
      { name: 'Electron', author: 'OpenJS Foundation', license: 'MIT · desktop runtime', url: 'https://github.com/electron/electron' },
    ],
  },
}

let lang = 'zh'
try {
  lang = require('./buildLang.json').lang === 'en' ? 'en' : 'zh'
} catch {
  lang = 'zh'
}

const strings = STRINGS[lang]

function t(key) {
  return strings[key] != null ? strings[key] : key
}

module.exports = { lang, strings, t }
