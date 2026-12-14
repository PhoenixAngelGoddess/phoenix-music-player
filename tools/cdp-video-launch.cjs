// 验证「凤凰增强」面板的视频模块按钮：截图并点击唤起
const fs = require('fs')
const path = require('path')
const WS = require('ws')
const outDir = process.argv[2]
const port = process.argv[3] || '9222'
const wait = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const t = list.find(x => x.type === 'page' && x.url.includes('index.html'))
  const ws = new WS(t.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 64 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  ws.on('message', raw => {
    const m = JSON.parse(raw.toString())
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result) }
  })
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j) })
  const call = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })) })
  const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value
  const shot = async name => {
    const s = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    fs.writeFileSync(path.join(outDir, name), Buffer.from(s.data, 'base64'))
    console.log('saved', name)
  }

  console.log('click tab:', await evalJs(`(() => {
    const h = [...document.querySelectorAll('h2')].find(x => /凤凰增强|Phoenix Boost/i.test(x.innerText))
    if (!h) return false
    h.click(); return true
  })()`))
  await wait(1500)
  console.log('btn text:', await evalJs(`(() => {
    const b = [...document.querySelectorAll('#phoenix + dd button')].find(x => /视频模块|video module/i.test(x.innerText))
    return b ? b.innerText.trim() : 'NOT FOUND'
  })()`))
  await evalJs(`(() => { const d = document.querySelector('#phoenix'); if (d) d.scrollIntoView({ block: 'start' }); return !!d })()`)
  await wait(600)
  await shot('S7-视频模块按钮.png')

  console.log('click launch:', await evalJs(`(() => {
    const b = [...document.querySelectorAll('#phoenix + dd button')].find(x => /视频模块|video module/i.test(x.innerText))
    if (!b) return 'no button'
    b.click(); return 'clicked'
  })()`))
  await wait(3500)
  console.log('msg:', await evalJs(`(() => { const els = document.querySelectorAll('#phoenix + dd .p.small'); return els.length ? els[els.length-1].innerText : '' })()`))
  await shot('S8-视频模块唤起结果.png')
  ws.close()
}
main().catch(e => { console.error('ERR', e.message); process.exit(1) })
