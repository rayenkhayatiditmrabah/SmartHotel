import crypto from 'node:crypto';
import type { Payment, PaymentProviderType, PaymentStatus } from '../types';

export interface CheckoutSessionInput {
  bookingId: string;
  bookingReference: string;
  amountTnd: number;
  customerEmail: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface CheckoutSessionOutput {
  provider: PaymentProviderType;
  mode: 'test' | 'production';
  providerSessionId: string;
  checkoutUrl: string;
  notice: string;
}

export interface WebhookVerificationResult {
  valid: boolean;
  eventId: string;
  providerSessionId: string;
  bookingId: string;
  status: PaymentStatus;
  reason?: string;
}

export interface RefundResult {
  refunded: boolean;
  refundedAmountTnd: number;
  refundReference: string;
}

export interface PaymentProvider {
  readonly name: PaymentProviderType;
  readonly mode: 'test' | 'production';
  createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionOutput>;
  verifyWebhook(payloadRaw: string, signatureHeader: string): Promise<WebhookVerificationResult>;
  refundPayment(payment: Payment, amountTnd: number): Promise<RefundResult>;
  getPaymentStatus(payment: Payment): Promise<PaymentStatus>;
}

const WEBHOOK_DEV_SECRET =
  process.env.STRIPE_WEBHOOK_SECRET || 'smarthotel_test_webhook_signing_key';

export function signTestWebhookPayload(payloadRaw: string): string {
  return crypto.createHmac('sha256', WEBHOOK_DEV_SECRET).update(payloadRaw).digest('hex');
}

class LocalTunisiaPaymentProvider implements PaymentProvider {
  readonly name: PaymentProviderType = 'LOCAL_TUNISIA_ADAPTER';
  readonly mode: 'test' | 'production';

  constructor(mode: 'test' | 'production' = 'test') {
    this.mode = mode;
  }

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionOutput> {
    const sessionId = `tn_pay_${crypto.randomBytes(10).toString('hex')}`;
    return {
      provider: this.name,
      mode: this.mode,
      providerSessionId: sessionId,
      checkoutUrl: `${input.returnUrl}?session_id=${sessionId}&booking_id=${input.bookingId}&provider=${this.name}`,
      notice:
        this.mode === 'test'
          ? 'Tunisian Gateway Sandbox (TND) — Test Mode only. No real card charges.'
          : 'Tunisian Gateway Production Adapter.',
    };
  }

  async verifyWebhook(payloadRaw: string, signatureHeader: string): Promise<WebhookVerificationResult> {
    const expected = signTestWebhookPayload(payloadRaw);
    const sigBuf = Buffer.from(signatureHeader || '', 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return {
        valid: false,
        eventId: '',
        providerSessionId: '',
        bookingId: '',
        status: 'FAILED',
        reason: 'Invalid webhook HMAC signature',
      };
    }
    const parsed = JSON.parse(payloadRaw) as {
      eventId: string;
      providerSessionId: string;
      bookingId: string;
      eventType: 'payment.succeeded' | 'payment.failed';
    };
    return {
      valid: true,
      eventId: parsed.eventId,
      providerSessionId: parsed.providerSessionId,
      bookingId: parsed.bookingId,
      status: parsed.eventType === 'payment.succeeded' ? 'PAID' : 'FAILED',
    };
  }

  async refundPayment(payment: Payment, amountTnd: number): Promise<RefundResult> {
    return {
      refunded: true,
      refundedAmountTnd: Math.min(payment.amountTnd, amountTnd),
      refundReference: `tn_ref_${crypto.randomBytes(6).toString('hex')}`,
    };
  }

  async getPaymentStatus(payment: Payment): Promise<PaymentStatus> {
    return payment.status;
  }
}

class StripeTestProvider implements PaymentProvider {
  readonly name: PaymentProviderType = 'STRIPE_TEST';
  readonly mode: 'test' | 'production' = 'test';

  async createCheckoutSession(input: CheckoutSessionInput): Promise<CheckoutSessionOutput> {
    const sessionId = `cs_test_${crypto.randomBytes(10).toString('hex')}`;
    return {
      provider: this.name,
      mode: 'test',
      providerSessionId: sessionId,
      checkoutUrl: `${input.returnUrl}?session_id=${sessionId}&booking_id=${input.bookingId}&provider=${this.name}`,
      notice:
        'Stripe Test Mode Adapter. Note: Stripe does not support direct Tunisian merchant onboarding or native TND settlement; use Local Tunisia Adapter in production.',
    };
  }

  async verifyWebhook(payloadRaw: string, signatureHeader: string): Promise<WebhookVerificationResult> {
    const expected = signTestWebhookPayload(payloadRaw);
    const sigBuf = Buffer.from(signatureHeader || '', 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return {
        valid: false,
        eventId: '',
        providerSessionId: '',
        bookingId: '',
        status: 'FAILED',
        reason: 'Invalid Stripe test webhook signature',
      };
    }
    const parsed = JSON.parse(payloadRaw) as {
      eventId: string;
      providerSessionId: string;
      bookingId: string;
      eventType: 'payment.succeeded' | 'payment.failed';
    };
    return {
      valid: true,
      eventId: parsed.eventId,
      providerSessionId: parsed.providerSessionId,
      bookingId: parsed.bookingId,
      status: parsed.eventType === 'payment.succeeded' ? 'PAID' : 'FAILED',
    };
  }

  async refundPayment(payment: Payment, amountTnd: number): Promise<RefundResult> {
    return {
      refunded: true,
      refundedAmountTnd: Math.min(payment.amountTnd, amountTnd),
      refundReference: `re_test_${crypto.randomBytes(6).toString('hex')}`,
    };
  }

  async getPaymentStatus(payment: Payment): Promise<PaymentStatus> {
    return payment.status;
  }
}

export function getPaymentProvider(providerType?: PaymentProviderType): PaymentProvider {
  const configured =
    providerType ||
    (process.env.PAYMENT_PROVIDER === 'stripe_test'
      ? 'STRIPE_TEST'
      : 'LOCAL_TUNISIA_ADAPTER');
  const mode = process.env.PAYMENT_MODE === 'production' ? 'production' : 'test';
  if (configured === 'STRIPE_TEST') {
    return new StripeTestProvider();
  }
  return new LocalTunisiaPaymentProvider(mode);
}
