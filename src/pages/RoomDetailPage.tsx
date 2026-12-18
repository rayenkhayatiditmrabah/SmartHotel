import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../context/AppContext';
import { hotelService } from '../services/marketplace.service';
import type { Hotel, Room } from '../types';
import { formatTnd, getRoomDescription, getRoomName } from '../utils/format';

export function RoomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { locale, t } = useApp();
  const [room, setRoom] = useState<Room | null>(null);
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    hotelService
      .getRoom(id)
      .then((res) => {
        setRoom(res.room);
        setHotel(res.hotel);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!room || !hotel) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">Chambre introuvable</h1>
        <Link to="/hotels" className="mt-4 inline-block text-blue-900 underline">
          {t.home.viewAllHotels}
        </Link>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to={`/hotels/${hotel.id}`}
        className="text-xs font-semibold text-blue-900 hover:underline dark:text-blue-400"
      >
        ← {hotel.name}
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-slate-200 md:col-span-7 aspect-[4/3] dark:border-slate-800">
          <ImageWithFallback
            src={room.imageUrl}
            alt={getRoomName(room, locale)}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="md:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <span className="font-mono-num text-xs font-semibold text-slate-500">
              {room.type} · {room.maxGuests} {t.hotel.maxGuests}
            </span>
            <h1 className="font-display mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
              {getRoomName(room, locale)}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {getRoomDescription(room, locale)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
              {room.amenities.map((a) => (
                <span key={a} className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  {a}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                {formatTnd(room.pricePerNightTnd, locale)}
              </span>
              <span className="text-xs text-slate-500">{t.home.perNight}</span>
            </div>
            <Link
              to={`/hotels/${hotel.id}?roomId=${room.id}`}
              className="mt-4 block w-full rounded-lg bg-blue-900 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
            >
              {t.hotel.confirmAndPay}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
