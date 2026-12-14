const fs = require('fs')
const path = require('path')
const os = require('os')

const file = path.join(os.homedir(), 'AppData', 'Roaming', 'phoenix-music-player', 'PhoenixData', 'config_v2.json')
const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
console.log('keys:', Object.keys(raw))
const setting = raw.setting || raw
console.log('isAgreePact:', setting['common.isAgreePact'], 'theme:', setting['theme.id'])
setting['common.isAgreePact'] = true
fs.writeFileSync(file, JSON.stringify(raw))
console.log('done')
