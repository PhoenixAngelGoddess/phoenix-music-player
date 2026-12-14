'use strict'

const T = window.phoenixVideoI18n || {}

function $(id) { return document.getElementById(id) }

function toast(msg, isErr) {
  const el = $('toast')
  el.textContent = msg
  el.className = 'toast show' + (isErr ? ' err' : '')
  clearTimeout(toast._t)
  toast._t = setTimeout(() => { el.className = 'toast' }, 4200)
}

function fmtTime(sec) {
  if (!sec || !isFinite(sec)) return '00:00'
  const s = Math.floor(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${String(m).padStart(2, '0')}:${ss}`
}

function applyI18n() {
  document.documentElement.lang = T.htmlLang || 'zh-CN'
  $('brand').textContent = T.brand
  $('sub').textContent = T.sub
  $('standby-title').textContent = T.standbyTitle
  $('standby-hint').textContent = T.standbyHint
  $('drop-hint').textContent = T.dropHint
  $('btn-open').textContent = T.openFile
  $('btn-open-2').textContent = T.openFile
  $('btn-settings').textContent = T.settings
  $('settings-title').textContent = T.settings
  $('lbl-hwdec').textContent = T.hwdec
  $('opt-hw-auto').textContent = T.hwdecAuto
  $('opt-hw-hw').textContent = T.hwdecHw
  $('opt-hw-no').textContent = T.hwdecNo
  $('lbl-hdr').textContent = T.hdr
  $('lbl-spdif').textContent = T.passthrough
  $('lbl-subauto').textContent = T.subAuto
  $('lbl-cache').textContent = T.cache
  $('playing-label').textContent = T.playing
  $('lbl-audio').textContent = T.audioTrack
  $('lbl-sub').textContent = T.subTrack
  $('btn-apply').textContent = T.apply
  $('btn-config-dir').textContent = T.openConfigDir
  $('phase-note').textContent = T.phaseNote
  $('roadmap').textContent = T.roadmap
  $('btn-about').textContent = T.aboutBtn
  $('about-title').textContent = T.aboutTitle
  $('about-note').textContent = T.aboutNote
  renderAboutList()
  document.querySelector('[data-act="back10"]').textContent = T.back10
  document.querySelector('[data-act="togglePause"]').textContent = T.play
  document.querySelector('[data-act="forward10"]').textContent = T.forward10
  document.querySelector('[data-act="fullscreen"]').textContent = T.fullscreen
  document.querySelector('[data-act="stop"]').textContent = T.stop
}

function renderAboutList() {
  const list = $('about-list')
  list.innerHTML = ''
  for (const item of T.upstream || []) {
    const li = document.createElement('li')
    const link = document.createElement('a')
    link.textContent = item.name
    link.href = '#'
    link.title = item.url
    link.onclick = e => { e.preventDefault(); window.phoenixVideo.openExternal(item.url) }
    const meta = document.createElement('span')
    meta.className = 'meta'
    meta.textContent = ` · ${item.author} · ${item.license}`
    li.appendChild(link)
    li.appendChild(meta)
    list.appendChild(li)
  }
}

let lastFile = ''
// 待机页的当前视图：standby | settings | about
let view = 'standby'

function showView(next) {
  view = next
  $('standby').classList.toggle('hidden', next !== 'standby')
  $('settings').classList.toggle('hidden', next !== 'settings')
  $('about').classList.toggle('hidden', next !== 'about')
}

function renderTracks(tracks) {
  const fill = (sel, list, autoLabel, offLabel) => {
    const prev = sel.value
    sel.innerHTML = ''
    const auto = document.createElement('option')
    auto.value = 'auto'
    auto.textContent = autoLabel
    sel.appendChild(auto)
    const off = document.createElement('option')
    off.value = 'no'
    off.textContent = offLabel
    sel.appendChild(off)
    for (const t of list || []) {
      const o = document.createElement('option')
      o.value = String(t.id)
      o.textContent = `${t.title}${t.lang ? ' · ' + t.lang : ''}${t.selected ? ' ✓' : ''}`
      sel.appendChild(o)
    }
    if (prev) sel.value = prev
  }
  fill($('sel-audio'), tracks && tracks.audio, T.trackAuto, T.trackOff)
  fill($('sel-sub'), tracks && tracks.sub, T.trackAuto, T.trackOff)
}

function render(data) {
  if (!data) return
  const { config, mpvAvailable, mpvExe, playing, file, state, tracks } = data
  $('engine').textContent = mpvAvailable ? T.engineReady : T.engineMissing
  $('engine').className = 'engine' + (mpvAvailable ? '' : ' bad')

  if (config) {
    if (document.activeElement !== $('cfg-hwdec')) $('cfg-hwdec').value = config.hwdec
    $('cfg-hdr').checked = !!config.hdr
    $('cfg-spdif').checked = !!config.audioPassthrough
    $('cfg-subauto').checked = !!config.subAuto
    if (document.activeElement !== $('cfg-cache')) $('cfg-cache').value = Number(config.cacheSecs) || 30
  }

  const standby = $('standby')
  const panel = $('playing')
  if (playing) {
    standby.classList.add('hidden')
    panel.classList.remove('hidden')
    const name = String(file || '').split(/[\\/]/).pop()
    $('file-name').textContent = name || T.noFile
    if (state) {
      $('file-meta').textContent = `${fmtTime(state.position)} / ${fmtTime(state.duration)}`
    }
    if (file !== lastFile) {
      lastFile = file
      renderTracks(tracks)
    }
  } else {
    $('playing').classList.add('hidden')
    $('standby').classList.toggle('hidden', view !== 'standby')
    $('settings').classList.toggle('hidden', view !== 'settings')
    $('about').classList.toggle('hidden', view !== 'about')
  }
}

async function openAndPlay(file) {
  const target = file || (await window.phoenixVideo.pickFile()).file
  if (!target) return
  const r = await window.phoenixVideo.play(target)
  if (!r.ok) toast(T.errOpen + r.error, true)
  else if (r.fallback) toast(T.fallback + 'software')
}

function wire() {
  $('btn-open').onclick = () => openAndPlay()
  $('btn-open-2').onclick = () => openAndPlay()
  $('btn-settings').onclick = () => {
    showView(view === 'settings' ? 'standby' : 'settings')
  }
  $('btn-about').onclick = () => {
    showView(view === 'about' ? 'settings' : 'about')
  }
  $('btn-config-dir').onclick = () => window.phoenixVideo.openConfigDir()
  $('btn-apply').onclick = async() => {
    await window.phoenixVideo.setConfig({
      hwdec: $('cfg-hwdec').value,
      hdr: $('cfg-hdr').checked,
      audioPassthrough: $('cfg-spdif').checked,
      subAuto: $('cfg-subauto').checked,
      cacheSecs: Number($('cfg-cache').value) || 30,
    })
    toast(T.saved)
  }

  document.querySelectorAll('[data-act]').forEach(btn => {
    btn.onclick = () => {
      const act = btn.dataset.act
      if (act === 'back10') return window.phoenixVideo.command({ action: 'seek', value: -10 })
      if (act === 'forward10') return window.phoenixVideo.command({ action: 'seek', value: 10 })
      if (act === 'fullscreen') return window.phoenixVideo.command({ action: 'fullscreen' })
      return window.phoenixVideo.command({ action: act })
    }
  })

  $('sel-audio').onchange = e => window.phoenixVideo.command({ action: 'audio', value: e.target.value })
  $('sel-sub').onchange = e => window.phoenixVideo.command({ action: 'subtitle', value: e.target.value })

  const drop = $('drop')
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over') })
  drop.addEventListener('dragleave', () => drop.classList.remove('over'))
  drop.addEventListener('drop', async e => {
    e.preventDefault()
    drop.classList.remove('over')
    const f = e.dataTransfer.files && e.dataTransfer.files[0]
    if (!f) return
    const p = await window.phoenixVideo.pathForFile(f)
    if (p) openAndPlay(p)
  })

  window.phoenixVideo.onState(render)
  window.phoenixVideo.onNotice(n => toast(n.message, n.type === 'err'))
}

applyI18n()
wire()
window.phoenixVideo.getState().then(render)
setInterval(() => window.phoenixVideo.getState().then(render), 1500)
