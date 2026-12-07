param(
    [string]$SessionFile = "",
    [string]$Ports = "8000,5173,8081"
)

$ErrorActionPreference = 'SilentlyContinue'

$me = Get-CimInstance Win32_Process -Filter "ProcessId=$PID"
$parentBatPid = if ($me) { [int]$me.ParentProcessId } else { 0 }

if ($parentBatPid -le 4) {
    exit 0
}

$watchdogPath = Join-Path -Path $PSScriptRoot -ChildPath 'watchdog.ps1'
$cmdLine = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$watchdogPath`" -ParentPid $parentBatPid -Ports `"$Ports`""
if ($SessionFile) {
    $cmdLine += " -SessionFile `"$SessionFile`""
}

# Spawn qua Win32_Process.Create de doc lap khoi Job Object / Process Tree cua VS Code
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine = $cmdLine
} -ErrorAction SilentlyContinue

if (-not $created -or $created.ReturnValue -ne 0) {
    $argStr = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$watchdogPath`" -ParentPid $parentBatPid -Ports `"$Ports`""
    if ($SessionFile) {
        $argStr += " -SessionFile `"$SessionFile`""
    }
    Start-Process -FilePath 'powershell.exe' -WindowStyle Hidden -ArgumentList $argStr | Out-Null
}
