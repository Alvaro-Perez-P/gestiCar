"use client";

import { useActionState } from "react";
import { createCustomer } from "@/lib/actions";
import { FormError } from "./form-status";

export function CustomerForm() {
  const [state, action, pending] = useActionState(createCustomer, {});
  return <form action={action} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
    <FormError error={state.error} />
    <label>First name<input name="firstName" required className="field" /></label><label>Last name<input name="lastName" required className="field" /></label>
    <label>Email<input name="email" type="email" className="field" /></label><label>Phone<input name="phone" type="tel" className="field" /></label>
    <label>Document number<input name="documentNumber" className="field" /></label><label>Licence number<input name="licenseNumber" className="field" /></label>
    <div className="sm:col-span-2"><button disabled={pending} className="button" type="submit">{pending ? "Saving..." : "Add customer"}</button></div>
  </form>;
}
