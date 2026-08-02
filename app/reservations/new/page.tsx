import Link from "next/link";
import { AppShell, PageHeader } from "../../components/app-shell";
import { ReservationForm } from "../../components/reservation-form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewReservationPage() {
  const user = await requireRole("ADMIN", "RENTAL_AGENT");
  const [vehicles, customers] = await Promise.all([prisma.vehicle.findMany({ where: { status: "AVAILABLE" }, orderBy: { registration: "asc" } }), prisma.customer.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] })]);
  return <AppShell user={user}><section className="page"><PageHeader title="New reservation" description="Create a manual confirmed reservation. Server validation prevents conflicting periods." action={<Link className="text-sm font-semibold text-teal-700" href="/reservations">Back to reservations</Link>} />{vehicles.length && customers.length ? <ReservationForm vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, label: `${vehicle.make} ${vehicle.model} · ${vehicle.registration}` }))} customers={customers.map((customer) => ({ id: customer.id, label: `${customer.firstName} ${customer.lastName}` }))} /> : <p className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950">Create at least one available vehicle and one customer before creating a reservation.</p>}</section></AppShell>;
}
