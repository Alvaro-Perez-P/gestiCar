"use client";

import { useActionState, useState } from "react";
import { createReservation } from "@/lib/actions";
import { calculateReservationPricing } from "@/lib/reservation-pricing";
import { FormError } from "./form-status";

type Option = { id: string; label: string };

export function ReservationForm({ vehicles, customers }: { vehicles: Option[]; customers: Option[] }) {
  const [state, action, pending] = useActionState(createReservation, {});
  const [values, setValues] = useState({ pickupAt: "", returnAt: "", dailyPrice: "", durationDiscountPct: "0", includedKm: "", extraKmBundlePrice: "" });
  const pricing = values.pickupAt && values.returnAt && new Date(values.returnAt) > new Date(values.pickupAt) && Number(values.dailyPrice) >= 0 && Number(values.durationDiscountPct) >= 0
    ? calculateReservationPricing({ pickupAt: new Date(values.pickupAt), returnAt: new Date(values.returnAt), dailyPrice: Number(values.dailyPrice), durationDiscountPct: Number(values.durationDiscountPct), includedKm: Number(values.includedKm), extraKmBundlePrice: Number(values.extraKmBundlePrice || 0) })
    : null;
  const track = (event: React.ChangeEvent<HTMLInputElement>) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  return <form action={action} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-2">
    <FormError error={state.error} />
    <label>Vehicle<select name="vehicleId" required className="field"><option value="">Select a vehicle</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.label}</option>)}</select></label>
    <label>Customer<select name="customerId" required className="field"><option value="">Select a customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.label}</option>)}</select></label>
    <label>Pickup date and time<input name="pickupAt" type="datetime-local" required className="field" onChange={track} /></label>
    <label>Return date and time<input name="returnAt" type="datetime-local" required className="field" onChange={track} /></label>
    <label>Pickup location<input name="pickupLocation" required defaultValue="Madrid city office" className="field" /></label>
    <label>Return location<input name="returnLocation" required defaultValue="Madrid city office" className="field" /></label>
    <label>Daily price (EUR)<input name="dailyPrice" type="number" min="0" step="0.01" required className="field" onChange={track} /></label>
    <label>Duration discount (%)<input name="durationDiscountPct" type="number" min="0" max="100" step="0.01" defaultValue="0" required className="field" onChange={track} /></label>
    <label>Included km<input name="includedKm" type="number" min="0" required className="field" onChange={track} /></label>
    <div />
    <label>Km bundle<input name="extraKmBundleKm" type="number" min="0" className="field" /></label>
    <label>Km bundle price (EUR)<input name="extraKmBundlePrice" type="number" min="0" step="0.01" className="field" onChange={track} /></label>
    <label>Deposit (EUR, optional)<input name="depositAmount" type="number" min="0" step="0.01" className="field" /></label>
    <aside className="rounded-lg bg-teal-50 p-4 text-sm text-teal-950"><p className="font-bold">Pricing summary</p>{pricing ? <dl className="mt-2 grid grid-cols-2 gap-y-1"><dt>Rental days</dt><dd>{pricing.rentalDays}</dd><dt>Subtotal</dt><dd>EUR {pricing.subtotal.toFixed(2)}</dd><dt>Discount</dt><dd>- EUR {pricing.discountAmount.toFixed(2)}</dd><dt className="font-bold">Total</dt><dd className="font-bold">EUR {pricing.total.toFixed(2)}</dd></dl> : <p className="mt-2 text-teal-800">Enter valid dates and pricing to calculate the total.</p>}</aside>
    <div className="lg:col-span-2"><button disabled={pending} className="button" type="submit">{pending ? "Saving..." : "Create confirmed reservation"}</button></div>
  </form>;
}
