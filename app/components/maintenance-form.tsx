"use client";

import { useActionState } from "react";
import { saveMaintenanceRecord } from "@/lib/actions";
import { FormError } from "./form-status";
import { formatServiceDateTime } from "@/lib/service-datetime";

type VehicleOption = { id: string; label: string };
type MaintenanceRecord = { id?: string; vehicleId?: string; status?: string; type?: string; title?: string; description?: string | null; dueAt?: Date | null; completedAt?: Date | null; odometerKm?: number | null; cost?: { toString(): string } | number | null; vendor?: string | null };

export function MaintenanceForm({ vehicles, record = {} }: { vehicles: VehicleOption[]; record?: MaintenanceRecord }) {
  const [state, action, pending] = useActionState(saveMaintenanceRecord, {});
  return <form action={action} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
    <input name="id" type="hidden" value={record.id} />
    <FormError error={state.error} />
    <label>Vehicle<select name="vehicleId" required defaultValue={record.vehicleId ?? ""} className="field"><option value="">Select a vehicle</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.label}</option>)}</select></label>
    <label>Type<select name="type" required defaultValue={record.type ?? "PREVENTIVE"} className="field"><option value="PREVENTIVE">Preventive</option><option value="CORRECTIVE">Corrective</option></select></label>
    <label>Title<input name="title" required defaultValue={record.title} className="field" /></label>
    <label>Status<select name="status" required defaultValue={record.status ?? "SCHEDULED"} className="field"><option value="SCHEDULED">Scheduled</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></label>
    <label>Due at (UTC)<input name="dueAt" type="datetime-local" defaultValue={formatServiceDateTime(record.dueAt)} className="field" /></label>
    <label>Completed at (UTC)<input name="completedAt" type="datetime-local" defaultValue={formatServiceDateTime(record.completedAt)} className="field" /></label>
    <label>Odometer (km)<input name="odometerKm" type="number" min="0" defaultValue={record.odometerKm ?? ""} className="field" /></label>
    <label>Cost (EUR)<input name="cost" type="number" min="0" step="0.01" defaultValue={record.cost?.toString() ?? ""} className="field" /></label>
    <label>Description<textarea name="description" defaultValue={record.description ?? ""} className="field min-h-24" /></label>
    <label>Vendor<input name="vendor" defaultValue={record.vendor ?? ""} className="field" /></label>
    <div className="sm:col-span-2"><button disabled={pending} className="button" type="submit">{pending ? "Saving..." : record.id ? "Save work order" : "Create work order"}</button></div>
  </form>;
}
