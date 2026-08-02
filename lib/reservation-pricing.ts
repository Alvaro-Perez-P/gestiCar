export type ReservationPricingInput = {
  pickupAt: Date;
  returnAt: Date;
  dailyPrice: number;
  durationDiscountPct: number;
  includedKm: number;
  extraKmBundleKm?: number;
  extraKmBundlePrice?: number;
  depositAmount?: number;
};

export function calculateReservationPricing(input: ReservationPricingInput) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const rentalDays = Math.max(1, Math.ceil((input.returnAt.getTime() - input.pickupAt.getTime()) / millisecondsPerDay));
  const subtotal = rentalDays * input.dailyPrice;
  const discountAmount = subtotal * (input.durationDiscountPct / 100);

  return {
    rentalDays,
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    total: Number((subtotal - discountAmount + (input.extraKmBundlePrice ?? 0)).toFixed(2)),
  };
}
