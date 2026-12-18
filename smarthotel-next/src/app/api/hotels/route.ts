import { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { jsonError, jsonSuccess } from '@/lib/cors';
import { prisma } from '@/lib/prisma';
import { hotelCreateSchema } from '@/validations/schemas';

export async function GET(req: NextRequest) {
  const origin = req.headers.get('origin');
  const city = req.nextUrl.searchParams.get('city') || undefined;
  const hotels = await prisma.hotel.findMany({
    where: {
      status: 'APPROVED',
      ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
    },
    include: { images: true, rooms: { where: { active: true } } },
    orderBy: [{ featured: 'desc' }, { ratingAverage: 'desc' }],
  });
  return jsonSuccess({ items: hotels }, 200, origin);
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  const user = await getSessionUser(req);
  if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
    return jsonError(403, 'FORBIDDEN', 'Owner or Admin role required', origin);
  }
  const body = await req.json().catch(() => ({}));
  const parsed = hotelCreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, 'VALIDATION_ERROR', 'Invalid hotel payload', origin);

  const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
  const hotel = await prisma.hotel.create({
    data: {
      ownerId: user.id,
      ...parsed.data,
      descriptionAr: parsed.data.descriptionAr || parsed.data.descriptionFr,
      slug,
      status: user.role === 'ADMIN' ? 'APPROVED' : 'PENDING_APPROVAL',
    },
  });
  return jsonSuccess({ hotel }, 201, origin);
}
