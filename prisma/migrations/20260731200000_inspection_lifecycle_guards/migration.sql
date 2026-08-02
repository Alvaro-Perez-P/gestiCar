-- A reservation can have one handoff record for each inspection type.
CREATE UNIQUE INDEX "Inspection_reservationId_type_key" ON "Inspection"("reservationId", "type") WHERE "reservationId" IS NOT NULL;
