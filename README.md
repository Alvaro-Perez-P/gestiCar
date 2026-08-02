# gestiCar

Internal car-rental operations dashboard. PostgreSQL and Prisma provide server-only fleet, customer, and manual reservation workflows.

## Local setup

Prerequisites: Node.js 20+, Docker Desktop, and Docker Compose.

```bash
npm ci
Copy-Item .env.example .env
npm run db:up
npm run db:migrate
$env:NODE_ENV = "development"; $env:DEMO_SEED = "true"; npm run db:seed
$env:NODE_ENV = "development"; $env:DEV_AUTH_PROVISION = "true"; $env:DEV_AUTH_EMAIL = "admin@example.test"; $env:DEV_AUTH_PASSWORD = "choose-a-long-unique-local-password"; $env:DEV_AUTH_NAME = "Local Admin"; npm run auth:provision-dev
npm run dev
```

Open `http://localhost:3000`. The local database is exposed only to the host at `localhost:5433` with the development credentials in `.env.example`.

`npm run db:migrate` uses `prisma migrate deploy`: it applies only committed migrations and is the command for CI and production. `npm run db:migrate:dev -- --name <name>` is local schema-authoring only. Never use `migrate dev` or `db:reset` against production.

The demo seed is intentionally destructive, deterministic, and atomic. It runs only when both `NODE_ENV=development` and `DEMO_SEED=true` are explicitly set, and is never part of CI or production deployment. For a fresh local demo database, run `npm run db:reset` with those two variables set; remove the Docker volume with `docker compose down -v` only when all local data may be discarded.

## Authentication and authorization

Authentication uses Auth.js Credentials with bcrypt password hashes and JWT sessions. `AUTH_SECRET` is required in every environment; generate a unique local value with `npx auth secret` and use a deployment secret manager outside local development.

The application has no default or seeded password. Provision a local development account only after migrations and optional demo seed, using the explicit command shown above. It runs only when `NODE_ENV=development` and `DEV_AUTH_PROVISION=true`, requires all four `DEV_AUTH_*` values, and grants the supplied user the `ADMIN` role. It must not be used in CI or production.

Every active authenticated user may read the operational pages. `ADMIN` manages vehicles and creates or updates maintenance work orders; `ADMIN` and `RENTAL_AGENT` create customers and reservations. Page guards improve navigation and server actions independently enforce the same permissions. `VehicleAdminAssignment` is not an authorization source.

## Database

`prisma/schema.prisma` models users and roles, bcrypt password hashes, vehicles and administrator assignments, customers, reservations, immutable pricing snapshots, externally recorded payments, preventive/corrective maintenance work orders, inspections with photo metadata, and financial movements. Vehicles may store an independent `nextServiceAt` planning date; it does not derive from or alter maintenance work-order due/completed dates. It intentionally does not model database sessions, payment gateway calls, PAN/CVV data, or photo bytes.

The seed supplies coherent staff, fleet, customers, active and completed reservations, pricing, an external bank-transfer record, a maintenance item, an inspection, photo metadata, and financial movements. Seeded staff cannot sign in until explicitly provisioned in development.

`lib/prisma.ts` is a server-only singleton for Next.js. Keep all database reads and writes in server components, route handlers, server actions, or other server-only modules. `DATABASE_URL` must never be renamed with the `NEXT_PUBLIC_` prefix or imported by client components.

Before delivery, run:

```bash
npm run test
npm run lint
npm run build
```

GitHub Actions starts PostgreSQL, generates Prisma Client, applies `migrate deploy`, then runs the integration and UI tests, lint, and build.

## Backup, restore, and migration recovery

Local backup writes a PostgreSQL custom-format archive without exposing database credentials outside Compose:

```powershell
npm run db:backup -- -Path backups/gesticar-before-change.dump
```

Restore is destructive and requires an explicit acknowledgement. Restore only into the local Compose database, then verify it before use:

```powershell
$env:GESTICAR_RESTORE_CONFIRM = "RESTORE_GESTICAR_LOCAL"
npm run db:restore -- -Path backups/gesticar-before-change.dump
npm run db:restore-check
```

For production, take a provider-supported backup before `npm run db:migrate`, deploy additive migrations first, and validate application health after deployment. Prisma migrations are forward-only in this project: if a deployed migration is wrong, create and deploy a focused fix-forward migration. Restore the pre-deploy backup only when the application rollback also requires restoring data, because restoring data discards writes made after that backup.

## Current limits

Dashboard, vehicle, customer, reservation, and maintenance pages read Prisma on the server for each request. Manual reservations save an immutable pricing snapshot and reject unavailable vehicles and overlapping confirmed or active periods in both the server action and PostgreSQL exclusion constraint. Maintenance work orders do not trigger vehicle-status changes or alter reservation availability. Reservation inspections support a check-out/check-in lifecycle: check-out atomically creates a `CHECK_OUT` inspection, marks the reservation `ACTIVE`, and marks the vehicle `RENTED`; check-in atomically creates a `CHECK_IN` inspection, completes the reservation, and makes the vehicle `AVAILABLE`. There is no payment processing, card-data storage, photo handling, or finance workflow.

## Observability

`app/error.tsx` is the route error boundary. `app/observability.tsx` reports uncaught browser errors, unhandled rejections, and Web Vitals through `lib/observability.ts`.

By default, errors remain visible in the browser console and no telemetry leaves the browser. To forward the intentionally small, credential-free event payloads, set this public deployment variable:

```bash
NEXT_PUBLIC_OBSERVABILITY_ENDPOINT=https://telemetry.example.com/events
```

The endpoint must accept anonymous JSON `POST` requests. Do not put API keys, tokens, customer data, or payment data in this variable or in emitted events. Future production integration should use a server-side telemetry proxy if authentication or enrichment is required.

Unhandled server request failures are separately recorded by Next.js `instrumentation.ts`. The server log record contains only `category`, `source`, `method`, and route-template `pathClass`; it never includes the error, stack, request query/body, credentials, customer data, or database details. Caught server-action validation and conflict outcomes are not unhandled failures and are not logged by this boundary. No server telemetry is sent to a vendor and no ingestion credential is exposed to the browser.

### Health and alerting

`GET /api/health` is an unauthenticated monitoring endpoint. It performs one `SELECT 1` Prisma connectivity check with a one-second bound and returns only `{ "status": "ok" }` with HTTP 200 or `{ "status": "unavailable" }` with HTTP 503. Configure the platform health check to call this endpoint every 30 seconds with a five-second client timeout. It is intentionally public and must not be used as a readiness signal for any customer or operational data.

The operations owner is the on-call application maintainer. Page the owner at severity SEV-2 after two consecutive 503 health checks or five unhandled-server-request records for the same `source` and `pathClass` in five minutes. Acknowledge within 15 minutes, first mitigate by checking deployment and database provider status, then roll back the application deployment if the failure began with that release. Database schema changes remain fix-forward; restore data only under the backup procedure. Resolve the alert only after two consecutive healthy checks and no repeated server-error record for 15 minutes.

The vendor-neutral monitoring contract is [`ops/health-monitor.yaml`](ops/health-monitor.yaml). Integrate it with any monitoring platform by configuring an HTTP `GET` check against the deployed `/api/health` URL, polling every 30 seconds with a five-second timeout, treating only HTTP 200 as healthy and HTTP 503 as failed, notifying the declared on-call owner after two consecutive failures, and resolving after two consecutive successful checks. Keep platform tokens, webhook URLs, and recipient contact details in that platform's secret store; do not add an SDK, dependency, or secret to this repository.

## Rollback and fix-forward

1. The authentication rollback boundary is `auth.ts`, `auth.config.ts`, `proxy.ts`, `app/api/auth/`, `app/login/`, `app/components/app-shell.tsx`, guarded pages, `lib/actions.ts`, `scripts/provision-dev-user.mjs`, and the password-hash migration. Removing it disables login and authorization; because migrations are forward-only, deploy a follow-up migration only after all password hashes are no longer needed.
2. Inspection handoff recovery is fix-forward only. A successful check-out atomically creates one `CHECK_OUT` inspection, marks its reservation `ACTIVE`, and marks the vehicle `RENTED`; a successful check-in atomically creates one `CHECK_IN` inspection, completes the reservation, and makes the vehicle `AVAILABLE`. If a request fails, retry only after reloading the reservation: the transaction leaves no partial inspection, reservation, or vehicle write. If production data is already inconsistent, stop further handoffs for that reservation, preserve the inspection records, identify the intended lifecycle state from the handoff evidence, and deploy a reviewed, one-off fix-forward transaction rather than editing records independently or deleting history.
3. The inspection rollback boundary is `lib/actions.ts`, `lib/inspection-payload.ts`, `app/components/inspection-form.tsx`, `app/reservations/[id]/inspection/`, reservation inspection controls, their tests, and the inspection lifecycle migration. The migration is additive and must remain applied; rollback application behavior only through a focused replacement workflow, because removing its uniqueness guard can reintroduce duplicate handoffs.
4. Keep the telemetry endpoint unset while recovering if it is implicated; the dashboard continues to run with console-only visibility.
5. The telemetry and health rollback boundary is `instrumentation.ts`, `lib/server-telemetry.ts`, `lib/health.ts`, `app/api/health/`, the `/api/health` proxy exclusion, their tests, and this operational documentation. Removing it also removes the public monitoring route and server-error classification, without affecting browser telemetry.
6. Create a focused fix-forward change, then run `npm run test`, `npm run lint`, and `npm run build` before redeploying.
7. Confirm the dashboard loads, the error boundary recovery action works, the configured endpoint receives only the documented event shape, and `/api/health` returns its documented generic status.
