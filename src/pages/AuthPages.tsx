import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/auth.service';
import { ApiError } from '../lib/api';

const DEMO_ACCOUNTS = [
  { label: 'Client (Amina)', email: 'amina.benali@smarthotel.tn', role: 'CUSTOMER' },
  { label: 'Propriétaire (Karim)', email: 'karim.mansouri@smarthotel.tn', role: 'OWNER' },
  { label: 'Admin (Yasmine)', email: 'admin@smarthotel.tn', role: 'ADMIN' },
];

export function LoginPage() {
  const { setUser, t, notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.login({ email, password, rememberMe });
      setUser(res.user);
      notify('success', `Bienvenue, ${res.user.name}`);
      if (res.user.role === 'ADMIN') navigate('/admin');
      else if (res.user.role === 'OWNER') navigate('/owner');
      else navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Identifiants invalides');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
          {t.auth.loginTitle}
        </h1>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.email}
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.password}
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              {t.auth.rememberMe}
            </label>
            <Link to="/forgot-password" className="font-medium text-blue-900 hover:underline dark:text-blue-400">
              {t.auth.forgotPassword}
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600"
          >
            {t.auth.signIn}
          </button>
        </form>

        {/* Demo Quick-Fill */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.auth.demoQuickFill} (SmartHotel2026!)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('SmartHotel2026!');
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
          <Link to="/register" className="font-semibold text-blue-900 hover:underline dark:text-blue-400">
            {t.nav.register}
          </Link>
        </p>
      </div>
    </main>
  );
}

export function RegisterPage() {
  const { setUser, locale, t, notify } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+216');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'OWNER'>('CUSTOMER');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.register({
        name,
        email,
        phone,
        password,
        role,
        preferredLocale: locale,
      });
      setUser(res.user);
      notify('success', 'Compte créé. Un code de vérification a été envoyé par email.');
      navigate('/verify-otp');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erreur d’inscription');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
          {t.auth.registerTitle}
        </h1>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.name}
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.email}
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.phone}
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="font-mono-num mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.password}
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="reg-role" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.auth.roleLabel}
            </label>
            <select
              id="reg-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'CUSTOMER' | 'OWNER')}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="CUSTOMER">{t.auth.roleCustomer}</option>
              <option value="OWNER">{t.auth.roleOwner}</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
          >
            {t.auth.signUp}
          </button>
        </form>
      </div>
    </main>
  );
}

export function VerifyOtpPage() {
  const { user, setUser, t, notify } = useApp();
  const [emailCode, setEmailCode] = useState('');
  const [phoneCode, setPhoneCode] = useState('');

  if (!user) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Link to="/login" className="text-blue-900 underline">
          {t.nav.login}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-900 dark:text-blue-400">
          <ShieldCheck className="h-5 w-5" />
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            {t.auth.otpTitle}
          </h1>
        </div>

        {/* Email OTP */}
        <div className="mt-6 border-b border-slate-100 pb-6 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Mail className="h-4 w-4" />
              {user.email}
            </span>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {user.emailVerified ? 'Vérifié' : 'Non vérifié'}
            </span>
          </div>
          {!user.emailVerified && (
            <div className="mt-3 space-y-3">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await authService.sendEmailOtp();
                    notify('success', 'Le code a été envoyé par email.');
                  } catch (err) {
                    notify('error', err instanceof Error ? err.message : 'Échec de l’envoi');
                  }
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                {t.auth.sendEmailOtp}
              </button>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value)}
                  placeholder="6 chiffres"
                  className="font-mono-num flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await authService.verifyEmailOtp(emailCode);
                      setUser(res.user);
                      notify('success', 'Email vérifié');
                    } catch (err) {
                      notify('error', err instanceof Error ? err.message : 'Code invalide');
                    }
                  }}
                  className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-600"
                >
                  {t.auth.verifyOtp}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Phone SMS OTP */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Smartphone className="h-4 w-4" />
              {user.phone}
            </span>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {user.phoneVerified ? 'Vérifié' : 'Non vérifié'}
            </span>
          </div>
          {!user.phoneVerified && (
            <div className="mt-3 space-y-3">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await authService.sendPhoneOtp();
                    notify('success', 'Le code a été envoyé par SMS.');
                  } catch (err) {
                    notify('error', err instanceof Error ? err.message : 'Échec de l’envoi');
                  }
                }}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                {t.auth.sendSmsOtp}
              </button>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={phoneCode}
                  onChange={(e) => setPhoneCode(e.target.value)}
                  placeholder="6 chiffres"
                  className="font-mono-num flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await authService.verifyPhoneOtp(phoneCode);
                      setUser(res.user);
                      notify('success', 'Téléphone vérifié');
                    } catch (err) {
                      notify('error', err instanceof Error ? err.message : 'Code invalide');
                    }
                  }}
                  className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-600"
                >
                  {t.auth.verifyOtp}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export function ForgotPasswordPage() {
  const { notify } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-blue-900 dark:text-blue-400">
          <KeyRound className="h-5 w-5" />
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Réinitialisation du mot de passe
          </h1>
        </div>

        {step === 'request' ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await authService.forgotPassword(email);
                setStep('reset');
                notify('success', 'Si cette adresse est associée à un compte, un code y a été envoyé.');
              } catch (err) {
                notify('error', err instanceof Error ? err.message : 'Échec de l’envoi');
              }
            }}
            className="mt-6 space-y-4"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-blue-600"
            >
              Envoyer le code
            </button>
          </form>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await authService.resetPassword({ email, code, newPassword });
              notify('success', 'Mot de passe réinitialisé');
              navigate('/login');
            }}
            className="mt-6 space-y-4"
          >
            <input
              type="text"
              required
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code 6 chiffres"
              className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nouveau mot de passe (min 8 car.)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-blue-600"
            >
              Réinitialiser
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
