import { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { jsonError, jsonSuccess } from '@/lib/cors';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const origin = req.headers.get('origin');
  const user = await getSessionUser(req);
  if (!user || user.role !== 'ADMIN') {
    return jsonError(403, 'FORBIDDEN', 'Admin role required', origin);
  }
  const { id } = await context.params;
  const hotel = await prisma.hotel.update({
    where: { id },
    data: { status: 'APPROVED', rejectionReason: null },
  });
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: 'HOTEL_APPROVED',
      entityType: 'Hotel',
      entityId: id,
    },
  });
  return jsonSuccess({ hotel }, 200, origin);
}
