"use client";

import { useActionState } from "react";
import { recordInspection } from "@/lib/actions";
import { FormError } from "./form-status";

type InspectionFormProps = { reservation: { id: string; vehicleId: string; reference: string; vehicle: { odometerKm: number } }; type: "CHECK_OUT" | "CHECK_IN" };

export function InspectionForm({ reservation, type }: InspectionFormProps) {
  const [state, action, pending] = useActionState(recordInspection, {});
  const label = type === "CHECK_OUT" ? "Check out" : "Check in";
  return <form action={action} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
    <input name="reservationId" type="hidden" value={reservation.id} />
    <input name="vehicleId" type="hidden" value={reservation.vehicleId} />
    <input name="type" type="hidden" value={type} />
    <FormError error={state.error} />
    <label>Odometer (km)<input name="odometerKm" type="number" min={reservation.vehicle.odometerKm} required defaultValue={reservation.vehicle.odometerKm} className="field" /></label>
    <label>Fuel level (%)<input name="fuelLevelPct" type="number" min="0" max="100" required className="field" /></label>
    <fieldset className="sm:col-span-2"><legend className="font-semibold">Checklist</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{["Exterior condition", "Interior condition", "Tyres", "Documents", "Fuel"].map((label) => <label className="flex items-center gap-2" key={label}><input name={label.toLowerCase().split(" ")[0]} type="checkbox" />{label}</label>)}</div></fieldset>
    <fieldset className="sm:col-span-2"><legend className="font-semibold">New damage (optional)</legend><div className="mt-2 grid gap-4 sm:grid-cols-3"><label>Area<input name="damageArea" className="field" /></label><label>Severity<select name="damageSeverity" className="field"><option value="">Select severity</option><option value="MINOR">Minor</option><option value="MODERATE">Moderate</option><option value="SEVERE">Severe</option></select></label><label>Description<input name="damageDescription" className="field" /></label></div></fieldset>
    <label className="sm:col-span-2">Notes<textarea name="notes" className="field min-h-24" /></label>
    <div className="sm:col-span-2"><button disabled={pending} className="button" type="submit">{pending ? "Saving..." : `${label} vehicle`}</button></div>
  </form>;
}
