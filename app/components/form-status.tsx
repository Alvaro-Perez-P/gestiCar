"use client";

export function FormError({ error }: { error?: string }) {
  return error ? <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null;
}
