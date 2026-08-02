import { beforeEach, describe, expect, it, vi } from "vitest";

const requireRole = vi.hoisted(() => vi.fn());
const createVehicleMutation = vi.hoisted(() => vi.fn());
const updateVehicleMutation = vi.hoisted(() => vi.fn());
const createCustomerMutation = vi.hoisted(() => vi.fn());
const createReservationMutation = vi.hoisted(() => vi.fn());
const createMaintenanceMutation = vi.hoisted(() => vi.fn());
const updateMaintenanceMutation = vi.hoisted(() => vi.fn());
const findVehicle = vi.hoisted(() => vi.fn());
const inspectionCreate = vi.hoisted(() => vi.fn());
const reservationUpdateMany = vi.hoisted(() => vi.fn());
const transactionalReservationFind = vi.hoisted(() => vi.fn());
const transactionalVehicleUpdate = vi.hoisted(() => vi.fn());
const transaction = vi.hoisted(() => vi.fn());

vi.mock("./auth", () => ({ requireRole }));
vi.mock("./prisma", () => ({ prisma: {
  vehicle: { create: createVehicleMutation, update: updateVehicleMutation, findUnique: findVehicle },
  customer: { create: createCustomerMutation, findUnique: vi.fn() },
  reservation: { create: createReservationMutation, findFirst: vi.fn() },
  maintenanceRecord: { create: createMaintenanceMutation, update: updateMaintenanceMutation },
  inspection: { create: inspectionCreate }, $transaction: transaction,
} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { createCustomer, createReservation, recordInspection, saveMaintenanceRecord, saveVehicle } from "./actions";

const actions = [
  ["saveVehicle", saveVehicle, [createVehicleMutation, updateVehicleMutation]],
  ["createCustomer", createCustomer, [createCustomerMutation]],
  ["createReservation", createReservation, [createReservationMutation]],
  ["saveMaintenanceRecord", saveMaintenanceRecord, [createMaintenanceMutation, updateMaintenanceMutation]],
  ["recordInspection", recordInspection, [transaction]],
] as const;

describe("protected server actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(["unauthenticated", "unauthorized"])("rejects %s callers before every mutation", async (caller) => {
    const rejection = new Error(caller);
    requireRole.mockRejectedValue(rejection);

    for (const [, action, mutations] of actions) {
      await expect(action({}, new FormData())).rejects.toBe(rejection);
      for (const mutate of mutations) expect(mutate).not.toHaveBeenCalled();
    }
  });
});

describe("recordInspection", () => {
  function inspectionForm() { const formData = new FormData(); for (const [key, value] of Object.entries({ reservationId: "reservation-1", vehicleId: "vehicle-1", type: "CHECK_OUT", odometerKm: "1250", fuelLevelPct: "75", exterior: "on", interior: "on", tyres: "on", documents: "on", fuel: "on" })) formData.set(key, value); return formData; }
  beforeEach(() => { vi.clearAllMocks(); requireRole.mockResolvedValue({ id: "inspector-1" }); transaction.mockImplementation((callback) => callback({ reservation: { findUnique: transactionalReservationFind, updateMany: reservationUpdateMany }, vehicle: { update: transactionalVehicleUpdate }, inspection: { create: inspectionCreate } })); transactionalReservationFind.mockResolvedValue({ id: "reservation-1", vehicleId: "vehicle-1", status: "CONFIRMED", vehicle: { odometerKm: 1200 } }); reservationUpdateMany.mockResolvedValue({ count: 1 }); });
  it("records a checkout and advances reservation and vehicle together", async () => { await recordInspection({}, inspectionForm()); expect(requireRole).toHaveBeenCalledWith("ADMIN", "RENTAL_AGENT", "INSPECTOR"); expect(inspectionCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ reservationId: "reservation-1", vehicleId: "vehicle-1", inspectorId: "inspector-1", type: "CHECK_OUT", odometerKm: 1250, fuelLevelPct: 75, metadata: { version: 1, checklist: { exterior: true, interior: true, tyres: true, documents: true, fuel: true }, damages: [] } }) }); expect(reservationUpdateMany).toHaveBeenCalledWith({ where: { id: "reservation-1", vehicleId: "vehicle-1", status: "CONFIRMED" }, data: { status: "ACTIVE", pickupOdometerKm: 1250 } }); expect(transactionalVehicleUpdate).toHaveBeenCalledWith({ where: { id: "vehicle-1" }, data: { status: "RENTED", odometerKm: 1250 } }); });
  it("records a checkin and completes the reservation", async () => { const formData = inspectionForm(); formData.set("type", "CHECK_IN"); transactionalReservationFind.mockResolvedValue({ id: "reservation-1", vehicleId: "vehicle-1", status: "ACTIVE", vehicle: { odometerKm: 1200 } }); await recordInspection({}, formData); expect(reservationUpdateMany).toHaveBeenCalledWith({ where: { id: "reservation-1", vehicleId: "vehicle-1", status: "ACTIVE" }, data: { status: "COMPLETED", returnOdometerKm: 1250 } }); expect(transactionalVehicleUpdate).toHaveBeenCalledWith({ where: { id: "vehicle-1" }, data: { status: "AVAILABLE", odometerKm: 1250 } }); });
  it("rejects mismatches, invalid lifecycle, odometer, fuel, and payload before writing", async () => { transactionalReservationFind.mockResolvedValue({ id: "reservation-1", vehicleId: "other-vehicle", status: "CONFIRMED", vehicle: { odometerKm: 1200 } }); await expect(recordInspection({}, inspectionForm())).resolves.toEqual({ error: "Reservation and vehicle do not match." }); transactionalReservationFind.mockResolvedValue({ id: "reservation-1", vehicleId: "vehicle-1", status: "ACTIVE", vehicle: { odometerKm: 1200 } }); reservationUpdateMany.mockResolvedValue({ count: 0 }); await expect(recordInspection({}, inspectionForm())).resolves.toEqual({ error: "This reservation cannot be recorded as check_out." }); const lowOdometer = inspectionForm(); lowOdometer.set("odometerKm", "1199"); transactionalReservationFind.mockResolvedValue({ id: "reservation-1", vehicleId: "vehicle-1", status: "CONFIRMED", vehicle: { odometerKm: 1200 } }); reservationUpdateMany.mockResolvedValue({ count: 1 }); await expect(recordInspection({}, lowOdometer)).resolves.toEqual({ error: "odometerKm cannot be lower than the vehicle odometer." }); const invalidFuel = inspectionForm(); invalidFuel.set("fuelLevelPct", "101"); await expect(recordInspection({}, invalidFuel)).resolves.toEqual({ error: "fuelLevelPct must be a whole number between 0 and 100." }); const incompleteDamage = inspectionForm(); incompleteDamage.set("damageArea", "Door"); await expect(recordInspection({}, incompleteDamage)).resolves.toEqual({ error: "All damage fields are required when recording damage." }); expect(inspectionCreate).not.toHaveBeenCalled(); });
  it("does not update the vehicle when inspection creation fails", async () => { inspectionCreate.mockRejectedValue(new Error("storage failure")); await expect(recordInspection({}, inspectionForm())).resolves.toEqual({ error: "storage failure" }); expect(transaction).toHaveBeenCalledTimes(1); expect(transactionalVehicleUpdate).not.toHaveBeenCalled(); });
  it("rejects a lifecycle race without creating an inspection", async () => { reservationUpdateMany.mockResolvedValue({ count: 0 }); await expect(recordInspection({}, inspectionForm())).resolves.toEqual({ error: "This reservation cannot be recorded as check_out." }); expect(inspectionCreate).not.toHaveBeenCalled(); expect(transactionalVehicleUpdate).not.toHaveBeenCalled(); });
});

describe("saveMaintenanceRecord", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireRole.mockResolvedValue({ id: "admin-1" });
    findVehicle.mockResolvedValue({ id: "vehicle-1" });
  });

  it("assigns the authenticated admin as creator and preserves independent dates", async () => {
    const formData = new FormData();
    formData.set("vehicleId", "vehicle-1");
    formData.set("type", "PREVENTIVE");
    formData.set("status", "SCHEDULED");
    formData.set("title", "Scheduled service");
    formData.set("dueAt", "2030-01-10T09:00");
    formData.set("completedAt", "2030-01-09T09:00");
    formData.set("odometerKm", "1000");
    formData.set("cost", "99.95");

    await saveMaintenanceRecord({}, formData);

    expect(createMaintenanceMutation).toHaveBeenCalledWith({ data: expect.objectContaining({ vehicleId: "vehicle-1", createdById: "admin-1", type: "PREVENTIVE", status: "SCHEDULED", odometerKm: 1000, cost: 99.95 }) });
    expect(createMaintenanceMutation.mock.calls[0][0].data.dueAt).toEqual(new Date("2030-01-10T09:00:00.000Z"));
    expect(createMaintenanceMutation.mock.calls[0][0].data.completedAt).toEqual(new Date("2030-01-09T09:00:00.000Z"));
  });

  it("rejects unknown vehicles, enums, invalid dates, and negative optional values", async () => {
    const createForm = () => {
      const formData = new FormData();
      formData.set("vehicleId", "vehicle-1");
      formData.set("type", "PREVENTIVE");
      formData.set("status", "SCHEDULED");
      formData.set("title", "Service");
      return formData;
    };
    findVehicle.mockResolvedValue(null);
    await expect(saveMaintenanceRecord({}, createForm())).resolves.toEqual({ error: "The selected vehicle no longer exists." });
    findVehicle.mockResolvedValue({ id: "vehicle-1" });

    const invalidType = createForm(); invalidType.set("type", "OTHER");
    await expect(saveMaintenanceRecord({}, invalidType)).resolves.toEqual({ error: "type is invalid." });
    const invalidDate = createForm(); invalidDate.set("dueAt", "not-a-date");
    await expect(saveMaintenanceRecord({}, invalidDate)).resolves.toEqual({ error: "dueAt must be a valid date and time." });
    const negativeCost = createForm(); negativeCost.set("cost", "-1");
    await expect(saveMaintenanceRecord({}, negativeCost)).resolves.toEqual({ error: "cost must be a number of at least 0." });
    expect(createMaintenanceMutation).not.toHaveBeenCalled();
  });
});

describe("saveVehicle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireRole.mockResolvedValue({ id: "admin-1" });
  });

  it("persists the next-service form value as a UTC timestamp", async () => {
    const formData = new FormData();
    formData.set("registration", "ABC123");
    formData.set("make", "Ford");
    formData.set("model", "Focus");
    formData.set("category", "Compact");
    formData.set("year", "2030");
    formData.set("odometerKm", "1000");
    formData.set("nextServiceAt", "2030-01-10T09:00");
    formData.set("status", "AVAILABLE");

    await saveVehicle({}, formData);

    expect(createVehicleMutation.mock.calls[0][0].data.nextServiceAt).toEqual(new Date("2030-01-10T09:00:00.000Z"));
  });
});
