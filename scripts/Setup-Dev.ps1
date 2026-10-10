 . "$PSScriptRoot\Tools.ps1"
$projectRoot = Split-Path -Parent $PSScriptRoot
$nodeExecutable = Resolve-BpTool node
$pnpmExecutable = Resolve-BpTool pnpm
$dockerExecutable = Resolve-BpTool docker
# Some local pnpm wrappers rely on Node being discoverable.
$toolDirectories = @((Split-Path -Parent $nodeExecutable), (Split-Path -Parent $pnpmExecutable), (Split-Path -Parent $dockerExecutable))
$env:PATH = ($toolDirectories -join ';') + ';' + $env:PATH
Push-Location $projectRoot
try {
    Invoke-BpTool $nodeExecutable @('--version')
    Invoke-BpTool $pnpmExecutable @('--version')
    Invoke-BpTool $dockerExecutable @('version', '--format', '{{.Server.Version}}')
    Invoke-BpTool $dockerExecutable @('compose', 'version')
    Invoke-BpTool $nodeExecutable @('scripts/setup.mjs')
    Invoke-BpTool $pnpmExecutable @('install', '--frozen-lockfile')
    Write-Host 'Development environment prepared.'
} finally { Pop-Location }
