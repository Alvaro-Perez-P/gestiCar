import { describe, expect, it } from "vitest";
import { parseInspectionForm, parseInspectionPayload } from "./inspection-payload";

describe("parseInspectionPayload", () => {
  const valid = { version: 1, checklist: { exterior: true, interior: true, tyres: true, documents: true, fuel: true }, damages: [{ area: "Front bumper", severity: "MINOR", description: "Small scratch" }] };

  it("returns the versioned checklist and structured damage payload", () => {
    expect(parseInspectionPayload(JSON.stringify(valid))).toEqual(valid);
  });

  it("rejects unknown versions and incomplete damage records", () => {
    expect(() => parseInspectionPayload(JSON.stringify({ ...valid, version: 2 }))).toThrow("checklist version 1");
    expect(() => parseInspectionPayload(JSON.stringify({ ...valid, damages: [{ area: "Door", severity: "MINOR" }] }))).toThrow("damage is invalid");
  });

  it("builds a valid payload from submitted form fields without JavaScript", () => {
    const formData = new FormData();
    formData.set("exterior", "on");
    formData.set("tyres", "on");
    formData.set("damageArea", "Front bumper");
    formData.set("damageSeverity", "MINOR");
    formData.set("damageDescription", "Small scratch");

    expect(parseInspectionForm(formData)).toEqual({ version: 1, checklist: { exterior: true, interior: false, tyres: true, documents: false, fuel: false }, damages: [{ area: "Front bumper", severity: "MINOR", description: "Small scratch" }] });
  });

  it("rejects incomplete submitted damage before any write can begin", () => {
    const formData = new FormData();
    formData.set("damageArea", "Door");

    expect(() => parseInspectionForm(formData)).toThrow("All damage fields are required");
  });
});
