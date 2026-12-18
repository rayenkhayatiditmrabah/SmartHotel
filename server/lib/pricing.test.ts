import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateAvailableUnits,
  calculateBookingTotals,
  calculateNights,
  datesOverlap,
} from './pricing';
import { hashOtp, hashPassword, verifyOtpHash, verifyPassword } from './security';
import { getPaymentProvider, signTestWebhookPayload } from '../services/payment.service';
import type { Booking } from '../types';

test('calculateNights computes exact night count and rejects invalid ranges', () => {
  assert.equal(calculateNights('2026-07-10', '2026-07-14'), 4);
  assert.throws(() => calculateNights('2026-07-14', '2026-07-14'));
  assert.throws(() => calculateNights('2026-07-15', '2026-07-10'));
});

test('datesOverlap detects overlapping stays while allowing back-to-back checkout/checkin', () => {
  assert.equal(datesOverlap('2026-07-10', '2026-07-14', '2026-07-12', '2026-07-16'), true);
  assert.equal(datesOverlap('2026-07-10', '2026-07-14', '2026-07-14', '2026-07-18'), false);
});

test('calculateAvailableUnits prevents double booking for confirmed and unexpired pending holds', () => {
  const now = Date.now();
  const sampleBookings: Booking[] = [
    {
      id: 'b1',
      reference: 'SH-1',
      customerId: 'u1',
      hotelId: 'h1',
      roomId: 'r1',
      checkIn: '2026-08-01',
      checkOut: '2026-08-05',
      nights: 4,
      guests: 2,
      roomsCount: 2,
      extraServices: [],
      subtotalTnd: 800,
      extrasTnd: 0,
      discountTnd: 0,
      taxesTnd: 64,
      platformCommissionTnd: 96,
      ownerNetTnd: 704,
      totalTnd: 864,
      currency: 'TND',
      status: 'CONFIRMED',
      guestName: 'A',
      guestEmail: 'a@test.tn',
      guestPhone: '+21622000000',
      expiresAt: new Date(now + 60000).toISOString(),
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    },
    {
      id: 'b2',
      reference: 'SH-2',
      customerId: 'u2',
      hotelId: 'h1',
      roomId: 'r1',
      checkIn: '2026-08-02',
      checkOut: '2026-08-04',
      nights: 2,
      guests: 2,
      roomsCount: 1,
      extraServices: [],
      subtotalTnd: 400,
      extrasTnd: 0,
      discountTnd: 0,
      taxesTnd: 32,
      platformCommissionTnd: 48,
      ownerNetTnd: 352,
      totalTnd: 432,
      currency: 'TND',
      status: 'PENDING_PAYMENT',
      guestName: 'B',
      guestEmail: 'b@test.tn',
      guestPhone: '+21622000001',
      expiresAt: new Date(now - 10000).toISOString(), // expired hold should NOT block
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    },
  ];

  const avail = calculateAvailableUnits('r1', 3, sampleBookings, '2026-08-03', '2026-08-06', now);
  assert.equal(avail, 1);
});

test('calculateBookingTotals calculates TND subtotal, extras, coupon discount, taxes, and commission', () => {
  const res = calculateBookingTotals({
    pricePerNightTnd: 420,
    nights: 3,
    roomsCount: 1,
    guests: 2,
    extraServices: ['breakfast_buffet'],
    couponDiscountPercent: 15,
  });

  assert.equal(res.subtotalTnd, 1260);
  assert.equal(res.extrasTnd, 270);
  assert.equal(res.discountTnd, 229.5);
  assert.equal(res.taxesTnd, 104.04);
  assert.equal(res.totalTnd, 1404.54);
  assert.equal(res.platformCommissionTnd, 156.06);
  assert.equal(res.ownerNetTnd, 1144.44);
});

test('scrypt password hashing and HMAC OTP verification succeed and reject tampered values', async () => {
  const hash = await hashPassword('SmartHotel2026!');
  assert.equal(await verifyPassword('SmartHotel2026!', hash), true);
  assert.equal(await verifyPassword('WrongPassword!', hash), false);

  const otpHash = hashOtp('482910', 'amina@smarthotel.tn');
  assert.equal(verifyOtpHash('482910', 'amina@smarthotel.tn', otpHash), true);
  assert.equal(verifyOtpHash('000000', 'amina@smarthotel.tn', otpHash), false);
});

test('payment provider verifies valid webhook signatures and rejects invalid ones', async () => {
  const provider = getPaymentProvider('LOCAL_TUNISIA_ADAPTER');
  const payload = JSON.stringify({
    eventId: 'evt_test_1',
    providerSessionId: 'tn_pay_123',
    bookingId: 'bkg_1',
    eventType: 'payment.succeeded',
  });
  const sig = signTestWebhookPayload(payload);
  const validResult = await provider.verifyWebhook(payload, sig);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.status, 'PAID');

  const invalidResult = await provider.verifyWebhook(payload, 'tampered_sig');
  assert.equal(invalidResult.valid, false);
});
