$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$python = Resolve-Path .venv/Scripts/python.exe
$api = Start-Process -PassThru -NoNewWindow -FilePath $python -ArgumentList 'backend/myproject/manage.py','runserver','127.0.0.1:8001','--noreload'
try {
    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        if ($api.HasExited) { throw 'Django exited during startup.' }
        try {
            $ready = (Invoke-RestMethod http://localhost:8001/api/health/ -TimeoutSec 2).status -eq 'ok'
        } catch { Start-Sleep -Seconds 1 }
        if ($ready) { break }
    }
    if (!$ready) { throw 'Django health check timed out.' }
    npm.cmd run dev -- --host localhost --port 5173 --strictPort
} finally {
    if (!$api.HasExited) { Stop-Process -Id $api.Id }
}
