param(
  [string]$Path = "backups/gesticar-$(Get-Date -Format 'yyyyMMdd-HHmmss').dump"
)

$target = [System.IO.Path]::GetFullPath($Path)
$directory = Split-Path -Parent $target
New-Item -ItemType Directory -Force -Path $directory | Out-Null

docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB" > /tmp/gesticar.dump'
if ($LASTEXITCODE -ne 0) { throw "PostgreSQL backup failed." }

docker compose cp "db:/tmp/gesticar.dump" $target
if ($LASTEXITCODE -ne 0) { throw "Could not copy the backup to the host." }

docker compose exec -T db rm -f /tmp/gesticar.dump
Write-Host "Backup written to $target"
