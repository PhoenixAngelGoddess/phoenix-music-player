// 打开视频模块「上游与许可」面板并截图
const fs = require('fs')
const path = require('path')
const WS = require('ws')

const outFile = process.argv[2]
const port = process.argv[3] || '9222'

async function main() {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const pages = list.filter(t => t.type === 'page')
  console.log('pages:', pages.map(t => t.title))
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

  const r = await call('Runtime.evaluate', {
    expression: `(() => {
      if (typeof showView === 'function') showView('settings')
      document.getElementById('btn-about').click()
      const about = document.getElementById('about')
      return JSON.stringify({
        items: document.querySelectorAll('#about-list li').length,
        title: document.getElementById('about-title').textContent,
        visible: !about.classList.contains('hidden'),
        h: about.getBoundingClientRect().height,
      })
    })()`,
    returnByValue: true,
    awaitPromise: true,
  })
  console.log('probe:', r.result.value)

  await new Promise(res => setTimeout(res, 900))
  const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  fs.writeFileSync(outFile, Buffer.from(shot.data, 'base64'))
  console.log('saved', outFile, fs.statSync(outFile).size)
  ws.close()
}

main().catch(e => { console.error('ERR', e.message); process.exit(1) })
