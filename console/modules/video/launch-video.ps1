param(
  [string]$Config = (Join-Path $PSScriptRoot 'config.json')
)

# 视频模块适配器：只负责用独立进程唤起用户自行安装的外部播放器。
# 不使用 Start-Process 的默认工作目录，保证播放器用自己的配置与缓存目录。

$ErrorActionPreference = 'Stop'
$log = Join-Path $PSScriptRoot 'launch.log'

function Write-Log($msg) {
  $line = '[{0}] {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
  Add-Content -LiteralPath $log -Value $line -Encoding UTF8
}

try {
  if (-not (Test-Path -LiteralPath $Config)) {
    Write-Log "config not found: $Config"
    exit 2
  }

  $cfg = Get-Content -LiteralPath $Config -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $cfg.targetPath) {
    Write-Log 'targetPath is empty'
    exit 3
  }
  if (-not (Test-Path -LiteralPath $cfg.targetPath)) {
    Write-Log "target not found: $($cfg.targetPath)"
    exit 4
  }

  $exe = $cfg.targetPath
  $workDir = if ($cfg.workingDir) { $cfg.workingDir } else { Split-Path -Parent $exe }
  $arguments = @()
  if ($cfg.args) { $arguments = @($cfg.args) }

  $proc = Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $workDir -PassThru
  Write-Log "started pid=$($proc.Id) exe=$exe workDir=$workDir"
  exit 0
} catch {
  Write-Log "failed: $($_.Exception.Message)"
  exit 1
}
