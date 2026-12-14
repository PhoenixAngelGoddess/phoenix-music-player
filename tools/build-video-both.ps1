# 视频模块：串行构建中英两套 Setup + 便携 zip，输出到 release\
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$video = Join-Path $root 'video'
$eb = Join-Path $root 'vendor\lx-music-desktop\node_modules\electron-builder\cli.js'
$release = Join-Path $root 'release'
$ver = (Get-Content (Join-Path $video 'package.json') -Raw | ConvertFrom-Json).version

New-Item -ItemType Directory -Force -Path $release | Out-Null

$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:PATH = "$env:SystemRoot\System32\WindowsPowerShell\v1.0;$env:SystemRoot\System32;" + $env:PATH

foreach ($lang in @('zh', 'en')) {
  Write-Host "=== [video] $lang start $(Get-Date -Format HH:mm:ss) ==="
  "{`n  `"lang`": `"$lang`"`n}" | Set-Content -LiteralPath (Join-Path $video 'src\buildLang.json') -Encoding utf8
  $env:PHOENIX_LANG = $lang

  Push-Location $video
  try {
    & node $eb --win nsis --x64 --config build-config.cjs
    if ($LASTEXITCODE -ne 0) { throw "video nsis failed ($lang)" }
    & node $eb --win --x64 --dir --config build-config.cjs
    if ($LASTEXITCODE -ne 0) { throw "video dir failed ($lang)" }
  } finally {
    Pop-Location
  }

  $setup = Join-Path $video "dist\Phoenix Sub Player-v$ver-Setup-$lang.exe"
  if (Test-Path $setup) { Copy-Item -LiteralPath $setup -Destination $release -Force; Write-Host "copied setup $lang" }

  $unpacked = Join-Path $video 'dist\win-unpacked'
  $zip = Join-Path $release "Phoenix Sub Player-v$ver-portable-$lang.zip"
  if (Test-Path $zip) { Remove-Item -LiteralPath $zip -Force }
  Compress-Archive -Path (Join-Path $unpacked '*') -DestinationPath $zip -CompressionLevel Optimal
  Write-Host "zipped $lang -> $((Get-Item $zip).Length) bytes"
}
Write-Host "=== [video] done $(Get-Date -Format HH:mm:ss) ==="
