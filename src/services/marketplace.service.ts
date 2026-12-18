import { apiRequest } from '../lib/api';
import type {
  AuditLogItem,
  Booking,
  Coupon,
  Hotel,
  NotificationItem,
  Payment,
  PaymentProviderType,
  Review,
  Room,
  User,
} from '../types';

export const hotelService = {
  async list(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiRequest<{
      items: Hotel[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
      coupons: Coupon[];
    }>(`/hotels?${qs.toString()}`);
  },
  async getById(id: string, checkIn?: string, checkOut?: string) {
    const qs = new URLSearchParams();
    if (checkIn) qs.set('checkIn', checkIn);
    if (checkOut) qs.set('checkOut', checkOut);
    return apiRequest<{ hotel: Hotel; rooms: Room[]; reviews: Review[] }>(
      `/hotels/${id}?${qs.toString()}`
    );
  },
  async create(payload: Record<string, unknown>) {
    return apiRequest<{ hotel: Hotel }>('/hotels', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async update(id: string, payload: Record<string, unknown>) {
    return apiRequest<{ hotel: Hotel }>(`/hotels/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async remove(id: string) {
    return apiRequest<{ deleted: boolean }>(`/hotels/${id}`, { method: 'DELETE' });
  },
  async getRoom(id: string) {
    return apiRequest<{ room: Room; hotel: Hotel }>(`/rooms/${id}`);
  },
  async createRoom(hotelId: string, payload: Record<string, unknown>) {
    return apiRequest<{ room: Room }>(`/hotels/${hotelId}/rooms`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async deleteRoom(id: string) {
    return apiRequest<{ deleted: boolean }>(`/rooms/${id}`, { method: 'DELETE' });
  },
};

export const bookingService = {
  async listMine() {
    return apiRequest<{ bookings: Booking[] }>('/bookings');
  },
  async create(payload: Record<string, unknown>) {
    return apiRequest<{ booking: Booking }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async cancel(id: string) {
    return apiRequest<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'PATCH' });
  },
};

export const paymentService = {
  async createCheckout(bookingId: string, provider?: PaymentProviderType) {
    return apiRequest<{
      payment: Payment;
      checkout: {
        provider: PaymentProviderType;
        mode: 'test' | 'production';
        providerSessionId: string;
        checkoutUrl: string;
        notice: string;
      };
      sandboxWebhookHelper?: {
        payload: {
          eventId: string;
          providerSessionId: string;
          bookingId: string;
          eventType: 'payment.succeeded' | 'payment.failed';
        };
        signature: string;
      };
    }>('/payments/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ bookingId, provider }),
    });
  },
  async sendVerifiedWebhook(payload: unknown, signature: string) {
    return apiRequest<{ payment: Payment; booking: Booking }>('/payments/webhook', {
      method: 'POST',
      headers: { 'X-SmartHotel-Signature': signature },
      body: JSON.stringify(payload),
    });
  },
};

export const reviewService = {
  async create(payload: { hotelId: string; rating: number; comment: string }) {
    return apiRequest<{ review: Review }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async listFavorites() {
    return apiRequest<{ hotels: Hotel[] }>('/favorites');
  },
  async toggleFavorite(hotelId: string) {
    return apiRequest<{ favorited: boolean }>('/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ hotelId }),
    });
  },
  async listNotifications() {
    return apiRequest<{ notifications: NotificationItem[] }>('/notifications');
  },
  async markNotificationRead(id: string) {
    return apiRequest<{ read: boolean }>(`/notifications/${id}/read`, { method: 'PATCH' });
  },
};

export const portalService = {
  async getOwnerDashboard() {
    return apiRequest<{
      stats: {
        hotelsCount: number;
        roomsCount: number;
        bookingsCount: number;
        confirmedCount: number;
        netRevenueTnd: number;
      };
      hotels: Hotel[];
      rooms: Room[];
      bookings: Booking[];
      payouts: Array<{
        id: string;
        hotelId: string;
        bookingId: string;
        grossTnd: number;
        commissionTnd: number;
        netPayoutTnd: number;
        status: string;
        createdAt: string;
      }>;
      reviews: Review[];
    }>('/owner/dashboard');
  },
  async getAdminDashboard() {
    return apiRequest<{
      stats: {
        usersCount: number;
        hotelsCount: number;
        pendingHotelsCount: number;
        bookingsCount: number;
        gmvTnd: number;
        commissionTnd: number;
      };
      users: User[];
      hotels: Hotel[];
      bookings: Booking[];
      payments: Payment[];
      reviews: Review[];
      auditLogs: AuditLogItem[];
      settings: {
        commissionRate: number;
        taxRate: number;
        bookingHoldMinutes: number;
        activePaymentProvider: PaymentProviderType;
        paymentMode: string;
      };
    }>('/admin/dashboard');
  },
  async approveHotel(id: string) {
    return apiRequest<{ hotel: Hotel }>(`/admin/hotels/${id}/approve`, { method: 'PATCH' });
  },
  async rejectHotel(id: string, reason: string) {
    return apiRequest<{ hotel: Hotel }>(`/admin/hotels/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
  },
  async updateUserStatus(id: string, status: 'ACTIVE' | 'SUSPENDED') {
    return apiRequest<{ user: User }>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  async refundPayment(id: string) {
    return apiRequest<{ payment: Payment }>(`/payments/${id}/refund`, { method: 'POST' });
  },
  async moderateReview(id: string, moderatedStatus: 'PUBLISHED' | 'HIDDEN') {
    return apiRequest<{ review: Review }>(`/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ moderatedStatus }),
    });
  },
};
