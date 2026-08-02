import Link from "next/link";
import { AppShell, PageHeader } from "../components/app-shell";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatServiceDate } from "@/lib/service-datetime";

export const dynamic = "force-dynamic";

export default async function VehiclesPage() {
  const user = await requireUser();
  const vehicles = await prisma.vehicle.findMany({ orderBy: [{ status: "asc" }, { make: "asc" }] });
  return <AppShell user={user}><section className="page"><PageHeader title="Vehicles" description="Fleet records and operational status." action={user.roles.includes("ADMIN") ? <Link className="button" href="/vehicles/new">Add vehicle</Link> : undefined} /><div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[840px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th>Vehicle</th><th>Registration</th><th>Category</th><th>Odometer</th><th>Next service</th><th>Status</th>{user.roles.includes("ADMIN") && <th />}</tr></thead><tbody className="divide-y divide-slate-100">{vehicles.map((vehicle) => <tr key={vehicle.id}><td className="font-semibold">{vehicle.make} {vehicle.model}<span className="block text-slate-500">{vehicle.year}</span></td><td>{vehicle.registration}</td><td>{vehicle.category}</td><td>{vehicle.odometerKm.toLocaleString()} km</td><td>{formatServiceDate(vehicle.nextServiceAt)}</td><td><span className="badge">{vehicle.status.toLowerCase()}</span></td>{user.roles.includes("ADMIN") && <td><Link className="font-semibold text-teal-700" href={`/vehicles/${vehicle.id}/edit`}>Edit</Link></td>}</tr>)}</tbody></table>{!vehicles.length && <p className="p-5 text-sm text-slate-500">No vehicles yet.</p>}</div></section></AppShell>;
}
