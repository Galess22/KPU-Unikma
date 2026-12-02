import { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, ArrowLeft, KeyRound, Lock, Mail, Shield, UserPlus } from 'lucide-react';
import { ApiError, apiRequest, setAdminToken } from '../lib/api';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { PublicRoute } from '../components/TopNav';
import type { AdminUser } from '../types/election';

interface AdminLoginPageProps {
  onNavigate: (route: PublicRoute) => void;
  onAdminLoginSuccess: (user: AdminUser) => void;
}

export function AdminLoginPage({ onNavigate, onAdminLoginSuccess }: AdminLoginPageProps) {
  const [needsBootstrap, setNeedsBootstrap] = useState<boolean>(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ needsBootstrap: boolean; hasEnvPasscode: boolean }>('/api/admin/auth/status')
      .then((res) => {
        setNeedsBootstrap(res.needsBootstrap);
      })
      .catch(() => {
        setNeedsBootstrap(false);
      })
      .finally(() => setLoadingStatus(false));
  }, []);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim() || !email.trim() || password.length < 8) {
      setErrorMsg('Lengkapi nama, email valid, dan password minimal 8 karakter.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: AdminUser }>(
        '/api/admin/auth/bootstrap',
        {
          method: 'POST',
          body: { name: name.trim(), email: email.trim(), password },
        },
      );
      setAdminToken(res.token);
      onAdminLoginSuccess(res.user);
      onNavigate('/admin');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal mengaktifkan akun panitia.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Masukkan email dan password administrator.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: AdminUser }>('/api/admin/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setAdminToken(res.token);
      onAdminLoginSuccess(res.user);
      onNavigate('/admin');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Login administrator gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await apiRequest<{ user: AdminUser }>('/api/admin/auth/firebase', {
        method: 'POST',
        body: { idToken },
      });
      setAdminToken(idToken);
      onAdminLoginSuccess(res.user);
      onNavigate('/admin');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Autentikasi Google dibatalkan atau gagal diverifikasi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F294A] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kembali ke Halaman Utama</span>
      </button>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F294A] text-white">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0F294A]">
              {needsBootstrap ? 'Aktivasi Akun Panitia Pemilihan' : 'Login Dashboard Panitia'}
            </h1>
            <p className="text-xs text-slate-500">
              Komisi Pemilihan Umum Mahasiswa · Universitas Komputama
            </p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loadingStatus ? (
          <div className="mt-6 h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : needsBootstrap ? (
          <form onSubmit={handleBootstrap} className="mt-6 space-y-4">
            <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 text-xs leading-relaxed text-orange-950">
              Belum ada kata sandi administrator yang ditetapkan di database. Buat kredensial Ketua Panitia pertama di bawah ini (otomatis di-hash dan terkunci setelah aktivasi), atau masuk dengan akun Google.
            </div>

            <div>
              <label htmlFor="boot-name" className="block text-sm font-semibold text-slate-800">
                Nama Lengkap Ketua / Admin Panitia
              </label>
              <input
                id="boot-name"
                type="text"
                required
                placeholder="Contoh: Dr. Ahmad Fauzi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
              />
            </div>

            <div>
              <label htmlFor="boot-email" className="block text-sm font-semibold text-slate-800">
                Email Resmi Panitia
              </label>
              <input
                id="boot-email"
                type="email"
                required
                placeholder="kpum@komputama.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
              />
            </div>

            <div>
              <label htmlFor="boot-password" className="block text-sm font-semibold text-slate-800">
                Buat Password Administrator (min. 8 karakter)
              </label>
              <input
                id="boot-password"
                type="password"
                required
                minLength={8}
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-5 py-3 text-sm font-bold text-white hover:bg-[#173B69] disabled:opacity-60 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Mengaktifkan Akun...' : 'Aktifkan & Masuk Dashboard'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleCredentialLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-semibold text-slate-800">
                Email Administrator
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  type="email"
                  required
                  placeholder="admin@komputama.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-800">
                Password
              </label>
              <div className="relative mt-1.5">
                <KeyRound
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  type="password"
                  required
                  placeholder="Masukkan password administrator"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-5 py-3 text-sm font-bold text-white hover:bg-[#173B69] disabled:opacity-60 cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Memverifikasi...' : 'Masuk Dashboard Panitia'}</span>
            </button>
          </form>
        )}

        <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>atau</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span>Masuk dengan Akun Google Panitia</span>
        </button>
      </div>
    </main>
  );
}
