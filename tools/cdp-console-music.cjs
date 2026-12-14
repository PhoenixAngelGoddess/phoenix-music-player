const WS = require('ws')
const port = process.argv[2] || '9344'
const wait = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.type === 'page' && x.url.includes('index.html'))
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false })
  let id = 0
  const pending = new Map()
  ws.on('message', raw => {
    const m = JSON.parse(raw.toString())
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result) }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })) })
  const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value

  console.log('click music:', await evalJs(`(() => {
    const c = [...document.querySelectorAll('.card')].find(x => /音乐模块/.test(x.innerText))
    if (!c) return 'no card'
    c.querySelector('[data-act="launch"]').click()
    return c.querySelector('.path').innerText
  })()`))
  await wait(8000)
  console.log('states:', await evalJs(`[...document.querySelectorAll('.card')].map(c => c.querySelector('h2').innerText + '=>' + c.querySelector('.state').innerText).join(' | ')`))
  ws.close()
}
main().catch(e => { console.error('ERR', e.message); process.exit(1) })
