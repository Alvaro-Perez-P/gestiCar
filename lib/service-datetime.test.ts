import { describe, expect, it } from "vitest";
import { formatServiceDate, formatServiceDateTime, parseServiceDateTime } from "./service-datetime";

describe("service date-time contract", () => {
  it("stores zone-less form values as UTC and preserves the entered wall-clock time", () => {
    expect(parseServiceDateTime("2030-01-10T09:30", "dueAt").toISOString()).toBe("2030-01-10T09:30:00.000Z");
    expect(formatServiceDateTime(new Date("2030-01-10T09:30:00.000Z"))).toBe("2030-01-10T09:30");
  });

  it("renders the persisted UTC calendar date without a local timezone shift", () => {
    expect(formatServiceDate(new Date("2030-01-10T00:30:00.000Z"))).toBe("10/01/2030");
  });

  it("rejects impossible or timezone-qualified form values", () => {
    expect(() => parseServiceDateTime("2030-02-30T09:00", "dueAt")).toThrow("dueAt must be a valid date and time.");
    expect(() => parseServiceDateTime("2030-01-10T09:00Z", "dueAt")).toThrow("dueAt must be a valid date and time.");
  });
});
