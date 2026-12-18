import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  phone: z.string().trim().min(8).max(20),
  password: z.string().min(8).max(120),
  role: z.enum(['CUSTOMER', 'OWNER']).default('CUSTOMER'),
  preferredLocale: z.enum(['fr', 'en', 'ar']).default('fr'),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
});

export const hotelCreateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  city: z.string().trim().min(2).max(60),
  region: z.string().trim().min(2).max(60),
  address: z.string().trim().min(5).max(180),
  category: z.enum(['RESORT', 'BOUTIQUE', 'HERITAGE', 'DESERT', 'BUSINESS']),
  stars: z.number().int().min(1).max(5),
  descriptionFr: z.string().trim().min(15).max(1200),
  descriptionEn: z.string().trim().min(15).max(1200),
  descriptionAr: z.string().trim().min(5).max(1200).optional(),
  amenities: z.array(z.string()).min(1),
});

export const roomCreateSchema = z.object({
  nameFr: z.string().trim().min(2).max(100),
  nameEn: z.string().trim().min(2).max(100),
  nameAr: z.string().trim().min(2).max(100).optional(),
  type: z.enum(['STANDARD', 'DELUXE', 'SUITE', 'FAMILY', 'VILLA']),
  descriptionFr: z.string().trim().min(5).max(600),
  descriptionEn: z.string().trim().min(5).max(600),
  descriptionAr: z.string().trim().min(2).max(600).optional(),
  pricePerNightTnd: z.number().positive().max(25000),
  maxGuests: z.number().int().min(1).max(12),
  totalUnits: z.number().int().min(1).max(200),
  amenities: z.array(z.string()).default(['wifi', 'ac']),
  imageUrl: z.string().trim().default('/assets/room-default.jpg'),
});

export const bookingCreateSchema = z.object({
  hotelId: z.string().min(1),
  roomId: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.number().int().min(1).max(12),
  roomsCount: z.number().int().min(1).max(5).default(1),
  extraServices: z.array(z.string()).default([]),
  couponCode: z.string().trim().optional(),
  guestName: z.string().trim().min(2).max(100),
  guestEmail: z.string().trim().email(),
  guestPhone: z.string().trim().min(8).max(20),
  specialRequests: z.string().max(400).optional(),
});
