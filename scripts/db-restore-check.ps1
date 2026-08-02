$pending = docker compose exec -T db psql -U gesticar -d gesticar -tAc 'SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NULL;'
if ($LASTEXITCODE -ne 0 -or [int]$pending -ne 0) { throw "Migration status check failed." }

$constraint = docker compose exec -T db psql -U gesticar -d gesticar -tAc "SELECT count(*) FROM pg_constraint WHERE conname = 'Reservation_no_active_overlap';"
if ($LASTEXITCODE -ne 0 -or [int]$constraint -ne 1) { throw "Operational constraint check failed." }

Write-Host "Restore check passed: PostgreSQL is reachable and operational migrations are recorded."
