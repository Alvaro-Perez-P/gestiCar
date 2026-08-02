import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";

const prisma = new PrismaClient();
const describeDatabase = process.env.DATABASE_URL ? describe : describe.skip;
const suffix = `integration-${Date.now()}`;

describeDatabase("PostgreSQL persistence invariants", () => {
  afterAll(async () => {
    await prisma.inspection.deleteMany({ where: { vehicle: { registration: { startsWith: suffix } } } });
    await prisma.maintenanceRecord.deleteMany({ where: { vehicle: { registration: { startsWith: suffix } } } });
    await prisma.reservation.deleteMany({ where: { reference: { startsWith: suffix } } });
    await prisma.customer.deleteMany({ where: { email: { startsWith: suffix } } });
    await prisma.vehicle.deleteMany({ where: { registration: { startsWith: suffix } } });
    await prisma.$disconnect();
  });

  it("rejects invalid intervals, numeric bounds, fuel ranges, and active overlaps", async () => {
    const vehicle = await prisma.vehicle.create({
      data: { registration: `${suffix}-vehicle`, make: "Test", model: "Vehicle", category: "Test", year: 2026 },
    });
    const customer = await prisma.customer.create({
      data: { firstName: "Test", lastName: "Customer", email: `${suffix}@example.test` },
    });
    const startsAt = new Date("2030-01-01T09:00:00.000Z");
    const endsAt = new Date("2030-01-03T09:00:00.000Z");

    await expect(prisma.vehicle.create({
      data: { registration: `${suffix}-negative`, make: "Test", model: "Vehicle", category: "Test", year: 2026, odometerKm: -1 },
    })).rejects.toThrow();
    await expect(prisma.inspection.create({
      data: { vehicleId: vehicle.id, type: "ROUTINE", odometerKm: 1, fuelLevelPct: 101 },
    })).rejects.toThrow();
    await expect(prisma.reservation.create({
      data: { reference: `${suffix}-invalid`, customerId: customer.id, vehicleId: vehicle.id, pickupAt: endsAt, returnAt: startsAt, pickupLocation: "A", returnLocation: "A" },
    })).rejects.toThrow();

    await prisma.reservation.create({
      data: { reference: `${suffix}-confirmed`, customerId: customer.id, vehicleId: vehicle.id, status: "CONFIRMED", pickupAt: startsAt, returnAt: endsAt, pickupLocation: "A", returnLocation: "A" },
    });
    await expect(prisma.reservation.create({
      data: { reference: `${suffix}-overlap`, customerId: customer.id, vehicleId: vehicle.id, status: "ACTIVE", pickupAt: new Date("2030-01-02T09:00:00.000Z"), returnAt: new Date("2030-01-04T09:00:00.000Z"), pickupLocation: "A", returnLocation: "A" },
    })).rejects.toThrow();
  });

  it("persists next service planning independently from work-order dates", async () => {
    const nextServiceAt = new Date("2030-06-01T09:00:00.000Z");
    const vehicle = await prisma.vehicle.create({
      data: { registration: `${suffix}-service`, make: "Test", model: "Service", category: "Test", year: 2026, nextServiceAt },
    });
    const record = await prisma.maintenanceRecord.create({
      data: { vehicleId: vehicle.id, type: "CORRECTIVE", title: "Brake repair", dueAt: new Date("2030-01-10T09:00:00.000Z"), completedAt: new Date("2030-01-11T09:00:00.000Z") },
    });
    const savedVehicle = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle.id } });
    const savedRecord = await prisma.maintenanceRecord.findUniqueOrThrow({ where: { id: record.id } });

    expect(savedVehicle.nextServiceAt).toEqual(nextServiceAt);
    expect(savedRecord.dueAt).toEqual(new Date("2030-01-10T09:00:00.000Z"));
    expect(savedRecord.completedAt).toEqual(new Date("2030-01-11T09:00:00.000Z"));
  });

  it("allows one inspection of each type per reservation", async () => {
    const vehicle = await prisma.vehicle.create({ data: { registration: `${suffix}-inspection`, make: "Test", model: "Inspection", category: "Test", year: 2026 } });
    const customer = await prisma.customer.create({ data: { firstName: "Inspection", lastName: "Customer", email: `${suffix}-inspection@example.test` } });
    const reservation = await prisma.reservation.create({ data: { reference: `${suffix}-inspection`, customerId: customer.id, vehicleId: vehicle.id, pickupAt: new Date("2030-02-01T09:00:00.000Z"), returnAt: new Date("2030-02-02T09:00:00.000Z"), pickupLocation: "A", returnLocation: "A" } });

    await prisma.inspection.create({ data: { vehicleId: vehicle.id, reservationId: reservation.id, type: "CHECK_OUT", odometerKm: 1 } });
    await prisma.inspection.create({ data: { vehicleId: vehicle.id, reservationId: reservation.id, type: "CHECK_IN", odometerKm: 2 } });
    await expect(prisma.inspection.create({ data: { vehicleId: vehicle.id, reservationId: reservation.id, type: "CHECK_OUT", odometerKm: 3 } })).rejects.toThrow();
  });

  it("rolls back an inspection lifecycle transition when inspection persistence fails", async () => {
    const vehicle = await prisma.vehicle.create({ data: { registration: `${suffix}-rollback`, make: "Test", model: "Rollback", category: "Test", year: 2026 } });
    const customer = await prisma.customer.create({ data: { firstName: "Rollback", lastName: "Customer", email: `${suffix}-rollback@example.test` } });
    const reservation = await prisma.reservation.create({ data: { reference: `${suffix}-rollback`, customerId: customer.id, vehicleId: vehicle.id, status: "CONFIRMED", pickupAt: new Date("2030-02-01T09:00:00.000Z"), returnAt: new Date("2030-02-02T09:00:00.000Z"), pickupLocation: "A", returnLocation: "A" } });
    await prisma.inspection.create({ data: { vehicleId: vehicle.id, reservationId: reservation.id, type: "CHECK_OUT", odometerKm: 1 } });

    await expect(prisma.$transaction(async (tx) => {
      await tx.reservation.update({ where: { id: reservation.id }, data: { status: "ACTIVE", pickupOdometerKm: 1250 } });
      await tx.inspection.create({ data: { vehicleId: vehicle.id, reservationId: reservation.id, type: "CHECK_OUT", odometerKm: 1250 } });
      await tx.vehicle.update({ where: { id: vehicle.id }, data: { status: "RENTED", odometerKm: 1250 } });
    })).rejects.toThrow();

    await expect(prisma.reservation.findUniqueOrThrow({ where: { id: reservation.id } })).resolves.toMatchObject({ status: "CONFIRMED", pickupOdometerKm: null });
    await expect(prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle.id } })).resolves.toMatchObject({ status: "AVAILABLE", odometerKm: 0 });
    await expect(prisma.inspection.count({ where: { reservationId: reservation.id, type: "CHECK_OUT" } })).resolves.toBe(1);
  });
});
