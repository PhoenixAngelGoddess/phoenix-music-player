// 重拍视频模块验证截图（确保处于真实播放状态）
const WS = require('ws')
const fs = require('fs')
const path = require('path')
const port = process.argv[2] || '9333'
const outDir = process.argv[3]
const wait = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.url.includes('index.html'))
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 32 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', r => {
    const m = JSON.parse(r.toString())
    if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.reject(new Error(JSON.stringify(m.error))) : q.resolve(m.result) }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async e => (await call('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value
  const shot = async name => {
    const s = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(path.join(outDir, name), Buffer.from(s.data, 'base64'))
    console.log('saved', name)
  }
  await call('Page.enable')
  await shot('V1-待机页.png')
  console.log(await ev("window.phoenixVideo.play('av://lavfi:testsrc=size=3840x2160:rate=30:duration=180').then(r=>JSON.stringify(r))"))
  await wait(5000)
  console.log('meta', await ev("document.getElementById('file-meta').textContent"))
  await shot('V2-播放中.png')
  await ev("window.phoenixVideo.command({ action: 'togglePause' })")
  await wait(1200)
  await shot('V3-暂停.png')
  await ev("document.getElementById('btn-settings').click()")
  await wait(600)
  await shot('V4-播放设置.png')
  await ev("document.getElementById('btn-settings').click()")
  await ev("window.phoenixVideo.command({ action: 'togglePause' })")
  ws.close()
}
main().catch(e => { console.error('ERR', e.message); process.exit(1) })
