import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const today = new Date("2026-01-15T12:00:00.000Z");
const day = 24 * 60 * 60 * 1000;

async function main() {
  if (process.env.NODE_ENV !== "development" || process.env.DEMO_SEED !== "true") {
    throw new Error("Demo seed is destructive and only runs with NODE_ENV=development and DEMO_SEED=true.");
  }

  await prisma.$transaction(async (tx) => {
  await tx.inspectionPhoto.deleteMany();
  await tx.inspection.deleteMany();
  await tx.financialMovement.deleteMany();
  await tx.externalPayment.deleteMany();
  await tx.pricingSnapshot.deleteMany();
  await tx.maintenanceRecord.deleteMany();
  await tx.reservation.deleteMany();
  await tx.vehicleAdminAssignment.deleteMany();
  await tx.userRole.deleteMany();
  await tx.customer.deleteMany();
  await tx.vehicle.deleteMany();
  await tx.user.deleteMany();
  await tx.role.deleteMany();

  const [adminRole, agentRole, inspectorRole] = await Promise.all(
    ["ADMIN", "RENTAL_AGENT", "INSPECTOR"].map((name) =>
      tx.role.create({ data: { name } }),
    ),
  );

  const alex = await tx.user.create({
    data: {
      email: "alex@gesticar.demo",
      displayName: "Alex Romero",
      roles: { create: [{ roleId: adminRole.id }, { roleId: agentRole.id }] },
    },
  });
  const lucia = await tx.user.create({
    data: {
      email: "lucia@gesticar.demo",
      displayName: "Lucia Vega",
      roles: { create: [{ roleId: inspectorRole.id }] },
    },
  });

  const [peugeot, cupra, transit] = await Promise.all([
    tx.vehicle.create({
      data: { registration: "4821 LMR", make: "Peugeot", model: "208", category: "Compact", year: 2024, vin: "VF3UPHNPXM1234567", odometerKm: 18240, nextServiceAt: new Date(today.getTime() + 90 * day) },
    }),
    tx.vehicle.create({
      data: { registration: "9354 MZT", make: "Cupra", model: "Formentor", category: "SUV", year: 2023, vin: "VSSZZZKMZPR123456", odometerKm: 26110, status: "RENTED" },
    }),
    tx.vehicle.create({
      data: { registration: "2178 NKS", make: "Renault", model: "Trafic", category: "Van", year: 2022, vin: "VF1FL000X12345678", odometerKm: 48700, nextServiceAt: new Date(today.getTime() + 180 * day), status: "MAINTENANCE" },
    }),
  ]);

  await tx.vehicleAdminAssignment.createMany({
    data: [
      { vehicleId: peugeot.id, userId: alex.id },
      { vehicleId: cupra.id, userId: alex.id },
      { vehicleId: transit.id, userId: lucia.id },
    ],
  });

  const [marta, daniel] = await Promise.all([
    tx.customer.create({ data: { firstName: "Marta", lastName: "Ruiz", email: "marta.ruiz@example.test", phone: "+34600111222", documentNumber: "12345678A", licenseNumber: "MR-ES-44120" } }),
    tx.customer.create({ data: { firstName: "Daniel", lastName: "Ortega", email: "daniel.ortega@example.test", phone: "+34600333444", documentNumber: "87654321B", licenseNumber: "DO-ES-88831" } }),
  ]);

  const activeReservation = await tx.reservation.create({
    data: {
      reference: "GCR-2026-0001",
      customerId: marta.id,
      vehicleId: cupra.id,
      status: "ACTIVE",
      pickupAt: new Date(today.getTime() - day),
      returnAt: new Date(today.getTime() + 2 * day),
      pickupLocation: "Madrid city office",
      returnLocation: "Madrid city office",
      pickupOdometerKm: 26110,
    },
  });
  const completedReservation = await tx.reservation.create({
    data: {
      reference: "GCR-2026-0002",
      customerId: daniel.id,
      vehicleId: peugeot.id,
      status: "COMPLETED",
      pickupAt: new Date(today.getTime() - 8 * day),
      returnAt: new Date(today.getTime() - 5 * day),
      pickupLocation: "Madrid city office",
      returnLocation: "Madrid city office",
      pickupOdometerKm: 17920,
      returnOdometerKm: 18240,
    },
  });

  await tx.pricingSnapshot.createMany({
    data: [
      { reservationId: activeReservation.id, dailyPrice: "82.00", rentalDays: 3, durationDiscountPct: "5.00", includedKm: 600, extraKmBundleKm: 200, extraKmBundlePrice: "35.00", depositAmount: "300.00", subtotal: "246.00", total: "233.70" },
      { reservationId: completedReservation.id, dailyPrice: "48.00", rentalDays: 3, durationDiscountPct: "0.00", includedKm: 450, depositAmount: "200.00", subtotal: "144.00", total: "144.00" },
    ],
  });

  const payment = await tx.externalPayment.create({
    data: {
      reservationId: completedReservation.id,
      provider: "bank-transfer",
      externalReference: "DEMO-TRANSFER-0002",
      status: "SUCCEEDED",
      amount: "144.00",
      paidAt: new Date(today.getTime() - 8 * day),
      metadata: { recordedBy: "Alex Romero", channel: "manual" },
    },
  });

  await tx.financialMovement.createMany({
    data: [
      { reservationId: completedReservation.id, externalPaymentId: payment.id, type: "INCOME", amount: "144.00", description: "Rental income for GCR-2026-0002", occurredAt: payment.paidAt },
      { reservationId: activeReservation.id, type: "DEPOSIT_HOLD", amount: "300.00", description: "External deposit hold recorded for GCR-2026-0001" },
      { type: "EXPENSE", amount: "185.00", description: "Scheduled service for Renault Trafic", occurredAt: new Date(today.getTime() + 3 * day) },
    ],
  });

  await tx.maintenanceRecord.create({
    data: {
      vehicleId: transit.id,
      createdById: lucia.id,
      status: "SCHEDULED",
      type: "PREVENTIVE",
      title: "Service inspection",
      description: "Annual service and tyre pressure check.",
      dueAt: new Date(today.getTime() + 3 * day),
      odometerKm: 48700,
      cost: "185.00",
      vendor: "Madrid Fleet Service",
    },
  });

  const inspection = await tx.inspection.create({
    data: {
      vehicleId: peugeot.id,
      reservationId: completedReservation.id,
      inspectorId: lucia.id,
      type: "CHECK_IN",
      inspectedAt: new Date(today.getTime() - 5 * day),
      odometerKm: 18240,
      fuelLevelPct: 75,
      notes: "Returned clean. No new damage reported.",
      metadata: { checklistVersion: "v1", damageFound: false },
    },
  });
  await tx.inspectionPhoto.create({
    data: {
      inspectionId: inspection.id,
      storageKey: "demo/inspections/GCR-2026-0002/check-in-front.jpg",
      fileName: "check-in-front.jpg",
      contentType: "image/jpeg",
      sizeBytes: 248000,
      caption: "Front exterior at return",
      metadata: { source: "demo-only", width: 1600, height: 1200 },
    },
  });
  });

  console.log("Seeded gestiCar demo data.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
