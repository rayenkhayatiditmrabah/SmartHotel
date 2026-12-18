import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('SmartHotel2026!', 12);

  const customer = await prisma.user.upsert({
    where: { email: 'amina.benali@smarthotel.tn' },
    update: {},
    create: {
      name: 'Amina Ben Ali',
      email: 'amina.benali@smarthotel.tn',
      phone: '+21622450110',
      passwordHash,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: 'karim.mansouri@smarthotel.tn' },
    update: {},
    create: {
      name: 'Karim Mansouri',
      email: 'karim.mansouri@smarthotel.tn',
      phone: '+21698310440',
      passwordHash,
      role: 'OWNER',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@smarthotel.tn' },
    update: {},
    create: {
      name: 'Yasmine Gharbi',
      email: 'admin@smarthotel.tn',
      phone: '+21671000100',
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
    },
  });

  const hammamet = await prisma.hotel.upsert({
    where: { slug: 'dar-al-bahr-resort-hammamet' },
    update: {},
    create: {
      ownerId: owner.id,
      name: 'Dar Al-Bahr Resort & Thalasso',
      slug: 'dar-al-bahr-resort-hammamet',
      city: 'Hammamet',
      region: 'Cap Bon',
      address: 'Zone Touristique Hammamet Nord, 8050',
      category: 'RESORT',
      stars: 5,
      descriptionFr: 'Sanctuaire balnéaire face au golfe de Hammamet.',
      descriptionEn: 'Coastal sanctuary overlooking the Gulf of Hammamet.',
      descriptionAr: 'منتجع ساحلي مطل على خليج الحمامات.',
      amenities: ['wifi', 'pool', 'spa', 'beach', 'breakfast'],
      status: 'APPROVED',
      featured: true,
      ratingAverage: 4.9,
      reviewCount: 1,
      rooms: {
        create: [
          {
            nameFr: 'Chambre Deluxe Vue Jardin',
            nameEn: 'Deluxe Garden View Room',
            nameAr: 'غرفة ديلوكس مطلة على الحديقة',
            type: 'DELUXE',
            descriptionFr: '38 m², balcon privé sur les jardins.',
            descriptionEn: '38 sqm, private garden balcony.',
            descriptionAr: '38 م²، شرفة خاصة.',
            pricePerNightTnd: 420,
            maxGuests: 2,
            totalUnits: 6,
            amenities: ['wifi', 'ac', 'breakfast'],
            imageUrl: '/assets/room-deluxe.jpg',
          },
        ],
      },
    },
    include: { rooms: true },
  });

  await prisma.coupon.upsert({
    where: { code: 'TUNISIA15' },
    update: {},
    create: {
      code: 'TUNISIA15',
      discountPercent: 15,
      active: true,
      expiresAt: new Date('2027-12-31T23:59:59Z'),
      descriptionFr: '15% de réduction en TND sur les séjours côtiers.',
      descriptionEn: '15% off coastal hotel stays in TND.',
      descriptionAr: 'خصم 15% على الإقامات الساحلية.',
    },
  });

  if (hammamet.rooms[0]) {
    const existingBooking = await prisma.booking.findUnique({
      where: { reference: 'SH-TN-2026-1041' },
    });
    if (!existingBooking) {
      await prisma.booking.create({
        data: {
          reference: 'SH-TN-2026-1041',
          customerId: customer.id,
          hotelId: hammamet.id,
          roomId: hammamet.rooms[0].id,
          checkIn: new Date(Date.now() + 10 * 86400000),
          checkOut: new Date(Date.now() + 13 * 86400000),
          nights: 3,
          guests: 2,
          roomsCount: 1,
          extraServices: ['breakfast_buffet'],
          subtotalTnd: 1260,
          extrasTnd: 270,
          discountTnd: 0,
          taxesTnd: 122.4,
          platformCommissionTnd: 183.6,
          ownerNetTnd: 1346.4,
          totalTnd: 1652.4,
          status: 'CONFIRMED',
          guestName: customer.name,
          guestEmail: customer.email,
          guestPhone: customer.phone,
          expiresAt: new Date(Date.now() + 3600000),
        },
      });
    }
  }

  console.log('SmartHotel MongoDB seed completed.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
