# Backup PostgreSQL database and uploads
param(
  [string]$DbUrl = $env:DATABASE_URL,
  [string]$OutDir = ".\backups"
)
if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
$out = Join-Path $OutDir "backup_$ts.sql"
pg_dump $DbUrl -f $out
Write-Host "Backup saved to $out"
# Backup uploads
if (Test-Path ".\public\uploads") {
  Compress-Archive -Path ".\public\uploads\*" -DestinationPath (Join-Path $OutDir "uploads_$ts.zip") -Force
  Write-Host "Uploads archived"
}
