import crypto from 'node:crypto';
import { prisma } from '../lib/prisma';

const EXTRA_PRICES: Record<string, number> = {
  airport_transfer: 85,
  breakfast_buffet: 45,
  thalasso_spa_pass: 140,
  late_checkout: 60,
};

export function computeBookingPriceTnd(params: {
  pricePerNightTnd: number;
  nights: number;
  roomsCount: number;
  guests: number;
  extraServices: string[];
  discountPercent: number;
}) {
  const round = (n: number) => Math.round(n * 100) / 100;
  const subtotalTnd = round(params.pricePerNightTnd * params.nights * params.roomsCount);
  let extrasTnd = 0;
  for (const svc of params.extraServices) {
    const p = EXTRA_PRICES[svc];
    if (!p) continue;
    extrasTnd += svc === 'breakfast_buffet' ? p * params.guests * params.nights : p;
  }
  extrasTnd = round(extrasTnd);
  const preDiscount = subtotalTnd + extrasTnd;
  const discountTnd = round(preDiscount * (params.discountPercent / 100));
  const taxable = Math.max(0, preDiscount - discountTnd);
  const taxesTnd = round(taxable * 0.08);
  const totalTnd = round(taxable + taxesTnd);
  const platformCommissionTnd = round(taxable * 0.12);
  const ownerNetTnd = round(taxable - platformCommissionTnd);
  return { subtotalTnd, extrasTnd, discountTnd, taxesTnd, platformCommissionTnd, ownerNetTnd, totalTnd };
}

export async function createBookingTransaction(input: {
  customerId: string;
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  roomsCount: number;
  extraServices: string[];
  couponCode?: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
}) {
  const checkInDate = new Date(`${input.checkIn}T00:00:00Z`);
  const checkOutDate = new Date(`${input.checkOut}T00:00:00Z`);
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 86400000);
  if (nights <= 0) throw new Error('Check-out date must be after check-in date');

  return prisma.$transaction(async (tx) => {
    const room = await tx.room.findUnique({
      where: { id: input.roomId },
      include: { hotel: true },
    });
    if (!room || !room.active || room.hotelId !== input.hotelId || room.hotel.status !== 'APPROVED') {
      throw new Error('ROOM_UNAVAILABLE');
    }

    const overlapping = await tx.booking.findMany({
      where: {
        roomId: room.id,
        AND: [{ checkIn: { lt: checkOutDate } }, { checkOut: { gt: checkInDate } }],
        OR: [
          { status: { in: ['CONFIRMED', 'COMPLETED'] } },
          { status: 'PENDING_PAYMENT', expiresAt: { gt: new Date() } },
        ],
      },
    });

    const reservedUnits = overlapping.reduce((sum, b) => sum + b.roomsCount, 0);
    if (room.totalUnits - reservedUnits < input.roomsCount) {
      throw new Error('DOUBLE_BOOKING_PREVENTED');
    }

    let discountPercent = 0;
    if (input.couponCode) {
      const coupon = await tx.coupon.findUnique({ where: { code: input.couponCode.toUpperCase() } });
      if (coupon && coupon.active && coupon.expiresAt > new Date()) {
        discountPercent = coupon.discountPercent;
      }
    }

    const totals = computeBookingPriceTnd({
      pricePerNightTnd: room.pricePerNightTnd,
      nights,
      roomsCount: input.roomsCount,
      guests: input.guests,
      extraServices: input.extraServices,
      discountPercent,
    });

    return tx.booking.create({
      data: {
        reference: `SH-TN-2026-${crypto.randomInt(1000, 9999)}`,
        customerId: input.customerId,
        hotelId: input.hotelId,
        roomId: input.roomId,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        nights,
        guests: input.guests,
        roomsCount: input.roomsCount,
        extraServices: input.extraServices,
        couponCode: input.couponCode?.toUpperCase(),
        ...totals,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        guestPhone: input.guestPhone,
        specialRequests: input.specialRequests,
        expiresAt: new Date(Date.now() + 25 * 60 * 1000),
      },
    });
  });
}
