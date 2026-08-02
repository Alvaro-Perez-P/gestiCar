import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell, PageHeader } from "../../../components/app-shell";
import { InspectionForm } from "../../../components/inspection-form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ReservationInspectionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const [{ id }, { type }, user] = await Promise.all([params, searchParams, requireRole("ADMIN", "RENTAL_AGENT", "INSPECTOR")]);
  const inspectionType = type === "CHECK_OUT" || type === "CHECK_IN" ? type : null;
  if (!inspectionType) notFound();
  const reservation = await prisma.reservation.findUnique({ where: { id }, include: { vehicle: { select: { odometerKm: true, make: true, model: true, registration: true } } } });
  if (!reservation || (inspectionType === "CHECK_OUT" && reservation.status !== "CONFIRMED") || (inspectionType === "CHECK_IN" && reservation.status !== "ACTIVE")) notFound();
  const title = inspectionType === "CHECK_OUT" ? "Vehicle check-out" : "Vehicle check-in";
  return <AppShell user={user}><section className="page"><PageHeader title={title} description={`${reservation.reference} · ${reservation.vehicle.make} ${reservation.vehicle.model} · ${reservation.vehicle.registration}`} action={<Link className="text-sm font-semibold text-teal-700" href="/reservations">Back to reservations</Link>} /><InspectionForm reservation={reservation} type={inspectionType} /></section></AppShell>;
}
