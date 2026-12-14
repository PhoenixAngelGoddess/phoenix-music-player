$ErrorActionPreference = 'Stop'
$p = 'C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player'
$dir = Join-Path $p 'release'
$files = Get-ChildItem $dir -File | Where-Object { $_.Name -ne 'SHA256SUMS.txt' } | Sort-Object Name
$lines = @()
foreach ($f in $files) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $fs = [System.IO.File]::OpenRead($f.FullName)
  try {
    $hash = $sha.ComputeHash($fs)
  } finally {
    $fs.Close()
    $sha.Dispose()
  }
  $hex = -join ($hash | ForEach-Object { $_.ToString('x2') })
  $lines += ($hex + '  ' + $f.Name)
  Write-Output ($f.Name + '  ' + $hex.Substring(0, 16))
}
$lines -join "`r`n" | Set-Content (Join-Path $dir 'SHA256SUMS.txt') -Encoding ascii
Write-Output ('written ' + $lines.Count + ' entries')
