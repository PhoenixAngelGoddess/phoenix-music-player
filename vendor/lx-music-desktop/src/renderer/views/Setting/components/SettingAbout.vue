<template lang="pug">
dt#about {{ $t('phoenix__about_title') }}
dd
  .p.small
    strong Phoenix Music Player
    | &nbsp;—&nbsp;
    | {{ $t('phoenix__about_intro') }}
  .p.small {{ $t('phoenix__about_free') }}

  .p.small
    strong.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/lyswhut/lx-music-desktop')") LX Music Desktop
    | &nbsp;· {{ $t('phoenix__author') }}&nbsp;
    strong lyswhut
    | &nbsp;· {{ $t('phoenix__license') }}&nbsp;
    strong Apache-2.0
    | &nbsp;· {{ $t('phoenix__about_lx_use') }}
  .p.small
    strong.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/lyswhut/lx-music-mobile')") LX Music Mobile
    | &nbsp;· {{ $t('phoenix__author') }}&nbsp;
    strong lyswhut
    | &nbsp;· {{ $t('phoenix__license') }}&nbsp;
    strong Apache-2.0
    | &nbsp;· {{ $t('phoenix__about_lxm_use') }}
  .p.small
    strong.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/any-listen/any-listen')") Any Listen
    | &nbsp;· {{ $t('phoenix__author') }}&nbsp;
    strong any-listen
    | &nbsp;· {{ $t('phoenix__license') }}&nbsp;
    strong {{ $t('phoenix__about_al_license') }}
    | &nbsp;· {{ $t('phoenix__about_al_use') }}
  .p.small
    strong.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/CharlesPikachu/musicdl')") musicdl
    | &nbsp;· {{ $t('phoenix__author') }}&nbsp;
    strong CharlesPikachu
    | &nbsp;· {{ $t('phoenix__license') }}&nbsp;
    strong PolyForm Noncommercial 1.0.0
    | &nbsp;· {{ $t('phoenix__about_mdl_use') }}
  .p.small
    strong.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/dlsandy/Transub-Player')") Transub Player
    | &nbsp;· {{ $t('phoenix__author') }}&nbsp;
    strong dlsandy
    | &nbsp;· {{ $t('phoenix__license') }}&nbsp;
    strong {{ $t('phoenix__about_tp_license') }}
    | &nbsp;· {{ $t('phoenix__about_tp_use') }}

  br
  .p.small {{ $t('phoenix__about_licenses') }}
  .p.small
    | {{ $t('phoenix__about_repo') }}
    span.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/PhoenixAngelGoddess/phoenix-music-player')") github.com/PhoenixAngelGoddess/phoenix-music-player
  br

  .p.small
    | {{ $t('phoenix__about_pact_pre') }}&nbsp;
    base-btn(min @click="handleShowPact") {{ $t('phoenix__pact_link') }}
    | {{ $t('phoenix__about_pact_mid') }}&nbsp;
    strong.hover.underline(:aria-label="$t('setting__click_open')" @click="openUrl('https://github.com/PhoenixAngelGoddess/phoenix-music-player#readme')") GitHub
    | {{ $t('phoenix__about_pact_post') }}
  br

  .p.small
    | {{ $t('phoenix__about_by') }}
</template>

<script>
import { isShowPact } from '@renderer/store'
import { openUrl, clipboardWriteText } from '@common/utils/electron'

export default {
  name: 'SettingAbout',
  setup() {
    const handleShowPact = () => {
      isShowPact.value = true
    }
    return {
      openUrl,
      clipboardWriteText,
      handleShowPact,
    }
  },
}
</script>
