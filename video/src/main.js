'use strict'

const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { MpvController } = require('./mpv')

const CONFIG_DIR = path.join(app.getPath('userData'))
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json')

const DEFAULT_CONFIG = {
  hwdec: 'auto-safe',
  hdr: true,
  audioPassthrough: false,
  subAuto: true,
  cacheSecs: 30,
  volumeMax: 150,
  lastFile: '',
  lastDir: '',
}

let win = null
let mpv = null

function readConfig() {
  try {
    return { ...DEFAULT_CONFIG, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) }
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

function writeConfig(patch) {
  const next = { ...readConfig(), ...patch }
  fs.mkdirSync(CONFIG_DIR, { recursive: true })
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), 'utf8')
  return next
}

function createWindow() {
  win = new BrowserWindow({
    width: 1040,
    height: 660,
    minWidth: 860,
    minHeight: 560,
    backgroundColor: '#07070a',
    title: 'Phoenix Sub Player',
    icon: path.join(__dirname, '..', 'assets', 'phoenix-emblem.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // preload 需要 require 同目录 i18n 字典，故关闭 sandbox 但保留隔离
      sandbox: false,
    },
  })
  void win.loadFile(path.join(__dirname, 'index.html'))
}

function pushState() {
  if (!win) return
  win.webContents.send('video:state', {
    config: readConfig(),
    mpvAvailable: mpv && mpv.available,
    mpvExe: mpv ? mpv.exe : '',
    playing: !!(mpv && mpv.currentFile),
    file: mpv ? mpv.currentFile : '',
    state: mpv ? mpv.state : null,
  })
}

function attachEvents() {
  mpv.on('state', pushState)
  mpv.on('loaded', pushState)
  mpv.on('ended', () => { pushState() })
  mpv.on('fallback', (reason) => {
    if (win) win.webContents.send('video:notice', { type: 'warn', message: reason })
  })
  mpv.on('exit', () => pushState())
}

app.whenReady().then(() => {
  mpv = new MpvController({
    appRoot: app.getAppPath(),
    resourcesPath: process.resourcesPath,
    isPackaged: app.isPackaged,
  })
  attachEvents()
  createWindow()

  ipcMain.handle('video:getState', () => ({
    config: readConfig(),
    mpvAvailable: mpv.available,
    mpvExe: mpv.exe,
    playing: !!mpv.currentFile,
    file: mpv.currentFile,
    state: mpv.state,
    tracks: mpv.listTracks(),
    configFile: CONFIG_FILE,
  }))

  ipcMain.handle('video:pickFile', async() => {
    const cfg = readConfig()
    const result = await dialog.showOpenDialog(win, {
      title: 'Open media',
      properties: ['openFile'],
      defaultPath: cfg.lastDir || undefined,
      filters: [
        { name: 'Video / Audio', extensions: ['mp4', 'mkv', 'mov', 'avi', 'wmv', 'flv', 'webm', 'ts', 'm2ts', 'mts', 'mpg', 'mpeg', 'vob', 'rmvb', 'rm', '3gp', 'ogv', 'm4v', 'hevc', 'av1', 'mp3', 'flac', 'wav', 'aac', 'm4a', 'opus', 'dts', 'ac3', 'eac3', 'truehd'] },
        { name: 'All files', extensions: ['*'] },
      ],
    })
    if (result.canceled || !result.filePaths.length) return { ok: false }
    const file = result.filePaths[0]
    writeConfig({ lastDir: path.dirname(file), lastFile: file })
    return { ok: true, file }
  })

  ipcMain.handle('video:play', async(_e, file) => {
    try {
      const cfg = readConfig()
      const r = await mpv.play(file, cfg)
      pushState()
      return { ok: true, ...r }
    } catch (err) {
      return { ok: false, error: String(err.message || err) }
    }
  })

  ipcMain.handle('video:command', async(_e, { action, value }) => {
    try {
      switch (action) {
        case 'togglePause': await mpv.togglePause(); break
        case 'seek': await mpv.seek(value); break
        case 'seekAbs': await mpv.seek(value, 'absolute'); break
        case 'volume': await mpv.setVolume(value); break
        case 'audio': await mpv.setAudioTrack(value); break
        case 'subtitle': await mpv.setSubtitleTrack(value); break
        case 'stop': await mpv.stop(); break
        case 'fullscreen': await mpv.setProperty('fullscreen', true); break
        default: throw new Error('unknown action ' + action)
      }
      pushState()
      return { ok: true }
    } catch (err) {
      return { ok: false, error: String(err.message || err) }
    }
  })

  ipcMain.handle('video:setConfig', (_e, patch) => {
    const cfg = writeConfig(patch)
    pushState()
    return { ok: true, config: cfg }
  })

  ipcMain.handle('video:openConfigDir', () => {
    void shell.openPath(CONFIG_DIR)
    return { ok: true, dir: CONFIG_DIR }
  })

  ipcMain.handle('video:openExternal', (_e, url) => {
    if (typeof url !== 'string' || !/^https:\/\/[^\s]+$/i.test(url)) return { ok: false }
    void shell.openExternal(url)
    return { ok: true }
  })

  ipcMain.handle('video:openLogDir', () => {
    void shell.openPath(app.getPath('logs'))
    return { ok: true }
  })
})

app.on('before-quit', () => {
  if (mpv) void mpv.stop()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
