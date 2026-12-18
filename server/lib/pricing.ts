import type { Booking } from '../types';

export const EXTRA_SERVICE_PRICES_TND: Record<string, number> = {
  airport_transfer: 85,
  breakfast_buffet: 45,
  thalasso_spa_pass: 140,
  late_checkout: 60,
};

export function roundTnd(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateNights(checkInIso: string, checkOutIso: string): number {
  const start = new Date(`${checkInIso.slice(0, 10)}T00:00:00Z`).getTime();
  const end = new Date(`${checkOutIso.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) {
    throw new Error('Invalid date format');
  }
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    throw new Error('Check-out date must be after check-in date');
  }
  return diffDays;
}

export function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = new Date(`${startA.slice(0, 10)}T00:00:00Z`).getTime();
  const a2 = new Date(`${endA.slice(0, 10)}T00:00:00Z`).getTime();
  const b1 = new Date(`${startB.slice(0, 10)}T00:00:00Z`).getTime();
  const b2 = new Date(`${endB.slice(0, 10)}T00:00:00Z`).getTime();
  return a1 < b2 && b1 < a2;
}

export function isBookingBlockingInventory(booking: Booking, nowMs: number = Date.now()): boolean {
  if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
    return true;
  }
  if (booking.status === 'PENDING_PAYMENT') {
    const exp = new Date(booking.expiresAt).getTime();
    return exp > nowMs;
  }
  return false;
}

export function calculateAvailableUnits(
  roomId: string,
  totalUnits: number,
  bookings: Booking[],
  checkIn: string,
  checkOut: string,
  nowMs: number = Date.now()
): number {
  let reservedUnits = 0;
  for (const booking of bookings) {
    if (booking.roomId !== roomId) continue;
    if (!isBookingBlockingInventory(booking, nowMs)) continue;
    if (datesOverlap(booking.checkIn, booking.checkOut, checkIn, checkOut)) {
      reservedUnits += booking.roomsCount;
    }
  }
  return Math.max(0, totalUnits - reservedUnits);
}

export interface PriceCalculationInput {
  pricePerNightTnd: number;
  nights: number;
  roomsCount: number;
  guests: number;
  extraServices: string[];
  couponDiscountPercent: number;
  taxRate?: number;
  commissionRate?: number;
}

export interface PriceCalculationResult {
  subtotalTnd: number;
  extrasTnd: number;
  discountTnd: number;
  taxesTnd: number;
  platformCommissionTnd: number;
  ownerNetTnd: number;
  totalTnd: number;
}

export function calculateBookingTotals(input: PriceCalculationInput): PriceCalculationResult {
  const taxRate = input.taxRate ?? 0.08; // 8% Tunisian hospitality VAT + tourist tax composite
  const commissionRate = input.commissionRate ?? 0.12; // 12% SmartHotel marketplace fee

  const subtotalTnd = roundTnd(input.pricePerNightTnd * input.nights * input.roomsCount);

  let extrasTnd = 0;
  for (const key of input.extraServices) {
    const unitPrice = EXTRA_SERVICE_PRICES_TND[key];
    if (!unitPrice) continue;
    if (key === 'breakfast_buffet') {
      extrasTnd += unitPrice * input.guests * input.nights;
    } else {
      extrasTnd += unitPrice;
    }
  }
  extrasTnd = roundTnd(extrasTnd);

  const preDiscount = subtotalTnd + extrasTnd;
  const discountTnd = roundTnd(preDiscount * (Math.min(Math.max(input.couponDiscountPercent, 0), 80) / 100));
  const taxableBase = Math.max(0, preDiscount - discountTnd);
  const taxesTnd = roundTnd(taxableBase * taxRate);
  const totalTnd = roundTnd(taxableBase + taxesTnd);

  const platformCommissionTnd = roundTnd(taxableBase * commissionRate);
  const ownerNetTnd = roundTnd(taxableBase - platformCommissionTnd);

  return {
    subtotalTnd,
    extrasTnd,
    discountTnd,
    taxesTnd,
    platformCommissionTnd,
    ownerNetTnd,
    totalTnd,
  };
}
