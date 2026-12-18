import { apiClient, setMemoryBearerToken } from '../lib/axios';

export const authService = {
  login: async (payload: { email: string; password: string }) => {
    const data = (await apiClient.post('/auth/login', payload)) as unknown as {
      user: Record<string, unknown>;
      token: string;
    };
    setMemoryBearerToken(data.token);
    return data;
  },
  register: (payload: Record<string, unknown>) => apiClient.post('/auth/register', payload),
  logout: async () => {
    await apiClient.post('/auth/logout');
    setMemoryBearerToken(null);
  },
  me: () => apiClient.get('/auth/me'),
};

export const hotelService = {
  list: (params?: Record<string, unknown>) => apiClient.get('/hotels', { params }),
  getById: (id: string) => apiClient.get(`/hotels/${id}`),
  create: (payload: Record<string, unknown>) => apiClient.post('/hotels', payload),
  update: (id: string, payload: Record<string, unknown>) => apiClient.patch(`/hotels/${id}`, payload),
  remove: (id: string) => apiClient.delete(`/hotels/${id}`),
};

export const roomService = {
  listByHotel: (hotelId: string) => apiClient.get(`/hotels/${hotelId}/rooms`),
  create: (hotelId: string, payload: Record<string, unknown>) =>
    apiClient.post(`/hotels/${hotelId}/rooms`, payload),
};

export const bookingService = {
  list: () => apiClient.get('/bookings'),
  create: (payload: Record<string, unknown>) => apiClient.post('/bookings', payload),
  cancel: (id: string) => apiClient.patch(`/bookings/${id}/cancel`),
};

export const paymentService = {
  createCheckout: (bookingId: string) =>
    apiClient.post('/payments/create-checkout', { bookingId }),
  getById: (id: string) => apiClient.get(`/payments/${id}`),
};

export const reviewService = {
  list: (hotelId: string) => apiClient.get('/reviews', { params: { hotelId } }),
  create: (payload: Record<string, unknown>) => apiClient.post('/reviews', payload),
};

export const notificationService = {
  list: () => apiClient.get('/notifications'),
  markRead: (id: string) => apiClient.patch(`/notifications/${id}/read`),
};

export const adminService = {
  dashboard: () => apiClient.get('/admin/dashboard'),
  approveHotel: (id: string) => apiClient.patch(`/admin/hotels/${id}/approve`),
  rejectHotel: (id: string, reason: string) =>
    apiClient.patch(`/admin/hotels/${id}/reject`, { reason }),
};
