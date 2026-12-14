# 重建视频与控制台的便携 zip（不改动音乐模块的构建语言状态）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$release = Join-Path $root 'release'
$eb = Join-Path $root 'vendor\lx-music-desktop\node_modules\electron-builder\cli.js'
New-Item -ItemType Directory -Force -Path $release | Out-Null

$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:PATH = "$env:SystemRoot\System32\WindowsPowerShell\v1.0;$env:SystemRoot\System32;" + $env:PATH

function Zip-Dir([string]$src, [string]$dst) {
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
  Compress-Archive -Path (Join-Path $src '*') -DestinationPath $dst -CompressionLevel Optimal
  Write-Host ("zip -> " + (Split-Path $dst -Leaf) + " " + [math]::Round((Get-Item $dst).Length / 1MB, 1) + " MB")
}

# ---------- 视频模块 ----------
# 现有 win-unpacked 为 en
Zip-Dir (Join-Path $root 'video\dist\win-unpacked') (Join-Path $release 'Phoenix Sub Player-v1.0.0-portable-en.zip')

"{`n  `"lang`": `"zh`"`n}" | Set-Content -LiteralPath (Join-Path $root 'video\src\buildLang.json') -Encoding utf8
$env:PHOENIX_LANG = 'zh'
Push-Location (Join-Path $root 'video')
try { & node $eb --win --x64 --dir --config build-config.cjs } finally { Pop-Location }
Zip-Dir (Join-Path $root 'video\dist\win-unpacked') (Join-Path $release 'Phoenix Sub Player-v1.0.0-portable-zh.zip')

# ---------- 控制台 ----------
# 现有 win-unpacked 为 en
Zip-Dir (Join-Path $root 'console\dist\win-unpacked') (Join-Path $release 'Phoenix Console-v1.0.0-portable-en.zip')

"{`n  `"lang`": `"zh`"`n}" | Set-Content -LiteralPath (Join-Path $root 'console\src\buildLang.json') -Encoding utf8
Push-Location (Join-Path $root 'console')
try { & node $eb --win --x64 --dir --config build-config.cjs } finally { Pop-Location }
Zip-Dir (Join-Path $root 'console\dist\win-unpacked') (Join-Path $release 'Phoenix Console-v1.0.0-portable-zh.zip')

Write-Host 'PORTABLE ZIP DONE'
