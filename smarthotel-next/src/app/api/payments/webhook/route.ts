import { NextRequest } from 'next/server';
import { jsonError, jsonSuccess } from '@/lib/cors';
import { prisma } from '@/lib/prisma';
import { resolvePaymentProvider } from '@/services/payment.service';

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  const rawBody = await req.text();
  const signature = req.headers.get('x-smarthotel-signature') || '';
  const provider = resolvePaymentProvider();
  const verified = await provider.verifyWebhook(rawBody, signature);
  if (!verified.valid) {
    return jsonError(400, 'INVALID_SIGNATURE', 'Webhook signature verification failed', origin);
  }

  const payment = await prisma.payment.findUnique({
    where: { providerSessionId: verified.providerSessionId },
    include: { booking: { include: { hotel: true } } },
  });
  if (!payment) return jsonError(404, 'PAYMENT_NOT_FOUND', 'Payment not found', origin);

  if (payment.processedWebhookEventIds.includes(verified.eventId)) {
    return jsonSuccess({ idempotentReplay: true, payment }, 200, origin);
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: verified.status,
        processedWebhookEventIds: { push: verified.eventId },
      },
    });
    if (verified.status === 'PAID' && payment.booking.status === 'PENDING_PAYMENT') {
      await tx.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'CONFIRMED' },
      });
      await tx.hotelPayout.create({
        data: {
          hotelId: payment.booking.hotelId,
          ownerId: payment.booking.hotel.ownerId,
          bookingId: payment.bookingId,
          grossTnd: payment.booking.subtotalTnd + payment.booking.extrasTnd - payment.booking.discountTnd,
          commissionTnd: payment.booking.platformCommissionTnd,
          netPayoutTnd: payment.booking.ownerNetTnd,
        },
      });
    }
  });

  return jsonSuccess({ confirmed: verified.status === 'PAID' }, 200, origin);
}
