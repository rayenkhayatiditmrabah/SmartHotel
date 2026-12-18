import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Hotel } from '../types';
import { formatTnd, getHotelDescription } from '../utils/format';
import { ImageWithFallback } from './ImageWithFallback';

interface HotelCardProps {
  hotel: Hotel;
  searchQuery?: string;
}

export function HotelCard({ hotel, searchQuery = '' }: HotelCardProps) {
  const { locale, t } = useApp();
  const primaryImage = hotel.images.find((i) => i.isPrimary)?.url || hotel.images[0]?.url;
  const price = hotel.startingPriceTnd || 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <Link to={`/hotels/${hotel.id}${searchQuery}`} className="block aspect-[4/3] overflow-hidden">
        <ImageWithFallback
          src={primaryImage}
          alt={hotel.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{hotel.city}</span>
          <span aria-hidden="true">·</span>
          <span>{hotel.stars}★</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-mono-num text-amber-700 dark:text-amber-400">
            <Star className="h-3.5 w-3.5 fill-current" />
            {hotel.ratingAverage.toFixed(1)}
          </span>
        </div>

        <Link to={`/hotels/${hotel.id}${searchQuery}`} className="mt-2 block">
          <h3 className="text-lg font-semibold leading-snug text-slate-900 group-hover:text-blue-900 dark:text-white dark:group-hover:text-blue-400">
            {hotel.name}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {getHotelDescription(hotel, locale)}
        </p>

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-4 mt-5 dark:border-slate-800">
          <div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {t.home.startingFrom}
            </span>
            <span className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
              {formatTnd(price, locale)}
            </span>
            <span className="ms-1 text-xs text-slate-500 dark:text-slate-400">
              {t.home.perNight}
            </span>
          </div>

          <Link
            to={`/hotels/${hotel.id}${searchQuery}`}
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-900 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {t.home.exploreHotel}
          </Link>
        </div>
      </div>
    </article>
  );
}
