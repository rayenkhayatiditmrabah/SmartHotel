import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { HotelCard } from '../components/HotelCard';
import { useApp } from '../context/AppContext';
import { hotelService } from '../services/marketplace.service';
import type { Hotel } from '../types';
import { defaultCheckInDate, defaultCheckOutDate } from '../utils/format';

export function HotelsPage() {
  const { t } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [city, setCity] = useState(searchParams.get('city') || '');
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || defaultCheckInDate());
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || defaultCheckOutDate());
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [roomType, setRoomType] = useState(searchParams.get('roomType') || '');
  const [maxPrice, setMaxPrice] = useState(Number(searchParams.get('maxPrice') || 1500));
  const [minRating, setMinRating] = useState(Number(searchParams.get('minRating') || 0));
  const [amenity, setAmenity] = useState(searchParams.get('amenity') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hotelService.list({
        q,
        city,
        checkIn,
        checkOut,
        guests,
        category,
        roomType,
        maxPrice,
        minRating,
        amenity,
        sort,
        page,
        limit: 9,
      });
      setHotels(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } finally {
      setLoading(false);
    }
  }, [amenity, category, checkIn, checkOut, city, guests, maxPrice, minRating, page, q, roomType, sort]);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  const handleReset = () => {
    setCity('');
    setQ('');
    setCategory('');
    setRoomType('');
    setMaxPrice(1500);
    setMinRating(0);
    setAmenity('');
    setSort('featured');
    setPage(1);
    setSearchParams({});
  };

  const detailQs = `?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
            {t.search.title}
          </h1>
          <p className="font-mono-num mt-1 text-sm text-slate-600 dark:text-slate-400">
            {total} {t.search.resultsCount}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="sort-select" className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.search.sortBy}
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="featured">{t.search.sortFeatured}</option>
            <option value="price_asc">{t.search.sortPriceAsc}</option>
            <option value="price_desc">{t.search.sortPriceDesc}</option>
            <option value="rating_desc">{t.search.sortRating}</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <SlidersHorizontal className="h-4 w-4" />
                {t.search.filters}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline dark:text-blue-400"
              >
                <RotateCcw className="h-3 w-3" />
                {t.search.reset}
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="filter-q" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.hero.destinationLabel}
                </label>
                <input
                  id="filter-q"
                  type="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Hammamet, Djerba, Tunis..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="filter-checkin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.hero.checkIn}
                  </label>
                  <input
                    id="filter-checkin"
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="filter-checkout" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.hero.checkOut}
                  </label>
                  <input
                    id="filter-checkout"
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="filter-guests" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.hero.guests}
                </label>
                <select
                  id="filter-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.search.category}
                </label>
                <select
                  id="filter-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">{t.search.allCategories}</option>
                  <option value="RESORT">Resort</option>
                  <option value="BOUTIQUE">Boutique</option>
                  <option value="HERITAGE">Heritage / Medina</option>
                  <option value="DESERT">Oasis / Sahara</option>
                  <option value="BUSINESS">Business</option>
                </select>
              </div>

              <div>
                <label htmlFor="filter-roomtype" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.search.roomType}
                </label>
                <select
                  id="filter-roomtype"
                  value={roomType}
                  onChange={(e) => {
                    setRoomType(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">{t.search.allRooms}</option>
                  <option value="STANDARD">Standard</option>
                  <option value="DELUXE">Deluxe</option>
                  <option value="SUITE">Suite</option>
                  <option value="VILLA">Villa</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <label htmlFor="filter-price">{t.search.maxPrice}</label>
                  <span className="font-mono-num">{maxPrice} TND</span>
                </div>
                <input
                  id="filter-price"
                  type="range"
                  min={150}
                  max={1500}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-900 dark:accent-blue-500"
                />
              </div>

              <div>
                <label htmlFor="filter-rating" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.search.minRating}
                </label>
                <select
                  id="filter-rating"
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value={0}>0+</option>
                  <option value={4}>4.0+</option>
                  <option value={4.5}>4.5+</option>
                  <option value={4.8}>4.8+</option>
                </select>
              </div>

              <div>
                <label htmlFor="filter-amenity" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.search.amenity}
                </label>
                <select
                  id="filter-amenity"
                  value={amenity}
                  onChange={(e) => setAmenity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">—</option>
                  <option value="pool">Piscine / Pool</option>
                  <option value="spa">Spa & Thalasso</option>
                  <option value="beach">Plage / Beach</option>
                  <option value="breakfast">Petit-déjeuner</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : hotels.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {t.search.emptyTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {t.search.emptyDesc}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-5 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
              >
                {t.search.reset}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {hotels.map((hotel) => (
                  <HotelCard key={hotel.id} hotel={hotel} searchQuery={detailQs} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`font-mono-num rounded-lg px-3.5 py-2 text-sm font-semibold ${
                        p === page
                          ? 'bg-blue-900 text-white dark:bg-blue-600'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
