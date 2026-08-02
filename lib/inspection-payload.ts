import { Prisma } from "@prisma/client";

export type InspectionPayload = {
  version: 1;
  checklist: {
    exterior: boolean;
    interior: boolean;
    tyres: boolean;
    documents: boolean;
    fuel: boolean;
  };
  damages: Array<{
    area: string;
    severity: "MINOR" | "MODERATE" | "SEVERE";
    description: string;
  }>;
};

const checklistFields = ["exterior", "interior", "tyres", "documents", "fuel"] as const;
const damageSeverities = ["MINOR", "MODERATE", "SEVERE"] as const;

export function parseInspectionPayload(value: string): Prisma.InputJsonValue {
  let payload: unknown;
  try {
    payload = JSON.parse(value);
  } catch {
    throw new Error("inspectionPayload must be valid JSON.");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("inspectionPayload is invalid.");
  const candidate = payload as Record<string, unknown>;
  if (candidate.version !== 1 || !candidate.checklist || typeof candidate.checklist !== "object" || Array.isArray(candidate.checklist) || !Array.isArray(candidate.damages)) {
    throw new Error("inspectionPayload must use checklist version 1.");
  }
  const checklist = candidate.checklist as Record<string, unknown>;
  if (!checklistFields.every((field) => typeof checklist[field] === "boolean")) throw new Error("inspectionPayload checklist is invalid.");
  if (candidate.damages.length > 20) throw new Error("inspectionPayload can contain at most 20 damages.");
  const damages = candidate.damages.map((damage) => {
    if (!damage || typeof damage !== "object" || Array.isArray(damage)) throw new Error("inspectionPayload damage is invalid.");
    const item = damage as Record<string, unknown>;
    if (typeof item.area !== "string" || !item.area.trim() || item.area.trim().length > 80 || typeof item.description !== "string" || !item.description.trim() || item.description.trim().length > 500 || !damageSeverities.includes(item.severity as typeof damageSeverities[number])) {
      throw new Error("inspectionPayload damage is invalid.");
    }
    return { area: item.area.trim(), severity: item.severity, description: item.description.trim() };
  });
  return { version: 1, checklist: Object.fromEntries(checklistFields.map((field) => [field, checklist[field]])), damages } as Prisma.InputJsonValue;
}

export function parseInspectionForm(formData: FormData): Prisma.InputJsonValue {
  const area = formData.get("damageArea")?.toString().trim() ?? "";
  const severity = formData.get("damageSeverity")?.toString() ?? "";
  const description = formData.get("damageDescription")?.toString().trim() ?? "";
  if (area || severity || description) {
    if (!area || !severity || !description) throw new Error("All damage fields are required when recording damage.");
  }
  return parseInspectionPayload(JSON.stringify({
    version: 1,
    checklist: Object.fromEntries(checklistFields.map((field) => [field, formData.get(field) === "on"])),
    damages: area ? [{ area, severity, description }] : [],
  }));
}
