'use strict'

// mpv 内核封装：启动独立进程、命名管道 IPC、属性订阅、硬解失败自动降级
const { spawn } = require('node:child_process')
const net = require('node:net')
const fs = require('node:fs')
const path = require('node:path')
const { EventEmitter } = require('node:events')

const PIPE_PREFIX = '\\\\.\\pipe\\phoenix-sub-player'

function resolveMpvExe(appRoot, resourcesPath, isPackaged) {
  const candidates = isPackaged
    ? [
        path.join(resourcesPath, 'mpv', 'mpv.exe'),
        path.join(path.dirname(appRoot), 'mpv', 'mpv.exe'),
      ]
    : [
        path.join(appRoot, '..', 'vendor', 'mpv', 'mpv.exe'),
        path.join(appRoot, 'vendor', 'mpv', 'mpv.exe'),
      ]
  return candidates.find(p => fs.existsSync(p)) || ''
}

// 8K / HDR / 杜比 / 多音轨的关键参数，集中在这里便于按配置文件覆盖
function buildArgs(file, cfg, pipeName) {
  const args = [
    '--no-terminal',
    '--force-window=yes',
    '--keep-open=no',
    '--idle=no',
    '--osc=yes',
    '--osd-level=1',
    '--save-position-on-quit=yes',
    `--input-ipc-server=${pipeName}`,
    // 解码核心
    `--hwdec=${cfg.hwdec || 'auto-safe'}`,
    cfg.vo ? `--vo=${cfg.vo}` : '--vo=gpu-next',
    '--gpu-api=d3d11',
    '--gpu-context=d3d11',
    // HDR 直通
    cfg.hdr === false ? '--target-colorspace-hint=no' : '--target-colorspace-hint=yes',
    '--tone-mapping=auto',
    // 音频：多音轨 + 杜比直通
    '--audio-channels=auto-safe',
    '--alang=chi,zh,zho,eng,en,jpn,ja',
    cfg.audioPassthrough
      ? '--audio-spdif=ac3,eac3,dts,dts-hd,dts-hd-ma,truehd'
      : '--audio-spdif=no',
    // 字幕
    '--slang=chi,zh,zho,eng,en,jpn,ja',
    cfg.subAuto === false ? '--sub-auto=no' : '--sub-auto=fuzzy',
    '--sub-file-paths=subs:subtitles',
    '--sub-font-size=44',
    // 预加载与缓存（8K 需要更大的读前量与 demuxer 缓冲）
    '--cache=yes',
    `--cache-secs=${cfg.cacheSecs || 30}`,
    `--demuxer-readahead-secs=${cfg.cacheSecs || 30}`,
    '--demuxer-max-bytes=1024MiB',
    '--demuxer-max-back-bytes=512MiB',
    '--demuxer-lavf-buffersize=8388608',
    '--vd-lavc-threads=0',
    '--video-sync=display-resample',
    '--interpolation=no',
    '--hwdec-extra-frames=6',
  ]
  if (cfg.volumeMax) args.push(`--volume-max=${cfg.volumeMax}`)
  if (cfg.startSeconds) args.push(`--start=${cfg.startSeconds}`)
  args.push(file)
  return args
}

class MpvController extends EventEmitter {
  constructor({ appRoot, resourcesPath, isPackaged }) {
    super()
    this.exe = resolveMpvExe(appRoot, resourcesPath, isPackaged)
    this.proc = null
    this.socket = null
    this.pipeName = `${PIPE_PREFIX}-${process.pid}`
    this.reqId = 0
    this.pending = new Map()
    this.buffer = ''
    this.log = ''
    this.currentFile = ''
    this.state = { paused: false, duration: 0, position: 0, volume: 100, muted: false, tracks: [] }
  }

  get available() {
    return !!this.exe
  }

  _connectPipe(retries = 40) {
    return new Promise((resolve, reject) => {
      const tryConnect = (left) => {
        const sock = net.connect(this.pipeName)
        sock.once('connect', () => {
          sock.on('data', chunk => this._onData(chunk))
          sock.on('error', () => {})
          this.socket = sock
          resolve()
        })
        sock.once('error', () => {
          sock.destroy()
          if (left <= 0) return reject(new Error('mpv IPC connect timeout'))
          setTimeout(() => tryConnect(left - 1), 250)
        })
      }
      tryConnect(retries)
    })
  }

  _onData(chunk) {
    this.buffer += chunk.toString('utf8')
    let idx
    while ((idx = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, idx).trim()
      this.buffer = this.buffer.slice(idx + 1)
      if (!line) continue
      let msg
      try { msg = JSON.parse(line) } catch { continue }
      if (msg.request_id && this.pending.has(msg.request_id)) {
        this.pending.get(msg.request_id)(msg)
        this.pending.delete(msg.request_id)
        continue
      }
      if (msg.event === 'property-change') {
        const { name, data } = msg
        if (name === 'pause') this.state.paused = !!data
        else if (name === 'duration') this.state.duration = data || 0
        else if (name === 'time-pos') this.state.position = data || 0
        else if (name === 'volume') this.state.volume = data || 0
        else if (name === 'mute') this.state.muted = !!data
        else if (name === 'track-list') this.state.tracks = data || []
        this.emit('state', this.state)
      } else if (msg.event === 'file-loaded') {
        this.emit('loaded', this.state)
      } else if (msg.event === 'end-file') {
        this.emit('ended', msg.reason)
      } else if (msg.event === 'log-message') {
        const text = (msg.text || '').trim()
        this.log += text + '\n'
        if (text) this.emit('log', text)
      }
    }
  }

  _request(command, timeout = 4000) {
    return new Promise((resolve, reject) => {
      if (!this.socket) return reject(new Error('IPC not connected'))
      const id = ++this.reqId
      const timer = setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error('IPC timeout')) }
      }, timeout)
      this.pending.set(id, msg => { clearTimeout(timer); resolve(msg) })
      this.socket.write(JSON.stringify({ command, request_id: id }) + '\n')
    })
  }

  async command(command) {
    const msg = await this._request(command)
    if (msg.error && msg.error !== 'success') throw new Error(msg.error)
    return msg.data
  }

  getProperty(name) { return this.command(['get_property', name]) }
  setProperty(name, value) { return this.command(['set_property', name, value]) }

  /** 启动播放；仅当失败确实来自解码/渲染初始化时，才以软解重试一次 */
  async play(file, cfg = {}) {
    if (!this.exe) throw new Error('mpv.exe not found')
    // 本地路径才校验存在性；av://、edl://、dvd:// 等虚拟源交给 mpv 自己解析
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(file) && !fs.existsSync(file)) throw new Error(`file not found: ${file}`)
    await this.stop()
    this.log = ''
    this.currentFile = file

    try {
      await this._spawn(file, cfg)
      return { ok: true, hwdec: cfg.hwdec || 'auto-safe' }
    } catch (err) {
      const message = String(err.message || err)
      // 文件本身打不开 / 进程直接崩溃退出 / 参数错误：不再重试，原样抛出
      if (!this._isHwRelated(message)) {
        await this._kill()
        this.currentFile = ''
        throw err
      }
      // 降级：软解 + gpu 输出，兼容老旧显卡 / 驱动异常
      this.emit('fallback', message)
      await this._kill()
      await this._spawn(file, { ...cfg, hwdec: 'no', vo: 'gpu' })
      return { ok: true, hwdec: 'no', fallback: true }
    }
  }

  _isHwRelated(message) {
    return /hardware|hwdec|d3d11|gpu|vo\/|Could not open\/initialize video|Failed to initialize/i.test(message)
  }

  async _spawn(file, cfg) {
    const args = buildArgs(file, cfg, this.pipeName)
    const child = spawn(this.exe, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    this.proc = child
    child.stdout.on('data', d => { this.log += d.toString() })
    child.stderr.on('data', d => { this.log += d.toString() })
    child.on('exit', (code) => {
      this.emit('exit', code)
      if (this.proc === child) { this.proc = null; this.socket = null }
    })

    await this._connectPipe()
    await this.command(['observe_property', 1, 'pause'])
    await this.command(['observe_property', 2, 'duration'])
    await this.command(['observe_property', 3, 'time-pos'])
    await this.command(['observe_property', 4, 'volume'])
    await this.command(['observe_property', 5, 'mute'])
    await this.command(['observe_property', 6, 'track-list'])

    // 等首帧/文件加载：8K 首帧较慢，给 20 秒
    await new Promise((resolve, reject) => {
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        if (this._logHasFatal()) reject(new Error(this._fatalLine()))
        else resolve()
      }, 20000)
      this.once('loaded', () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve()
      })
      child.once('exit', code => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        reject(new Error(`mpv exited with code ${code}: ${this._fatalLine()}`))
      })
    })

    if (this._logHasFatal()) throw new Error(this._fatalLine())
  }

  _logHasFatal() {
    return /Could not open\/initialize video|Failed to initialize|vo\/gpu.*(error|failed)|hardware decoder.*(fail|error)/i.test(this.log)
  }

  _fatalLine() {
    const lines = this.log.split('\n').filter(l => /error|fail|could not/i.test(l))
    return lines.slice(-1)[0] || 'unknown playback error'
  }

  async _kill() {
    const child = this.proc
    this.proc = null
    if (this.socket) { this.socket.destroy(); this.socket = null }
    if (!child) return
    try { child.kill() } catch {}
    await new Promise(r => setTimeout(r, 400))
    try { child.kill('SIGKILL') } catch {}
  }

  async stop() {
    await this._kill()
    this.state = { paused: false, duration: 0, position: 0, volume: 100, muted: false, tracks: [] }
    this.currentFile = ''
    this.emit('state', this.state)
  }

  async togglePause() {
    const paused = await this.getProperty('pause')
    await this.setProperty('pause', !paused)
    return !paused
  }

  async seek(seconds, mode = 'relative') {
    await this.command(['seek', seconds, mode])
  }

  async setVolume(v) { await this.setProperty('volume', v) }

  async setAudioTrack(id) { await this.setProperty('aid', id) }
  async setSubtitleTrack(id) { await this.setProperty('sid', id) }

  async screenshot(target) {
    await this.command(['screenshot-to-file', target, 'video'])
  }

  listTracks() {
    const audio = []
    const sub = []
    for (const t of this.state.tracks || []) {
      if (t.type === 'audio') audio.push({ id: t.id, title: t.title || t.lang || `#${t.id}`, lang: t.lang, selected: !!t.selected })
      if (t.type === 'sub') sub.push({ id: t.id, title: t.title || t.lang || `#${t.id}`, lang: t.lang, selected: !!t.selected })
    }
    return { audio, sub }
  }
}

module.exports = { MpvController }
