param(
  [Parameter(Mandatory = $true)][string]$Path
)

if ($env:GESTICAR_RESTORE_CONFIRM -ne "RESTORE_GESTICAR_LOCAL") {
  throw "Refusing restore. Set GESTICAR_RESTORE_CONFIRM=RESTORE_GESTICAR_LOCAL explicitly."
}

$source = [System.IO.Path]::GetFullPath($Path)
if (-not (Test-Path -LiteralPath $source)) { throw "Backup file not found: $source" }

docker compose cp $source "db:/tmp/gesticar.restore.dump"
if ($LASTEXITCODE -ne 0) { throw "Could not copy the backup into PostgreSQL." }

docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner /tmp/gesticar.restore.dump'
if ($LASTEXITCODE -ne 0) { throw "PostgreSQL restore failed; do not use this database until restore-check passes." }

docker compose exec -T db rm -f /tmp/gesticar.restore.dump
Write-Host "Restore completed. Run npm run db:restore-check before using the database."
