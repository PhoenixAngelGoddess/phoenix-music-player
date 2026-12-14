$ErrorActionPreference = 'Stop'
$p = Split-Path -Parent $PSScriptRoot
$root = "$p\vendor\lx-music-desktop"
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:PATH = "$env:SystemRoot\System32\WindowsPowerShell\v1.0;$env:SystemRoot\System32;" + $env:PATH

function Build-One([string]$lang) {
  Write-Output "===== BUILD $lang ====="
  Get-Process 'Phoenix Music Player', 'phoenix-musicdl-server' -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep -Seconds 3
  Set-Location $p
  & node "tools\set-lang.js" $lang | Out-String | Write-Output
  $env:PHOENIX_LANG = $lang
  Set-Location $root
  & node "build-config\pack.js" 2>&1 | Select-Object -Last 3 | Out-String | Write-Output
  & node "build-config\build-pack.js" target=win arch=x64 type=setup 2>&1 | Select-Object -Last 3 | Out-String | Write-Output
  & node "build-config\build-pack.js" target=win arch=x64 type=portable 2>&1 | Select-Object -Last 3 | Out-String | Write-Output
  Get-ChildItem "$root\build" -Filter "*.exe" | ForEach-Object {
    Copy-Item $_.FullName "$p\release\" -Force
    Write-Output ("copied: " + $_.Name + " " + [math]::Round($_.Length / 1MB, 2) + " MB")
  }
}

Build-One 'en'
Build-One 'zh'

Write-Output '===== ALL DONE ====='
Get-ChildItem "$p\release" -Filter "Phoenix Music Player*" | Select-Object Name, @{n = 'MB'; e = { [math]::Round($_.Length / 1MB, 2) } } | Format-Table -AutoSize | Out-String | Write-Output
