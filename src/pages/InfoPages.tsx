import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useApp } from '../context/AppContext';

export function DestinationsPage() {
  const { locale, t } = useApp();
  const regions = [
    {
      city: 'Hammamet',
      descFr: 'Stations balnéaires, golfe azur et centres de thalassothérapie de renommée internationale.',
      descEn: 'Coastal resorts, azure bays, and renowned marine thalassotherapy retreats.',
      descAr: 'منتجعات ساحلية ومراكز علاج بمياه البحر مطلة على خليج الحمامات.',
      image: '/src/assets/images/hero_tunisian_resort_1797531933214.jpg',
    },
    {
      city: 'Djerba',
      descFr: 'Île méditerranéenne aux plages de sable blanc, coupoles traditionnelles et palmeraies.',
      descEn: 'Mediterranean island famed for white sand beaches, whitewashed domes, and palm groves.',
      descAr: 'جزيرة متوسطية تشتهر بشواطئها البيضاء وقبابها التقليدية وواحات النخيل.',
      image: '/src/assets/images/hotel_djerba_palace_1797531933444.jpg',
    },
    {
      city: 'Tunis',
      descFr: 'Palais historiques et maisons d’hôtes de charme au cœur de la Médina classée UNESCO.',
      descEn: 'Historic palaces and boutique guesthouses inside the UNESCO-listed Tunis Medina.',
      descAr: 'قصور تاريخية ودور ضيافة في قلب المدينة العتيقة بتونس.',
      image: '/src/assets/images/hotel_tunis_medina_1797531934306.jpg',
    },
    {
      city: 'Tozeur',
      descFr: 'Porte du Sahara tunisien, architecture de briques ocre et oasis millénaires.',
      descEn: 'Gateway to the Tunisian Sahara featuring ochre brickwork and ancient palm oases.',
      descAr: 'بوابة الصحراء التونسية وواحات النخيل العريقة في الجريد.',
      image: '/src/assets/images/hotel_tozeur_oasis_1797531933972.jpg',
    },
    {
      city: 'Sousse',
      descFr: 'Marina de Port El Kantaoui, médina fortifiée et hôtellerie d’affaires côtière.',
      descEn: 'Port El Kantaoui marina, historic Ribat, and contemporary coastal hospitality.',
      descAr: 'مرسى القنطاوي والرباط التاريخي والضيافة الساحلية المعاصرة.',
      image: '/src/assets/images/hotel_sousse_marina_1797531935060.jpg',
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-slate-900 dark:text-white">
        {t.home.destinationsTitle}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {t.home.destinationsSub}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {regions.map((r) => (
          <Link
            key={r.city}
            to={`/hotels?city=${encodeURIComponent(r.city)}`}
            className="group overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="aspect-[4/3] overflow-hidden">
              <ImageWithFallback
                src={r.image}
                alt={r.city}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{r.city}</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {locale === 'ar' ? r.descAr : locale === 'en' ? r.descEn : r.descFr}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function OffersPage() {
  const { locale, t, notify } = useApp();
  const offers = [
    {
      code: 'TUNISIA15',
      discount: '15%',
      titleFr: 'Évasion Méditerranéenne',
      titleEn: 'Mediterranean Escape',
      titleAr: 'عطلة متوسطية',
      descFr: 'Valable sur les séjours balnéaires à Hammamet, Djerba et Sousse en TND.',
      descEn: 'Valid on coastal stays across Hammamet, Djerba, and Sousse in TND.',
      descAr: 'صالح للإقامات الساحلية في الحمامات وجربة وسوسة.',
    },
    {
      code: 'SAHARA10',
      discount: '10%',
      titleFr: 'Découverte Oasis & Médina',
      titleEn: 'Oasis & Medina Discovery',
      titleAr: 'اكتشاف الواحات والمدينة العتيقة',
      descFr: 'Applicable sur les propriétés patrimoniales et hôtels du Sud tunisien.',
      descEn: 'Applies to heritage riads and southern oasis resorts.',
      descAr: 'يطبق على الإقامات التراثية ومنتجعات الجنوب.',
    },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-slate-900 dark:text-white">
        {t.home.offersTitle}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.home.offersSub}</p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {offers.map((o) => (
          <div
            key={o.code}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <span className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                -{o.discount} · {o.code}
              </span>
              <h2 className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                {locale === 'ar' ? o.titleAr : locale === 'en' ? o.titleEn : o.titleFr}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {locale === 'ar' ? o.descAr : locale === 'en' ? o.descEn : o.descFr}
              </p>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(o.code);
                  notify('success', `${o.code} copié`);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200"
              >
                Copier {o.code}
              </button>
              <Link
                to="/hotels"
                className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-600"
              >
                {t.nav.hotels}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export function AboutPage() {
  const { t } = useApp();
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-slate-900 dark:text-white">
        {t.nav.about} — SmartHotel
      </h1>
      <div className="mt-6 space-y-5 text-base leading-relaxed text-slate-700 dark:text-slate-300">
        <p>
          SmartHotel est une place de marché hôtelière multi-établissements conçue pour valoriser
          l’hospitalité tunisienne, des palais de la Médina de Tunis aux complexes thalasso de
          Hammamet et Djerba jusqu’aux oasis du Djerid.
        </p>
        <p>
          Chaque établissement est vérifié par notre équipe d’administration avant publication. Les
          tarifs sont calculés côté serveur en Dinar Tunisien (TND), incluant taxes locales et
          protection contre toute double réservation.
        </p>
      </div>
    </main>
  );
}

export function ContactPage() {
  const { t, notify } = useApp();
  const [sent, setSent] = useState(false);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-slate-900 dark:text-white">
        {t.nav.contact}
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Support Voyageurs & Partenaires Hôteliers · Tunis, Tunisie
      </p>

      {sent ? (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
          Message envoyé avec succès. Notre équipe support vous répondra sous 24h ouvrées.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
            notify('success', 'Message envoyé');
          }}
          className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <input
            type="text"
            required
            placeholder="Nom complet"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="email"
            required
            placeholder="Email"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            required
            rows={4}
            placeholder="Votre message..."
            className="w-full rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-blue-600"
          >
            Envoyer
          </button>
        </form>
      )}
    </main>
  );
}

export function FaqPage() {
  const faqs = [
    {
      q: 'Quelle est la devise affichée et facturée sur SmartHotel ?',
      a: 'Tous les tarifs sont affichés et calculés côté serveur en Dinar Tunisien (TND), incluant la TVA et les taxes de séjour locales.',
    },
    {
      q: 'Comment fonctionne la prévention contre la double réservation ?',
      a: 'Lorsqu’une réservation est soumise, le serveur vérifie les chevauchements de dates et verrouille les unités disponibles de manière atomique.',
    },
    {
      q: 'Comment devenir propriétaire partenaire sur SmartHotel ?',
      a: 'Créez un compte Propriétaire d’hôtel, soumettez votre établissement et vos chambres ; l’équipe d’administration valide votre dossier avant mise en ligne.',
    },
  ];
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-slate-900 dark:text-white">FAQ</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((item) => (
          <div
            key={item.q}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{item.q}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.a}</p>
          </div>
        ))}
      </div>
    </main>
  );
}

export function LegalPage({ type }: { type: 'terms' | 'privacy' }) {
  const { t } = useApp();
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-slate-900 dark:text-white">
        {type === 'terms' ? t.footer.terms : t.footer.privacy}
      </h1>
      <p className="mt-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {type === 'terms'
          ? 'Les réservations effectuées sur SmartHotel sont confirmées exclusivement après réception d’une notification webhook signée et vérifiée par le serveur. Aucune donnée de carte bancaire n’est stockée par SmartHotel.'
          : 'SmartHotel protège vos données personnelles conformément aux bonnes pratiques de sécurité : mots de passe hachés (scrypt), codes OTP hachés et cookies HttpOnly sécurisés.'}
      </p>
    </main>
  );
}

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono-num text-sm font-semibold text-blue-900 dark:text-blue-400">404</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-slate-900 dark:text-white">
        Page introuvable
      </h1>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-blue-600"
      >
        Accueil
      </Link>
    </main>
  );
}
