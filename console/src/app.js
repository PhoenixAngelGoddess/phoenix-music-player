'use strict'

const listEl = document.getElementById('list')
const toastEl = document.getElementById('toast')
let timer = null
let T = {}

function toast(msg, isErr) {
  toastEl.textContent = msg
  toastEl.className = 'toast show' + (isErr ? ' err' : '')
  clearTimeout(timer)
  timer = setTimeout(() => { toastEl.className = 'toast' }, 4200)
}

function card(m) {
  const statusClass = m.running ? 'on' : (m.needsConfig ? 'warn' : 'off')
  const statusText = m.running ? T.running : (m.needsConfig ? T.needsConfig : T.offline)
  const pathText = m.kind === 'launcher'
    ? T.extProgram + (m.needsConfig ? T.unspecified : T.specified)
    : (m.exePath || T.noExe)
  return `
    <section class="card" data-id="${m.id}">
      <div>
        <h2>${m.name}</h2>
        <p>${m.description || ''}</p>
        <div class="path">${pathText}</div>
      </div>
      <div class="actions">
        <span class="state ${statusClass}">${statusText}</span>
        <button class="primary" data-act="launch">${T.launch}</button>
        <button class="ghost" data-act="browse">${T.browse}</button>
        <button class="ghost" data-act="open">${T.open}</button>
      </div>
    </section>`
}

function applyChrome() {
  document.documentElement.lang = T.htmlLang
  document.getElementById('sub').textContent = T.sub
  document.getElementById('foot-left').textContent = T.footerLeft
  document.getElementById('foot-about').textContent = T.aboutOpen
  document.getElementById('about-title').textContent = T.aboutTitle
  document.getElementById('about-note').textContent = T.aboutNote
  document.getElementById('about-close').textContent = T.close
}

function buildAbout() {
  const list = document.getElementById('about-list')
  list.innerHTML = ''
  for (const item of T.upstream || []) {
    const li = document.createElement('li')
    const a = document.createElement('a')
    a.textContent = item.name
    a.href = '#'
    a.title = item.url
    a.onclick = e => { e.preventDefault(); window.phoenix.openUrl(item.url) }
    const meta = document.createElement('span')
    meta.className = 'meta'
    meta.textContent = ` · ${item.author} · ${item.license}`
    li.appendChild(a)
    li.appendChild(meta)
    list.appendChild(li)
  }
  const modal = document.getElementById('about-modal')
  document.getElementById('foot-about').onclick = () => modal.classList.add('show')
  document.getElementById('about-close').onclick = () => modal.classList.remove('show')
  modal.onclick = e => { if (e.target === modal) modal.classList.remove('show') }
}

async function refresh() {
  try {
    const { modules, modulesRoot } = await window.phoenix.state()
    document.getElementById('roots').textContent = T.roots + modulesRoot
    listEl.innerHTML = modules.map(card).join('') || `<p class="hint">${T.noModules}</p>`
    listEl.querySelectorAll('.card').forEach((el) => {
      const id = el.dataset.id
      const m = modules.find(x => x.id === id)
      el.querySelector('[data-act="launch"]').onclick = async() => {
        const r = await window.phoenix.launch(id)
        if (!r.ok) toast(r.error || T.launchFail, true)
        else toast(T.launched + m.name)
        setTimeout(refresh, 800)
      }
      el.querySelector('[data-act="browse"]').onclick = async() => {
        const r = await window.phoenix.browse(id, m.kind === 'launcher' ? 'any' : 'exe')
        if (r.ok) { toast(T.pathUpdated); void refresh() }
      }
      el.querySelector('[data-act="open"]').onclick = () => {
        void window.phoenix.open(m.kind === 'launcher' ? m.dir : (m.exePath || m.dir))
      }
    })
  } catch (err) {
    toast(T.readFail + err.message, true)
  }
}

T = window.phoenix.i18n()
applyChrome()
buildAbout()
refresh()
setInterval(refresh, 3000)
