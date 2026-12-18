import { NextResponse } from 'next/server';

export function withCorsHeaders(res: NextResponse, origin?: string | null): NextResponse {
  const allowedOrigin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5173';
  if (origin && origin === allowedOrigin) {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Access-Control-Allow-Credentials', 'true');
  }
  res.headers.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type,Authorization,X-Requested-With,X-SmartHotel-Signature'
  );
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return res;
}

export function jsonSuccess(data: unknown, status = 200, origin?: string | null) {
  return withCorsHeaders(NextResponse.json({ success: true, data }, { status }), origin);
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  origin?: string | null
) {
  return withCorsHeaders(
    NextResponse.json({ success: false, error: { code, message } }, { status }),
    origin
  );
}
