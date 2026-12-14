$ErrorActionPreference = 'Stop'
$p = Split-Path -Parent $PSScriptRoot
$c = Join-Path $p 'console'
$builder = '..\vendor\lx-music-desktop\node_modules\electron-builder\cli.js'
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
$env:PATH = "$env:SystemRoot\System32\WindowsPowerShell\v1.0;$env:SystemRoot\System32;" + $env:PATH

function Build-Console([string]$lang) {
  Write-Output "===== CONSOLE $lang ====="
  Get-Process 'Phoenix Console', 'Phoenix Sub Player', 'mpv' -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep -Seconds 3
  # 上次从控制台拉起的视频模块会以其模块目录为 cwd，必须先释放再删除输出目录
  Remove-Item (Join-Path $c 'dist\win-unpacked') -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item (Join-Path $c 'dist\win-unpacked.tmp') -Recurse -Force -ErrorAction SilentlyContinue
  Set-Location $p
  & node 'tools\set-lang.js' $lang | Out-String | Write-Output
  $env:PHOENIX_LANG = $lang
  Set-Location $c
  & node $builder --win nsis --x64 --config build-config.cjs 2>&1 | Select-Object -Last 2 | Out-String | Write-Output
  & node $builder --win --x64 --dir --config build-config.cjs 2>&1 | Select-Object -Last 2 | Out-String | Write-Output
  $zip = Join-Path $p "release\Phoenix Console-v1.0.0-portable-$lang.zip"
  if (Test-Path $zip) { Remove-Item $zip -Force }
  Compress-Archive -Path (Join-Path $c 'dist\win-unpacked\*') -DestinationPath $zip -CompressionLevel Optimal
  Copy-Item (Join-Path $c "dist\Phoenix Console-v1.0.0-Setup-$lang.exe") (Join-Path $p 'release') -Force
  Write-Output ("done $lang : " + [math]::Round((Get-Item $zip).Length / 1MB, 2) + ' MB zip')
}

Build-Console 'zh'
Build-Console 'en'

Set-Location $p
& node 'tools\set-lang.js' zh | Out-String | Write-Output
Write-Output 'CONSOLE DONE'
