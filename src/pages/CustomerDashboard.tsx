import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Calendar, CreditCard, Heart, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import { bookingService, reviewService } from '../services/marketplace.service';
import type { Booking, Hotel, NotificationItem } from '../types';
import { formatTnd } from '../utils/format';

type Tab = 'overview' | 'bookings' | 'payments' | 'favorites' | 'notifications' | 'profile';

export function CustomerDashboard() {
  const { user, setUser, locale, t, notify, askConfirm } = useApp();
  const [tab, setTab] = useState<Tab>('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<Hotel[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, fRes, nRes] = await Promise.all([
        bookingService.listMine(),
        reviewService.listFavorites(),
        reviewService.listNotifications(),
      ]);
      setBookings(bRes.bookings);
      setFavorites(fRes.hotels);
      setNotifications(nRes.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancelBooking = (booking: Booking) => {
    askConfirm({
      title: `${t.dashboards.cancelBooking} ${booking.reference}`,
      message: 'Confirmer l’annulation et le remboursement TND ?',
      confirmLabel: t.dashboards.cancelBooking,
      onConfirm: async () => {
        await bookingService.cancel(booking.id);
        notify('success', 'Réservation annulée');
        loadData();
      },
    });
  };

  const tabs: { id: Tab; label: string; icon: typeof Calendar }[] = [
    { id: 'overview', label: t.dashboards.overview, icon: UserIcon },
    { id: 'bookings', label: t.dashboards.bookings, icon: Calendar },
    { id: 'payments', label: t.dashboards.payments, icon: CreditCard },
    { id: 'favorites', label: t.dashboards.favorites, icon: Heart },
    { id: 'notifications', label: t.dashboards.notifications, icon: Bell },
    { id: 'profile', label: t.dashboards.profile, icon: ShieldCheck },
  ];

  const totalSpentTnd = bookings
    .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
    .reduce((sum, b) => sum + b.totalTnd, 0);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
          {t.nav.dashboard} — {user?.name}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {user?.email} · {user?.emailVerified ? 'Email vérifié' : 'Email non vérifié'} ·{' '}
          {user?.phoneVerified ? 'SMS vérifié' : 'SMS non vérifié'}
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-blue-900 text-white dark:bg-blue-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-8 h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ) : (
        <div className="mt-8">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">{t.dashboards.bookings}</span>
                <p className="font-mono-num mt-1 text-2xl font-bold">{bookings.length}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">Total réglé</span>
                <p className="font-mono-num mt-1 text-2xl font-bold">
                  {formatTnd(totalSpentTnd, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">{t.dashboards.favorites}</span>
                <p className="font-mono-num mt-1 text-2xl font-bold">{favorites.length}</p>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 text-start">Référence</th>
                    <th className="px-4 py-3 text-start">Hôtel</th>
                    <th className="px-4 py-3 text-start">Dates</th>
                    <th className="px-4 py-3 text-end">Total</th>
                    <th className="px-4 py-3 text-start">Statut</th>
                    <th className="px-4 py-3 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono-num px-4 py-3 font-semibold">{b.reference}</td>
                      <td className="px-4 py-3">{b.hotel?.name || b.hotelId}</td>
                      <td className="font-mono-num px-4 py-3 text-xs">
                        {b.checkIn} → {b.checkOut}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-end font-semibold">
                        {formatTnd(b.totalTnd, locale)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">{t.status[b.status]}</td>
                      <td className="px-4 py-3 text-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className="text-xs font-semibold text-blue-900 hover:underline dark:text-blue-400"
                        >
                          Détails
                        </button>
                        {(b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(b)}
                            className="text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
                          >
                            {t.dashboards.cancelBooking}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-3">
              {bookings
                .filter((b) => b.payment)
                .map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <p className="font-mono-num text-sm font-bold">{b.reference}</p>
                      <p className="text-xs text-slate-500">
                        {b.payment?.provider} · {b.payment?.providerSessionId}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="font-mono-num text-sm font-bold">
                        {formatTnd(b.payment?.amountTnd || b.totalTnd, locale)}
                      </p>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {t.status[b.payment!.status]}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {tab === 'favorites' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {favorites.map((h) => (
                <Link
                  key={h.id}
                  to={`/hotels/${h.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-900 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="text-base font-semibold">{h.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{h.city}</p>
                </Link>
              ))}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {locale === 'ar' ? n.titleAr : locale === 'en' ? n.titleEn : n.titleFr}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {locale === 'ar' ? n.bodyAr : locale === 'en' ? n.bodyEn : n.bodyFr}
                    </p>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await reviewService.markNotificationRead(n.id);
                        loadData();
                      }}
                      className="text-xs font-semibold text-blue-900 hover:underline dark:text-blue-400"
                    >
                      Lu
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'profile' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await authService.updateProfile({
                    name: nameInput,
                    phone: phoneInput,
                  });
                  setUser(res.user);
                  notify('success', 'Profil mis à jour');
                }}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="text-base font-semibold">Informations personnelles</h2>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-600"
                >
                  Enregistrer
                </button>
              </form>

              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold">Sécurité & Vérifications OTP</h2>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                  Vérifiez votre email et votre numéro tunisien (+216) par code OTP.
                </p>
                <Link
                  to="/verify-otp"
                  className="mt-4 inline-block rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  Ouvrir la vérification OTP
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-mono-num text-lg font-bold">{selectedBooking.reference}</h3>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Hôtel</span>
                <span>{selectedBooking.hotel?.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Dates</span>
                <span className="font-mono-num">
                  {selectedBooking.checkIn} → {selectedBooking.checkOut}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Sous-total</span>
                <span className="font-mono-num">{formatTnd(selectedBooking.subtotalTnd, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes (8%)</span>
                <span className="font-mono-num">{formatTnd(selectedBooking.taxesTnd, locale)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold dark:border-slate-800">
                <span>Total TTC</span>
                <span className="font-mono-num">{formatTnd(selectedBooking.totalTnd, locale)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-600"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
