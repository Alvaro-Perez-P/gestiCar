import Link from "next/link";
import { AppShell, PageHeader } from "../components/app-shell";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const user = await requireUser();
  const customers = await prisma.customer.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] });
  return <AppShell user={user}><section className="page"><PageHeader title="Customers" description="Customer contact and licence records." action={user.roles.some((role) => role === "ADMIN" || role === "RENTAL_AGENT") ? <Link className="button" href="/customers/new">Add customer</Link> : undefined} /><div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Licence</th></tr></thead><tbody className="divide-y divide-slate-100">{customers.map((customer) => <tr key={customer.id}><td className="font-semibold">{customer.firstName} {customer.lastName}</td><td>{customer.email ?? "-"}</td><td>{customer.phone ?? "-"}</td><td>{customer.licenseNumber ?? "-"}</td></tr>)}</tbody></table>{!customers.length && <p className="p-5 text-sm text-slate-500">No customers yet.</p>}</div></section></AppShell>;
}
