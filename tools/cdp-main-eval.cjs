const WS = require('ws')
const fs = require('fs')
const port = process.argv[2]
let expr = process.argv[3]
if (expr && expr.startsWith('@')) expr = fs.readFileSync(expr.slice(1), 'utf8')
;(async() => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.type === 'node')
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 16 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', r => {
    const m = JSON.parse(r.toString())
    if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.reject(new Error(JSON.stringify(m.error))) : q.resolve(m.result) }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id: i, method, params })) })
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  console.log(r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails).slice(0, 600) : JSON.stringify(r.result.value))
  ws.close()
})().catch(e => { console.error('ERR', e.message); process.exit(1) })
