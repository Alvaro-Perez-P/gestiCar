import Link from "next/link";
import { AppShell, PageHeader } from "../../components/app-shell";
import { MaintenanceForm } from "../../components/maintenance-form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewMaintenancePage() {
  const [user, vehicles] = await Promise.all([requireRole("ADMIN"), prisma.vehicle.findMany({ orderBy: { registration: "asc" } })]);
  return <AppShell user={user}><section className="page"><PageHeader title="New maintenance work order" description="Record preventive or corrective work without changing vehicle availability." action={<Link className="text-sm font-semibold text-teal-700" href="/maintenance">Back to maintenance</Link>} />{vehicles.length ? <MaintenanceForm vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, label: `${vehicle.make} ${vehicle.model} · ${vehicle.registration}` }))} /> : <p className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950">Create a vehicle before creating a maintenance work order.</p>}</section></AppShell>;
}
