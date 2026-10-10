param([switch]$Backend)
. "$PSScriptRoot\Tools.ps1"
$projectRoot = Split-Path -Parent $PSScriptRoot
$nodeExecutable = Resolve-BpTool node
$dockerExecutable = Resolve-BpTool docker
Push-Location $projectRoot
try {
    Invoke-BpTool $nodeExecutable @('scripts/setup.mjs')
    $composeArguments = @('compose')
    if ($Backend) { $composeArguments += @('--profile', 'backend') }
    $composeArguments += @('up', '-d', '--build', '--wait', '--wait-timeout', '180')
    Invoke-BpTool $dockerExecutable $composeArguments
    Write-Host 'Frontend ready. Default address: http://localhost:5180'
} finally { Pop-Location }
