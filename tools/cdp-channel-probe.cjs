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
    return r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails).slice(0, 200) : r.result.value
  }
  const invoke = ch => ev(`(async()=>{try{const {ipcRenderer}=require('electron');const r=await ipcRenderer.invoke(${JSON.stringify(ch)});return 'OK '+JSON.stringify(r)}catch(e){return 'ERR '+e.message}})()`)
  for (const ch of ['get_cache_size', 'launch_video_module', 'video_probe_dummy']) {
    console.log(ch, '=>', await invoke(ch))
  }
  ws.close()
})().catch(e => { console.error('ERR', e.message); process.exit(1) })
