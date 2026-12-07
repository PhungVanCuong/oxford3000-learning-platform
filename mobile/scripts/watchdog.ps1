param(
    [Parameter(Mandatory = $true)]
    [int]$ParentPid,
    [string]$SessionFile = "",
    [string]$Ports = "8000,5173,8081"
)

$ErrorActionPreference = 'SilentlyContinue'
$portList = @($Ports -split ',' | Where-Object { $_.Trim() -match '^\d+$' } | ForEach-Object { [int]$_.Trim() })

function Stop-TrackedResources {
    param(
        [string]$File,
        [int[]]$TargetPorts
    )

    if ($File -and (Test-Path -LiteralPath $File)) {
        $lines = Get-Content -LiteralPath $File -Encoding UTF8
        foreach ($line in $lines) {
            $trimmed = $line.Trim()
            if ($trimmed -match '^\d+$') {
                $childPid = [int]$trimmed
                if ($childPid -gt 0 -and $childPid -ne $PID) {
                    & taskkill /F /T /PID $childPid *> $null
                }
            }
        }
        Remove-Item -LiteralPath $File -Force -ErrorAction SilentlyContinue
    }

    foreach ($titlePattern in @('OxVocab Backend API*', 'OxVocab Frontend*', 'OxVocab Mobile*', 'Backend API*', 'Frontend (Vue 3*')) {
        & taskkill /F /T /FI "WINDOWTITLE eq $titlePattern" *> $null
    }

    foreach ($p in $TargetPorts) {
        Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue | ForEach-Object {
            $owner = $_.OwningProcess
            if ($owner -gt 4 -and $owner -ne $PID) {
                & taskkill /F /T /PID $owner *> $null
            }
        }
    }
}

# Cho tien trinh cha (start.bat / VS Code / Terminal) ket thuc hoac bi dung
while ($true) {
    $alive = Get-Process -Id $ParentPid -ErrorAction SilentlyContinue
    if (-not $alive) { break }
    Start-Sleep -Milliseconds 300
}

Stop-TrackedResources -File $SessionFile -TargetPorts $portList
exit 0
