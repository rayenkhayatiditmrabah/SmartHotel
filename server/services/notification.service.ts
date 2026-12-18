import crypto from 'node:crypto';
import type { Notification } from '../types';

export interface NotificationDispatchInput {
  userId: string;
  email?: string;
  phone?: string;
  type: Notification['type'];
  titleFr: string;
  titleEn: string;
  titleAr: string;
  bodyFr: string;
  bodyEn: string;
  bodyAr: string;
}

export function createNotificationRecord(input: NotificationDispatchInput): Notification {
  return {
    id: `notif_${crypto.randomBytes(6).toString('hex')}`,
    userId: input.userId,
    titleFr: input.titleFr,
    titleEn: input.titleEn,
    titleAr: input.titleAr,
    bodyFr: input.bodyFr,
    bodyEn: input.bodyEn,
    bodyAr: input.bodyAr,
    type: input.type,
    read: false,
    createdAt: new Date().toISOString(),
  };
}

export async function dispatchEmailIfConfigured(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: true; mode: 'resend_live' }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('Email delivery is not configured');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'SmartHotel <onboarding@resend.dev>',
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });
  if (!res.ok) {
    const details: unknown = await res.json().catch(() => null);
    const providerMessage =
      typeof details === 'object' &&
      details !== null &&
      'message' in details &&
      typeof details.message === 'string'
        ? details.message
        : 'No additional details from Resend';
    console.error('Resend email delivery failed:', res.status, providerMessage);
    throw new Error(`Resend (${res.status}): ${providerMessage.slice(0, 300)}`);
  }
  return { sent: true, mode: 'resend_live' };
}

export async function dispatchSmsOtpIfConfigured(params: {
  phone: string;
}): Promise<{ sent: true; mode: 'twilio_live' }> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const verifySid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !verifySid) throw new Error('SMS delivery is not configured');

  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const body = new URLSearchParams({ To: params.phone, Channel: 'sms' });
  const res = await fetch(
    `https://verify.twilio.com/v2/Services/${verifySid}/Verifications`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );
  if (!res.ok) {
    const details = await res.text();
    console.error('Twilio SMS delivery failed:', res.status, details);
    throw new Error('SMS provider rejected the message');
  }
  return { sent: true, mode: 'twilio_live' };
}

export async function verifyTwilioOtp(params: {
  phone: string;
  code: string;
}): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const verifySid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !verifySid) throw new Error('SMS delivery is not configured');

  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const body = new URLSearchParams({ To: params.phone, Code: params.code });
  const res = await fetch(
    `https://verify.twilio.com/v2/Services/${verifySid}/VerificationCheck`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    }
  );
  if (!res.ok) {
    const details = await res.text();
    console.error('Twilio OTP verification failed:', res.status, details);
    throw new Error('SMS provider could not verify the code');
  }
  const result = (await res.json()) as { status?: string };
  return result.status === 'approved';
}
