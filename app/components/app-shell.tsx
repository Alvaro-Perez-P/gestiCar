import Link from "next/link";
import { ReactNode } from "react";
import { signOut } from "@/auth";

const links = [{ href: "/", label: "Dashboard" }, { href: "/vehicles", label: "Vehicles" }, { href: "/maintenance", label: "Maintenance" }, { href: "/reservations", label: "Reservations" }, { href: "/customers", label: "Customers" }];

export function AppShell({ children, user }: { children: ReactNode; user: { displayName: string; roles: string[] } }) {
  return <main className="min-h-screen bg-slate-100 text-slate-900"><div className="mx-auto flex min-h-screen max-w-[1600px]"><aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 lg:block"><Link className="text-2xl font-bold tracking-tight" href="/">gesti<span className="text-teal-600">Car</span></Link><nav aria-label="Main navigation" className="mt-12 space-y-1">{links.map((link) => <Link className="nav-link" href={link.href} key={link.href}>{link.label}</Link>)}</nav><div className="mt-12 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><b className="text-slate-800">One location</b><p className="mt-1">Madrid city office</p></div></aside><div className="min-w-0 flex-1"><header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8"><Link className="text-xl font-bold lg:hidden" href="/">gesti<span className="text-teal-600">Car</span></Link><p className="hidden text-sm text-slate-500 sm:block">Internal rental operations</p><div className="flex items-center gap-3"><span className="text-sm text-slate-500">{user.displayName} · {user.roles.join(", ")}</span><form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}><button className="text-sm font-semibold text-teal-700" type="submit">Sign out</button></form></div></header>{children}</div></div><nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 flex justify-around border-t border-slate-200 bg-white px-2 py-2 lg:hidden">{links.map((link) => <Link className="rounded-md px-2 py-2 text-center text-xs font-medium text-slate-600" href={link.href} key={link.href}>{link.label}</Link>)}</nav></main>;
}

export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1><p className="mt-2 text-slate-600">{description}</p></div>{action}</div>;
}
