import { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { jsonError, jsonSuccess } from '@/lib/cors';
import { prisma } from '@/lib/prisma';
import { createBookingTransaction } from '@/services/booking.service';
import { bookingCreateSchema } from '@/validations/schemas';

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  const user = await getSessionUser(req);
  if (!user) return jsonError(401, 'UNAUTHORIZED', 'Sign in required', origin);

  const bookings = await prisma.booking.findMany({
    where: user.role === 'ADMIN' ? {} : { customerId: user.id },
    include: { hotel: true, room: true, payment: true },
    orderBy: { createdAt: 'desc' },
  });
  return jsonSuccess({ bookings }, 200, origin);
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  const user = await getSessionUser(req);
  if (!user) return jsonError(401, 'UNAUTHORIZED', 'Sign in required', origin);

  const body = await req.json().catch(() => ({}));
  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, 'VALIDATION_ERROR', 'Invalid booking payload', origin);

  try {
    const booking = await createBookingTransaction({
      customerId: user.id,
      ...parsed.data,
    });
    return jsonSuccess({ booking }, 201, origin);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Booking error';
    const status = message === 'DOUBLE_BOOKING_PREVENTED' ? 409 : 400;
    return jsonError(status, message, message, origin);
  }
}
