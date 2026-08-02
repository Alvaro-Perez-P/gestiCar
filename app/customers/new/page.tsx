import Link from "next/link";
import { AppShell, PageHeader } from "../../components/app-shell";
import { CustomerForm } from "../../components/customer-form";
import { requireRole } from "@/lib/auth";

export default async function NewCustomerPage() { const user = await requireRole("ADMIN", "RENTAL_AGENT"); return <AppShell user={user}><section className="page"><PageHeader title="Add customer" description="Create a customer record for manual reservations." action={<Link className="text-sm font-semibold text-teal-700" href="/customers">Back to customers</Link>} /><CustomerForm /></section></AppShell>; }
