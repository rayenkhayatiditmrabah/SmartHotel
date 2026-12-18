export type UserRole = 'CUSTOMER' | 'OWNER' | 'ADMIN';
export type Locale = 'fr' | 'en' | 'ar';
export type HotelStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type HotelCategory = 'RESORT' | 'BOUTIQUE' | 'HERITAGE' | 'DESERT' | 'BUSINESS';
export type RoomType = 'STANDARD' | 'DELUXE' | 'SUITE' | 'FAMILY' | 'VILLA';
export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED' | 'COMPLETED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PaymentProviderType = 'STRIPE_TEST' | 'LOCAL_TUNISIA_ADAPTER';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  emailVerified: boolean;
  phoneVerified: boolean;
  preferredLocale: Locale;
  createdAt: string;
}

export interface HotelImage {
  id: string;
  hotelId: string;
  url: string;
  caption: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Room {
  id: string;
  hotelId: string;
  nameFr: string;
  nameEn: string;
  nameAr: string;
  type: RoomType;
  descriptionFr: string;
  descriptionEn: string;
  descriptionAr: string;
  pricePerNightTnd: number;
  maxGuests: number;
  totalUnits: number;
  availableUnits?: number;
  amenities: string[];
  imageUrl: string;
  active: boolean;
}

export interface Hotel {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  city: string;
  region: string;
  address: string;
  category: HotelCategory;
  stars: number;
  descriptionFr: string;
  descriptionEn: string;
  descriptionAr: string;
  amenities: string[];
  images: HotelImage[];
  status: HotelStatus;
  rejectionReason?: string;
  ratingAverage: number;
  reviewCount: number;
  featured: boolean;
  startingPriceTnd?: number;
  availableRoomsCount?: number;
  rooms?: Room[];
}

export interface Booking {
  id: string;
  reference: string;
  customerId: string;
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  roomsCount: number;
  extraServices: string[];
  couponCode?: string;
  subtotalTnd: number;
  extrasTnd: number;
  discountTnd: number;
  taxesTnd: number;
  platformCommissionTnd: number;
  ownerNetTnd: number;
  totalTnd: number;
  currency: 'TND';
  status: BookingStatus;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
  expiresAt: string;
  createdAt: string;
  hotel?: Hotel;
  room?: Room;
  payment?: Payment;
  hotelName?: string;
  roomNameFr?: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  customerId: string;
  provider: PaymentProviderType;
  mode: 'test' | 'production';
  providerSessionId: string;
  amountTnd: number;
  currency: 'TND';
  status: PaymentStatus;
  refundedAmountTnd: number;
  createdAt: string;
}

export interface Review {
  id: string;
  hotelId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  moderatedStatus: 'PUBLISHED' | 'HIDDEN';
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  expiresAt: string;
  descriptionFr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  titleFr: string;
  titleEn: string;
  titleAr: string;
  bodyFr: string;
  bodyEn: string;
  bodyAr: string;
  type: 'BOOKING' | 'PAYMENT' | 'SECURITY' | 'SYSTEM';
  read: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}
