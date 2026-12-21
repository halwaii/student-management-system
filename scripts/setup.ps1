[CmdletBinding()]
param([switch]$InstallTools, [switch]$ExistingDatabase)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
function CheckExit($step) {
    if ($LASTEXITCODE -ne 0) { throw "$step failed (exit $LASTEXITCODE)." }
}
function RequireTool($command, $id) {
    if (Get-Command $command -ErrorAction SilentlyContinue) { return }
    if (!$InstallTools) { throw "Missing $command. Rerun setup with -InstallTools." }
    if ($command -eq 'node') {
        $versions = winget show --id $id --exact --versions --accept-source-agreements
        $version = $versions | ForEach-Object { if ($_ -match '^\s*(24\.\d+\.\d+)\s*$') { $Matches[1] } } | Select-Object -First 1
        if (!$version) { throw 'Install Node.js 24.x from nodejs.org, then rerun setup.' }
        winget install --id $id --exact --version $version --accept-source-agreements --accept-package-agreements
    } else {
        winget install --id $id --exact --accept-source-agreements --accept-package-agreements
    }
    CheckExit "Install $id"
    $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
}
RequireTool py Python.Python.3.12
py -3.12 --version
if ($LASTEXITCODE -ne 0 -and $InstallTools) {
    winget install --id Python.Python.3.12 --exact
    CheckExit 'Python 3.12 install'
}
py -3.12 --version
CheckExit 'Python 3.12'
RequireTool node OpenJS.NodeJS.LTS
node -e "if(process.versions.node.split('.')[0] !== '24') process.exit(1)"
CheckExit 'Node 24.x version check (install Node 24 from nodejs.org)'
if (!$ExistingDatabase) { RequireTool docker Docker.DockerDesktop }
if (!(Test-Path .venv/Scripts/python.exe)) { py -3.12 -m venv .venv; CheckExit 'Virtual environment' }
$python = '.\.venv\Scripts\python.exe'
& $python -m pip install -r backend/requirements.txt
CheckExit 'Python dependencies'
npm.cmd ci
CheckExit 'Frontend dependencies'
if ($ExistingDatabase) {
    & $python scripts/local_env.py --existing-database
} else {
    & $python scripts/local_env.py
}
CheckExit 'Local settings'
if (!$ExistingDatabase) {
    docker compose up -d --wait mysql
    CheckExit 'Local MySQL (start Docker Desktop with Linux containers and retry)'
}
& $python backend/myproject/manage.py init_campus
CheckExit 'Initialize campus tables'
& $python backend/myproject/manage.py migrate --noinput
CheckExit 'Migrations'
