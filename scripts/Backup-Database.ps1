 . "$PSScriptRoot\Tools.ps1"
$projectRoot = Split-Path -Parent $PSScriptRoot
$dockerExecutable = Resolve-BpTool docker
$backupDirectory = Join-Path $projectRoot '.local\backups'
New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
$backupName = 'bp-helper-' + [DateTimeOffset]::UtcNow.ToString('yyyyMMddTHHmmssfffZ') + '.dump'
$containerFile = '/tmp/' + $backupName
$localFile = Join-Path $backupDirectory $backupName
Push-Location $projectRoot
try {
    Invoke-BpTool $dockerExecutable @('compose', '--profile', 'backend', 'exec', '-T', 'db', 'pg_dump', '-U', 'bph_admin', '-d', 'bp_helper', '-Fc', '-f', $containerFile)
    Invoke-BpTool $dockerExecutable @('compose', '--profile', 'backend', 'cp', "db:$containerFile", $localFile)
    $archiveCatalog = Invoke-BpTool $dockerExecutable @('compose', '--profile', 'backend', 'exec', '-T', 'db', 'pg_restore', '--list', $containerFile)
    Write-Host ('Verified archive catalog: ' + $archiveCatalog.Count + ' lines')
    # This file was just created by this script; only that container temp file is removed.
    Invoke-BpTool $dockerExecutable @('compose', '--profile', 'backend', 'exec', '-T', 'db', 'rm', '--', $containerFile)
    Get-FileHash -LiteralPath $localFile -Algorithm SHA256 | Select-Object Path, Hash | ConvertTo-Json -Compress
} finally { Pop-Location }
