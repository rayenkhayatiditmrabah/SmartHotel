import type { Hotel, Locale, Room } from '../types';

export function formatTnd(amount: number, locale: Locale = 'fr'): string {
  const num = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat(
    locale === 'ar' ? 'ar-TN' : locale === 'en' ? 'en-US' : 'fr-TN',
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  ).format(num);
  return locale === 'ar' ? `${formatted} د.ت` : `${formatted} TND`;
}

export function defaultCheckInDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

export function defaultCheckOutDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
}

export function getHotelDescription(hotel: Hotel, locale: Locale): string {
  if (locale === 'en') return hotel.descriptionEn;
  if (locale === 'ar') return hotel.descriptionAr;
  return hotel.descriptionFr;
}

export function getRoomName(room: Room, locale: Locale): string {
  if (locale === 'en') return room.nameEn;
  if (locale === 'ar') return room.nameAr;
  return room.nameFr;
}

export function getRoomDescription(room: Room, locale: Locale): string {
  if (locale === 'en') return room.descriptionEn;
  if (locale === 'ar') return room.descriptionAr;
  return room.descriptionFr;
}
