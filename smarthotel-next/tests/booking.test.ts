import { describe, expect, it } from 'vitest';
import { computeBookingPriceTnd } from '../src/services/booking.service';

describe('SmartHotel Next.js Booking Service', () => {
  it('computes TND subtotal, extras, discount, 8% taxes, and 12% commission accurately', () => {
    const res = computeBookingPriceTnd({
      pricePerNightTnd: 400,
      nights: 3,
      roomsCount: 1,
      guests: 2,
      extraServices: ['breakfast_buffet'],
      discountPercent: 15,
    });
    expect(res.subtotalTnd).toBe(1200);
    expect(res.extrasTnd).toBe(270);
    expect(res.discountTnd).toBe(220.5);
    expect(res.taxesTnd).toBe(99.96);
    expect(res.totalTnd).toBe(1349.46);
    expect(res.platformCommissionTnd).toBe(149.94);
    expect(res.ownerNetTnd).toBe(1099.56);
  });
});
