const UTC_DATE_TIME = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/;

// Maintenance and next-service values are UTC wall-clock timestamps end to end.
export function parseServiceDateTime(value: string, field: string) {
  const match = UTC_DATE_TIME.exec(value);
  if (!match) throw new Error(`${field} must be a valid date and time.`);

  const date = new Date(`${match[1]}T${match[2]}:${match[3] ?? "00"}.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 16) !== `${match[1]}T${match[2]}`) {
    throw new Error(`${field} must be a valid date and time.`);
  }
  return date;
}

export function formatServiceDateTime(value?: Date | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 16);
}

export function formatServiceDate(value?: Date | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(date);
}
