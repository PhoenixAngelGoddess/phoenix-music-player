const fs = require('fs')
const path = require('path')
const WS = require('ws')

const port = process.argv[2] || '9333'
const outDir = process.argv[3]
const wait = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.type === 'page' && x.url.includes('index.html'))
  if (!t) throw new Error('page not found')
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 64 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', raw => {
    const m = JSON.parse(raw.toString())
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id)
      m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result)
    }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params }))
  })
  const evalJs = async expr => {
    const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description))
    return r.result.value
  }
  const shot = async name => {
    const s = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    fs.writeFileSync(path.join(outDir, name), Buffer.from(s.data, 'base64'))
    console.log('saved', name)
  }

  await call('Page.enable')
  await wait(1200)

  console.log('lang:', await evalJs('document.documentElement.lang'))
  console.log('engine:', await evalJs(`document.getElementById('engine').textContent`))
  console.log('title:', await evalJs(`document.getElementById('standby-title').textContent`))
  await shot('V1-待机页.png')

  const st = await evalJs(`window.phoenixVideo.getState().then(s => ({ mpv: s.mpvAvailable, exe: s.mpvExe, cfg: s.config }))`)
  console.log('state:', JSON.stringify(st))

  const playRes = await evalJs(`window.phoenixVideo.play('av://lavfi:testsrc=size=1920x1080:rate=30:duration=60').then(r => JSON.stringify(r))`)
  console.log('play:', playRes)

  await wait(6000)
  console.log('playing:', await evalJs(`document.getElementById('playing').className`))
  console.log('meta:', await evalJs(`document.getElementById('file-meta').textContent`))
  await shot('V2-播放中.png')

  await evalJs(`window.phoenixVideo.command({ action: 'togglePause' })`)
  await wait(1500)
  console.log('paused meta:', await evalJs(`document.getElementById('file-meta').textContent`))
  await shot('V3-暂停.png')

  await evalJs(`document.getElementById('btn-settings').click()`)
  await wait(800)
  await shot('V4-播放设置.png')

  await evalJs(`window.phoenixVideo.command({ action: 'stop' })`)
  await wait(1200)
  await shot('V5-停止后待机.png')
  console.log('done')
  ws.close()
}

main().catch(e => { console.error('ERR', e.message); process.exit(1) })
