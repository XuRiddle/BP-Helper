Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Resolve-BpTool {
    param([Parameter(Mandatory)][ValidateSet('node', 'pnpm', 'docker')][string]$Name)
    $command = Get-Command $Name -ErrorAction SilentlyContinue
    if ($command -and $Name -ne 'node') { return $command.Source }
    $candidates = switch ($Name) {
        'node' { @("$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe", "$env:ProgramFiles\nodejs\node.exe") }
        'pnpm' { @("$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\bin\fallback\pnpm.cmd") }
        'docker' { @("$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin\docker.exe", "$env:ProgramFiles\Docker\Docker\resources\bin\docker.exe") }
    }
    if ($Name -eq 'node' -and $command) { $candidates = @($command.Source) + $candidates }
    foreach ($candidate in $candidates) {
        if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
        if ($Name -eq 'node') {
            $reportedVersion = & $candidate --version
            if ($LASTEXITCODE -ne 0 -or $reportedVersion -notmatch '^v(\d+\.\d+\.\d+)$') { continue }
            $nodeVersion = [version]$Matches[1]
            if ($nodeVersion.Major -ne 24 -or $nodeVersion -lt [version]'24.19.0') { continue }
        }
        return $candidate
    }
    throw "$Name was not found. See README.md for prerequisites."
}

function Invoke-BpTool {
    param([Parameter(Mandatory)][string]$Tool, [Parameter(Mandatory)][string[]]$Arguments)
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Tool failed with exit code $LASTEXITCODE" }
}
