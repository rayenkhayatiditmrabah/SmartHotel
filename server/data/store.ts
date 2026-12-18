import crypto from 'node:crypto';
import { hashPassword } from '../lib/security';
import type {
  AuditLog,
  Booking,
  Coupon,
  Favorite,
  Hotel,
  HotelPayout,
  Notification,
  OTPVerification,
  Payment,
  PlatformSettings,
  PublicUser,
  Review,
  Room,
  Session,
  User,
} from '../types';

export interface SmartHotelStore {
  users: User[];
  sessions: Session[];
  otps: OTPVerification[];
  hotels: Hotel[];
  rooms: Room[];
  bookings: Booking[];
  payments: Payment[];
  reviews: Review[];
  favorites: Favorite[];
  notifications: Notification[];
  coupons: Coupon[];
  payouts: HotelPayout[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    preferredLocale: user.preferredLocale,
    createdAt: user.createdAt,
  };
}

let storeInstance: SmartHotelStore | null = null;
let initPromise: Promise<SmartHotelStore> | null = null;

function isoOffsetDays(daysFromToday: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

async function createSeedStore(): Promise<SmartHotelStore> {
  const now = new Date().toISOString();
  const demoPasswordHash = await hashPassword('SmartHotel2026!');

  const users: User[] = [
    {
      id: 'usr_customer_1',
      name: 'Amina Ben Ali',
      email: 'amina.benali@smarthotel.tn',
      phone: '+21622450110',
      passwordHash: demoPasswordHash,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr_owner_1',
      name: 'Karim Mansouri',
      email: 'karim.mansouri@smarthotel.tn',
      phone: '+21698310440',
      passwordHash: demoPasswordHash,
      role: 'OWNER',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr_owner_2',
      name: 'Sami Trabelsi',
      email: 'sami.trabelsi@smarthotel.tn',
      phone: '+21655820910',
      passwordHash: demoPasswordHash,
      role: 'OWNER',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr_admin_1',
      name: 'Yasmine Gharbi',
      email: 'admin@smarthotel.tn',
      phone: '+21671000100',
      passwordHash: demoPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerified: true,
      phoneVerified: true,
      preferredLocale: 'fr',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const hotels: Hotel[] = [
    {
      id: 'htl_hammamet_1',
      ownerId: 'usr_owner_1',
      name: 'Dar Al-Bahr Resort & Thalasso',
      slug: 'dar-al-bahr-resort-hammamet',
      city: 'Hammamet',
      region: 'Cap Bon',
      address: 'Zone Touristique Hammamet Nord, 8050',
      category: 'RESORT',
      stars: 5,
      descriptionFr:
        'Un sanctuaire balnéaire face au golfe de Hammamet alliant architecture blanchie à la chaux, centre de thalassothérapie marin et piscine à débordement.',
      descriptionEn:
        'A coastal sanctuary overlooking the Gulf of Hammamet pairing whitewashed limestone architecture, marine thalassotherapy, and a panoramic infinity pool.',
      descriptionAr:
        'منتجع ساحلي مطل على خليج الحمامات يجمع بين العمارة البيضاء الأصيلة ومركز العلاج بمياه البحر ومسبح بانورامي لا متناهي.',
      amenities: ['wifi', 'pool', 'spa', 'beach', 'breakfast', 'parking', 'restaurant'],
      images: [
        {
          id: 'img_h1_1',
          hotelId: 'htl_hammamet_1',
          url: '/src/assets/images/hero_tunisian_resort_1797531933214.jpg',
          caption: 'Piscine à débordement & Méditerranée',
          isPrimary: true,
          sortOrder: 0,
        },
        {
          id: 'img_h1_2',
          hotelId: 'htl_hammamet_1',
          url: '/src/assets/images/room_luxury_suite_1797531934042.jpg',
          caption: 'Suite Vue Mer',
          isPrimary: false,
          sortOrder: 1,
        },
      ],
      status: 'APPROVED',
      ratingAverage: 4.9,
      reviewCount: 2,
      featured: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'htl_djerba_2',
      ownerId: 'usr_owner_1',
      name: 'Palais El-Djerba Suites',
      slug: 'palais-el-djerba-suites',
      city: 'Djerba',
      region: 'Médenine',
      address: 'Plage Sidi Mahrez, Midoun, Djerba 4116',
      category: 'BOUTIQUE',
      stars: 5,
      descriptionFr:
        'Demeure insulaire raffinée aux coupoles blanches traditionnelles, nichée au cœur d’une palmeraie privée à quelques pas des eaux turquoise de Sidi Mahrez.',
      descriptionEn:
        'Refined island estate featuring traditional white domes, nestled inside a private palm grove steps from Sidi Mahrez turquoise waters.',
      descriptionAr:
        'إقامة جزرية فاخرة بقباب بيضاء تقليدية وسط واحة نخيل خاصة على بعد خطوات من مياه شاطئ سيدي محرز الفيروزية.',
      amenities: ['wifi', 'pool', 'beach', 'spa', 'breakfast', 'airport_shuttle'],
      images: [
        {
          id: 'img_h2_1',
          hotelId: 'htl_djerba_2',
          url: '/src/assets/images/hotel_djerba_palace_1797531933444.jpg',
          caption: 'Patio et coupoles djerbiennes',
          isPrimary: true,
          sortOrder: 0,
        },
        {
          id: 'img_h2_2',
          hotelId: 'htl_djerba_2',
          url: '/src/assets/images/room_luxury_suite_1797531934042.jpg',
          caption: 'Suite Royale Coupole',
          isPrimary: false,
          sortOrder: 1,
        },
      ],
      status: 'APPROVED',
      ratingAverage: 4.8,
      reviewCount: 1,
      featured: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'htl_tunis_3',
      ownerId: 'usr_owner_2',
      name: 'Dar El-Medina Heritage',
      slug: 'dar-el-medina-heritage-tunis',
      city: 'Tunis',
      region: 'Médina de Tunis',
      address: 'Rue Sidi Ben Arous, Médina de Tunis 1008',
      category: 'HERITAGE',
      stars: 4,
      descriptionFr:
        'Palais beylical restauré au cœur de la Médina de Tunis classée à l’UNESCO, doté d’un patio en marbre blanc, d’orangers parfumés et d’une terrasse panoramique.',
      descriptionEn:
        'Restored historic palace in the UNESCO-listed Tunis Medina featuring a white marble courtyard, fragrant citrus trees, and rooftop views.',
      descriptionAr:
        'قصر تاريخي مرمم في قلب المدينة العتيقة بتونس المصنفة ضمن التراث العالمي مع فناء رخامي وأشجار النارنج.',
      amenities: ['wifi', 'breakfast', 'restaurant', 'concierge', 'airport_shuttle'],
      images: [
        {
          id: 'img_h3_1',
          hotelId: 'htl_tunis_3',
          url: '/src/assets/images/hotel_tunis_medina_1797531934306.jpg',
          caption: 'Patio historique en marbre',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      status: 'APPROVED',
      ratingAverage: 4.7,
      reviewCount: 1,
      featured: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'htl_tozeur_4',
      ownerId: 'usr_owner_2',
      name: 'Oasis Mirage Tozeur',
      slug: 'oasis-mirage-tozeur',
      city: 'Tozeur',
      region: 'Djerid',
      address: 'Route de Nefta, Palmeraie de Tozeur 2200',
      category: 'DESERT',
      stars: 5,
      descriptionFr:
        'Architecture géométrique en briques ocre du Djerid face à la palmeraie et aux dunes du Sahara, offrant villas privées, bassin miroir et astronomie nocturne.',
      descriptionEn:
        'Geometric ochre brickwork overlooking the Tozeur palm oasis and Saharan dunes, offering private villas, reflection pools, and stargazing.',
      descriptionAr:
        'تحفة معمارية من الآجر التقليدي بالجريد مطلة على واحة النخيل وكثبان الصحراء مع فلل خاصة ومسبح عاكس.',
      amenities: ['wifi', 'pool', 'spa', 'restaurant', 'parking', 'breakfast'],
      images: [
        {
          id: 'img_h4_1',
          hotelId: 'htl_tozeur_4',
          url: '/src/assets/images/hotel_tozeur_oasis_1797531933972.jpg',
          caption: 'Bassin miroir au crépuscule saharien',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      status: 'APPROVED',
      ratingAverage: 4.9,
      reviewCount: 1,
      featured: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'htl_sousse_5',
      ownerId: 'usr_owner_2',
      name: 'Marina Bay Sousse',
      slug: 'marina-bay-sousse',
      city: 'Sousse',
      region: 'Sahel',
      address: 'Port El Kantaoui, Sousse 4089',
      category: 'BUSINESS',
      stars: 4,
      descriptionFr:
        'Hôtel contemporain dominant la marina de Port El Kantaoui, idéal pour séjours d’affaires et escapades côtières avec terrasses lounge et accès plage privée.',
      descriptionEn:
        'Contemporary coastal hotel overlooking Port El Kantaoui marina, tailored for business stays and seaside escapes with private beach access.',
      descriptionAr:
        'فندق عصري مطل على مرسى القنطاوي بسوسة، مثالي لإقامات الأعمال والعطلات البحرية مع شاطئ خاص.',
      amenities: ['wifi', 'pool', 'beach', 'restaurant', 'parking', 'gym'],
      images: [
        {
          id: 'img_h5_1',
          hotelId: 'htl_sousse_5',
          url: '/src/assets/images/hotel_sousse_marina_1797531935060.jpg',
          caption: 'Terrasse panoramique sur la marina',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      status: 'APPROVED',
      ratingAverage: 4.6,
      reviewCount: 1,
      featured: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'htl_tabarka_6',
      ownerId: 'usr_owner_1',
      name: 'Les Chênes Coral Tabarka',
      slug: 'les-chenes-coral-tabarka',
      city: 'Tabarka',
      region: 'Kroumirie',
      address: 'Corniche de Tabarka, Jendouba 8110',
      category: 'BOUTIQUE',
      stars: 4,
      descriptionFr:
        'Retraite côtière entre forêts de chênes-lièges et récifs coralliens de Tabarka, en attente de validation finale par l’administration SmartHotel.',
      descriptionEn:
        'Coastal retreat tucked between cork-oak forests and Tabarka coral reefs, awaiting final SmartHotel marketplace approval.',
      descriptionAr:
        'ملاذ ساحلي بين غابات الفلين وشواطئ طبرقة المرجانية، في انتظار مصادقة إدارة المنصة.',
      amenities: ['wifi', 'pool', 'beach', 'breakfast', 'parking'],
      images: [
        {
          id: 'img_h6_1',
          hotelId: 'htl_tabarka_6',
          url: '/src/assets/images/room_luxury_suite_1797531934042.jpg',
          caption: 'Suite Corniche Tabarka',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      status: 'PENDING_APPROVAL',
      ratingAverage: 0,
      reviewCount: 0,
      featured: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const rooms: Room[] = [
    {
      id: 'rm_hammamet_deluxe',
      hotelId: 'htl_hammamet_1',
      nameFr: 'Chambre Deluxe Vue Jardin',
      nameEn: 'Deluxe Garden View Room',
      nameAr: 'غرفة ديلوكس مطلة على الحديقة',
      type: 'DELUXE',
      descriptionFr: '38 m², balcon privé sur les jardins d’agrumes, literie King coton égyptien.',
      descriptionEn: '38 sqm, private balcony overlooking citrus gardens, Egyptian cotton King bed.',
      descriptionAr: '38 م²، شرفة خاصة مطلة على حدائق الحوامض وسرير كينج فاخر.',
      pricePerNightTnd: 420,
      maxGuests: 2,
      totalUnits: 6,
      amenities: ['wifi', 'ac', 'balcony', 'breakfast'],
      imageUrl: '/src/assets/images/room_luxury_suite_1797531934042.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_hammamet_suite',
      hotelId: 'htl_hammamet_1',
      nameFr: 'Suite Panoramique Méditerranée',
      nameEn: 'Mediterranean Panoramic Suite',
      nameAr: 'جناح بانورامي مطل على البحر',
      type: 'SUITE',
      descriptionFr: '68 m², terrasse face à la mer, accès spa thalasso inclus, salon séparé.',
      descriptionEn: '68 sqm, sea-facing terrace, complimentary thalasso spa access, separate lounge.',
      descriptionAr: '68 م²، تراس مطل على البحر مع دخول مجاني لمركز السبا.',
      pricePerNightTnd: 740,
      maxGuests: 4,
      totalUnits: 3,
      amenities: ['wifi', 'ac', 'sea_view', 'spa', 'balcony'],
      imageUrl: '/src/assets/images/hero_tunisian_resort_1797531933214.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_djerba_suite',
      hotelId: 'htl_djerba_2',
      nameFr: 'Suite Coupole Sidi Mahrez',
      nameEn: 'Sidi Mahrez Dome Suite',
      nameAr: 'جناح القبة سيدي محرز',
      type: 'SUITE',
      descriptionFr: '56 m², coupole traditionnelle blanchie, terrasse privée vers la plage.',
      descriptionEn: '56 sqm, traditional whitewashed dome ceiling, private terrace toward beach.',
      descriptionAr: '56 م²، قبة تقليدية بيضاء وتراس خاص نحو الشاطئ.',
      pricePerNightTnd: 590,
      maxGuests: 3,
      totalUnits: 4,
      amenities: ['wifi', 'ac', 'sea_view', 'breakfast'],
      imageUrl: '/src/assets/images/hotel_djerba_palace_1797531933444.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_djerba_villa',
      hotelId: 'htl_djerba_2',
      nameFr: 'Villa Plage Piscine Privée',
      nameEn: 'Beachfront Private Pool Villa',
      nameAr: 'فيلا شاطئية بمسبح خاص',
      type: 'VILLA',
      descriptionFr: '115 m², deux chambres, bassin chauffé privé dans la palmeraie.',
      descriptionEn: '115 sqm, two bedrooms, private heated plunge pool inside the palm grove.',
      descriptionAr: '115 م²، غرفتا نوم ومسبح خاص مدفأ وسط النخيل.',
      pricePerNightTnd: 920,
      maxGuests: 5,
      totalUnits: 2,
      amenities: ['wifi', 'ac', 'private_pool', 'sea_view', 'breakfast'],
      imageUrl: '/src/assets/images/room_luxury_suite_1797531934042.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_tunis_heritage',
      hotelId: 'htl_tunis_3',
      nameFr: 'Chambre Patio Beylicale',
      nameEn: 'Beylical Courtyard Room',
      nameAr: 'غرفة الفناء البايليكية',
      type: 'DELUXE',
      descriptionFr: '34 m², plafonds sculptés d’époque, zellige artisanal et petit-déjeuner tunisien.',
      descriptionEn: '34 sqm, carved historic ceilings, artisan tilework, Tunisian breakfast included.',
      descriptionAr: '34 م²، أسقف تاريخية منقوشة وفطور تونسي تقليدي مشمول.',
      pricePerNightTnd: 310,
      maxGuests: 2,
      totalUnits: 5,
      amenities: ['wifi', 'ac', 'breakfast'],
      imageUrl: '/src/assets/images/hotel_tunis_medina_1797531934306.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_tozeur_oasis',
      hotelId: 'htl_tozeur_4',
      nameFr: 'Pavillon Palmeraie Djerid',
      nameEn: 'Djerid Palm Pavilion',
      nameAr: 'جناح واحة الجريد',
      type: 'SUITE',
      descriptionFr: '62 m², briques traditionnelles de Tozeur, cheminée et vue palmeraie.',
      descriptionEn: '62 sqm, Tozeur heritage brickwork, fireplace, and desert palm views.',
      descriptionAr: '62 م²، آجر توزر التقليدي وإطلالة ساحرة على واحة النخيل.',
      pricePerNightTnd: 650,
      maxGuests: 3,
      totalUnits: 4,
      amenities: ['wifi', 'ac', 'balcony', 'breakfast', 'spa'],
      imageUrl: '/src/assets/images/hotel_tozeur_oasis_1797531933972.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_sousse_marina',
      hotelId: 'htl_sousse_5',
      nameFr: 'Chambre Supérieure Marina',
      nameEn: 'Superior Marina Room',
      nameAr: 'غرفة سوبيريور مطلة على المرسى',
      type: 'STANDARD',
      descriptionFr: '30 m², vue directe sur Port El Kantaoui, bureau ergonomique et fibre optique.',
      descriptionEn: '30 sqm, direct Port El Kantaoui views, ergonomic desk, and high-speed fiber.',
      descriptionAr: '30 م²، إطلالة مباشرة على المرسى ومكتب عمل مريح.',
      pricePerNightTnd: 235,
      maxGuests: 2,
      totalUnits: 8,
      amenities: ['wifi', 'ac', 'balcony'],
      imageUrl: '/src/assets/images/hotel_sousse_marina_1797531935060.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rm_tabarka_standard',
      hotelId: 'htl_tabarka_6',
      nameFr: 'Chambre Corniche Mer',
      nameEn: 'Corniche Sea Room',
      nameAr: 'غرفة الكورنيش البحرية',
      type: 'STANDARD',
      descriptionFr: '28 m², vue sur les rochers des Aiguilles à Tabarka.',
      descriptionEn: '28 sqm, overlooking the Needles rock formations in Tabarka.',
      descriptionAr: '28 م²، إطلالة على صخور الإبر بطبرقة.',
      pricePerNightTnd: 195,
      maxGuests: 2,
      totalUnits: 6,
      amenities: ['wifi', 'ac', 'sea_view'],
      imageUrl: '/src/assets/images/room_luxury_suite_1797531934042.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const b1CheckIn = isoOffsetDays(12);
  const b1CheckOut = isoOffsetDays(15);

  const bookings: Booking[] = [
    {
      id: 'bkg_seed_1',
      reference: 'SH-TN-2026-1041',
      customerId: 'usr_customer_1',
      hotelId: 'htl_hammamet_1',
      roomId: 'rm_hammamet_deluxe',
      checkIn: b1CheckIn,
      checkOut: b1CheckOut,
      nights: 3,
      guests: 2,
      roomsCount: 1,
      extraServices: ['breakfast_buffet'],
      couponCode: 'TUNISIA15',
      subtotalTnd: 1260,
      extrasTnd: 270,
      discountTnd: 229.5,
      taxesTnd: 104.04,
      platformCommissionTnd: 156.06,
      ownerNetTnd: 1144.44,
      totalTnd: 1404.54,
      currency: 'TND',
      status: 'CONFIRMED',
      guestName: 'Amina Ben Ali',
      guestEmail: 'amina.benali@smarthotel.tn',
      guestPhone: '+21622450110',
      specialRequests: 'Chambre à l’étage supérieur si possible.',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'bkg_seed_2',
      reference: 'SH-TN-2026-0988',
      customerId: 'usr_customer_1',
      hotelId: 'htl_tunis_3',
      roomId: 'rm_tunis_heritage',
      checkIn: isoOffsetDays(-18),
      checkOut: isoOffsetDays(-16),
      nights: 2,
      guests: 2,
      roomsCount: 1,
      extraServices: [],
      subtotalTnd: 620,
      extrasTnd: 0,
      discountTnd: 0,
      taxesTnd: 49.6,
      platformCommissionTnd: 74.4,
      ownerNetTnd: 545.6,
      totalTnd: 669.6,
      currency: 'TND',
      status: 'COMPLETED',
      guestName: 'Amina Ben Ali',
      guestEmail: 'amina.benali@smarthotel.tn',
      guestPhone: '+21622450110',
      expiresAt: now,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const payments: Payment[] = [
    {
      id: 'pay_seed_1',
      bookingId: 'bkg_seed_1',
      customerId: 'usr_customer_1',
      provider: 'LOCAL_TUNISIA_ADAPTER',
      mode: 'test',
      providerSessionId: 'tn_pay_seed_1041',
      amountTnd: 1404.54,
      currency: 'TND',
      status: 'PAID',
      processedWebhookEventIds: ['evt_seed_1041'],
      refundedAmountTnd: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pay_seed_2',
      bookingId: 'bkg_seed_2',
      customerId: 'usr_customer_1',
      provider: 'LOCAL_TUNISIA_ADAPTER',
      mode: 'test',
      providerSessionId: 'tn_pay_seed_0988',
      amountTnd: 669.6,
      currency: 'TND',
      status: 'PAID',
      processedWebhookEventIds: ['evt_seed_0988'],
      refundedAmountTnd: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const payouts: HotelPayout[] = [
    {
      id: 'pyt_seed_1',
      hotelId: 'htl_hammamet_1',
      ownerId: 'usr_owner_1',
      bookingId: 'bkg_seed_1',
      grossTnd: 1300.5,
      commissionTnd: 156.06,
      netPayoutTnd: 1144.44,
      status: 'PENDING',
      createdAt: now,
    },
    {
      id: 'pyt_seed_2',
      hotelId: 'htl_tunis_3',
      ownerId: 'usr_owner_2',
      bookingId: 'bkg_seed_2',
      grossTnd: 620,
      commissionTnd: 74.4,
      netPayoutTnd: 545.6,
      status: 'SETTLED',
      createdAt: now,
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev_1',
      hotelId: 'htl_hammamet_1',
      customerId: 'usr_customer_1',
      customerName: 'Amina Ben Ali',
      rating: 5,
      comment:
        'Service irréprochable face au golfe de Hammamet, centre thalasso exceptionnel et petit-déjeuner tunisien généreux.',
      moderatedStatus: 'PUBLISHED',
      createdAt: now,
    },
    {
      id: 'rev_2',
      hotelId: 'htl_hammamet_1',
      customerId: 'usr_owner_2',
      customerName: 'Mehdi Khelifi',
      rating: 5,
      comment:
        'Architecture apaisante, piscine chauffée impeccable même en hors-saison. Réservation fluide en TND.',
      moderatedStatus: 'PUBLISHED',
      createdAt: now,
    },
    {
      id: 'rev_3',
      hotelId: 'htl_djerba_2',
      customerId: 'usr_customer_1',
      customerName: 'Nour Haddad',
      rating: 5,
      comment: 'Les coupoles blanches au coucher du soleil sont magiques, accès direct à Sidi Mahrez.',
      moderatedStatus: 'PUBLISHED',
      createdAt: now,
    },
    {
      id: 'rev_4',
      hotelId: 'htl_tunis_3',
      customerId: 'usr_customer_1',
      customerName: 'Amina Ben Ali',
      bookingId: 'bkg_seed_2',
      rating: 5,
      comment: 'Patio d’une sérénité rare au cœur de la Médina de Tunis. Accueil chaleureux.',
      moderatedStatus: 'PUBLISHED',
      createdAt: now,
    },
    {
      id: 'rev_5',
      hotelId: 'htl_tozeur_4',
      customerId: 'usr_customer_1',
      customerName: 'Youssef Bouazizi',
      rating: 5,
      comment: 'Une immersion saharienne luxueuse sans compromis sur le confort.',
      moderatedStatus: 'PUBLISHED',
      createdAt: now,
    },
    {
      id: 'rev_6',
      hotelId: 'htl_sousse_5',
      customerId: 'usr_customer_1',
      customerName: 'Inès Jaziri',
      rating: 4,
      comment: 'Idéal pour un séjour professionnel à Port El Kantaoui, connexion Wi-Fi très rapide.',
      moderatedStatus: 'PUBLISHED',
      createdAt: now,
    },
  ];

  const coupons: Coupon[] = [
    {
      id: 'cpn_1',
      code: 'TUNISIA15',
      discountPercent: 15,
      active: true,
      expiresAt: '2027-12-31T23:59:59Z',
      descriptionFr: '15% de réduction sur toutes les réservations côtières en TND.',
      descriptionEn: '15% off coastal hotel stays across Tunisia in TND.',
      descriptionAr: 'خصم 15% على جميع الحجوزات الساحلية بالدينار التونسي.',
    },
    {
      id: 'cpn_2',
      code: 'SAHARA10',
      discountPercent: 10,
      active: true,
      expiresAt: '2027-12-31T23:59:59Z',
      descriptionFr: '10% sur les retraites oasis et hôtels du Sud tunisien.',
      descriptionEn: '10% off desert oasis stays in southern Tunisia.',
      descriptionAr: 'خصم 10% على إقامات واحات الجنوب التونسي.',
    },
  ];

  const favorites: Favorite[] = [
    {
      id: 'fav_1',
      userId: 'usr_customer_1',
      hotelId: 'htl_djerba_2',
      createdAt: now,
    },
  ];

  const notifications: Notification[] = [
    {
      id: 'notif_1',
      userId: 'usr_customer_1',
      titleFr: 'Réservation confirmée SH-TN-2026-1041',
      titleEn: 'Booking confirmed SH-TN-2026-1041',
      titleAr: 'تم تأكيد الحجز SH-TN-2026-1041',
      bodyFr: 'Votre séjour à Dar Al-Bahr Resort & Thalasso est confirmé (1 404,54 TND).',
      bodyEn: 'Your stay at Dar Al-Bahr Resort & Thalasso is confirmed (1,404.54 TND).',
      bodyAr: 'تم تأكيد إقامتك في منتجع دار البحر بتكلفة 1,404.54 دينار تونسي.',
      type: 'BOOKING',
      read: false,
      createdAt: now,
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      actorId: 'usr_admin_1',
      actorRole: 'ADMIN',
      action: 'HOTEL_APPROVED',
      entityType: 'Hotel',
      entityId: 'htl_hammamet_1',
      metadata: { hotelName: 'Dar Al-Bahr Resort & Thalasso' },
      createdAt: now,
    },
    {
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      actorId: 'usr_customer_1',
      actorRole: 'CUSTOMER',
      action: 'PAYMENT_VERIFIED_WEBHOOK',
      entityType: 'Payment',
      entityId: 'pay_seed_1',
      metadata: { amountTnd: 1404.54, provider: 'LOCAL_TUNISIA_ADAPTER' },
      createdAt: now,
    },
  ];

  return {
    users,
    sessions: [],
    otps: [],
    hotels,
    rooms,
    bookings,
    payments,
    reviews,
    favorites,
    notifications,
    coupons,
    payouts,
    auditLogs,
    settings: {
      commissionRate: 0.12,
      taxRate: 0.08,
      bookingHoldMinutes: 25,
      activePaymentProvider: 'LOCAL_TUNISIA_ADAPTER',
      paymentMode: 'test',
    },
  };
}

export async function getStore(): Promise<SmartHotelStore> {
  if (storeInstance) return storeInstance;
  if (!initPromise) {
    initPromise = createSeedStore().then((s) => {
      storeInstance = s;
      return s;
    });
  }
  return initPromise;
}

export function appendAuditLog(
  store: SmartHotelStore,
  entry: Omit<AuditLog, 'id' | 'createdAt'>
): void {
  store.auditLogs.unshift({
    id: `aud_${crypto.randomBytes(5).toString('hex')}`,
    ...entry,
    createdAt: new Date().toISOString(),
  });
}
