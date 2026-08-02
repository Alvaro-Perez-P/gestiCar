import Link from "next/link";
import { AppShell, PageHeader } from "../components/app-shell";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatServiceDate } from "@/lib/service-datetime";

export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const user = await requireUser();
  const records = await prisma.maintenanceRecord.findMany({ include: { vehicle: true, createdBy: true }, orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }] });
  const isAdmin = user.roles.includes("ADMIN");
  return <AppShell user={user}><section className="page"><PageHeader title="Maintenance" description="Preventive and corrective vehicle work orders." action={isAdmin ? <Link className="button" href="/maintenance/new">New work order</Link> : undefined} /><div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[920px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th>Work order</th><th>Vehicle</th><th>Type</th><th>Due</th><th>Completed</th><th>Status</th><th>Created by</th>{isAdmin && <th />}</tr></thead><tbody className="divide-y divide-slate-100">{records.map((record) => <tr key={record.id}><td className="font-semibold">{record.title}<span className="block text-slate-500">{record.vendor ?? "No vendor"}</span></td><td>{record.vehicle.make} {record.vehicle.model}<span className="block text-slate-500">{record.vehicle.registration}</span></td><td>{record.type.toLowerCase()}</td><td>{formatServiceDate(record.dueAt)}</td><td>{formatServiceDate(record.completedAt)}</td><td><span className="badge">{record.status.toLowerCase()}</span></td><td>{record.createdBy?.displayName ?? "-"}</td>{isAdmin && <td><Link className="font-semibold text-teal-700" href={`/maintenance/${record.id}/edit`}>Edit</Link></td>}</tr>)}</tbody></table>{!records.length && <p className="p-5 text-sm text-slate-500">No maintenance work orders yet.</p>}</div></section></AppShell>;
}
