const WS = require('ws')
const port = process.argv[2]
;(async() => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.type === 'page' && x.url.includes('index.html'))
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 16 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', r => {
    const m = JSON.parse(r.toString())
    if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.reject(new Error(JSON.stringify(m.error))) : q.resolve(m.result) }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { resolve: res, reject: rej }); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async e => {
    const r = await call('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })
    return r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails).slice(0, 300) : r.result.value
  }
  console.log('typeof require:', await ev('typeof require'))
  console.log('typeof window.lx:', await ev('typeof window.lx'))
  console.log('invoke:', await ev(`(async()=>{try{const r=await window.lx.api.ipcInvoke?null:null;return 'n/a'}catch(e){return 'ERR '+e.message}})()`))
  console.log('direct:', await ev(`(async()=>{try{const {ipcRenderer}=require('electron');const r=await ipcRenderer.invoke('launch_video_module');return JSON.stringify(r)}catch(e){return 'ERR '+e.message}})()`))
  ws.close()
})().catch(e => { console.error('ERR', e.message); process.exit(1) })
