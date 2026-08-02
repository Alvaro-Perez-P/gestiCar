"use server";

import { InspectionType, MaintenanceStatus, MaintenanceType, Prisma, ReservationStatus, VehicleStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calculateReservationPricing } from "./reservation-pricing";
import { prisma } from "./prisma";
import { requireRole } from "./auth";
import { parseServiceDateTime } from "./service-datetime";
import { parseInspectionForm } from "./inspection-payload";

export type FormState = { error?: string };

function requiredText(formData: FormData, field: string) {
  const value = formData.get(field)?.toString().trim();
  if (!value) throw new Error(`${field} is required.`);
  return value;
}

function optionalText(formData: FormData, field: string) {
  return formData.get(field)?.toString().trim() || null;
}

function numberValue(formData: FormData, field: string, { min = 0, optional = false } = {}) {
  const raw = formData.get(field)?.toString().trim();
  if (!raw && optional) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min) throw new Error(`${field} must be a number of at least ${min}.`);
  return value;
}

function dateValue(formData: FormData, field: string) {
  const value = new Date(requiredText(formData, field));
  if (Number.isNaN(value.getTime())) throw new Error(`${field} must be a valid date and time.`);
  return value;
}

function optionalDateValue(formData: FormData, field: string) {
  const raw = optionalText(formData, field);
  if (!raw) return null;
  return parseServiceDateTime(raw, field);
}

function formError(error: unknown): FormState {
  if (error instanceof Error) return { error: error.message };
  return { error: "Unable to save. Please try again." };
}

export async function saveVehicle(_: FormState, formData: FormData): Promise<FormState> {
  await requireRole("ADMIN");
  try {
    const id = optionalText(formData, "id");
    const data = {
      registration: requiredText(formData, "registration").toUpperCase(),
      make: requiredText(formData, "make"),
      model: requiredText(formData, "model"),
      category: requiredText(formData, "category"),
      year: numberValue(formData, "year", { min: 1900 }) as number,
      vin: optionalText(formData, "vin"),
      odometerKm: numberValue(formData, "odometerKm") as number,
      nextServiceAt: optionalDateValue(formData, "nextServiceAt"),
      status: requiredText(formData, "status") as VehicleStatus,
    };
    if (!Object.values(VehicleStatus).includes(data.status)) throw new Error("status is invalid.");
    if (id) await prisma.vehicle.update({ where: { id }, data });
    else await prisma.vehicle.create({ data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { error: "Registration or VIN already exists." };
    return formError(error);
  }
  revalidatePath("/");
  revalidatePath("/vehicles");
  redirect("/vehicles");
}

export async function saveMaintenanceRecord(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN");
  try {
    const id = optionalText(formData, "id");
    const vehicleId = requiredText(formData, "vehicleId");
    const status = requiredText(formData, "status") as MaintenanceStatus;
    const type = requiredText(formData, "type") as MaintenanceType;
    if (!Object.values(MaintenanceStatus).includes(status)) throw new Error("status is invalid.");
    if (!Object.values(MaintenanceType).includes(type)) throw new Error("type is invalid.");
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { id: true } });
    if (!vehicle) throw new Error("The selected vehicle no longer exists.");
    const data = {
      vehicleId,
      status,
      type,
      title: requiredText(formData, "title"),
      description: optionalText(formData, "description"),
      dueAt: optionalDateValue(formData, "dueAt"),
      completedAt: optionalDateValue(formData, "completedAt"),
      odometerKm: numberValue(formData, "odometerKm", { optional: true }),
      cost: numberValue(formData, "cost", { optional: true }),
      vendor: optionalText(formData, "vendor"),
    };
    if (id) await prisma.maintenanceRecord.update({ where: { id }, data });
    else await prisma.maintenanceRecord.create({ data: { ...data, createdById: user.id } });
  } catch (error) {
    return formError(error);
  }
  revalidatePath("/maintenance");
  revalidatePath("/vehicles");
  redirect("/maintenance");
}

export async function createCustomer(_: FormState, formData: FormData): Promise<FormState> {
  await requireRole("ADMIN", "RENTAL_AGENT");
  try {
    await prisma.customer.create({ data: {
      firstName: requiredText(formData, "firstName"), lastName: requiredText(formData, "lastName"),
      email: optionalText(formData, "email"), phone: optionalText(formData, "phone"),
      documentNumber: optionalText(formData, "documentNumber"), licenseNumber: optionalText(formData, "licenseNumber"),
    } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { error: "Email, document number, or licence number already exists." };
    return formError(error);
  }
  revalidatePath("/customers");
  revalidatePath("/reservations/new");
  redirect("/customers");
}

export async function createReservation(_: FormState, formData: FormData): Promise<FormState> {
  await requireRole("ADMIN", "RENTAL_AGENT");
  try {
    const vehicleId = requiredText(formData, "vehicleId");
    const customerId = requiredText(formData, "customerId");
    const pickupAt = dateValue(formData, "pickupAt");
    const returnAt = dateValue(formData, "returnAt");
    if (returnAt <= pickupAt) throw new Error("Return must be after pickup.");
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { status: true } });
    if (!vehicle) throw new Error("The selected vehicle no longer exists.");
    if (vehicle.status !== "AVAILABLE") throw new Error("The selected vehicle is not available for reservations.");
    const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } });
    if (!customer) throw new Error("The selected customer no longer exists.");
    const conflict = await prisma.reservation.findFirst({ where: {
      vehicleId, status: { in: [ReservationStatus.CONFIRMED, ReservationStatus.ACTIVE] },
      pickupAt: { lt: returnAt }, returnAt: { gt: pickupAt },
    } });
    if (conflict) throw new Error("This vehicle already has a confirmed reservation in the selected period.");

    const dailyPrice = numberValue(formData, "dailyPrice") as number;
    const durationDiscountPct = numberValue(formData, "durationDiscountPct", { min: 0 }) as number;
    if (durationDiscountPct > 100) throw new Error("Duration discount cannot exceed 100%.");
    const includedKm = numberValue(formData, "includedKm") as number;
    const extraKmBundleKm = numberValue(formData, "extraKmBundleKm", { optional: true });
    const extraKmBundlePrice = numberValue(formData, "extraKmBundlePrice", { optional: true });
    const depositAmount = numberValue(formData, "depositAmount", { optional: true });
    if ((extraKmBundleKm === null) !== (extraKmBundlePrice === null)) throw new Error("A km bundle needs both kilometres and price.");
    const pricing = calculateReservationPricing({ pickupAt, returnAt, dailyPrice, durationDiscountPct, includedKm, extraKmBundleKm: extraKmBundleKm ?? undefined, extraKmBundlePrice: extraKmBundlePrice ?? undefined, depositAmount: depositAmount ?? undefined });
    const reference = `GCR-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    await prisma.reservation.create({ data: {
      reference, customerId, vehicleId, status: "CONFIRMED", pickupAt, returnAt,
      pickupLocation: requiredText(formData, "pickupLocation"), returnLocation: requiredText(formData, "returnLocation"),
      pricingSnapshot: { create: { dailyPrice, rentalDays: pricing.rentalDays, durationDiscountPct, includedKm, extraKmBundleKm, extraKmBundlePrice, depositAmount, subtotal: pricing.subtotal, total: pricing.total } },
    } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2004") return { error: "This vehicle was just booked for the selected period. Choose another vehicle or dates." };
    return formError(error);
  }
  revalidatePath("/");
  revalidatePath("/reservations");
  redirect("/reservations");
}

export async function listReservationsForInspection(type: "CHECK_OUT" | "CHECK_IN") {
  await requireRole("ADMIN", "RENTAL_AGENT", "INSPECTOR");
  const status = type === "CHECK_OUT" ? ReservationStatus.CONFIRMED : ReservationStatus.ACTIVE;
  return prisma.reservation.findMany({ where: { status }, include: { customer: true, vehicle: true }, orderBy: { pickupAt: "asc" } });
}

export async function recordInspection(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("ADMIN", "RENTAL_AGENT", "INSPECTOR");
  try {
    const reservationId = requiredText(formData, "reservationId");
    const vehicleId = requiredText(formData, "vehicleId");
    const type = requiredText(formData, "type") as InspectionType;
    if (type !== InspectionType.CHECK_OUT && type !== InspectionType.CHECK_IN) throw new Error("type must be CHECK_OUT or CHECK_IN.");
    const odometerKm = numberValue(formData, "odometerKm") as number;
    if (!Number.isInteger(odometerKm)) throw new Error("odometerKm must be a whole number.");
    const fuelLevelPct = numberValue(formData, "fuelLevelPct") as number;
    if (!Number.isInteger(fuelLevelPct) || fuelLevelPct > 100) throw new Error("fuelLevelPct must be a whole number between 0 and 100.");
    const metadata = parseInspectionForm(formData);
    await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({ where: { id: reservationId }, include: { vehicle: { select: { odometerKm: true } } } });
      if (!reservation || reservation.vehicleId !== vehicleId) throw new Error("Reservation and vehicle do not match.");
      const expectedStatus = type === InspectionType.CHECK_OUT ? ReservationStatus.CONFIRMED : ReservationStatus.ACTIVE;
      if (odometerKm < reservation.vehicle.odometerKm) throw new Error("odometerKm cannot be lower than the vehicle odometer.");
      // The conditional update is the lifecycle compare-and-swap; a competing request rolls back.
      const transition = await tx.reservation.updateMany({ where: { id: reservationId, vehicleId, status: expectedStatus }, data: type === InspectionType.CHECK_OUT ? { status: ReservationStatus.ACTIVE, pickupOdometerKm: odometerKm } : { status: ReservationStatus.COMPLETED, returnOdometerKm: odometerKm } });
      if (transition.count !== 1) throw new Error(`This reservation cannot be recorded as ${type.toLowerCase()}.`);
      await tx.inspection.create({ data: { vehicleId, reservationId, inspectorId: user.id, type, odometerKm, fuelLevelPct, notes: optionalText(formData, "notes"), metadata } });
      await tx.vehicle.update({ where: { id: vehicleId }, data: { status: type === InspectionType.CHECK_OUT ? VehicleStatus.RENTED : VehicleStatus.AVAILABLE, odometerKm } });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { error: "An inspection of this type has already been recorded for this reservation." };
    return formError(error);
  }
  revalidatePath("/"); revalidatePath("/reservations"); revalidatePath("/vehicles"); redirect("/reservations");
}
