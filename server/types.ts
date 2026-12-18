export type UserRole = 'CUSTOMER' | 'OWNER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type HotelStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type HotelCategory = 'RESORT' | 'BOUTIQUE' | 'HERITAGE' | 'DESERT' | 'BUSINESS';
export type RoomType = 'STANDARD' | 'DELUXE' | 'SUITE' | 'FAMILY' | 'VILLA';
export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED' | 'COMPLETED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PaymentProviderType = 'STRIPE_TEST' | 'LOCAL_TUNISIA_ADAPTER';
export type Locale = 'fr' | 'en' | 'ar';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  preferredLocale: Locale;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  preferredLocale: Locale;
  createdAt: string;
}

export interface Session {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  userAgent: string;
  createdAt: string;
}

export interface OTPVerification {
  id: string;
  userId: string;
  channel: 'EMAIL' | 'SMS' | 'PASSWORD_RESET';
  target: string;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: string;
  consumedAt: string | null;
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
  createdAt: string;
  updatedAt: string;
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
  amenities: string[];
  imageUrl: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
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
  updatedAt: string;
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
  processedWebhookEventIds: string[];
  refundedAmountTnd: number;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  hotelId: string;
  customerId: string;
  customerName: string;
  bookingId?: string;
  rating: number;
  comment: string;
  moderatedStatus: 'PUBLISHED' | 'HIDDEN';
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  hotelId: string;
  createdAt: string;
}

export interface Notification {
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

export interface HotelPayout {
  id: string;
  hotelId: string;
  ownerId: string;
  bookingId: string;
  grossTnd: number;
  commissionTnd: number;
  netPayoutTnd: number;
  status: 'PENDING' | 'SETTLED';
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorRole: UserRole | 'SYSTEM';
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface PlatformSettings {
  commissionRate: number;
  taxRate: number;
  bookingHoldMinutes: number;
  activePaymentProvider: PaymentProviderType;
  paymentMode: 'test' | 'production';
}
