import Link from "next/link";
import { AppShell, PageHeader } from "./components/app-shell";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  const now = new Date();
  const [vehicles, available, rented, maintenance, schedule] = await Promise.all([
    prisma.vehicle.count(), prisma.vehicle.count({ where: { status: "AVAILABLE" } }), prisma.vehicle.count({ where: { status: "RENTED" } }), prisma.vehicle.count({ where: { status: "MAINTENANCE" } }),
    prisma.reservation.findMany({ where: { OR: [{ pickupAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()), lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) } }, { returnAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()), lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) } }] }, include: { customer: true, vehicle: true }, orderBy: { pickupAt: "asc" }, take: 6 }),
  ]);
  const cards = [["Total vehicles", vehicles], ["Available now", available], ["On rental", rented], ["In service", maintenance]];
  return <AppShell user={user}><section className="px-5 py-8 pb-20 sm:px-8 lg:px-10"><PageHeader title="Operations dashboard" description="Live fleet and rental activity from the local database." action={<Link className="button" href="/reservations/new">New reservation</Link>} /><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={String(label)}><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></article>)}</section><section className="mt-7 rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><h2 className="font-bold">Today&apos;s schedule</h2><p className="mt-1 text-sm text-slate-500">Collections and returns from confirmed reservations</p></div><Link className="text-sm font-semibold text-teal-700" href="/reservations">View reservations</Link></div>{schedule.length ? <ol className="divide-y divide-slate-100 px-5">{schedule.map((reservation) => <li className="py-4" key={reservation.id}><p className="font-semibold">{reservation.customer.firstName} {reservation.customer.lastName} <span className="font-normal text-slate-500">{reservation.vehicle.make} {reservation.vehicle.model} · {reservation.vehicle.registration}</span></p><p className="mt-1 text-sm text-teal-700">Pickup {reservation.pickupAt.toLocaleString()} · Return {reservation.returnAt.toLocaleString()}</p></li>)}</ol> : <p className="p-5 text-sm text-slate-500">No collections or returns are scheduled today.</p>}</section></section></AppShell>;
}
