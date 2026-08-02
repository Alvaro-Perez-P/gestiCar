CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Vehicle"
  ADD CONSTRAINT "Vehicle_odometerKm_nonnegative" CHECK ("odometerKm" >= 0);

ALTER TABLE "Reservation"
  ADD CONSTRAINT "Reservation_valid_interval" CHECK ("returnAt" > "pickupAt"),
  ADD CONSTRAINT "Reservation_odometer_nonnegative" CHECK (
    ("pickupOdometerKm" IS NULL OR "pickupOdometerKm" >= 0)
    AND ("returnOdometerKm" IS NULL OR "returnOdometerKm" >= 0)
    AND ("pickupOdometerKm" IS NULL OR "returnOdometerKm" IS NULL OR "returnOdometerKm" >= "pickupOdometerKm")
  );

ALTER TABLE "Reservation"
  ADD CONSTRAINT "Reservation_no_active_overlap"
  EXCLUDE USING gist (
    "vehicleId" WITH =,
    tsrange("pickupAt", "returnAt", '[)') WITH &&
  ) WHERE ("status" IN ('CONFIRMED', 'ACTIVE'));

ALTER TABLE "PricingSnapshot"
  ADD CONSTRAINT "PricingSnapshot_values_valid" CHECK (
    "dailyPrice" >= 0 AND "rentalDays" > 0 AND "durationDiscountPct" BETWEEN 0 AND 100
    AND "includedKm" >= 0 AND ("extraKmBundleKm" IS NULL OR "extraKmBundleKm" >= 0)
    AND ("extraKmBundlePrice" IS NULL OR "extraKmBundlePrice" >= 0)
    AND ("depositAmount" IS NULL OR "depositAmount" >= 0)
    AND "subtotal" >= 0 AND "total" >= 0
  );

ALTER TABLE "ExternalPayment"
  ADD CONSTRAINT "ExternalPayment_amount_nonnegative" CHECK ("amount" >= 0);

ALTER TABLE "MaintenanceRecord"
  ADD CONSTRAINT "MaintenanceRecord_values_nonnegative" CHECK (
    ("odometerKm" IS NULL OR "odometerKm" >= 0)
    AND ("cost" IS NULL OR "cost" >= 0)
  );

ALTER TABLE "Inspection"
  ADD CONSTRAINT "Inspection_values_valid" CHECK (
    "odometerKm" >= 0
    AND ("fuelLevelPct" IS NULL OR "fuelLevelPct" BETWEEN 0 AND 100)
  );

ALTER TABLE "InspectionPhoto"
  ADD CONSTRAINT "InspectionPhoto_sizeBytes_nonnegative" CHECK ("sizeBytes" >= 0);

ALTER TABLE "FinancialMovement"
  ADD CONSTRAINT "FinancialMovement_amount_nonnegative" CHECK ("amount" >= 0);
