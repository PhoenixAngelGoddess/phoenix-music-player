$ErrorActionPreference = 'Stop'
$p = Split-Path -Parent $PSScriptRoot
$root = Join-Path $p 'vendor\lx-music-desktop'
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:PATH = "$env:SystemRoot\System32\WindowsPowerShell\v1.0;$env:SystemRoot\System32;" + $env:PATH

Get-Process 'Phoenix Music Player', 'phoenix-musicdl-server' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 3

Set-Location $p
& node "tools\set-lang.js" zh | Out-String | Write-Output
$env:PHOENIX_LANG = 'zh'
Set-Location $root
& node "build-config\pack.js" 2>&1 | Select-Object -Last 3 | Out-String | Write-Output
& node "build-config\build-pack.js" target=win arch=x64 type=setup 2>&1 | Select-Object -Last 3 | Out-String | Write-Output
& node "build-config\build-pack.js" target=win arch=x64 type=portable 2>&1 | Select-Object -Last 3 | Out-String | Write-Output

$rel = Join-Path $p 'release'
New-Item -ItemType Directory -Force -Path $rel | Out-Null
Get-ChildItem "$root\build" -Filter "*.exe" | Where-Object { $_.Name -like '*zh*' } | ForEach-Object {
  Copy-Item $_.FullName $rel -Force
  Write-Output ("copied: " + $_.Name + " " + [math]::Round($_.Length / 1MB, 2) + " MB")
}
Write-Output 'ZH DONE'

