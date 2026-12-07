param(
    [string]$FrontendEnvPath = "..\frontend\.env",
    [string]$MobileEnvPath = ".env"
)

$ErrorActionPreference = 'SilentlyContinue'

$port = '8000'
$googleClientId = ''
if (Test-Path -LiteralPath $FrontendEnvPath) {
    foreach ($line in Get-Content -LiteralPath $FrontendEnvPath -Encoding UTF8) {
        if ($line -match '^VITE_API_BASE_URL=.*:(\d+)') {
            $port = $matches[1]
        }
        if ($line -match '^VITE_GOOGLE_CLIENT_ID=(.+)$') {
            $googleClientId = $matches[1].Trim()
        }
    }
}

$badPattern = 'Loopback|vEthernet|WSL|Hyper-V|VMware|VirtualBox|Virtual|Docker|Teredo|isatap|Bluetooth|Tailscale|ZeroTier|Hamachi|TAP|TUN'
$configs = Get-NetIPConfiguration | Where-Object {
    $_.IPv4Address -and
    $_.NetAdapter.Status -eq 'Up' -and
    $_.InterfaceAlias -notmatch $badPattern -and
    $_.NetAdapter.InterfaceDescription -notmatch $badPattern
}

$best = $configs | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1
if (-not $best) {
    $best = $configs | Where-Object {
        $_.IPv4Address.IPAddress -notlike '127.*' -and
        $_.IPv4Address.IPAddress -notlike '169.254.*'
    } | Select-Object -First 1
}

$ip = if ($best) { $best.IPv4Address.IPAddress } else { $null }
if (-not $ip) {
    $fallback = Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
        $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*'
    } | Select-Object -First 1
    if ($fallback) { $ip = $fallback.IPAddress }
}
if (-not $ip) { $ip = '127.0.0.1' }

$apiUrl = "http://${ip}:${port}"
$envMap = [ordered]@{}
if (Test-Path -LiteralPath $MobileEnvPath) {
    foreach ($line in Get-Content -LiteralPath $MobileEnvPath -Encoding UTF8) {
        if ($line -match '^\s*([^#=]+?)=(.*)$') {
            $envMap[$matches[1].Trim()] = $matches[2]
        }
    }
}

$curUrl = $envMap['EXPO_PUBLIC_API_URL']
if (-not $curUrl -or $curUrl -match '^https?://(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.)') {
    $envMap['EXPO_PUBLIC_API_URL'] = $apiUrl
} else {
    $apiUrl = $curUrl
}

if ($googleClientId -and -not $envMap['EXPO_PUBLIC_GOOGLE_CLIENT_ID']) {
    $envMap['EXPO_PUBLIC_GOOGLE_CLIENT_ID'] = $googleClientId
}
if (-not $envMap['EXPO_PUBLIC_APP_NAME']) {
    $envMap['EXPO_PUBLIC_APP_NAME'] = 'OxVocab Mobile'
}

$outLines = foreach ($k in $envMap.Keys) { "$k=$($envMap[$k])" }
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$resolvedEnvPath = Join-Path -Path (Get-Location).Path -ChildPath $MobileEnvPath
[System.IO.File]::WriteAllLines($resolvedEnvPath, $outLines, $utf8NoBom)

$backendStatus = 'DOWN'
try {
    $res = Invoke-WebRequest -Uri ($apiUrl.TrimEnd('/') + '/api/health') -TimeoutSec 2 -UseBasicParsing
    if ($res.StatusCode -eq 200) { $backendStatus = 'OK' }
} catch {
    try {
        $resLocal = Invoke-WebRequest -Uri "http://127.0.0.1:${port}/api/health" -TimeoutSec 2 -UseBasicParsing
        if ($resLocal.StatusCode -eq 200) { $backendStatus = 'LOCAL_ONLY' }
    } catch {}
}

Write-Output "${ip}|${port}|${apiUrl}|${backendStatus}"
