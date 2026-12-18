import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, CreditCard, Heart, Lock, MapPin, Star } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../context/AppContext';
import { ApiError } from '../lib/api';
import {
  bookingService,
  hotelService,
  paymentService,
  reviewService,
} from '../services/marketplace.service';
import type { Booking, Hotel, PaymentProviderType, Review, Room } from '../types';
import {
  defaultCheckInDate,
  defaultCheckOutDate,
  formatTnd,
  getHotelDescription,
  getRoomDescription,
  getRoomName,
} from '../utils/format';

const EXTRA_SERVICES = [
  { id: 'breakfast_buffet', labelFr: 'Petit-déjeuner buffet (45 TND / pers / nuit)', labelEn: 'Buffet breakfast (45 TND / guest / night)', labelAr: 'فطور الصباح بوفيه (45 د.ت / شخص / ليلة)', price: 45, perGuestNight: true },
  { id: 'airport_transfer', labelFr: 'Transfert aéroport privé (85 TND)', labelEn: 'Private airport transfer (85 TND)', labelAr: 'نقل خاص من المطار (85 د.ت)', price: 85, perGuestNight: false },
  { id: 'thalasso_spa_pass', labelFr: 'Accès Spa & Thalasso (140 TND)', labelEn: 'Thalasso Spa Pass (140 TND)', labelAr: 'دخول السبا والعلاج بمياه البحر (140 د.ت)', price: 140, perGuestNight: false },
  { id: 'late_checkout', labelFr: 'Départ tardif 16h (60 TND)', labelEn: 'Late check-out 16:00 (60 TND)', labelAr: 'مغادرة متأخرة 16:00 (60 د.ت)', price: 60, perGuestNight: false },
];

export function HotelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, locale, t, notify } = useApp();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [favorited, setFavorited] = useState(false);

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || defaultCheckInDate());
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || defaultCheckOutDate());
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [roomsCount, setRoomsCount] = useState(1);
  const [selectedRoomId, setSelectedRoomId] = useState(searchParams.get('roomId') || '');
  const [extras, setExtras] = useState<string[]>([]);
  const [couponCode, setCouponCode] = useState('');

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Payment checkout dialog state
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [providerChoice, setProviderChoice] = useState<PaymentProviderType>('LOCAL_TUNISIA_ADAPTER');
  const [checkoutPayload, setCheckoutPayload] = useState<{
    notice: string;
    providerSessionId: string;
    sandboxWebhookHelper?: { payload: unknown; signature: string };
  } | null>(null);
  const [paying, setPaying] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.name);
      setGuestEmail((prev) => prev || user.email);
      setGuestPhone((prev) => prev || user.phone);
    }
  }, [user]);

  const loadHotel = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await hotelService.getById(id, checkIn, checkOut);
      setHotel(res.hotel);
      setRooms(res.rooms);
      setReviews(res.reviews);
      if (res.rooms.length && !selectedRoomId) {
        setSelectedRoomId(res.rooms[0].id);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load hotel');
    } finally {
      setLoading(false);
    }
  }, [checkIn, checkOut, id, notify, selectedRoomId]);

  useEffect(() => {
    loadHotel();
  }, [loadHotel]);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0];

  const nights = useMemo(() => {
    const a = new Date(`${checkIn}T00:00:00Z`).getTime();
    const b = new Date(`${checkOut}T00:00:00Z`).getTime();
    const diff = Math.round((b - a) / 86400000);
    return diff > 0 ? diff : 1;
  }, [checkIn, checkOut]);

  const pricePreview = useMemo(() => {
    if (!selectedRoom) return { subtotal: 0, extrasTotal: 0, discount: 0, taxes: 0, total: 0 };
    const subtotal = selectedRoom.pricePerNightTnd * nights * roomsCount;
    let extrasTotal = 0;
    for (const ex of EXTRA_SERVICES) {
      if (extras.includes(ex.id)) {
        extrasTotal += ex.perGuestNight ? ex.price * guests * nights : ex.price;
      }
    }
    const pct =
      couponCode.trim().toUpperCase() === 'TUNISIA15'
        ? 0.15
        : couponCode.trim().toUpperCase() === 'SAHARA10'
        ? 0.1
        : 0;
    const discount = (subtotal + extrasTotal) * pct;
    const base = subtotal + extrasTotal - discount;
    const taxes = base * 0.08;
    const total = base + taxes;
    return { subtotal, extrasTotal, discount, taxes, total };
  }, [couponCode, extras, guests, nights, roomsCount, selectedRoom]);

  const handleToggleExtra = (serviceId: string) => {
    setExtras((prev) =>
      prev.includes(serviceId) ? prev.filter((x) => x !== serviceId) : [...prev, serviceId]
    );
  };

  const handleToggleFavorite = async () => {
    if (!user || !hotel) {
      navigate('/login');
      return;
    }
    const res = await reviewService.toggleFavorite(hotel.id);
    setFavorited(res.favorited);
    notify('success', res.favorited ? 'Ajouté aux favoris' : 'Retiré des favoris');
  };

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!hotel || !selectedRoom) return;
    setSubmitting(true);
    try {
      const { booking } = await bookingService.create({
        hotelId: hotel.id,
        roomId: selectedRoom.id,
        checkIn,
        checkOut,
        guests,
        roomsCount,
        extraServices: extras,
        couponCode: couponCode.trim() || undefined,
        guestName,
        guestEmail,
        guestPhone,
        specialRequests: specialRequests.trim() || undefined,
      });

      const checkoutRes = await paymentService.createCheckout(booking.id, providerChoice);
      setActiveBooking(booking);
      setCheckoutPayload({
        notice: checkoutRes.checkout.notice,
        providerSessionId: checkoutRes.checkout.providerSessionId,
        sandboxWebhookHelper: checkoutRes.sandboxWebhookHelper,
      });
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Booking error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteTestPayment = async () => {
    if (!checkoutPayload?.sandboxWebhookHelper || !activeBooking) return;
    setPaying(true);
    try {
      await paymentService.sendVerifiedWebhook(
        checkoutPayload.sandboxWebhookHelper.payload,
        checkoutPayload.sandboxWebhookHelper.signature
      );
      notify('success', `${t.payment.successTitle} (${activeBooking.reference})`);
      setActiveBooking(null);
      setCheckoutPayload(null);
      navigate('/dashboard');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Webhook failed');
    } finally {
      setPaying(false);
    }
  };

  const handlePublishReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !hotel) {
      navigate('/login');
      return;
    }
    try {
      const res = await reviewService.create({
        hotelId: hotel.id,
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviews((prev) => [res.review, ...prev]);
      setReviewComment('');
      notify('success', 'Avis publié');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to publish review');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-80 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Hôtel introuvable</h1>
        <Link to="/hotels" className="mt-4 inline-block text-blue-900 underline dark:text-blue-400">
          {t.home.viewAllHotels}
        </Link>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {hotel.city}, {hotel.region}
            </span>
            <span>·</span>
            <span>{hotel.stars}★</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-mono-num text-amber-700 dark:text-amber-400">
              <Star className="h-3.5 w-3.5 fill-current" />
              {hotel.ratingAverage.toFixed(1)} ({hotel.reviewCount})
            </span>
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold text-slate-900 sm:text-4xl dark:text-white">
            {hotel.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{hotel.address}</p>
        </div>

        <button
          type="button"
          onClick={handleToggleFavorite}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Heart className={`h-4 w-4 ${favorited ? 'fill-red-500 text-red-500' : ''}`} />
          {t.dashboards.favorites}
        </button>
      </div>

      {/* Gallery */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-slate-200 md:col-span-8 aspect-[16/10] dark:border-slate-800">
          <ImageWithFallback
            src={hotel.images[0]?.url}
            alt={hotel.name}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="grid grid-cols-2 gap-4 md:col-span-4 md:grid-cols-1">
          {(hotel.images.slice(1, 3).length ? hotel.images.slice(1, 3) : hotel.images.slice(0, 1)).map(
            (img, i) => (
              <div
                key={`${img.id}_${i}`}
                className="overflow-hidden rounded-xl border border-slate-200 aspect-[16/10] dark:border-slate-800"
              >
                <ImageWithFallback
                  src={img.url}
                  alt={img.caption}
                  className="h-full w-full object-cover"
                />
              </div>
            )
          )}
        </div>
      </div>

      {/* Content + Sticky Booking Module */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <div>
            <p className="text-base leading-relaxed text-slate-700 dark:text-slate-300">
              {getHotelDescription(hotel, locale)}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              {hotel.amenities.map((am) => (
                <span key={am} className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  {am}
                </span>
              ))}
            </div>
          </div>

          {/* Rooms Selection */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {t.hotel.roomsTitle}
            </h2>
            <div className="mt-4 space-y-4">
              {rooms.map((room) => {
                const isSelected = selectedRoom?.id === room.id;
                const avail = room.availableUnits ?? room.totalUnits;
                return (
                  <div
                    key={room.id}
                    className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row ${
                      isSelected
                        ? 'border-blue-900 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="w-full overflow-hidden rounded-lg sm:w-44 aspect-[4/3] shrink-0">
                      <ImageWithFallback
                        src={room.imageUrl}
                        alt={getRoomName(room, locale)}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            to={`/rooms/${room.id}`}
                            className="text-base font-semibold text-slate-900 hover:text-blue-900 dark:text-white dark:hover:text-blue-400"
                          >
                            {getRoomName(room, locale)}
                          </Link>
                          <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                            {formatTnd(room.pricePerNightTnd, locale)} {t.home.perNight}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {getRoomDescription(room, locale)}
                        </p>
                        <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-num">
                            {room.maxGuests} {t.hotel.maxGuests}
                          </span>
                          <span>·</span>
                          <span className="font-mono-num text-emerald-700 dark:text-emerald-400">
                            {avail} {t.hotel.availableUnits}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedRoomId(room.id)}
                          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'bg-blue-900 text-white dark:bg-blue-600'
                              : 'border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isSelected ? t.hotel.selected : t.hotel.selectRoom}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Reviews */}
          <section className="border-t border-slate-200 pt-8 dark:border-slate-800">
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {t.hotel.reviewsTitle}
            </h2>

            {user && (
              <form
                onSubmit={handlePublishReview}
                className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.hotel.writeReview}
                  </span>
                  <select
                    aria-label="Rating"
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="font-mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  minLength={5}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={2}
                  placeholder="Partagez votre expérience..."
                  className="mt-3 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 dark:bg-blue-600"
                  >
                    {t.hotel.publishReview}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-5 space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <strong className="text-sm text-slate-900 dark:text-white">
                      {rev.customerName}
                    </strong>
                    <span className="font-mono-num text-amber-700 dark:text-amber-400">
                      {rev.rating}.0 ★
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Reservation Form */}
        <aside className="lg:col-span-5">
          <form
            onSubmit={handleReserve}
            className="sticky top-24 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t.hotel.bookingSummary}
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bk-checkin" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.hero.checkIn}
                </label>
                <input
                  id="bk-checkin"
                  type="date"
                  required
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="bk-checkout" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.hero.checkOut}
                </label>
                <input
                  id="bk-checkout"
                  type="date"
                  required
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="bk-guests" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.hero.guests}
                </label>
                <input
                  id="bk-guests"
                  type="number"
                  min={1}
                  max={8}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="bk-rooms" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Chambres
                </label>
                <input
                  id="bk-rooms"
                  type="number"
                  min={1}
                  max={4}
                  value={roomsCount}
                  onChange={(e) => setRoomsCount(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            {/* Extra Services */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.hotel.extraServices}
              </span>
              <div className="mt-2 space-y-2">
                {EXTRA_SERVICES.map((svc) => (
                  <label key={svc.id} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={extras.includes(svc.id)}
                      onChange={() => handleToggleExtra(svc.id)}
                      className="rounded border-slate-300 text-blue-900"
                    />
                    <span>
                      {locale === 'ar' ? svc.labelAr : locale === 'en' ? svc.labelEn : svc.labelFr}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Coupon */}
            <div className="mt-4">
              <label htmlFor="bk-coupon" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.hotel.couponCode}
              </label>
              <input
                id="bk-coupon"
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="TUNISIA15"
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            {/* Guest Info */}
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.hotel.guestDetails}
              </span>
              <input
                type="text"
                required
                aria-label={t.hotel.fullName}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={t.hotel.fullName}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  required
                  aria-label={t.hotel.email}
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder={t.hotel.email}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="tel"
                  required
                  aria-label={t.hotel.phone}
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+216 22 450 110"
                  className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <input
                type="text"
                aria-label={t.hotel.specialRequests}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder={t.hotel.specialRequests}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            {/* Price Breakdown */}
            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>
                  {t.hotel.subtotal} ({nights} {t.hotel.nights})
                </span>
                <span className="font-mono-num">{formatTnd(pricePreview.subtotal, locale)}</span>
              </div>
              {pricePreview.extrasTotal > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{t.hotel.extras}</span>
                  <span className="font-mono-num">{formatTnd(pricePreview.extrasTotal, locale)}</span>
                </div>
              )}
              {pricePreview.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>{t.hotel.discount}</span>
                  <span className="font-mono-num">-{formatTnd(pricePreview.discount, locale)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{t.hotel.taxes}</span>
                <span className="font-mono-num">{formatTnd(pricePreview.taxes, locale)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                <span>{t.hotel.total}</span>
                <span className="font-mono-num">{formatTnd(pricePreview.total, locale)}</span>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="bk-provider" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                {t.payment.providerLabel}
              </label>
              <select
                id="bk-provider"
                value={providerChoice}
                onChange={(e) => setProviderChoice(e.target.value as PaymentProviderType)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="LOCAL_TUNISIA_ADAPTER">{t.payment.localTunisia}</option>
                <option value="STRIPE_TEST">{t.payment.stripeTest}</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Lock className="h-4 w-4" />
              {user ? t.hotel.confirmAndPay : t.hotel.signInToBook}
            </button>
          </form>
        </aside>
      </div>

      {/* Sandbox Checkout Modal */}
      {activeBooking && checkoutPayload && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-blue-900 dark:text-blue-400">
              <CreditCard className="h-5 w-5" />
              <h3 className="text-lg font-semibold">{t.payment.title}</h3>
            </div>
            <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              {checkoutPayload.notice}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Référence</span>
                <span className="font-mono-num font-semibold">{activeBooking.reference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Session ID</span>
                <span className="font-mono-num text-xs">{checkoutPayload.providerSessionId}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-slate-800">
                <span>{t.payment.amountDue}</span>
                <span className="font-mono-num">{formatTnd(activeBooking.totalTnd, locale)}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveBooking(null);
                  setCheckoutPayload(null);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={handleCompleteTestPayment}
                className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {t.payment.verifyAndConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
