// CDP：接受协议 → 重连 → 设置/关于页截图
const fs = require('fs')
const path = require('path')
const WS = require('ws')

const outDir = process.argv[2]
const port = process.argv[3] || '9222'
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
        const shot = async name => {
          const s = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
          fs.writeFileSync(path.join(outDir, name), Buffer.from(s.data, 'base64'))
          console.log('saved', name)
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

  const pactOpen = await c.evalJs(`!!document.querySelector('button') && /许可协议/.test(document.body.innerText)`)
  console.log('pact open:', pactOpen)
  if (pactOpen) {
    console.log('click accept:', await c.evalJs(`(() => {
      const b = [...document.querySelectorAll('button')].find(x => /接受/.test(x.textContent) && !x.disabled)
      if (b) { b.click(); return true }
      return false
    })()`))
    try { c.ws.close() } catch (e) {}
    await wait(8000)
    c = await connect()
  }

  await wait(2500)
  await c.shot('S2-主界面.png')

  await c.evalJs(`location.hash = '#/setting'`)
  await wait(2500)
  await c.shot('S2-设置页.png')

  console.log('about found:', await c.evalJs(`(() => {
    const el = document.querySelector('#about')
    if (!el) return false
    el.scrollIntoView({ block: 'start' })
    return true
  })()`))
  await wait(1500)
  await c.shot('S2-关于页.png')
  c.ws.close()
}
main().catch(e => { console.error('ERR', e.message); process.exit(1) })
