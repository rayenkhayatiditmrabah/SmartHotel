import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Search, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { HotelCard } from '../components/HotelCard';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../context/AppContext';
import { hotelService } from '../services/marketplace.service';
import type { Coupon, Hotel } from '../types';
import { defaultCheckInDate, defaultCheckOutDate } from '../utils/format';

const DESTINATIONS = [
  {
    city: 'Hammamet',
    regionFr: 'Cap Bon · Plages & Thalasso',
    regionEn: 'Cap Bon · Beaches & Thalasso',
    regionAr: 'الوطن القبلي · شواطئ وعلاج بمياه البحر',
    image: '/src/assets/images/hero_tunisian_resort_1797531933214.jpg',
  },
  {
    city: 'Djerba',
    regionFr: 'Île des Rêves · Lagons & Coupoles',
    regionEn: 'Island Sanctuary · Lagoons & Domes',
    regionAr: 'جزيرة الأحلام · شواطئ وقباب',
    image: '/src/assets/images/hotel_djerba_palace_1797531933444.jpg',
  },
  {
    city: 'Tunis',
    regionFr: 'Médina UNESCO · Palais & Culture',
    regionEn: 'UNESCO Medina · Heritage Palaces',
    regionAr: 'المدينة العتيقة · قصور وتراث',
    image: '/src/assets/images/hotel_tunis_medina_1797531934306.jpg',
  },
  {
    city: 'Tozeur',
    regionFr: 'Djerid · Oasis & Dunes du Sahara',
    regionEn: 'Djerid · Palm Oases & Sahara',
    regionAr: 'الجريد · واحات وصحراء',
    image: '/src/assets/images/hotel_tozeur_oasis_1797531933972.jpg',
  },
];

export function HomePage() {
  const { locale, t } = useApp();
  const navigate = useNavigate();
  const [city, setCity] = useState('');
  const [checkIn, setCheckIn] = useState(defaultCheckInDate);
  const [checkOut, setCheckOut] = useState(defaultCheckOutDate);
  const [guests, setGuests] = useState(2);
  const [featuredHotels, setFeaturedHotels] = useState<Hotel[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hotelService
      .list({ limit: 6 })
      .then((res) => {
        setFeaturedHotels(res.items.slice(0, 3));
        setCoupons(res.coupons);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      city,
      checkIn,
      checkOut,
      guests: String(guests),
    });
    navigate(`/hotels?${qs.toString()}`);
  };

  return (
    <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
        <div className="absolute inset-0">
          <ImageWithFallback
            src="/src/assets/images/hero_tunisian_resort_1797531933214.jpg"
            alt="Dar Al-Bahr Hammamet"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/50 to-slate-950/35" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
            {t.hero.kicker}
          </p>
          <h1 className="font-display text-balance mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t.hero.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            {t.hero.subtitle}
          </p>

          {/* Search Form */}
          <form
            onSubmit={handleSearch}
            className="mt-10 grid grid-cols-1 gap-3 rounded-xl border border-white/20 bg-white/95 p-4 shadow-xl backdrop-blur-md md:grid-cols-12 dark:border-slate-700 dark:bg-slate-900/95"
          >
            <div className="md:col-span-4">
              <label
                htmlFor="hero-destination"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <MapPin className="h-3.5 w-3.5" />
                {t.hero.destinationLabel}
              </label>
              <input
                id="hero-destination"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t.hero.destinationPlaceholder}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="hero-checkin"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <Calendar className="h-3.5 w-3.5" />
                {t.hero.checkIn}
              </label>
              <input
                id="hero-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="hero-checkout"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <Calendar className="h-3.5 w-3.5" />
                {t.hero.checkOut}
              </label>
              <input
                id="hero-checkout"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="md:col-span-1">
              <label
                htmlFor="hero-guests"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <Users className="h-3.5 w-3.5" />
                {t.hero.guests}
              </label>
              <select
                id="hero-guests"
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end md:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Search className="h-4 w-4" />
                {t.hero.searchBtn}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t.home.featuredSub}
            </p>
          </div>
          <Link
            to="/hotels"
            className="text-sm font-semibold text-blue-900 hover:underline whitespace-nowrap shrink-0 dark:text-blue-400"
          >
            {t.home.viewAllHotels} →
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredHotels.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                searchQuery={`?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Popular Tunisian Destinations */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
            {t.home.destinationsTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t.home.destinationsSub}
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DESTINATIONS.map((dest) => (
              <Link
                key={dest.city}
                to={`/hotels?city=${encodeURIComponent(dest.city)}`}
                className="group relative overflow-hidden rounded-xl border border-slate-200 aspect-[4/3] dark:border-slate-800"
              >
                <ImageWithFallback
                  src={dest.image}
                  alt={dest.city}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-4 start-4 end-4">
                  <h3 className="text-lg font-bold text-white">{dest.city}</h3>
                  <p className="mt-0.5 text-xs text-slate-200">
                    {locale === 'ar'
                      ? dest.regionAr
                      : locale === 'en'
                      ? dest.regionEn
                      : dest.regionFr}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Offers & Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
              {t.home.benefitsTitle}
            </h2>
            <div className="mt-6 space-y-6">
              {[
                { title: t.home.benefit1Title, desc: t.home.benefit1Desc, num: '01.' },
                { title: t.home.benefit2Title, desc: t.home.benefit2Desc, num: '02.' },
                { title: t.home.benefit3Title, desc: t.home.benefit3Desc, num: '03.' },
              ].map((b) => (
                <div
                  key={b.num}
                  className="flex gap-4 border-b border-slate-200 pb-5 last:border-b-0 dark:border-slate-800"
                >
                  <span className="font-mono-num text-sm font-semibold text-blue-900 dark:text-blue-400">
                    {b.num}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {b.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <Sparkles className="h-4 w-4" />
                <h3 className="text-base font-semibold">{t.home.offersTitle}</h3>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {t.home.offersSub}
              </p>

              <div className="mt-5 space-y-3">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div>
                      <span className="font-mono-num text-sm font-bold text-blue-900 dark:text-blue-400">
                        {c.code}
                      </span>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {locale === 'ar'
                          ? c.descriptionAr
                          : locale === 'en'
                          ? c.descriptionEn
                          : c.descriptionFr}
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      -{c.discountPercent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-900 dark:text-blue-400" />
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {t.home.testimonialsTitle}
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                name: 'Amina Ben Ali',
                city: 'Tunis · Dar Al-Bahr Resort',
                quote:
                  'Réservation confirmée en quelques secondes en TND, accueil remarquable à Hammamet et centre thalasso exceptionnel.',
              },
              {
                name: 'Mehdi Khelifi',
                city: 'Sfax · Palais El-Djerba Suites',
                quote:
                  'Transparence totale sur les taxes locales et facture claire pour nos séjours familiaux à Djerba.',
              },
              {
                name: 'Inès Jaziri',
                city: 'Sousse · Dar El-Medina Heritage',
                quote:
                  'Une sélection authentique d’établissements tunisiens avec disponibilité réelle vérifiée.',
              },
            ].map((item) => (
              <blockquote
                key={item.name}
                className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  “{item.quote}”
                </p>
                <footer className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-900 dark:text-white">{item.name}</strong>
                  <span className="mx-1.5">·</span>
                  <span>{item.city}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
