import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const SESSION_COOKIE = 'smarthotel_session';
const SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashToken(raw: string): string {
  return crypto.createHmac('sha256', SECRET).update(raw).digest('hex');
}

export function hashOtp(code: string, target: string): string {
  return crypto
    .createHmac('sha256', SECRET)
    .update(`${target.toLowerCase()}:${code}`)
    .digest('hex');
}

export function verifyOtpHash(code: string, target: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashOtp(code, target), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export async function getSessionUser(request?: Request) {
  let rawToken: string | undefined;
  const authHeader = request?.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    rawToken = authHeader.slice(7).trim();
  } else {
    const cookieStore = await cookies();
    rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  }
  if (!rawToken) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: true },
  });
  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (session.user.status === 'SUSPENDED') return null;

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    phone: session.user.phone,
    role: session.user.role,
    emailVerified: session.user.emailVerified,
    phoneVerified: session.user.phoneVerified,
    preferredLocale: session.user.preferredLocale,
    sessionId: session.id,
  };
}
