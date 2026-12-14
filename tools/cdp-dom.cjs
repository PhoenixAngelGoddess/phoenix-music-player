const WS = require('ws')
const port = process.argv[2] || '9222'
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
  const r = await call('Runtime.evaluate', {
    expression: `(() => {
      const logos = [...document.querySelectorAll('div')].filter(d => d.textContent.trim() === '凤凰' && d.children.length === 0)
      return logos.map(d => { const s = getComputedStyle(d); return { cls: d.className, bg: s.backgroundColor, color: s.color, box: s.boxShadow, fs: s.fontSize, ls: s.letterSpacing } })
    })()`,
    returnByValue: true,
  })
  console.log(JSON.stringify(r.result.value, null, 2))
  ws.close()
}
main().catch(e => { console.error(e.message); process.exit(1) })
