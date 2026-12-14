const WS = require('ws')
const fs = require('fs')
const path = require('path')

const port = process.argv[2] || '9555'
const out = process.argv[3]

;(async() => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.url.includes('index.html'))
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 32 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', r => {
    const m = JSON.parse(r.toString())
    if (m.id && pending.has(m.id)) {
      const q = pending.get(m.id); pending.delete(m.id)
      m.error ? q.reject(new Error(JSON.stringify(m.error))) : q.resolve(m.result)
    }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id: i, method, params }))
  })
  const ev = async e => (await call('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value
  await call('Page.enable')
  console.log('lang', await ev('document.documentElement.lang'))
  console.log('engine', await ev("document.getElementById('engine').textContent"))
  console.log('title', await ev("document.getElementById('standby-title').textContent"))
  console.log('hint', await ev("document.getElementById('standby-hint').textContent"))
  console.log('btn', await ev("document.getElementById('btn-open').textContent"))
  const s = await call('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(out, 'V6-EN-standby.png'), Buffer.from(s.data, 'base64'))
  console.log('shot saved')
  ws.close()
})().catch(e => { console.error('ERR', e.message); process.exit(1) })
