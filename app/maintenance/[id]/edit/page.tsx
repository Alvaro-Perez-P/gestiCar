import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell, PageHeader } from "../../../components/app-shell";
import { MaintenanceForm } from "../../../components/maintenance-form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EditMaintenancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, record, vehicles] = await Promise.all([requireRole("ADMIN"), prisma.maintenanceRecord.findUnique({ where: { id } }), prisma.vehicle.findMany({ orderBy: { registration: "asc" } })]);
  if (!record) notFound();
  return <AppShell user={user}><section className="page"><PageHeader title="Edit maintenance work order" description={record.title} action={<Link className="text-sm font-semibold text-teal-700" href="/maintenance">Back to maintenance</Link>} /><MaintenanceForm record={record} vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, label: `${vehicle.make} ${vehicle.model} · ${vehicle.registration}` }))} /></section></AppShell>;
}
