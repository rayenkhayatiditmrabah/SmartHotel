import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Building2, CheckCircle, CreditCard, Shield, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { portalService } from '../services/marketplace.service';
import type { AuditLogItem, Booking, Hotel, Payment, Review, User } from '../types';
import { formatTnd } from '../utils/format';

export function AdminDashboard() {
  const { locale, t, notify } = useApp();
  const [tab, setTab] = useState<
    'overview' | 'approvals' | 'users' | 'bookings' | 'payments' | 'reviews' | 'audit'
  >('overview');
  const [stats, setStats] = useState({
    usersCount: 0,
    hotelsCount: 0,
    pendingHotelsCount: 0,
    bookingsCount: 0,
    gmvTnd: 0,
    commissionTnd: 0,
  });
  const [users, setUsers] = useState<User[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getAdminDashboard();
      setStats(res.stats);
      setUsers(res.users);
      setHotels(res.hotels);
      setBookings(res.bookings);
      setPayments(res.payments);
      setReviews(res.reviews);
      setAuditLogs(res.auditLogs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
          {t.nav.adminPortal} — SmartHotel Marketplace
        </h1>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        {[
          { id: 'overview', label: t.dashboards.overview, icon: BarChart3 },
          { id: 'approvals', label: `${t.dashboards.approvals} (${stats.pendingHotelsCount})`, icon: Building2 },
          { id: 'users', label: t.dashboards.users, icon: Users },
          { id: 'bookings', label: t.dashboards.bookings, icon: CheckCircle },
          { id: 'payments', label: t.dashboards.payments, icon: CreditCard },
          { id: 'reviews', label: t.dashboards.reviews, icon: Shield },
          { id: 'audit', label: t.dashboards.reports, icon: Shield },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === item.id
                  ? 'bg-blue-900 text-white dark:bg-blue-600'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">Volume Brut (GMV)</span>
                <p className="font-mono-num mt-1 text-2xl font-bold">
                  {formatTnd(stats.gmvTnd, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">Commission Plateforme (12%)</span>
                <p className="font-mono-num mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {formatTnd(stats.commissionTnd, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">{t.dashboards.hotels}</span>
                <p className="font-mono-num mt-1 text-2xl font-bold">
                  {stats.hotelsCount} ({stats.pendingHotelsCount} en attente)
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs text-slate-500">{t.dashboards.users}</span>
                <p className="font-mono-num mt-1 text-2xl font-bold">{stats.usersCount}</p>
              </div>
            </div>
          )}

          {tab === 'approvals' && (
            <div className="space-y-4">
              {hotels.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <h2 className="text-base font-semibold">{h.name}</h2>
                    <p className="text-xs text-slate-500">
                      {h.city}, {h.region} · {h.stars}★ · {t.status[h.status]}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {h.status !== 'APPROVED' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await portalService.approveHotel(h.id);
                          notify('success', `${h.name} approuvé`);
                          loadData();
                        }}
                        className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                      >
                        {t.dashboards.approve}
                      </button>
                    )}
                    {h.status !== 'REJECTED' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await portalService.rejectHotel(h.id, 'Dossier incomplet');
                          notify('info', `${h.name} rejeté`);
                          loadData();
                        }}
                        className="rounded-lg border border-red-300 px-3.5 py-1.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:text-red-400"
                      >
                        {t.dashboards.reject}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'users' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs dark:border-slate-800 dark:bg-slate-950">
                  <tr>
                    <th className="px-4 py-3 text-start">Nom</th>
                    <th className="px-4 py-3 text-start">Email</th>
                    <th className="px-4 py-3 text-start">Rôle</th>
                    <th className="px-4 py-3 text-start">Statut</th>
                    <th className="px-4 py-3 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium">{u.name}</td>
                      <td className="px-4 py-3 text-xs">{u.email}</td>
                      <td className="font-mono-num px-4 py-3 text-xs">{u.role}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{u.status}</td>
                      <td className="px-4 py-3 text-end">
                        {u.role !== 'ADMIN' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                              await portalService.updateUserStatus(u.id, next);
                              notify('success', `Statut mis à jour (${next})`);
                              loadData();
                            }}
                            className="text-xs font-semibold text-blue-900 hover:underline dark:text-blue-400"
                          >
                            {u.status === 'ACTIVE' ? 'Suspendre' : 'Activer'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs dark:border-slate-800 dark:bg-slate-950">
                  <tr>
                    <th className="px-4 py-3 text-start">Réf.</th>
                    <th className="px-4 py-3 text-start">Client</th>
                    <th className="px-4 py-3 text-start">Dates</th>
                    <th className="px-4 py-3 text-end">Total</th>
                    <th className="px-4 py-3 text-start">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono-num px-4 py-3 font-semibold">{b.reference}</td>
                      <td className="px-4 py-3">{b.guestName}</td>
                      <td className="font-mono-num px-4 py-3 text-xs">
                        {b.checkIn} → {b.checkOut}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-end">
                        {formatTnd(b.totalTnd, locale)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">{t.status[b.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-3">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-mono-num text-sm font-bold">{p.providerSessionId}</p>
                    <p className="text-xs text-slate-500">
                      {p.provider} · {p.mode} · {t.status[p.status]}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono-num text-sm font-bold">
                      {formatTnd(p.amountTnd, locale)}
                    </span>
                    {p.status === 'PAID' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await portalService.refundPayment(p.id);
                          notify('success', 'Remboursement effectué');
                          loadData();
                        }}
                        className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:text-red-400"
                      >
                        {t.dashboards.refund}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {r.customerName} · {r.rating}★ ({r.moderatedStatus})
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = r.moderatedStatus === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED';
                      await portalService.moderateReview(r.id, next);
                      loadData();
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                  >
                    {r.moderatedStatus === 'PUBLISHED' ? 'Masquer' : 'Publier'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'audit' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                  <tr>
                    <th className="px-4 py-3 text-start">Horodatage</th>
                    <th className="px-4 py-3 text-start">Action</th>
                    <th className="px-4 py-3 text-start">Rôle</th>
                    <th className="px-4 py-3 text-start">Entité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="font-mono-num px-4 py-2.5">{log.createdAt.slice(0, 19)}</td>
                      <td className="font-mono-num px-4 py-2.5 font-semibold">{log.action}</td>
                      <td className="px-4 py-2.5">{log.actorRole}</td>
                      <td className="font-mono-num px-4 py-2.5">
                        {log.entityType}:{log.entityId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
