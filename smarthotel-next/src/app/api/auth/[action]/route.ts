import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { getSessionUser, hashPassword, hashToken, verifyPassword } from '@/lib/auth';
import { jsonError, jsonSuccess, withCorsHeaders } from '@/lib/cors';
import { prisma } from '@/lib/prisma';
import { loginSchema, registerSchema } from '@/validations/schemas';

export async function OPTIONS(req: NextRequest) {
  return withCorsHeaders(new Response(null, { status: 204 }) as never, req.headers.get('origin'));
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params;
  const origin = req.headers.get('origin');
  if (action === 'me') {
    const user = await getSessionUser(req);
    return jsonSuccess({ user }, 200, origin);
  }
  return jsonError(404, 'NOT_FOUND', 'Auth route not found', origin);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params;
  const origin = req.headers.get('origin');
  const body = await req.json().catch(() => ({}));

  if (action === 'register') {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return jsonError(400, 'VALIDATION_ERROR', 'Invalid registration payload', origin);
    const exists = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (exists) return jsonError(409, 'EMAIL_EXISTS', 'Email already registered', origin);

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
        passwordHash: await hashPassword(parsed.data.password),
        role: parsed.data.role,
        preferredLocale: parsed.data.preferredLocale,
      },
    });
    const rawToken = crypto.randomBytes(32).toString('base64url');
    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        userAgent: req.headers.get('user-agent') || 'web',
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });
    const res = jsonSuccess({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, token: rawToken }, 201, origin);
    res.cookies.set('smarthotel_session', rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 86400,
    });
    return res;
  }

  if (action === 'login') {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return jsonError(400, 'VALIDATION_ERROR', 'Invalid login payload', origin);
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return jsonError(401, 'INVALID_CREDENTIALS', 'Invalid email or password', origin);
    }
    const rawToken = crypto.randomBytes(32).toString('base64url');
    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        userAgent: req.headers.get('user-agent') || 'web',
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });
    const res = jsonSuccess({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, token: rawToken }, 200, origin);
    res.cookies.set('smarthotel_session', rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 86400,
    });
    return res;
  }

  if (action === 'logout') {
    const user = await getSessionUser(req);
    if (user?.sessionId) {
      await prisma.session.update({
        where: { id: user.sessionId },
        data: { revokedAt: new Date() },
      });
    }
    const res = jsonSuccess({ loggedOut: true }, 200, origin);
    res.cookies.delete('smarthotel_session');
    return res;
  }

  return jsonError(404, 'NOT_FOUND', 'Unsupported auth action', origin);
}
