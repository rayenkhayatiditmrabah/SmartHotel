import { useCallback, useEffect, useState } from 'react';
import { BedDouble, Building2, Calendar, DollarSign, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { hotelService, portalService } from '../services/marketplace.service';
import type { Booking, Hotel, Review, Room } from '../types';
import { formatTnd } from '../utils/format';

export function OwnerDashboard() {
  const { user, locale, t, notify, askConfirm } = useApp();
  const [tab, setTab] = useState<'overview' | 'hotels' | 'rooms' | 'bookings' | 'revenue'>('overview');
  const [stats, setStats] = useState({
    hotelsCount: 0,
    roomsCount: 0,
    bookingsCount: 0,
    confirmedCount: 0,
    netRevenueTnd: 0,
  });
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Hotel form
  const [hotelName, setHotelName] = useState('');
  const [hotelCity, setHotelCity] = useState('Hammamet');
  const [hotelRegion, setHotelRegion] = useState('Cap Bon');
  const [hotelAddress, setHotelAddress] = useState('');
  const [hotelDesc, setHotelDesc] = useState('');
  const [hotelStars, setHotelStars] = useState(4);

  // Create Room form
  const [roomHotelId, setRoomHotelId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomPrice, setRoomPrice] = useState(320);
  const [roomUnits, setRoomUnits] = useState(4);
  const [roomGuests, setRoomGuests] = useState(2);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getOwnerDashboard();
      setStats(res.stats);
      setHotels(res.hotels);
      setRooms(res.rooms);
      setBookings(res.bookings);
      setReviews(res.reviews);
      if (res.hotels.length && !roomHotelId) {
        setRoomHotelId(res.hotels[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [roomHotelId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await hotelService.create({
        name: hotelName,
        city: hotelCity,
        region: hotelRegion,
        address: hotelAddress,
        category: 'BOUTIQUE',
        stars: hotelStars,
        descriptionFr: hotelDesc,
        descriptionEn: hotelDesc,
        amenities: ['wifi', 'pool', 'breakfast'],
      });
      setHotelName('');
      setHotelAddress('');
      setHotelDesc('');
      notify('success', 'Hôtel créé (en attente de validation Admin)');
      loadData();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erreur création hôtel');
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomHotelId) return;
    try {
      await hotelService.createRoom(roomHotelId, {
        nameFr: roomName,
        nameEn: roomName,
        type: 'DELUXE',
        descriptionFr: `${roomName} — équipement complet et climatisation.`,
        descriptionEn: `${roomName} — full amenities and air conditioning.`,
        pricePerNightTnd: roomPrice,
        maxGuests: roomGuests,
        totalUnits: roomUnits,
        amenities: ['wifi', 'ac', 'breakfast'],
      });
      setRoomName('');
      notify('success', 'Chambre ajoutée');
      loadData();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erreur création chambre');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
          {t.nav.ownerPortal} — {user?.name}
        </h1>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        {[
          { id: 'overview', label: t.dashboards.overview, icon: DollarSign },
          { id: 'hotels', label: t.dashboards.hotels, icon: Building2 },
          { id: 'rooms', label: t.dashboards.rooms, icon: BedDouble },
          { id: 'bookings', label: t.dashboards.bookings, icon: Calendar },
          { id: 'revenue', label: t.dashboards.revenue, icon: DollarSign },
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
        <div className="mt-8 space-y-8">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs text-slate-500">{t.dashboards.hotels}</span>
                  <p className="font-mono-num mt-1 text-2xl font-bold">{stats.hotelsCount}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs text-slate-500">{t.dashboards.rooms}</span>
                  <p className="font-mono-num mt-1 text-2xl font-bold">{stats.roomsCount}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs text-slate-500">{t.dashboards.bookings}</span>
                  <p className="font-mono-num mt-1 text-2xl font-bold">{stats.bookingsCount}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs text-slate-500">Revenu net (TND)</span>
                  <p className="font-mono-num mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {formatTnd(stats.netRevenueTnd, locale)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold">{t.dashboards.reviews} ({reviews.length})</h2>
                <div className="mt-4 space-y-3">
                  {reviews.slice(0, 4).map((r) => (
                    <div key={r.id} className="border-b border-slate-100 pb-3 text-sm dark:border-slate-800">
                      <span className="font-semibold">{r.customerName}</span> ·{' '}
                      <span className="font-mono-num text-amber-600">{r.rating}★</span>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'hotels' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleCreateHotel}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <Plus className="h-4 w-4" />
                  Ajouter un hôtel
                </h2>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder="Nom de l'établissement"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={hotelCity}
                    onChange={(e) => setHotelCity(e.target.value)}
                    placeholder="Ville"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="text"
                    required
                    value={hotelRegion}
                    onChange={(e) => setHotelRegion(e.target.value)}
                    placeholder="Région"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={hotelAddress}
                  onChange={(e) => setHotelAddress(e.target.value)}
                  placeholder="Adresse complète"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <select
                  value={hotelStars}
                  onChange={(e) => setHotelStars(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {[3, 4, 5].map((s) => (
                    <option key={s} value={s}>
                      {s} étoiles
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  minLength={15}
                  rows={3}
                  value={hotelDesc}
                  onChange={(e) => setHotelDesc(e.target.value)}
                  placeholder="Description de l'établissement (min 15 car.)"
                  className="w-full rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white dark:bg-blue-600"
                >
                  Créer l'hôtel
                </button>
              </form>

              <div className="space-y-4 lg:col-span-7">
                {hotels.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <h3 className="text-base font-semibold">{h.name}</h3>
                      <p className="text-xs text-slate-500">
                        {h.city} · {h.stars}★ · {t.status[h.status]}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Supprimer ${h.name}`}
                      onClick={() =>
                        askConfirm({
                          title: `Supprimer ${h.name}`,
                          message: 'Cette action supprimera l’hôtel et ses chambres.',
                          confirmLabel: 'Supprimer',
                          onConfirm: async () => {
                            await hotelService.remove(h.id);
                            notify('success', 'Hôtel supprimé');
                            loadData();
                          },
                        })
                      }
                      className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'rooms' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleCreateRoom}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="text-base font-semibold">Ajouter une chambre</h2>
                <select
                  value={roomHotelId}
                  onChange={(e) => setRoomHotelId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {hotels.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Nom de la chambre / suite"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    required
                    min={50}
                    value={roomPrice}
                    onChange={(e) => setRoomPrice(Number(e.target.value))}
                    placeholder="Prix TND"
                    className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    value={roomUnits}
                    onChange={(e) => setRoomUnits(Number(e.target.value))}
                    placeholder="Unités"
                    className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    value={roomGuests}
                    onChange={(e) => setRoomGuests(Number(e.target.value))}
                    placeholder="Pers."
                    className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white dark:bg-blue-600"
                >
                  Ajouter la chambre
                </button>
              </form>

              <div className="space-y-3 lg:col-span-7">
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <p className="text-sm font-semibold">{r.nameFr}</p>
                      <p className="font-mono-num text-xs text-slate-500">
                        {formatTnd(r.pricePerNightTnd, locale)} / nuit · {r.totalUnits} unités ·{' '}
                        {r.maxGuests} pers. max
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Supprimer ${r.nameFr}`}
                      onClick={async () => {
                        await hotelService.deleteRoom(r.id);
                        notify('success', 'Chambre supprimée');
                        loadData();
                      }}
                      className="text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs dark:border-slate-800 dark:bg-slate-950">
                  <tr>
                    <th className="px-4 py-3 text-start">Réf.</th>
                    <th className="px-4 py-3 text-start">Voyageur</th>
                    <th className="px-4 py-3 text-start">Hôtel</th>
                    <th className="px-4 py-3 text-start">Dates</th>
                    <th className="px-4 py-3 text-end">Net Propriétaire</th>
                    <th className="px-4 py-3 text-start">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono-num px-4 py-3 font-semibold">{b.reference}</td>
                      <td className="px-4 py-3">{b.guestName}</td>
                      <td className="px-4 py-3">{b.hotelName}</td>
                      <td className="font-mono-num px-4 py-3 text-xs">
                        {b.checkIn} → {b.checkOut}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-end font-semibold">
                        {formatTnd(b.ownerNetTnd, locale)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">{t.status[b.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'revenue' && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold">Revenus nets & Versements (TND)</h2>
              <p className="font-mono-num mt-2 text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatTnd(stats.netRevenueTnd, locale)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Après déduction de la commission SmartHotel (12%).
              </p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
