<template lang="pug">
dt#phoenix {{ $t('phoenix__panel_title') }}
dd
  .p.small
    | {{ $t('phoenix__service') }}
    strong(:class="$style[statusClass]") {{ statusText }}
    | &nbsp;· {{ $t('phoenix__port') }}
  .p.small {{ $t('phoenix__notice') }}
  .p
    input(v-model="keyword" :class="$style.input" type="text" :placeholder="$t('phoenix__placeholder')" @keyup.enter="handleSearch")
    base-btn(min :disabled="loading" @click="handleSearch") {{ loading ? $t('phoenix__searching') : $t('phoenix__search') }}
  .p.small(v-if="message") {{ message }}
  table(v-if="items.length" :class="$style.table")
    thead
      tr
        th {{ $t('phoenix__th_song') }}
        th {{ $t('phoenix__th_singer') }}
        th {{ $t('phoenix__th_album') }}
        th {{ $t('phoenix__th_format') }}
        th {{ $t('phoenix__th_action') }}
    tbody
      tr(v-for="item in items" :key="item.index")
        td {{ item.name }}
        td {{ item.singers }}
        td {{ item.album }}
        td {{ item.ext }} / {{ item.file_size }}
        td
          base-btn(min :disabled="downloadingIndex >= 0" @click="handleDownload(item.index)") {{ $t('phoenix__download') }}
  .p.small(v-else-if="searched && !loading") {{ $t('phoenix__empty') }}
  br
  .p.small.video-row
    base-btn(min @click="handleLaunchVideo") {{ $t('phoenix__video_open') }}
    span.small &nbsp;{{ $t('phoenix__video_tip') }}
  .p.small
    | {{ $t('phoenix__transub') }}&nbsp;
    span.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/dlsandy/Transub-Player/releases')") {{ $t('phoenix__transub_link') }}
</template>

<script>
import { ref, computed } from '@common/utils/vueTools'
import { useI18n } from '@renderer/plugins/i18n'
import { openUrl } from '@common/utils/electron'
import { launchVideoModule } from '@renderer/utils/ipc'

const API = 'http://127.0.0.1:34115'

export default {
  name: 'SettingPhoenix',
  setup() {
    const t = useI18n()
    const status = ref('checking')
    const keyword = ref('')
    const items = ref([])
    const loading = ref(false)
    const downloadingIndex = ref(-1)
    const message = ref('')
    const searched = ref(false)

    const statusText = computed(() => {
      if (status.value === 'online') return t('phoenix__status_online')
      if (status.value === 'offline') return t('phoenix__status_offline')
      return t('phoenix__status_checking')
    })
    const statusClass = computed(() => status.value === 'online' ? 'ok' : 'warn')

    // sidecar 为单文件打包，首次启动解包较慢，这里最多轮询 60 秒
    const checkHealth = async(retry = 20) => {
      try {
        const resp = await fetch(`${API}/health`)
        const data = await resp.json()
        status.value = data.ok ? 'online' : 'offline'
        if (data.ok) return
      } catch {
        status.value = 'offline'
      }
      if (retry > 0) window.setTimeout(() => { void checkHealth(retry - 1) }, 3000)
    }
    void checkHealth()

    const handleSearch = async() => {
      const kw = keyword.value.trim()
      if (!kw || loading.value) return
      loading.value = true
      searched.value = true
      message.value = t('phoenix__search_hint')
      items.value = []
      try {
        const resp = await fetch(`${API}/search?keyword=${encodeURIComponent(kw)}&limit=20`)
        const data = await resp.json()
        if (!data.ok) throw new Error(data.error || t('phoenix__search_fail'))
        items.value = data.items || []
        message.value = t('phoenix__result', { total: data.total, shown: items.value.length })
      } catch (err) {
        message.value = `${t('phoenix__search_fail')}${err.message}`
      } finally {
        loading.value = false
      }
    }

    const handleDownload = async index => {
      downloadingIndex.value = index
      message.value = t('phoenix__downloading')
      try {
        const resp = await fetch(`${API}/download?index=${index}`)
        const data = await resp.json()
        if (!data.ok) throw new Error(data.error || t('phoenix__download_fail'))
        message.value = `${t('phoenix__saved')}${data.saved}`
      } catch (err) {
        message.value = `${t('phoenix__download_fail')}${err.message}`
      } finally {
        downloadingIndex.value = -1
      }
    }

    const handleLaunchVideo = async() => {
      try {
        const r = await launchVideoModule()
        message.value = r.ok ? `${t('phoenix__video_launched')}${r.path}` : `${t('phoenix__video_missing')}`
      } catch (err) {
        message.value = `${t('phoenix__video_missing')}${err.message}`
      }
    }

    return {
      status,
      statusText,
      statusClass,
      keyword,
      items,
      loading,
      downloadingIndex,
      message,
      searched,
      handleSearch,
      handleDownload,
      handleLaunchVideo,
      openUrl,
    }
  },
}
</script>

<style lang="less" module>
.input {
  width: 60%;
  margin-right: 8px;
  padding: 6px 10px;
  border: 1px solid var(--color-primary-alpha-600);
  border-radius: 4px;
  background: transparent;
  color: var(--color-font);
  outline: none;
}
.table {
  width: 100%;
  margin-top: 8px;
  border-collapse: collapse;
  font-size: 12px;
  th, td {
    padding: 6px 8px;
    border-bottom: 1px solid var(--color-primary-alpha-800);
    text-align: left;
  }
}
.ok { color: #6dd49a; }
.warn { color: var(--color-primary); }
</style>
