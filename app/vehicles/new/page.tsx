import Link from "next/link";
import { AppShell, PageHeader } from "../../components/app-shell";
import { VehicleForm } from "../../components/vehicle-form";
import { requireRole } from "@/lib/auth";

export default async function NewVehiclePage() { const user = await requireRole("ADMIN"); return <AppShell user={user}><section className="page"><PageHeader title="Add vehicle" description="Create a fleet record." action={<Link className="text-sm font-semibold text-teal-700" href="/vehicles">Back to vehicles</Link>} /><VehicleForm /></section></AppShell>; }
