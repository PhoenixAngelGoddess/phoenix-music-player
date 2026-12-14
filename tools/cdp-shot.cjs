// 通过 CDP 截取 Electron 主窗口页面
const fs = require('fs')
const path = require('path')
const WS = require('ws')

const outFile = process.argv[2]
const port = process.argv[3] || '9222'

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const pages = list.filter(t => t.type === 'page')
  console.log('pages:', pages.map(t => `${t.title} :: ${t.url.slice(0, 50)}`))
  const target = pages.find(t => t.url.includes('index.html')) || pages[0]
  if (!target) throw new Error('no page target')

  const ws = new WS(target.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 64 * 1024 * 1024 })
  let id = 0
  const pending = new Map()
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const msgId = ++id
    pending.set(msgId, { resolve, reject })
    ws.send(JSON.stringify({ id: msgId, method, params }))
  })
  ws.on('message', raw => {
    const msg = JSON.parse(raw.toString())
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
    }
  })
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej) })

  const info = await call('Runtime.evaluate', {
    expression: 'JSON.stringify({title: document.title, w: innerWidth, h: innerHeight, hash: location.hash})',
    returnByValue: true,
  })
  console.log('info:', info.result.value)

  await new Promise(r => setTimeout(r, 2500))
  const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  fs.writeFileSync(outFile, Buffer.from(shot.data, 'base64'))
  console.log('saved', outFile)
  ws.close()
}

main().catch(e => { console.error('ERR', e.message); process.exit(1) })
