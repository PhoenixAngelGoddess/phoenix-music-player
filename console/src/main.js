'use strict'

const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { spawn, execFile } = require('node:child_process')
const { t, lang } = require('./i18n')

// 各模块独立进程、独立目录、独立配置；控制台只负责解析路径并唤起。
const MODULES_ROOT = app.isPackaged
  ? path.join(process.resourcesPath, 'modules')
  : path.join(__dirname, '..', 'modules')

const USER_MODULES_DIR = path.join(app.getPath('userData'), 'modules')
const SETTINGS_FILE = path.join(app.getPath('userData'), 'modules.json')

let win = null
const running = new Map() // id -> { pid, startedAt, child }

function ensureDirs() {
  fs.mkdirSync(USER_MODULES_DIR, { recursive: true })
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8')
}

function loadSettings() {
  return readJson(SETTINGS_FILE, { modules: {} })
}

function saveSettings(settings) {
  writeJson(SETTINGS_FILE, settings)
}

function listModuleDirs() {
  if (!fs.existsSync(MODULES_ROOT)) return []
  return fs.readdirSync(MODULES_ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => path.join(MODULES_ROOT, d.name))
}

function moduleConfigDir(id) {
  return path.join(USER_MODULES_DIR, id)
}

function resolveMusicPath(declared) {
  if (declared && fs.existsSync(declared)) return declared
  const candidates = [
    path.join(MODULES_ROOT, 'music', 'Phoenix Music Player.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Phoenix Music Player', 'Phoenix Music Player.exe'),
    path.join(process.env.ProgramFiles || '', 'Phoenix Music Player', 'Phoenix Music Player.exe'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Phoenix Music Player', 'Phoenix Music Player.exe'),
    path.join(process.env.APPDATA || '', '..', 'Local', 'Programs', 'Phoenix Music Player', 'Phoenix Music Player.exe'),
  ]
  return candidates.find(p => p && fs.existsSync(p)) || ''
}

function resolveVideoPath(declared) {
  if (declared && fs.existsSync(declared)) return declared
  const names = ['Phoenix Sub Player.exe', 'Phoenix Player.exe']
  const roots = [
    path.join(MODULES_ROOT, 'video'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Phoenix Sub Player'),
    path.join(process.env.ProgramFiles || '', 'Phoenix Sub Player'),
    path.join(process.env['ProgramFiles(x86)'] || '', 'Phoenix Sub Player'),
  ]
  for (const root of roots) {
    for (const name of names) {
      const p = path.join(root, name)
      if (fs.existsSync(p)) return p
    }
  }
  return ''
}

function loadModules() {
  const settings = loadSettings()
  return listModuleDirs().map((dir) => {
    const manifest = readJson(path.join(dir, 'module.json'), null)
    if (!manifest || !manifest.id) return null
    const override = settings.modules[manifest.id] || {}
    const cfgDir = path.join(moduleConfigDir(manifest.id))
    fs.mkdirSync(cfgDir, { recursive: true })
    let exePath = override.path || manifest.path || ''
    if (exePath && !path.isAbsolute(exePath)) exePath = path.join(dir, exePath)
    if (manifest.id === 'music') exePath = resolveMusicPath(exePath)
    if (manifest.id === 'video') exePath = resolveVideoPath(exePath)

    return {
      id: manifest.id,
      name: (lang === 'en' && manifest.name_en) || manifest.name,
      description: (lang === 'en' && manifest.description_en) || manifest.description,
      kind: manifest.kind || 'exe',
      dir,
      configDir: cfgDir,
      exePath,
      args: manifest.args || [],
      healthUrl: manifest.healthUrl || '',
      launcher: manifest.launcher || '',
      accent: manifest.accent || 'gold',
      order: manifest.order || 99,
      needsConfig: manifest.kind === 'launcher' && !readJson(path.join(dir, 'config.json'), {}).targetPath,
    }
  }).filter(Boolean).sort((a, b) => a.order - b.order)
}

function isAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function checkHealth(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(false)
    const req = http.get(url, (res) => {
      res.resume()
      resolve(res.statusCode >= 200 && res.statusCode < 300)
    })
    req.on('error', () => resolve(false))
    req.setTimeout(1500, () => { req.destroy(); resolve(false) })
  })
}

async function getState() {
  const modules = loadModules()
  return Promise.all(modules.map(async (m) => {
    const tracked = running.get(m.id)
    let alive = tracked ? isAlive(tracked.pid) : false
    if (!alive && tracked) running.delete(m.id)
    if (!alive && m.healthUrl) alive = await checkHealth(m.healthUrl)
    return { ...m, running: alive, pid: alive && tracked ? tracked.pid : 0 }
  }))
}

function launchModule(id) {
  const m = loadModules().find(x => x.id === id)
  if (!m) return { ok: false, error: t('errNoModule') }

  if (m.kind === 'launcher') {
    const cfgFile = path.join(m.dir, 'config.json')
    const cfg = readJson(cfgFile, {})
    if (!m.launcher) return { ok: false, error: t('errNoLauncher') }
    if (!cfg.targetPath || !fs.existsSync(cfg.targetPath)) {
      return { ok: false, error: t('errNeedPath'), needConfig: true }
    }
    const script = path.join(m.dir, m.launcher)
    const child = spawn('powershell.exe', [
      '-NoProfile',
      '-ExecutionPolicy', 'Bypass',
      '-WindowStyle', 'Hidden',
      '-File', script,
      '-Config', cfgFile,
    ], { cwd: m.dir, detached: true, stdio: 'ignore', windowsHide: true })
    child.unref()
    running.set(id, { pid: child.pid, startedAt: Date.now() })
    return { ok: true, pid: child.pid }
  }

  if (!m.exePath || !fs.existsSync(m.exePath)) {
    return { ok: false, error: t('errNoExe'), needConfig: true }
  }
  const child = spawn(m.exePath, m.args, {
    cwd: m.dir,
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
    env: {
      ...process.env,
      PHOENIX_MODULE_ID: m.id,
      PHOENIX_MODULE_DIR: m.dir,
      PHOENIX_CONFIG_DIR: m.configDir,
    },
  })
  child.unref()
  running.set(id, { pid: child.pid, startedAt: Date.now() })
  return { ok: true, pid: child.pid }
}

function stopModule(id) {
  const tracked = running.get(id)
  if (!tracked) return { ok: true }
  try {
    execFile('taskkill', ['/PID', String(tracked.pid), '/T', '/F'], () => {})
  } catch {}
  running.delete(id)
  return { ok: true }
}

function createWindow() {
  win = new BrowserWindow({
    width: 980,
    height: 660,
    minWidth: 860,
    minHeight: 560,
    backgroundColor: '#08080a',
    title: 'Phoenix Console',
    icon: path.join(__dirname, '..', 'brand', 'phoenix-icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // preload 需要 require 本地 i18n 模块，默认 sandbox 下会失败导致 window.phoenix 缺失
      sandbox: false,
    },
  })
  void win.loadFile(path.join(__dirname, 'index.html'))
}

app.whenReady().then(() => {
  ensureDirs()
  createWindow()

  ipcMain.handle('phoenix:state', async() => ({
    modules: await getState(),
    modulesRoot: MODULES_ROOT,
    userConfigRoot: USER_MODULES_DIR,
  }))

  ipcMain.handle('phoenix:launch', (_e, id) => launchModule(id))
  ipcMain.handle('phoenix:stop', (_e, id) => stopModule(id))

  ipcMain.handle('phoenix:browse', async(_e, id, filter) => {
    const m = loadModules().find(x => x.id === id)
    const result = await dialog.showOpenDialog(win, {
      title: t('dlgTitle'),
      properties: ['openFile'],
      filters: filter === 'exe' ? [{ name: t('filterExe'), extensions: ['exe'] }] : undefined,
      defaultPath: m && m.exePath ? m.exePath : undefined,
    })
    if (result.canceled || !result.filePaths.length) return { ok: false }
    const file = result.filePaths[0]

    if (m && m.kind === 'launcher') {
      const cfgFile = path.join(m.dir, 'config.json')
      const cfg = readJson(cfgFile, {})
      cfg.targetPath = file
      writeJson(cfgFile, cfg)
    } else {
      const settings = loadSettings()
      settings.modules = settings.modules || {}
      settings.modules[id] = { ...(settings.modules[id] || {}), path: file }
      saveSettings(settings)
    }
    return { ok: true, path: file }
  })

  ipcMain.handle('phoenix:open', (_e, target) => {
    if (!target) return false
    if (fs.existsSync(target)) {
      const stat = fs.statSync(target)
      if (stat.isDirectory()) { void shell.openPath(target); return true }
      shell.showItemInFolder(target)
      return true
    }
    return false
  })

  ipcMain.handle('phoenix:openUrl', (_e, url) => {
    if (typeof url !== 'string' || !/^https:\/\/[^\s]+$/i.test(url)) return false
    void shell.openExternal(url)
    return true
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

