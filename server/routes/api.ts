import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { appendAuditLog, getStore, toPublicUser } from '../data/store';
import {
  calculateAvailableUnits,
  calculateBookingTotals,
  calculateNights,
} from '../lib/pricing';
import {
  createRateLimiter,
  generateOtpCode,
  generateSessionToken,
  hashOtp,
  hashPassword,
  hashToken,
  verifyOtpHash,
  verifyPassword,
} from '../lib/security';
import {
  createNotificationRecord,
  dispatchEmailIfConfigured,
  dispatchSmsOtpIfConfigured,
  verifyTwilioOtp,
} from '../services/notification.service';
import {
  getPaymentProvider,
  signTestWebhookPayload,
} from '../services/payment.service';
import type { PublicUser, UserRole } from '../types';

interface AuthedRequest extends Request {
  currentUser?: PublicUser;
  sessionId?: string;
}

const SESSION_COOKIE_NAME = 'smarthotel_session';
const authRateLimiter = createRateLimiter(30, 60 * 1000);
const otpRateLimiter = createRateLimiter(12, 60 * 1000);

// In-memory booking mutex to serialize availability check + insert safely
let bookingMutex = Promise.resolve();
function withBookingLock<T>(task: () => Promise<T>): Promise<T> {
  const next = bookingMutex.then(task, task);
  bookingMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) result[key] = val;
  }
  return result;
}

function extractSessionToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(res: Response, rawToken: string, maxAgeMs: number): void {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
    isProd ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isProd) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response): void {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isProd ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isProd) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function resolveAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const raw = extractSessionToken(req);
    if (!raw) return next();
    const store = await getStore();
    const tokenHash = hashToken(raw);
    const session = store.sessions.find(
      (s) =>
        s.tokenHash === tokenHash &&
        !s.revokedAt &&
        new Date(s.expiresAt).getTime() > Date.now()
    );
    if (!session) return next();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user || user.status === 'SUSPENDED') return next();
    req.currentUser = toPublicUser(user);
    req.sessionId = session.id;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(roles?: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
    }
    if (roles && !roles.includes(req.currentUser.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient permissions' },
      });
    }
    return next();
  };
}

function sendError(res: Response, status: number, code: string, message: string, details?: unknown) {
  return res.status(status).json({
    success: false,
    error: { code, message, ...(details ? { details } : {}) },
  });
}

export function createApiRouter() {
  const router = express.Router();
  router.use(resolveAuth);

  // Health
  router.get('/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'SmartHotel API',
        currency: 'TND',
        timestamp: new Date().toISOString(),
      },
    });
  });

  // ------------------------------------------------------------------
  // AUTHENTICATION APIs
  // ------------------------------------------------------------------
  const registerSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    phone: z.string().trim().min(8).max(20),
    password: z.string().min(8).max(120),
    role: z.enum(['CUSTOMER', 'OWNER']).optional(),
    preferredLocale: z.enum(['fr', 'en', 'ar']).optional(),
  });

  router.post('/auth/register', async (req: AuthedRequest, res) => {
    const rl = authRateLimiter(req.ip || 'global');
    if (!rl.allowed) return sendError(res, 429, 'RATE_LIMITED', 'Too many requests');

    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid registration payload', parsed.error.flatten());
    }

    const store = await getStore();
    const emailLower = parsed.data.email.toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
      return sendError(res, 409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }

    const now = new Date().toISOString();
    const passwordHash = await hashPassword(parsed.data.password);
    const userId = `usr_${crypto.randomBytes(6).toString('hex')}`;
    const user = {
      id: userId,
      name: parsed.data.name,
      email: emailLower,
      phone: parsed.data.phone,
      passwordHash,
      role: (parsed.data.role || 'CUSTOMER') as UserRole,
      status: 'ACTIVE' as const,
      emailVerified: false,
      phoneVerified: false,
      preferredLocale: parsed.data.preferredLocale || 'fr',
      createdAt: now,
      updatedAt: now,
    };
    const otpCode = generateOtpCode();
    try {
      await dispatchEmailIfConfigured({
        to: user.email,
        subject: 'SmartHotel — Code de vérification Email',
        html: `<p>Votre code SmartHotel : <strong>${otpCode}</strong></p>`,
      });
    } catch (error) {
      return sendError(
        res,
        503,
        'EMAIL_DELIVERY_FAILED',
        error instanceof Error ? error.message : 'Email delivery failed'
      );
    }
    store.users.push(user);
    store.otps.push({
      id: `otp_${crypto.randomBytes(5).toString('hex')}`,
      userId,
      channel: 'EMAIL',
      target: emailLower,
      codeHash: hashOtp(otpCode, emailLower),
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      consumedAt: null,
      createdAt: now,
    });

    const { raw, hash } = generateSessionToken();
    const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
    store.sessions.push({
      id: `ses_${crypto.randomBytes(5).toString('hex')}`,
      userId,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + maxAgeMs).toISOString(),
      revokedAt: null,
      userAgent: String(req.headers['user-agent'] || 'web'),
      createdAt: now,
    });

    setSessionCookie(res, raw, maxAgeMs);
    appendAuditLog(store, {
      actorId: userId,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: userId,
      metadata: { role: user.role },
    });

    return res.status(201).json({
      success: true,
      data: {
        user: toPublicUser(user),
        token: raw,
      },
    });
  });

  const loginSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
    rememberMe: z.boolean().optional(),
  });

  router.post('/auth/login', async (req: AuthedRequest, res) => {
    const rl = authRateLimiter(req.ip || 'global');
    if (!rl.allowed) return sendError(res, 429, 'RATE_LIMITED', 'Too many login attempts');

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Email and password are required');
    }

    const store = await getStore();
    const user = store.users.find(
      (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase()
    );
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    if (user.status === 'SUSPENDED') {
      return sendError(res, 403, 'ACCOUNT_SUSPENDED', 'Account has been suspended');
    }

    const { raw, hash } = generateSessionToken();
    const maxAgeMs = (parsed.data.rememberMe ? 30 : 2) * 24 * 60 * 60 * 1000;
    store.sessions.push({
      id: `ses_${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + maxAgeMs).toISOString(),
      revokedAt: null,
      userAgent: String(req.headers['user-agent'] || 'web'),
      createdAt: new Date().toISOString(),
    });

    setSessionCookie(res, raw, maxAgeMs);
    appendAuditLog(store, {
      actorId: user.id,
      actorRole: user.role,
      action: 'USER_LOGGED_IN',
      entityType: 'User',
      entityId: user.id,
      metadata: {},
    });

    return res.json({
      success: true,
      data: { user: toPublicUser(user), token: raw },
    });
  });

  router.post('/auth/logout', async (req: AuthedRequest, res) => {
    const store = await getStore();
    if (req.sessionId) {
      const ses = store.sessions.find((s) => s.id === req.sessionId);
      if (ses) ses.revokedAt = new Date().toISOString();
    }
    clearSessionCookie(res);
    return res.json({ success: true, data: { loggedOut: true } });
  });

  router.get('/auth/me', async (req: AuthedRequest, res) => {
    if (!req.currentUser) {
      return res.json({ success: true, data: { user: null } });
    }
    return res.json({ success: true, data: { user: req.currentUser } });
  });

  router.patch('/auth/profile', requireAuth(), async (req: AuthedRequest, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(80).optional(),
      phone: z.string().trim().min(8).max(20).optional(),
      preferredLocale: z.enum(['fr', 'en', 'ar']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid profile data');
    }
    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id);
    if (!user) return sendError(res, 404, 'NOT_FOUND', 'User not found');

    if (parsed.data.name) user.name = parsed.data.name;
    if (parsed.data.phone && parsed.data.phone !== user.phone) {
      user.phone = parsed.data.phone;
      user.phoneVerified = false;
    }
    if (parsed.data.preferredLocale) user.preferredLocale = parsed.data.preferredLocale;
    user.updatedAt = new Date().toISOString();

    return res.json({ success: true, data: { user: toPublicUser(user) } });
  });

  router.post('/auth/send-email-otp', requireAuth(), async (req: AuthedRequest, res) => {
    const rl = otpRateLimiter(req.currentUser!.id);
    if (!rl.allowed) return sendError(res, 429, 'RATE_LIMITED', 'Too many OTP requests');

    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id)!;
    const otpCode = generateOtpCode();
    try {
      await dispatchEmailIfConfigured({
        to: user.email,
        subject: 'SmartHotel — Email Verification OTP',
        html: `<p>Votre code SmartHotel : <strong>${otpCode}</strong></p>`,
      });
    } catch (error) {
      return sendError(
        res,
        503,
        'EMAIL_DELIVERY_FAILED',
        error instanceof Error ? error.message : 'Email delivery failed'
      );
    }
    store.otps.push({
      id: `otp_${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      channel: 'EMAIL',
      target: user.email,
      codeHash: hashOtp(otpCode, user.email),
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      consumedAt: null,
      createdAt: new Date().toISOString(),
    });
    return res.json({ success: true, data: { sent: true } });
  });

  router.post('/auth/verify-email-otp', requireAuth(), async (req: AuthedRequest, res) => {
    const parsed = z.object({ code: z.string().trim().length(6) }).safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', '6-digit OTP code required');

    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id)!;
    const otp = [...store.otps]
      .reverse()
      .find(
        (o) =>
          o.userId === user.id &&
          o.channel === 'EMAIL' &&
          !o.consumedAt &&
          new Date(o.expiresAt).getTime() > Date.now()
      );
    if (!otp) return sendError(res, 400, 'OTP_EXPIRED', 'No active email OTP found');
    if (otp.attempts >= otp.maxAttempts) {
      return sendError(res, 429, 'OTP_LOCKED', 'Maximum OTP verification attempts reached');
    }
    otp.attempts += 1;
    if (!verifyOtpHash(parsed.data.code, user.email, otp.codeHash)) {
      return sendError(res, 400, 'OTP_INVALID', 'Incorrect verification code');
    }
    otp.consumedAt = new Date().toISOString();
    user.emailVerified = true;
    user.updatedAt = new Date().toISOString();
    return res.json({ success: true, data: { user: toPublicUser(user) } });
  });

  router.post('/auth/send-phone-otp', requireAuth(), async (req: AuthedRequest, res) => {
    const rl = otpRateLimiter(req.currentUser!.id);
    if (!rl.allowed) return sendError(res, 429, 'RATE_LIMITED', 'Too many SMS OTP requests');

    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id)!;
    const otpCode = generateOtpCode();
    try {
      await dispatchSmsOtpIfConfigured({ phone: user.phone });
    } catch (error) {
      return sendError(
        res,
        503,
        'SMS_DELIVERY_FAILED',
        error instanceof Error ? error.message : 'SMS delivery failed'
      );
    }
    store.otps.push({
      id: `otp_${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      channel: 'SMS',
      target: user.phone,
      codeHash: hashOtp(otpCode, user.phone),
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      consumedAt: null,
      createdAt: new Date().toISOString(),
    });
    return res.json({ success: true, data: { sent: true } });
  });

  router.post('/auth/verify-phone-otp', requireAuth(), async (req: AuthedRequest, res) => {
    const parsed = z.object({ code: z.string().trim().length(6) }).safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', '6-digit OTP code required');

    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id)!;
    const otp = [...store.otps]
      .reverse()
      .find(
        (o) =>
          o.userId === user.id &&
          o.channel === 'SMS' &&
          !o.consumedAt &&
          new Date(o.expiresAt).getTime() > Date.now()
      );
    if (!otp) return sendError(res, 400, 'OTP_EXPIRED', 'No active SMS OTP found');
    if (otp.attempts >= otp.maxAttempts) {
      return sendError(res, 429, 'OTP_LOCKED', 'Maximum SMS OTP attempts reached');
    }
    otp.attempts += 1;
    let isApproved: boolean;
    try {
      isApproved = await verifyTwilioOtp({ phone: user.phone, code: parsed.data.code });
    } catch (error) {
      return sendError(
        res,
        503,
        'SMS_VERIFICATION_FAILED',
        error instanceof Error ? error.message : 'SMS verification failed'
      );
    }
    if (!isApproved) return sendError(res, 400, 'OTP_INVALID', 'Incorrect SMS verification code');
    otp.consumedAt = new Date().toISOString();
    user.phoneVerified = true;
    user.updatedAt = new Date().toISOString();
    return res.json({ success: true, data: { user: toPublicUser(user) } });
  });

  router.post('/auth/forgot-password', async (req, res) => {
    const parsed = z.object({ email: z.string().trim().email() }).safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Valid email required');

    const store = await getStore();
    const emailLower = parsed.data.email.toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === emailLower);
    if (user) {
      const code = generateOtpCode();
      try {
        await dispatchEmailIfConfigured({
          to: emailLower,
          subject: 'SmartHotel — Réinitialisation du mot de passe',
          html: `<p>Code de réinitialisation : <strong>${code}</strong></p>`,
        });
      } catch (error) {
        return sendError(
          res,
          503,
          'EMAIL_DELIVERY_FAILED',
          error instanceof Error ? error.message : 'Email delivery failed'
        );
      }
      store.otps.push({
        id: `otp_${crypto.randomBytes(5).toString('hex')}`,
        userId: user.id,
        channel: 'PASSWORD_RESET',
        target: emailLower,
        codeHash: hashOtp(code, emailLower),
        attempts: 0,
        maxAttempts: 5,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        consumedAt: null,
        createdAt: new Date().toISOString(),
      });
    }
    return res.json({
      success: true,
      data: {
        message: 'If this email is registered, a reset code has been sent.',
      },
    });
  });

  router.post('/auth/reset-password', async (req, res) => {
    const parsed = z
      .object({
        email: z.string().trim().email(),
        code: z.string().trim().length(6),
        newPassword: z.string().min(8).max(120),
      })
      .safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid reset payload');

    const store = await getStore();
    const emailLower = parsed.data.email.toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === emailLower);
    if (!user) return sendError(res, 400, 'RESET_INVALID', 'Invalid reset request');

    const otp = [...store.otps]
      .reverse()
      .find(
        (o) =>
          o.userId === user.id &&
          o.channel === 'PASSWORD_RESET' &&
          !o.consumedAt &&
          new Date(o.expiresAt).getTime() > Date.now()
      );
    if (!otp || otp.attempts >= otp.maxAttempts) {
      return sendError(res, 400, 'OTP_INVALID', 'Invalid or expired reset code');
    }
    otp.attempts += 1;
    if (!verifyOtpHash(parsed.data.code, emailLower, otp.codeHash)) {
      return sendError(res, 400, 'OTP_INVALID', 'Incorrect reset code');
    }
    otp.consumedAt = new Date().toISOString();
    user.passwordHash = await hashPassword(parsed.data.newPassword);
    user.updatedAt = new Date().toISOString();

    // Revoke all existing sessions on password reset
    for (const s of store.sessions) {
      if (s.userId === user.id && !s.revokedAt) s.revokedAt = new Date().toISOString();
    }

    return res.json({ success: true, data: { reset: true } });
  });

  // ------------------------------------------------------------------
  // PUBLIC & HOTEL APIs
  // ------------------------------------------------------------------
  router.get('/hotels', async (req, res) => {
    const store = await getStore();
    const q = String(req.query.q || '').trim().toLowerCase();
    const city = String(req.query.city || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toUpperCase();
    const roomType = String(req.query.roomType || '').trim().toUpperCase();
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || 999999);
    const minRating = Number(req.query.minRating || 0);
    const guests = Number(req.query.guests || 1);
    const roomsReq = Number(req.query.rooms || 1);
    const checkIn = String(req.query.checkIn || '');
    const checkOut = String(req.query.checkOut || '');
    const amenity = String(req.query.amenity || '').trim().toLowerCase();
    const sortBy = String(req.query.sort || 'featured');
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));

    const approvedHotels = store.hotels.filter((h) => h.status === 'APPROVED');

    const enriched = approvedHotels
      .map((hotel) => {
        const hotelRooms = store.rooms.filter((r) => r.hotelId === hotel.id && r.active);
        const matchingRooms = hotelRooms.filter((room) => {
          if (room.maxGuests < guests) return false;
          if (roomType && room.type !== roomType) return false;
          if (checkIn && checkOut) {
            const avail = calculateAvailableUnits(
              room.id,
              room.totalUnits,
              store.bookings,
              checkIn,
              checkOut
            );
            if (avail < roomsReq) return false;
          }
          return true;
        });
        const prices = matchingRooms.map((r) => r.pricePerNightTnd);
        const startingPriceTnd = prices.length ? Math.min(...prices) : 0;
        return {
          ...hotel,
          startingPriceTnd,
          availableRoomsCount: matchingRooms.length,
          rooms: hotelRooms,
        };
      })
      .filter((item) => {
        if (item.availableRoomsCount === 0) return false;
        if (
          q &&
          !`${item.name} ${item.city} ${item.region} ${item.descriptionFr} ${item.descriptionEn}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        if (city && !item.city.toLowerCase().includes(city)) return false;
        if (category && item.category !== category) return false;
        if (item.startingPriceTnd < minPrice || item.startingPriceTnd > maxPrice) return false;
        if (item.ratingAverage < minRating) return false;
        if (amenity && !item.amenities.includes(amenity)) return false;
        return true;
      });

    enriched.sort((a, b) => {
      if (sortBy === 'price_asc') return a.startingPriceTnd - b.startingPriceTnd;
      if (sortBy === 'price_desc') return b.startingPriceTnd - a.startingPriceTnd;
      if (sortBy === 'rating_desc') return b.ratingAverage - a.ratingAverage;
      return Number(b.featured) - Number(a.featured) || b.ratingAverage - a.ratingAverage;
    });

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = enriched.slice((page - 1) * limit, page * limit);

    return res.json({
      success: true,
      data: {
        items,
        pagination: { page, limit, total, totalPages },
        coupons: store.coupons.filter((c) => c.active),
      },
    });
  });

  router.get('/hotels/:id', async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotel = store.hotels.find(
      (h) => h.id === req.params.id || h.slug === req.params.id
    );
    if (!hotel) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');

    const isPrivileged =
      req.currentUser?.role === 'ADMIN' || req.currentUser?.id === hotel.ownerId;
    if (hotel.status !== 'APPROVED' && !isPrivileged) {
      return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not available');
    }

    const checkIn = String(req.query.checkIn || '');
    const checkOut = String(req.query.checkOut || '');

    const rooms = store.rooms
      .filter((r) => r.hotelId === hotel.id && (r.active || isPrivileged))
      .map((room) => ({
        ...room,
        availableUnits:
          checkIn && checkOut
            ? calculateAvailableUnits(room.id, room.totalUnits, store.bookings, checkIn, checkOut)
            : room.totalUnits,
      }));

    const reviews = store.reviews.filter(
      (rev) => rev.hotelId === hotel.id && rev.moderatedStatus === 'PUBLISHED'
    );

    const startingPriceTnd = rooms.length
      ? Math.min(...rooms.map((r) => r.pricePerNightTnd))
      : 0;

    return res.json({
      success: true,
      data: { hotel: { ...hotel, startingPriceTnd }, rooms, reviews },
    });
  });

  const hotelCreateSchema = z.object({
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
    imageUrl: z.string().trim().min(1).optional(),
  });

  router.post('/hotels', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const parsed = hotelCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid hotel payload', parsed.error.flatten());
    }
    const store = await getStore();
    const id = `htl_${crypto.randomBytes(5).toString('hex')}`;
    const now = new Date().toISOString();
    const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(-4)}`;
    const primaryUrl =
      parsed.data.imageUrl && !parsed.data.imageUrl.startsWith('javascript:')
        ? parsed.data.imageUrl
        : '/src/assets/images/hotel_djerba_palace_1797531933444.jpg';

    const hotel = {
      id,
      ownerId: req.currentUser!.id,
      name: parsed.data.name,
      slug,
      city: parsed.data.city,
      region: parsed.data.region,
      address: parsed.data.address,
      category: parsed.data.category,
      stars: parsed.data.stars,
      descriptionFr: parsed.data.descriptionFr,
      descriptionEn: parsed.data.descriptionEn,
      descriptionAr: parsed.data.descriptionAr || parsed.data.descriptionFr,
      amenities: parsed.data.amenities,
      images: [
        {
          id: `img_${crypto.randomBytes(4).toString('hex')}`,
          hotelId: id,
          url: primaryUrl,
          caption: parsed.data.name,
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      status: req.currentUser!.role === 'ADMIN' ? ('APPROVED' as const) : ('PENDING_APPROVAL' as const),
      ratingAverage: 0,
      reviewCount: 0,
      featured: false,
      createdAt: now,
      updatedAt: now,
    };

    store.hotels.unshift(hotel);
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: req.currentUser!.role,
      action: 'HOTEL_CREATED',
      entityType: 'Hotel',
      entityId: id,
      metadata: { name: hotel.name, city: hotel.city },
    });

    return res.status(201).json({ success: true, data: { hotel } });
  });

  router.patch('/hotels/:id', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotel = store.hotels.find((h) => h.id === req.params.id);
    if (!hotel) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');
    if (req.currentUser!.role !== 'ADMIN' && hotel.ownerId !== req.currentUser!.id) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not own this hotel');
    }

    const patchSchema = hotelCreateSchema.partial();
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid hotel update');

    Object.assign(hotel, parsed.data, { updatedAt: new Date().toISOString() });
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: req.currentUser!.role,
      action: 'HOTEL_UPDATED',
      entityType: 'Hotel',
      entityId: hotel.id,
      metadata: { name: hotel.name },
    });

    return res.json({ success: true, data: { hotel } });
  });

  router.delete('/hotels/:id', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const idx = store.hotels.findIndex((h) => h.id === req.params.id);
    if (idx === -1) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');
    const hotel = store.hotels[idx];
    if (req.currentUser!.role !== 'ADMIN' && hotel.ownerId !== req.currentUser!.id) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not own this hotel');
    }
    store.hotels.splice(idx, 1);
    store.rooms = store.rooms.filter((r) => r.hotelId !== hotel.id);
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: req.currentUser!.role,
      action: 'HOTEL_DELETED',
      entityType: 'Hotel',
      entityId: hotel.id,
      metadata: { name: hotel.name },
    });
    return res.json({ success: true, data: { deleted: true } });
  });

  // ------------------------------------------------------------------
  // ROOM APIs
  // ------------------------------------------------------------------
  router.get('/hotels/:id/rooms', async (req, res) => {
    const store = await getStore();
    const rooms = store.rooms.filter((r) => r.hotelId === req.params.id);
    return res.json({ success: true, data: { rooms } });
  });

  const roomCreateSchema = z.object({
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
    imageUrl: z.string().trim().optional(),
  });

  router.post('/hotels/:id/rooms', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotel = store.hotels.find((h) => h.id === req.params.id);
    if (!hotel) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');
    if (req.currentUser!.role !== 'ADMIN' && hotel.ownerId !== req.currentUser!.id) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not own this hotel');
    }

    const parsed = roomCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid room payload', parsed.error.flatten());
    }
    const now = new Date().toISOString();
    const room = {
      id: `rm_${crypto.randomBytes(5).toString('hex')}`,
      hotelId: hotel.id,
      nameFr: parsed.data.nameFr,
      nameEn: parsed.data.nameEn,
      nameAr: parsed.data.nameAr || parsed.data.nameFr,
      type: parsed.data.type,
      descriptionFr: parsed.data.descriptionFr,
      descriptionEn: parsed.data.descriptionEn,
      descriptionAr: parsed.data.descriptionAr || parsed.data.descriptionFr,
      pricePerNightTnd: parsed.data.pricePerNightTnd,
      maxGuests: parsed.data.maxGuests,
      totalUnits: parsed.data.totalUnits,
      amenities: parsed.data.amenities,
      imageUrl: parsed.data.imageUrl || '/src/assets/images/room_luxury_suite_1797531934042.jpg',
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    store.rooms.push(room);
    return res.status(201).json({ success: true, data: { room } });
  });

  router.get('/rooms/:id', async (req, res) => {
    const store = await getStore();
    const room = store.rooms.find((r) => r.id === req.params.id);
    if (!room) return sendError(res, 404, 'ROOM_NOT_FOUND', 'Room not found');
    const hotel = store.hotels.find((h) => h.id === room.hotelId);
    return res.json({ success: true, data: { room, hotel } });
  });

  router.patch('/rooms/:id', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const room = store.rooms.find((r) => r.id === req.params.id);
    if (!room) return sendError(res, 404, 'ROOM_NOT_FOUND', 'Room not found');
    const hotel = store.hotels.find((h) => h.id === room.hotelId);
    if (!hotel || (req.currentUser!.role !== 'ADMIN' && hotel.ownerId !== req.currentUser!.id)) {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized to modify this room');
    }

    const parsed = roomCreateSchema.partial().extend({ active: z.boolean().optional() }).safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid room update');
    Object.assign(room, parsed.data, { updatedAt: new Date().toISOString() });
    return res.json({ success: true, data: { room } });
  });

  router.delete('/rooms/:id', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const idx = store.rooms.findIndex((r) => r.id === req.params.id);
    if (idx === -1) return sendError(res, 404, 'ROOM_NOT_FOUND', 'Room not found');
    const room = store.rooms[idx];
    const hotel = store.hotels.find((h) => h.id === room.hotelId);
    if (!hotel || (req.currentUser!.role !== 'ADMIN' && hotel.ownerId !== req.currentUser!.id)) {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized to delete this room');
    }
    store.rooms.splice(idx, 1);
    return res.json({ success: true, data: { deleted: true } });
  });

  // ------------------------------------------------------------------
  // BOOKING APIs (with server-side availability + pricing + mutex)
  // ------------------------------------------------------------------
  router.get('/bookings', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const bookings = store.bookings
      .filter((b) =>
        req.currentUser!.role === 'ADMIN' ? true : b.customerId === req.currentUser!.id
      )
      .map((b) => ({
        ...b,
        hotel: store.hotels.find((h) => h.id === b.hotelId),
        room: store.rooms.find((r) => r.id === b.roomId),
        payment: store.payments.find((p) => p.bookingId === b.id),
      }));
    return res.json({ success: true, data: { bookings } });
  });

  router.get('/bookings/:id', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const booking = store.bookings.find((b) => b.id === req.params.id);
    if (!booking) return sendError(res, 404, 'BOOKING_NOT_FOUND', 'Booking not found');
    const hotel = store.hotels.find((h) => h.id === booking.hotelId);
    const isOwnerOfHotel = hotel?.ownerId === req.currentUser!.id;
    if (
      req.currentUser!.role !== 'ADMIN' &&
      booking.customerId !== req.currentUser!.id &&
      !isOwnerOfHotel
    ) {
      return sendError(res, 403, 'FORBIDDEN', 'Access denied');
    }
    return res.json({
      success: true,
      data: {
        booking,
        hotel,
        room: store.rooms.find((r) => r.id === booking.roomId),
        payment: store.payments.find((p) => p.bookingId === booking.id),
      },
    });
  });

  const bookingCreateSchema = z.object({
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

  router.post('/bookings', requireAuth(), async (req: AuthedRequest, res) => {
    const parsed = bookingCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid booking payload', parsed.error.flatten());
    }

    const result = await withBookingLock(async () => {
      const store = await getStore();
      const hotel = store.hotels.find(
        (h) => h.id === parsed.data.hotelId && h.status === 'APPROVED'
      );
      if (!hotel) return { error: { status: 404, code: 'HOTEL_NOT_FOUND', message: 'Hotel not available' } };

      const room = store.rooms.find(
        (r) => r.id === parsed.data.roomId && r.hotelId === hotel.id && r.active
      );
      if (!room) return { error: { status: 404, code: 'ROOM_NOT_FOUND', message: 'Room not available' } };

      if (parsed.data.guests > room.maxGuests * parsed.data.roomsCount) {
        return {
          error: {
            status: 400,
            code: 'GUEST_CAPACITY_EXCEEDED',
            message: `Max guests per unit is ${room.maxGuests}`,
          },
        };
      }

      let nights: number;
      try {
        nights = calculateNights(parsed.data.checkIn, parsed.data.checkOut);
      } catch (err) {
        return {
          error: {
            status: 400,
            code: 'INVALID_DATES',
            message: err instanceof Error ? err.message : 'Invalid dates',
          },
        };
      }

      const availableUnits = calculateAvailableUnits(
        room.id,
        room.totalUnits,
        store.bookings,
        parsed.data.checkIn,
        parsed.data.checkOut
      );
      if (availableUnits < parsed.data.roomsCount) {
        return {
          error: {
            status: 409,
            code: 'ROOM_UNAVAILABLE',
            message: 'Selected dates are no longer available for the requested room count',
          },
        };
      }

      let couponDiscountPercent = 0;
      let appliedCoupon: string | undefined;
      if (parsed.data.couponCode) {
        const coupon = store.coupons.find(
          (c) =>
            c.code.toUpperCase() === parsed.data.couponCode!.toUpperCase() &&
            c.active &&
            new Date(c.expiresAt).getTime() > Date.now()
        );
        if (coupon) {
          couponDiscountPercent = coupon.discountPercent;
          appliedCoupon = coupon.code;
        }
      }

      const totals = calculateBookingTotals({
        pricePerNightTnd: room.pricePerNightTnd,
        nights,
        roomsCount: parsed.data.roomsCount,
        guests: parsed.data.guests,
        extraServices: parsed.data.extraServices,
        couponDiscountPercent,
        taxRate: store.settings.taxRate,
        commissionRate: store.settings.commissionRate,
      });

      const now = new Date();
      const expiresAt = new Date(
        now.getTime() + store.settings.bookingHoldMinutes * 60 * 1000
      ).toISOString();

      const booking = {
        id: `bkg_${crypto.randomBytes(6).toString('hex')}`,
        reference: `SH-TN-2026-${crypto.randomInt(1000, 9999)}`,
        customerId: req.currentUser!.id,
        hotelId: hotel.id,
        roomId: room.id,
        checkIn: parsed.data.checkIn,
        checkOut: parsed.data.checkOut,
        nights,
        guests: parsed.data.guests,
        roomsCount: parsed.data.roomsCount,
        extraServices: parsed.data.extraServices,
        couponCode: appliedCoupon,
        ...totals,
        currency: 'TND' as const,
        status: 'PENDING_PAYMENT' as const,
        guestName: parsed.data.guestName,
        guestEmail: parsed.data.guestEmail,
        guestPhone: parsed.data.guestPhone,
        specialRequests: parsed.data.specialRequests,
        expiresAt,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };

      store.bookings.unshift(booking);
      appendAuditLog(store, {
        actorId: req.currentUser!.id,
        actorRole: req.currentUser!.role,
        action: 'BOOKING_CREATED_PENDING',
        entityType: 'Booking',
        entityId: booking.id,
        metadata: { reference: booking.reference, totalTnd: booking.totalTnd },
      });

      return { booking };
    });

    if ('error' in result && result.error) {
      return sendError(res, result.error.status, result.error.code, result.error.message);
    }

    return res.status(201).json({ success: true, data: { booking: result.booking } });
  });

  router.patch('/bookings/:id/cancel', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const booking = store.bookings.find((b) => b.id === req.params.id);
    if (!booking) return sendError(res, 404, 'BOOKING_NOT_FOUND', 'Booking not found');
    const hotel = store.hotels.find((h) => h.id === booking.hotelId);
    const isOwner = hotel?.ownerId === req.currentUser!.id;
    if (
      req.currentUser!.role !== 'ADMIN' &&
      booking.customerId !== req.currentUser!.id &&
      !isOwner
    ) {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized to cancel this booking');
    }
    if (booking.status === 'CANCELLED') {
      return sendError(res, 400, 'ALREADY_CANCELLED', 'Booking is already cancelled');
    }

    booking.status = 'CANCELLED';
    booking.updatedAt = new Date().toISOString();

    const payment = store.payments.find((p) => p.bookingId === booking.id && p.status === 'PAID');
    if (payment) {
      const provider = getPaymentProvider(payment.provider);
      const refund = await provider.refundPayment(payment, payment.amountTnd);
      if (refund.refunded) {
        payment.status = 'REFUNDED';
        payment.refundedAmountTnd = refund.refundedAmountTnd;
        payment.updatedAt = new Date().toISOString();
      }
    }

    store.notifications.unshift(
      createNotificationRecord({
        userId: booking.customerId,
        type: 'BOOKING',
        titleFr: `Annulation confirmée (${booking.reference})`,
        titleEn: `Cancellation confirmed (${booking.reference})`,
        titleAr: `تم تأكيد الإلغاء (${booking.reference})`,
        bodyFr: 'Votre réservation a été annulée et le remboursement TND a été initié.',
        bodyEn: 'Your booking was cancelled and your TND refund has been initiated.',
        bodyAr: 'تم إلغاء الحجز وبدء إجراءات الاسترداد بالدينار التونسي.',
      })
    );

    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: req.currentUser!.role,
      action: 'BOOKING_CANCELLED',
      entityType: 'Booking',
      entityId: booking.id,
      metadata: { reference: booking.reference },
    });

    return res.json({ success: true, data: { booking } });
  });

  // ------------------------------------------------------------------
  // PAYMENT APIs (Provider abstraction + Verified Webhooks + Idempotency)
  // ------------------------------------------------------------------
  router.post('/payments/create-checkout', requireAuth(), async (req: AuthedRequest, res) => {
    const schema = z.object({
      bookingId: z.string().min(1),
      provider: z.enum(['LOCAL_TUNISIA_ADAPTER', 'STRIPE_TEST']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid checkout request');

    const store = await getStore();
    const booking = store.bookings.find((b) => b.id === parsed.data.bookingId);
    if (!booking) return sendError(res, 404, 'BOOKING_NOT_FOUND', 'Booking not found');
    if (booking.customerId !== req.currentUser!.id && req.currentUser!.role !== 'ADMIN') {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized checkout access');
    }
    if (booking.status !== 'PENDING_PAYMENT') {
      return sendError(res, 400, 'INVALID_BOOKING_STATUS', 'Booking is not awaiting payment');
    }

    const provider = getPaymentProvider(parsed.data.provider || store.settings.activePaymentProvider);
    const baseUrl = process.env.APP_URL || 'http://localhost:3000';
    const sessionOut = await provider.createCheckoutSession({
      bookingId: booking.id,
      bookingReference: booking.reference,
      amountTnd: booking.totalTnd,
      customerEmail: booking.guestEmail,
      returnUrl: `${baseUrl}/dashboard`,
      cancelUrl: `${baseUrl}/hotels/${booking.hotelId}`,
    });

    const now = new Date().toISOString();
    const payment = {
      id: `pay_${crypto.randomBytes(6).toString('hex')}`,
      bookingId: booking.id,
      customerId: booking.customerId,
      provider: sessionOut.provider,
      mode: sessionOut.mode,
      providerSessionId: sessionOut.providerSessionId,
      amountTnd: booking.totalTnd,
      currency: 'TND' as const,
      status: 'PENDING' as const,
      processedWebhookEventIds: [],
      refundedAmountTnd: 0,
      createdAt: now,
      updatedAt: now,
    };
    store.payments.unshift(payment);

    // For test-mode gateway sandbox verification, generate an authenticated test webhook signature
    // so the sandbox checkout dialog can invoke the real HMAC-verified /api/payments/webhook flow
    const testWebhookPayload =
      sessionOut.mode === 'test'
        ? {
            eventId: `evt_${crypto.randomBytes(6).toString('hex')}`,
            providerSessionId: sessionOut.providerSessionId,
            bookingId: booking.id,
            eventType: 'payment.succeeded' as const,
          }
        : undefined;
    const testWebhookSignature = testWebhookPayload
      ? signTestWebhookPayload(JSON.stringify(testWebhookPayload))
      : undefined;

    return res.status(201).json({
      success: true,
      data: {
        payment,
        checkout: sessionOut,
        sandboxWebhookHelper: testWebhookPayload
          ? { payload: testWebhookPayload, signature: testWebhookSignature }
          : undefined,
      },
    });
  });

  router.post('/payments/webhook', async (req, res) => {
    const signature = String(req.headers['x-smarthotel-signature'] || '');
    const rawBody = JSON.stringify(req.body || {});
    const store = await getStore();
    const provider = getPaymentProvider(store.settings.activePaymentProvider);
    const verification = await provider.verifyWebhook(rawBody, signature);
    if (!verification.valid) {
      return sendError(res, 400, 'INVALID_WEBHOOK_SIGNATURE', verification.reason || 'Invalid signature');
    }

    const payment = store.payments.find(
      (p) => p.providerSessionId === verification.providerSessionId
    );
    if (!payment) return sendError(res, 404, 'PAYMENT_NOT_FOUND', 'Payment session not found');

    // Idempotent webhook handling
    if (payment.processedWebhookEventIds.includes(verification.eventId)) {
      return res.json({ success: true, data: { idempotentReplay: true, payment } });
    }
    payment.processedWebhookEventIds.push(verification.eventId);
    payment.status = verification.status;
    payment.updatedAt = new Date().toISOString();

    const booking = store.bookings.find((b) => b.id === payment.bookingId);
    if (booking && verification.status === 'PAID' && booking.status === 'PENDING_PAYMENT') {
      booking.status = 'CONFIRMED';
      booking.updatedAt = new Date().toISOString();

      const hotel = store.hotels.find((h) => h.id === booking.hotelId);
      if (hotel) {
        store.payouts.unshift({
          id: `pyt_${crypto.randomBytes(5).toString('hex')}`,
          hotelId: hotel.id,
          ownerId: hotel.ownerId,
          bookingId: booking.id,
          grossTnd: booking.subtotalTnd + booking.extrasTnd - booking.discountTnd,
          commissionTnd: booking.platformCommissionTnd,
          netPayoutTnd: booking.ownerNetTnd,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        });

        store.notifications.unshift(
          createNotificationRecord({
            userId: hotel.ownerId,
            type: 'BOOKING',
            titleFr: `Nouvelle réservation confirmée (${booking.reference})`,
            titleEn: `New confirmed booking (${booking.reference})`,
            titleAr: `حجز جديد مؤكد (${booking.reference})`,
            bodyFr: `${booking.guestName} a réservé ${booking.nights} nuit(s) — Net propriétaire : ${booking.ownerNetTnd.toFixed(2)} TND.`,
            bodyEn: `${booking.guestName} booked ${booking.nights} night(s) — Owner net: ${booking.ownerNetTnd.toFixed(2)} TND.`,
            bodyAr: `قام ${booking.guestName} بحجز ${booking.nights} ليلة — صافي المالك: ${booking.ownerNetTnd.toFixed(2)} دينار.`,
          })
        );
      }

      store.notifications.unshift(
        createNotificationRecord({
          userId: booking.customerId,
          type: 'PAYMENT',
          titleFr: `Paiement vérifié — ${booking.reference}`,
          titleEn: `Payment verified — ${booking.reference}`,
          titleAr: `تم التحقق من الدفع — ${booking.reference}`,
          bodyFr: `Votre paiement de ${payment.amountTnd.toFixed(2)} TND est confirmé.`,
          bodyEn: `Your payment of ${payment.amountTnd.toFixed(2)} TND is confirmed.`,
          bodyAr: `تم تأكيد دفع مبلغ ${payment.amountTnd.toFixed(2)} دينار تونسي.`,
        })
      );

      appendAuditLog(store, {
        actorId: payment.customerId,
        actorRole: 'CUSTOMER',
        action: 'PAYMENT_VERIFIED_WEBHOOK',
        entityType: 'Payment',
        entityId: payment.id,
        metadata: { amountTnd: payment.amountTnd, bookingReference: booking.reference },
      });
    }

    return res.json({ success: true, data: { payment, booking } });
  });

  router.get('/payments/:id', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const payment = store.payments.find((p) => p.id === req.params.id);
    if (!payment) return sendError(res, 404, 'PAYMENT_NOT_FOUND', 'Payment not found');
    if (req.currentUser!.role !== 'ADMIN' && payment.customerId !== req.currentUser!.id) {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized');
    }
    return res.json({ success: true, data: { payment } });
  });

  router.post('/payments/:id/refund', requireAuth(['ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const payment = store.payments.find((p) => p.id === req.params.id);
    if (!payment) return sendError(res, 404, 'PAYMENT_NOT_FOUND', 'Payment not found');
    if (payment.status !== 'PAID') {
      return sendError(res, 400, 'NOT_REFUNDABLE', 'Only PAID transactions can be refunded');
    }
    const provider = getPaymentProvider(payment.provider);
    const refund = await provider.refundPayment(payment, payment.amountTnd);
    payment.status = 'REFUNDED';
    payment.refundedAmountTnd = refund.refundedAmountTnd;
    payment.updatedAt = new Date().toISOString();

    const booking = store.bookings.find((b) => b.id === payment.bookingId);
    if (booking) {
      booking.status = 'CANCELLED';
      booking.updatedAt = new Date().toISOString();
    }

    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: req.currentUser!.role,
      action: 'PAYMENT_REFUNDED',
      entityType: 'Payment',
      entityId: payment.id,
      metadata: { refundedAmountTnd: refund.refundedAmountTnd },
    });

    return res.json({ success: true, data: { payment, refund } });
  });

  // ------------------------------------------------------------------
  // REVIEWS, FAVORITES & NOTIFICATIONS
  // ------------------------------------------------------------------
  router.get('/reviews', async (req, res) => {
    const store = await getStore();
    const hotelId = String(req.query.hotelId || '');
    const items = store.reviews.filter((r) =>
      hotelId ? r.hotelId === hotelId && r.moderatedStatus === 'PUBLISHED' : true
    );
    return res.json({ success: true, data: { reviews: items } });
  });

  router.post('/reviews', requireAuth(), async (req: AuthedRequest, res) => {
    const schema = z.object({
      hotelId: z.string().min(1),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(5).max(800),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid review');

    const store = await getStore();
    const hotel = store.hotels.find((h) => h.id === parsed.data.hotelId);
    if (!hotel) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');

    const review = {
      id: `rev_${crypto.randomBytes(5).toString('hex')}`,
      hotelId: hotel.id,
      customerId: req.currentUser!.id,
      customerName: req.currentUser!.name,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      moderatedStatus: 'PUBLISHED' as const,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);

    const published = store.reviews.filter(
      (r) => r.hotelId === hotel.id && r.moderatedStatus === 'PUBLISHED'
    );
    hotel.reviewCount = published.length;
    hotel.ratingAverage = Number(
      (published.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, published.length)).toFixed(1)
    );

    return res.status(201).json({ success: true, data: { review } });
  });

  router.patch('/reviews/:id', requireAuth(['ADMIN', 'CUSTOMER']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const review = store.reviews.find((r) => r.id === req.params.id);
    if (!review) return sendError(res, 404, 'REVIEW_NOT_FOUND', 'Review not found');
    if (req.currentUser!.role !== 'ADMIN' && review.customerId !== req.currentUser!.id) {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized');
    }
    if (req.body.moderatedStatus && req.currentUser!.role === 'ADMIN') {
      review.moderatedStatus = req.body.moderatedStatus === 'HIDDEN' ? 'HIDDEN' : 'PUBLISHED';
    }
    if (typeof req.body.comment === 'string' && req.body.comment.trim().length >= 5) {
      review.comment = req.body.comment.trim();
    }
    return res.json({ success: true, data: { review } });
  });

  router.delete('/reviews/:id', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const idx = store.reviews.findIndex((r) => r.id === req.params.id);
    if (idx === -1) return sendError(res, 404, 'REVIEW_NOT_FOUND', 'Review not found');
    if (
      req.currentUser!.role !== 'ADMIN' &&
      store.reviews[idx].customerId !== req.currentUser!.id
    ) {
      return sendError(res, 403, 'FORBIDDEN', 'Unauthorized');
    }
    store.reviews.splice(idx, 1);
    return res.json({ success: true, data: { deleted: true } });
  });

  router.get('/favorites', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const favs = store.favorites.filter((f) => f.userId === req.currentUser!.id);
    const hotels = favs
      .map((f) => store.hotels.find((h) => h.id === f.hotelId))
      .filter(Boolean);
    return res.json({ success: true, data: { favorites: favs, hotels } });
  });

  router.post('/favorites/toggle', requireAuth(), async (req: AuthedRequest, res) => {
    const hotelId = String(req.body?.hotelId || '');
    if (!hotelId) return sendError(res, 400, 'VALIDATION_ERROR', 'hotelId required');
    const store = await getStore();
    const idx = store.favorites.findIndex(
      (f) => f.userId === req.currentUser!.id && f.hotelId === hotelId
    );
    if (idx !== -1) {
      store.favorites.splice(idx, 1);
      return res.json({ success: true, data: { favorited: false } });
    }
    store.favorites.push({
      id: `fav_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.currentUser!.id,
      hotelId,
      createdAt: new Date().toISOString(),
    });
    return res.json({ success: true, data: { favorited: true } });
  });

  router.get('/notifications', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const notifications = store.notifications.filter((n) => n.userId === req.currentUser!.id);
    return res.json({ success: true, data: { notifications } });
  });

  router.patch('/notifications/:id/read', requireAuth(), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const notif = store.notifications.find(
      (n) => n.id === req.params.id && n.userId === req.currentUser!.id
    );
    if (notif) notif.read = true;
    return res.json({ success: true, data: { read: true } });
  });

  // ------------------------------------------------------------------
  // OWNER DASHBOARD APIs (strict owner isolation)
  // ------------------------------------------------------------------
  router.get('/owner/dashboard', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const myHotels = store.hotels.filter((h) => h.ownerId === req.currentUser!.id);
    const hotelIds = new Set(myHotels.map((h) => h.id));
    const myRooms = store.rooms.filter((r) => hotelIds.has(r.hotelId));
    const myBookings = store.bookings.filter((b) => hotelIds.has(b.hotelId));
    const myPayouts = store.payouts.filter((p) => p.ownerId === req.currentUser!.id);
    const myReviews = store.reviews.filter((r) => hotelIds.has(r.hotelId));

    const netRevenueTnd = myBookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      .reduce((sum, b) => sum + b.ownerNetTnd, 0);

    return res.json({
      success: true,
      data: {
        stats: {
          hotelsCount: myHotels.length,
          roomsCount: myRooms.length,
          bookingsCount: myBookings.length,
          confirmedCount: myBookings.filter((b) => b.status === 'CONFIRMED').length,
          netRevenueTnd,
        },
        hotels: myHotels,
        rooms: myRooms,
        bookings: myBookings.map((b) => ({
          ...b,
          hotelName: myHotels.find((h) => h.id === b.hotelId)?.name,
          roomNameFr: myRooms.find((r) => r.id === b.roomId)?.nameFr,
        })),
        payouts: myPayouts,
        reviews: myReviews,
      },
    });
  });

  router.get('/owner/hotels', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotels = store.hotels.filter((h) => h.ownerId === req.currentUser!.id);
    return res.json({ success: true, data: { hotels } });
  });

  router.get('/owner/bookings', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotelIds = new Set(
      store.hotels.filter((h) => h.ownerId === req.currentUser!.id).map((h) => h.id)
    );
    const bookings = store.bookings.filter((b) => hotelIds.has(b.hotelId));
    return res.json({ success: true, data: { bookings } });
  });

  router.get('/owner/revenue', requireAuth(['OWNER', 'ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const payouts = store.payouts.filter((p) => p.ownerId === req.currentUser!.id);
    return res.json({ success: true, data: { payouts } });
  });

  // ------------------------------------------------------------------
  // ADMIN DASHBOARD APIs (strict ADMIN RBAC)
  // ------------------------------------------------------------------
  router.get('/admin/dashboard', requireAuth(['ADMIN']), async (_req, res) => {
    const store = await getStore();
    const gmvTnd = store.bookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      .reduce((sum, b) => sum + b.totalTnd, 0);
    const commissionTnd = store.bookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
      .reduce((sum, b) => sum + b.platformCommissionTnd, 0);

    return res.json({
      success: true,
      data: {
        stats: {
          usersCount: store.users.length,
          hotelsCount: store.hotels.length,
          pendingHotelsCount: store.hotels.filter((h) => h.status === 'PENDING_APPROVAL').length,
          bookingsCount: store.bookings.length,
          gmvTnd,
          commissionTnd,
        },
        users: store.users.map(toPublicUser),
        hotels: store.hotels,
        bookings: store.bookings,
        payments: store.payments,
        reviews: store.reviews,
        auditLogs: store.auditLogs.slice(0, 40),
        settings: store.settings,
      },
    });
  });

  router.get('/admin/users', requireAuth(['ADMIN']), async (_req, res) => {
    const store = await getStore();
    return res.json({ success: true, data: { users: store.users.map(toPublicUser) } });
  });

  router.patch('/admin/users/:id/status', requireAuth(['ADMIN']), async (req: AuthedRequest, res) => {
    const status = req.body?.status;
    if (status !== 'ACTIVE' && status !== 'SUSPENDED') {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid user status');
    }
    const store = await getStore();
    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) return sendError(res, 404, 'USER_NOT_FOUND', 'User not found');
    user.status = status;
    user.updatedAt = new Date().toISOString();
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: 'ADMIN',
      action: `USER_${status}`,
      entityType: 'User',
      entityId: user.id,
      metadata: { email: user.email },
    });
    return res.json({ success: true, data: { user: toPublicUser(user) } });
  });

  router.get('/admin/hotels', requireAuth(['ADMIN']), async (_req, res) => {
    const store = await getStore();
    return res.json({ success: true, data: { hotels: store.hotels } });
  });

  router.patch('/admin/hotels/:id/approve', requireAuth(['ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotel = store.hotels.find((h) => h.id === req.params.id);
    if (!hotel) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');
    hotel.status = 'APPROVED';
    hotel.rejectionReason = undefined;
    hotel.updatedAt = new Date().toISOString();
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: 'ADMIN',
      action: 'HOTEL_APPROVED',
      entityType: 'Hotel',
      entityId: hotel.id,
      metadata: { name: hotel.name },
    });
    return res.json({ success: true, data: { hotel } });
  });

  router.patch('/admin/hotels/:id/reject', requireAuth(['ADMIN']), async (req: AuthedRequest, res) => {
    const store = await getStore();
    const hotel = store.hotels.find((h) => h.id === req.params.id);
    if (!hotel) return sendError(res, 404, 'HOTEL_NOT_FOUND', 'Hotel not found');
    hotel.status = 'REJECTED';
    hotel.rejectionReason = String(req.body?.reason || 'Non-compliant listing details');
    hotel.updatedAt = new Date().toISOString();
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: 'ADMIN',
      action: 'HOTEL_REJECTED',
      entityType: 'Hotel',
      entityId: hotel.id,
      metadata: { name: hotel.name, reason: hotel.rejectionReason },
    });
    return res.json({ success: true, data: { hotel } });
  });

  router.get('/admin/bookings', requireAuth(['ADMIN']), async (_req, res) => {
    const store = await getStore();
    return res.json({ success: true, data: { bookings: store.bookings } });
  });

  router.get('/admin/payments', requireAuth(['ADMIN']), async (_req, res) => {
    const store = await getStore();
    return res.json({ success: true, data: { payments: store.payments } });
  });

  router.get('/admin/reports', requireAuth(['ADMIN']), async (_req, res) => {
    const store = await getStore();
    const byCity: Record<string, { city: string; bookings: number; gmvTnd: number }> = {};
    for (const b of store.bookings) {
      if (b.status !== 'CONFIRMED' && b.status !== 'COMPLETED') continue;
      const hotel = store.hotels.find((h) => h.id === b.hotelId);
      const city = hotel?.city || 'Autre';
      if (!byCity[city]) byCity[city] = { city, bookings: 0, gmvTnd: 0 };
      byCity[city].bookings += 1;
      byCity[city].gmvTnd += b.totalTnd;
    }
    return res.json({
      success: true,
      data: {
        cityBreakdown: Object.values(byCity),
        auditLogs: store.auditLogs.slice(0, 50),
      },
    });
  });

  router.patch('/admin/settings', requireAuth(['ADMIN']), async (req: AuthedRequest, res) => {
    const schema = z.object({
      commissionRate: z.number().min(0.02).max(0.35).optional(),
      taxRate: z.number().min(0).max(0.25).optional(),
      activePaymentProvider: z.enum(['LOCAL_TUNISIA_ADAPTER', 'STRIPE_TEST']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid settings');
    const store = await getStore();
    Object.assign(store.settings, parsed.data);
    appendAuditLog(store, {
      actorId: req.currentUser!.id,
      actorRole: 'ADMIN',
      action: 'PLATFORM_SETTINGS_UPDATED',
      entityType: 'PlatformSettings',
      entityId: 'global',
      metadata: parsed.data,
    });
    return res.json({ success: true, data: { settings: store.settings } });
  });

  return router;
}
