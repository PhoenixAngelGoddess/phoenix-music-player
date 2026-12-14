// CDP：音乐播放器「设置-关于」页截图（用于核对上游许可文案）
const fs = require('fs')
const path = require('path')
const WS = require('ws')

const outFile = process.argv[2]
const port = process.argv[3] || '9336'
const wait = ms => new Promise(r => setTimeout(r, ms))

async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      const target = list.find(t => t.type === 'page' && t.url.includes('index.html'))
      if (target) {
        const ws = new WS(target.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 64 * 1024 * 1024 })
        let id = 0
        const pending = new Map()
        ws.on('message', raw => {
          const msg = JSON.parse(raw.toString())
          if (msg.id && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id)
            pending.delete(msg.id)
            msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
          }
        })
        await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej) })
        const call = (method, params = {}) => new Promise((resolve, reject) => {
          const msgId = ++id
          pending.set(msgId, { resolve, reject })
          ws.send(JSON.stringify({ id: msgId, method, params }))
        })
        const evalJs = async expr => {
          const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
          return r.result && r.result.value
        }
        const shot = async file => {
          const s = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
          fs.mkdirSync(path.dirname(file), { recursive: true })
          fs.writeFileSync(file, Buffer.from(s.data, 'base64'))
        }
        return { ws, evalJs, shot }
      }
    } catch (e) {}
    await wait(1500)
  }
  throw new Error('cannot connect')
}

async function main() {
  let c = await connect()
  const pactOpen = await c.evalJs(`/许可协议|License Agreement/i.test(document.body.innerText)`)
  if (pactOpen) {
    await c.evalJs(`(() => {
      const b = [...document.querySelectorAll('button')].find(x => /接受|Accept/i.test(x.textContent) && !x.disabled)
      if (b) { b.click(); return true }
      return false
    })()`)
    try { c.ws.close() } catch (e) {}
    await wait(7000)
    c = await connect()
  }

  await wait(2500)
  await c.evalJs(`location.hash = '#/setting'`)
  await wait(2500)
  const navClicked = await c.evalJs(`(() => {
    const h = [...document.querySelectorAll('h2')].find(e => /关于|^About/i.test(e.innerText.trim()))
    if (!h) return false
    h.click()
    return true
  })()`)
  console.log('nav 其他 clicked:', navClicked)
  await wait(2000)
  const tabs = await c.evalJs(`[...document.querySelectorAll('.dt, dt')].map(e => e.innerText.trim()).join(' | ')`)
  console.log('tabs:', tabs)
  const clicked = await c.evalJs(`(() => {
    const el = [...document.querySelectorAll('.dt, dt')].find(e => /^(关于|About)$/.test(e.innerText.trim()))
    if (!el) return false
    el.click(); return true
  })()`)
  console.log('about tab clicked:', clicked)
  await wait(1800)
  const found = await c.evalJs(`(() => {
    const el = document.querySelector('#about')
    if (!el) return false
    el.scrollIntoView({ block: 'start' })
    return document.body.innerText.includes('Any Listen')
  })()`)
  console.log('about section:', found, '|', (await c.evalJs(`(() => { const el = document.querySelector('#about'); return el ? el.parentElement.innerText.replace(/\\s+/g,' ').slice(0, 400) : 'none' })()`)))
  await wait(1200)
  await c.shot(outFile)
  console.log('saved', outFile, fs.statSync(outFile).size)
  c.ws.close()
}
main().catch(e => { console.error('ERR', e.message); process.exit(1) })
