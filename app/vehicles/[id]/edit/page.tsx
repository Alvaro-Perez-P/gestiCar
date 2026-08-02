import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell, PageHeader } from "../../../components/app-shell";
import { VehicleForm } from "../../../components/vehicle-form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EditVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireRole("ADMIN"), params]); const vehicle = await prisma.vehicle.findUnique({ where: { id } }); if (!vehicle) notFound();
  return <AppShell user={user}><section className="page"><PageHeader title="Edit vehicle" description={`${vehicle.make} ${vehicle.model} · ${vehicle.registration}`} action={<Link className="text-sm font-semibold text-teal-700" href="/vehicles">Back to vehicles</Link>} /><VehicleForm vehicle={vehicle} /></section></AppShell>;
}
