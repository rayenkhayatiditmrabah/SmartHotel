import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Link
            to="/"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white"
          >
            {t.brand}
          </Link>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.footer.tagline}
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.footer.navigation}
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link to="/hotels" className="hover:text-slate-900 dark:hover:text-white">
                {t.nav.hotels}
              </Link>
            </li>
            <li>
              <Link to="/destinations" className="hover:text-slate-900 dark:hover:text-white">
                {t.nav.destinations}
              </Link>
            </li>
            <li>
              <Link to="/offers" className="hover:text-slate-900 dark:hover:text-white">
                {t.nav.offers}
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-slate-900 dark:hover:text-white">
                {t.nav.faq}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.footer.legal}
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link to="/terms" className="hover:text-slate-900 dark:hover:text-white">
                {t.footer.terms}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">
                {t.footer.privacy}
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-slate-900 dark:hover:text-white">
                {t.nav.about}
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-slate-900 dark:hover:text-white">
                {t.nav.contact}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 py-5 dark:border-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <span>{t.footer.rights}</span>
          <span className="font-mono-num">TND · FR / EN / AR</span>
        </div>
      </div>
    </footer>
  );
}
