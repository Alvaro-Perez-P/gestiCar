import { beforeEach, describe, expect, it, vi } from "vitest";

const requireRole = vi.hoisted(() => vi.fn());
const createVehicleMutation = vi.hoisted(() => vi.fn());
const updateVehicleMutation = vi.hoisted(() => vi.fn());
const createCustomerMutation = vi.hoisted(() => vi.fn());
const createReservationMutation = vi.hoisted(() => vi.fn());
const createMaintenanceMutation = vi.hoisted(() => vi.fn());
const updateMaintenanceMutation = vi.hoisted(() => vi.fn());
const findVehicle = vi.hoisted(() => vi.fn());

vi.mock("./auth", () => ({ requireRole }));
vi.mock("./prisma", () => ({ prisma: {
  vehicle: { create: createVehicleMutation, update: updateVehicleMutation, findUnique: findVehicle },
  customer: { create: createCustomerMutation, findUnique: vi.fn() },
  reservation: { create: createReservationMutation, findFirst: vi.fn() },
  maintenanceRecord: { create: createMaintenanceMutation, update: updateMaintenanceMutation },
} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { createCustomer, createReservation, saveMaintenanceRecord, saveVehicle } from "./actions";

const actions = [
  ["saveVehicle", saveVehicle, [createVehicleMutation, updateVehicleMutation]],
  ["createCustomer", createCustomer, [createCustomerMutation]],
  ["createReservation", createReservation, [createReservationMutation]],
  ["saveMaintenanceRecord", saveMaintenanceRecord, [createMaintenanceMutation, updateMaintenanceMutation]],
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
