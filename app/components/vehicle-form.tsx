"use client";

import { useActionState } from "react";
import { saveVehicle } from "@/lib/actions";
import { FormError } from "./form-status";
import { formatServiceDateTime } from "@/lib/service-datetime";

type Vehicle = { id?: string; registration?: string; make?: string; model?: string; category?: string; year?: number; vin?: string | null; odometerKm?: number; nextServiceAt?: Date | null; status?: string };

export function VehicleForm({ vehicle = {} }: { vehicle?: Vehicle }) {
  const [state, action, pending] = useActionState(saveVehicle, {});
  return <form action={action} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
    <input name="id" type="hidden" value={vehicle.id} />
    <FormError error={state.error} />
    <label>Registration<input name="registration" required defaultValue={vehicle.registration} className="field" /></label>
    <label>Make<input name="make" required defaultValue={vehicle.make} className="field" /></label>
    <label>Model<input name="model" required defaultValue={vehicle.model} className="field" /></label>
    <label>Category<input name="category" required defaultValue={vehicle.category} className="field" /></label>
    <label>Year<input name="year" type="number" min="1900" required defaultValue={vehicle.year} className="field" /></label>
    <label>VIN<input name="vin" defaultValue={vehicle.vin ?? ""} className="field" /></label>
    <label>Odometer (km)<input name="odometerKm" type="number" min="0" required defaultValue={vehicle.odometerKm ?? 0} className="field" /></label>
    <label>Next service at (UTC)<input name="nextServiceAt" type="datetime-local" defaultValue={formatServiceDateTime(vehicle.nextServiceAt)} className="field" /></label>
    <label>Status<select name="status" defaultValue={vehicle.status ?? "AVAILABLE"} className="field"><option value="AVAILABLE">Available</option><option value="RESERVED">Reserved</option><option value="RENTED">Rented</option><option value="MAINTENANCE">Maintenance</option><option value="RETIRED">Retired</option></select></label>
    <div className="sm:col-span-2"><button disabled={pending} className="button" type="submit">{pending ? "Saving..." : vehicle.id ? "Save vehicle" : "Add vehicle"}</button></div>
  </form>;
}
