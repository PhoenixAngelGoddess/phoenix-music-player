// 用法: node cdp-video-probe.cjs <port> <宽>x<高> [持续秒]
const WS = require('ws')
const port = process.argv[2] || '9333'
const size = process.argv[3] || '3840x2160'
const dur = process.argv[4] || '60'
const wait = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.type === 'page' && x.url.includes('index.html'))
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 32 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', raw => {
    const m = JSON.parse(raw.toString())
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result) }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })) })
  const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value

  const t0 = Date.now()
  const res = await evalJs(`window.phoenixVideo.play('av://lavfi:testsrc=size=${size}:rate=30:duration=${dur}').then(r => JSON.stringify(r))`)
  const loadMs = Date.now() - t0
  await wait(6000)
  const st = await evalJs(`window.phoenixVideo.getState().then(s => JSON.stringify({ playing: s.playing, state: s.state, tracks: s.tracks }))`)
  console.log(JSON.stringify({ size, loadMs, play: res, state: JSON.parse(st) }))
  ws.close()
}
main().catch(e => { console.error('ERR', e.message); process.exit(1) })
