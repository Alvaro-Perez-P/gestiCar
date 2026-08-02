CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVE', 'CORRECTIVE');

ALTER TABLE "Vehicle" ADD COLUMN "nextServiceAt" TIMESTAMP(3);
CREATE INDEX "Vehicle_nextServiceAt_idx" ON "Vehicle"("nextServiceAt");

ALTER TABLE "MaintenanceRecord"
  ADD COLUMN "type" "MaintenanceType" NOT NULL DEFAULT 'PREVENTIVE';
