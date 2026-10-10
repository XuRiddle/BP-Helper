 . "$PSScriptRoot\Tools.ps1"
$dockerExecutable = Resolve-BpTool docker
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    # Stops this compose project while preserving its database volume and local secrets.
    Invoke-BpTool $dockerExecutable @('compose', '--profile', 'backend', 'stop')
} finally { Pop-Location }
