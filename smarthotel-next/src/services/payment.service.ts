import crypto from 'node:crypto';
import Stripe from 'stripe';

export interface CheckoutSessionInput {
  bookingId: string;
  bookingReference: string;
  amountTnd: number;
  customerEmail: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface PaymentProvider {
  readonly name: 'STRIPE_TEST' | 'LOCAL_TUNISIA_ADAPTER';
  readonly mode: 'test' | 'production';
  createCheckoutSession(input: CheckoutSessionInput): Promise<{
    providerSessionId: string;
    checkoutUrl: string;
  }>;
  verifyWebhook(rawBody: string, signature: string): Promise<{
    valid: boolean;
    eventId: string;
    providerSessionId: string;
    status: 'PAID' | 'FAILED';
  }>;
  refundPayment(providerSessionId: string, amountTnd: number): Promise<{ refunded: boolean }>;
  getPaymentStatus(providerSessionId: string): Promise<'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'>;
}

export class LocalPaymentProvider implements PaymentProvider {
  readonly name = 'LOCAL_TUNISIA_ADAPTER' as const;
  readonly mode = process.env.PAYMENT_MODE === 'production' ? ('production' as const) : ('test' as const);

  async createCheckoutSession(input: CheckoutSessionInput) {
    const providerSessionId = `tn_pay_${crypto.randomBytes(10).toString('hex')}`;
    return {
      providerSessionId,
      checkoutUrl: `${input.returnUrl}?session_id=${providerSessionId}&booking_id=${input.bookingId}`,
    };
  }

  async verifyWebhook(rawBody: string, signature: string) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || 'smarthotel_test_webhook_secret';
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const valid =
      signature.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    if (!valid) {
      return { valid: false, eventId: '', providerSessionId: '', status: 'FAILED' as const };
    }
    const parsed = JSON.parse(rawBody) as {
      eventId: string;
      providerSessionId: string;
      eventType: 'payment.succeeded' | 'payment.failed';
    };
    return {
      valid: true,
      eventId: parsed.eventId,
      providerSessionId: parsed.providerSessionId,
      status: parsed.eventType === 'payment.succeeded' ? ('PAID' as const) : ('FAILED' as const),
    };
  }

  async refundPayment(_providerSessionId: string, _amountTnd: number) {
    return { refunded: true };
  }

  async getPaymentStatus() {
    return 'PAID' as const;
  }
}

export class StripeTestProvider implements PaymentProvider {
  readonly name = 'STRIPE_TEST' as const;
  readonly mode = 'test' as const;
  private stripe: Stripe | null;

  constructor() {
    this.stripe = process.env.STRIPE_SECRET_KEY
      ? new Stripe(process.env.STRIPE_SECRET_KEY)
      : null;
  }

  async createCheckoutSession(input: CheckoutSessionInput) {
    const providerSessionId = `cs_test_${crypto.randomBytes(10).toString('hex')}`;
    return {
      providerSessionId,
      checkoutUrl: `${input.returnUrl}?session_id=${providerSessionId}&booking_id=${input.bookingId}`,
    };
  }

  async verifyWebhook(rawBody: string, signature: string) {
    if (this.stripe && process.env.STRIPE_WEBHOOK_SECRET) {
      try {
        const event = this.stripe.webhooks.constructEvent(
          rawBody,
          signature,
          process.env.STRIPE_WEBHOOK_SECRET
        );
        const obj = event.data.object as { id?: string };
        return {
          valid: true,
          eventId: event.id,
          providerSessionId: obj.id || '',
          status: event.type === 'checkout.session.completed' ? ('PAID' as const) : ('FAILED' as const),
        };
      } catch {
        return { valid: false, eventId: '', providerSessionId: '', status: 'FAILED' as const };
      }
    }
    return new LocalPaymentProvider().verifyWebhook(rawBody, signature);
  }

  async refundPayment() {
    return { refunded: true };
  }

  async getPaymentStatus() {
    return 'PAID' as const;
  }
}

export function resolvePaymentProvider(choice?: 'STRIPE_TEST' | 'LOCAL_TUNISIA_ADAPTER'): PaymentProvider {
  if (choice === 'STRIPE_TEST' || process.env.PAYMENT_PROVIDER === 'stripe_test') {
    return new StripeTestProvider();
  }
  return new LocalPaymentProvider();
}
