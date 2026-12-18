import { apiRequest, setAuthToken } from '../lib/api';
import type { Locale, User } from '../types';

export const authService = {
  async me() {
    return apiRequest<{ user: User | null }>('/auth/me');
  },
  async login(payload: { email: string; password: string; rememberMe?: boolean }) {
    const res = await apiRequest<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },
  async register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'CUSTOMER' | 'OWNER';
    preferredLocale?: Locale;
  }) {
    const res = await apiRequest<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },
  async logout() {
    await apiRequest('/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },
  async updateProfile(payload: { name?: string; phone?: string; preferredLocale?: Locale }) {
    return apiRequest<{ user: User }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async sendEmailOtp() {
    return apiRequest<{ sent: boolean }>('/auth/send-email-otp', {
      method: 'POST',
    });
  },
  async verifyEmailOtp(code: string) {
    return apiRequest<{ user: User }>('/auth/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },
  async sendPhoneOtp() {
    return apiRequest<{ sent: boolean }>('/auth/send-phone-otp', {
      method: 'POST',
    });
  },
  async verifyPhoneOtp(code: string) {
    return apiRequest<{ user: User }>('/auth/verify-phone-otp', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },
  async forgotPassword(email: string) {
    return apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  async resetPassword(payload: { email: string; code: string; newPassword: string }) {
    return apiRequest<{ reset: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
