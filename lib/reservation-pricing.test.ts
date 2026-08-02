import { describe, expect, it } from "vitest";
import { calculateReservationPricing } from "./reservation-pricing";

describe("calculateReservationPricing", () => {
  it("rounds partial days up and applies the duration discount before the km bundle", () => {
    expect(calculateReservationPricing({
      pickupAt: new Date("2026-08-01T10:00:00Z"),
      returnAt: new Date("2026-08-03T11:00:00Z"),
      dailyPrice: 50,
      durationDiscountPct: 10,
      includedKm: 300,
      extraKmBundleKm: 100,
      extraKmBundlePrice: 20,
    })).toEqual({ rentalDays: 3, subtotal: 150, discountAmount: 15, total: 155 });
  });
});
