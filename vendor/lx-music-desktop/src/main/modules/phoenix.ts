import { app } from 'electron'
import { spawn, ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * Phoenix 增强服务：以独立进程拉起 musicdl 本地搜索服务（sidecar）。
 * 优先使用打包后的 exe，其次回退到开发目录中的 Python 入口。
 * 服务不可用时静默降级，不影响播放器主功能。
 */
let child: ChildProcess | null = null

const PORT = 34115

const resolveEntry = () => {
  const candidates: { cmd: string, args: string[] }[] = []
  const exeName = 'phoenix-musicdl-server.exe'
  const packed = path.join(process.resourcesPath, 'phoenix-services', exeName)
  candidates.push({ cmd: packed, args: ['--port', String(PORT)] })

  // 开发态：仓库内的 services/musicdl-server（appPath = .../phoenix-player/vendor/lx-music-desktop）
  const devRoot = path.join(app.getAppPath(), '..', '..')
  const devPy = path.join(devRoot, 'services', 'musicdl-server', '.venv', 'Scripts', 'python.exe')
  const devScript = path.join(devRoot, 'services', 'musicdl-server', 'server.py')
  if (fs.existsSync(devPy) && fs.existsSync(devScript)) {
    candidates.push({ cmd: devPy, args: [devScript, '--port', String(PORT)] })
  }
  return candidates.find(item => fs.existsSync(item.cmd)) ?? null
}

export const startPhoenixServices = () => {
  if (child) return
  const entry = resolveEntry()
  if (!entry) {
    console.log('[phoenix] musicdl sidecar not found, skip')
    return
  }
  try {
    child = spawn(entry.cmd, entry.args, {
      windowsHide: true,
      stdio: 'ignore',
      cwd: path.dirname(entry.cmd),
    })
    child.on('exit', code => {
      console.log('[phoenix] musicdl sidecar exited:', code)
      child = null
    })
    console.log('[phoenix] musicdl sidecar started:', entry.cmd)
  } catch (err) {
    console.log('[phoenix] musicdl sidecar failed:', err)
  }
}

export const stopPhoenixServices = () => {
  if (!child) return
  try {
    child.kill()
  } catch {}
  child = null
}

/**
 * 唤起视频模块 Phoenix Sub Player：独立进程、独立配置，只负责拉起，不内嵌。
 * 依次在安装目录、同级模块目录、同目录 vendor 中查找可执行文件。
 */
export const launchVideoModule = (): { ok: boolean, path?: string, error?: string } => {
  const exeNames = ['Phoenix Sub Player.exe']
  // 注意：build 阶段 process.env 会被 webpack 静态替换，这里必须用 os.homedir() 推导
  const localAppData = path.join(os.homedir(), 'AppData', 'Local')
  const roots = [
    path.join(path.dirname(app.getPath('exe')), 'modules', 'video'),
    path.join(process.resourcesPath, 'modules', 'video'),
    path.join(app.getAppPath(), '..', '..', 'video', 'dist', 'win-unpacked'),
    path.join(app.getAppPath(), '..', '..', 'video'),
    path.join(localAppData, 'Programs', 'Phoenix Sub Player'),
    path.join('C:\\Program Files', 'Phoenix Sub Player'),
    path.join('C:\\Program Files (x86)', 'Phoenix Sub Player'),
  ]
  for (const dir of roots) {
    for (const name of exeNames) {
      const exe = path.join(dir, name)
      if (fs.existsSync(exe)) {
        try {
          spawn(exe, [], { detached: true, stdio: 'ignore', cwd: dir }).unref()
          return { ok: true, path: exe }
        } catch (err) {
          return { ok: false, error: String(err) }
        }
      }
    }
  }
  return { ok: false, error: 'video module not found' }
}
