param(
    [string]$Ports = "8000,5173,8081"
)

$ErrorActionPreference = 'SilentlyContinue'
$portList = @($Ports -split ',' | Where-Object { $_.Trim() -match '^\d+$' } | ForEach-Object { [int]$_.Trim() })
$sessionFile = Join-Path -Path $env:TEMP -ChildPath 'oxvocab_active_terminals.pids'

if (Test-Path -LiteralPath $sessionFile) {
    foreach ($line in Get-Content -LiteralPath $sessionFile -Encoding UTF8) {
        if ($line.Trim() -match '^\d+$') {
            & taskkill /F /T /PID ([int]$line.Trim()) *> $null
        }
    }
    Remove-Item -LiteralPath $sessionFile -Force -ErrorAction SilentlyContinue
}

foreach ($titlePattern in @('OxVocab Backend API*', 'OxVocab Frontend*', 'OxVocab Mobile*', 'Backend API*', 'Frontend (Vue 3*')) {
    & taskkill /F /T /FI "WINDOWTITLE eq $titlePattern" *> $null
}

foreach ($p in $portList) {
    Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue | ForEach-Object {
        if ($_.OwningProcess -gt 4 -and $_.OwningProcess -ne $PID) {
            & taskkill /F /T /PID $_.OwningProcess *> $null
        }
    }
}

Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -ne $PID -and $_.CommandLine -match 'watchdog\.ps1'
} | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}
