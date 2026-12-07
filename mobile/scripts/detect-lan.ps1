param(
    [switch]$EnsureBackend = $false,
    [switch]$DryRun = $false
)

$ErrorActionPreference = 'SilentlyContinue'

$mobileDir = Split-Path -Path $PSScriptRoot -Parent
$rootDir = Split-Path -Path $mobileDir -Parent
$backendDir = Join-Path -Path $rootDir -ChildPath 'backend'
$frontendEnvPath = Join-Path -Path (Join-Path -Path $rootDir -ChildPath 'frontend') -ChildPath '.env'
$mobileEnvPath = Join-Path -Path $mobileDir -ChildPath '.env'

$port = '8000'
$googleClientId = ''
if (Test-Path -LiteralPath $frontendEnvPath) {
    foreach ($line in Get-Content -LiteralPath $frontendEnvPath -Encoding UTF8) {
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
if (Test-Path -LiteralPath $mobileEnvPath) {
    foreach ($line in Get-Content -LiteralPath $mobileEnvPath -Encoding UTF8) {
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
[System.IO.File]::WriteAllLines($mobileEnvPath, $outLines, $utf8NoBom)

function Test-BackendState([string]$targetLanUrl, [string]$targetPort) {
    try {
        $r = Invoke-WebRequest -Uri ($targetLanUrl.TrimEnd('/') + '/api/health') -TimeoutSec 2 -UseBasicParsing
        if ($r.StatusCode -eq 200) { return 'OK' }
    } catch {}
    try {
        $rLocal = Invoke-WebRequest -Uri "http://127.0.0.1:${targetPort}/api/health" -TimeoutSec 2 -UseBasicParsing
        if ($rLocal.StatusCode -eq 200) {
            $boundAll = Get-NetTCPConnection -LocalPort ([int]$targetPort) -State Listen -ErrorAction SilentlyContinue |
                Where-Object { $_.LocalAddress -eq '0.0.0.0' -or $_.LocalAddress -eq '::' }
            if ($boundAll) { return 'OK' }
            return 'LOCAL_ONLY'
        }
    } catch {}
    return 'DOWN'
}

$backendStatus = Test-BackendState $apiUrl $port

if ($EnsureBackend -and -not $DryRun -and $backendStatus -ne 'OK') {
    $phpCmd = Get-Command php -ErrorAction SilentlyContinue
    if ($phpCmd -and (Test-Path -LiteralPath (Join-Path -Path $backendDir -ChildPath 'artisan'))) {
        if ($backendStatus -eq 'LOCAL_ONLY') {
            Get-NetTCPConnection -LocalPort ([int]$port) -ErrorAction SilentlyContinue | ForEach-Object {
                Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
            }
            Start-Sleep -Milliseconds 400
        }

        Push-Location -LiteralPath $backendDir
        try {
            & php -r "try { `$pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'root', ''); `$pdo->exec('CREATE DATABASE IF NOT EXISTS oxford_english CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'); } catch (Exception `$e) {}" *> $null
            & php artisan migrate --force *> $null
        } finally {
            Pop-Location
        }

        # Truyen WorkingDirectory doc lap de tranh loi duong dan co dau va khoang trang trong cmd.exe
        $backendProc = Start-Process -FilePath 'cmd.exe' `
            -WorkingDirectory $backendDir `
            -ArgumentList '/k', "title OxVocab Backend API && php artisan serve --host=0.0.0.0 --port=$port" `
            -WindowStyle Minimized `
            -PassThru

        $sessionFile = Join-Path -Path $env:TEMP -ChildPath 'oxvocab_active_terminals.pids'
        if ($backendProc -and $backendProc.Id) {
            Add-Content -LiteralPath $sessionFile -Value ([string]$backendProc.Id) -Encoding UTF8
        }

        for ($i = 0; $i -lt 20; $i++) {
            Start-Sleep -Milliseconds 500
            $backendStatus = Test-BackendState $apiUrl $port
            if ($backendStatus -eq 'OK') {
                $backendStatus = 'AUTO_STARTED'
                break
            }
        }
    }
}

Write-Output "${ip}|${port}|${apiUrl}|${backendStatus}"
