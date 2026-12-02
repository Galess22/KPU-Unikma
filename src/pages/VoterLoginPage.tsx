import { useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, Lock, UserCheck } from 'lucide-react';
import { ApiError, apiRequest, setVoterSession } from '../lib/api';
import type { PublicRoute } from '../components/TopNav';
import type { PublicElectionPayload, VoterProfile } from '../types/election';

interface VoterLoginPageProps {
  electionData: PublicElectionPayload | null;
  onNavigate: (route: PublicRoute) => void;
  onLoginSuccess: (voter: VoterProfile) => void;
}

export function VoterLoginPage({
  electionData,
  onNavigate,
  onLoginSuccess,
}: VoterLoginPageProps) {
  const [nim, setNim] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorCode(null);

    if (!nim.trim() || !verificationCode.trim()) {
      setErrorMsg('Silakan masukkan NIM dan kode verifikasi Anda.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        token: string;
        votingToken: string;
        voter: VoterProfile;
      }>('/api/voter/login', {
        method: 'POST',
        body: { nim: nim.trim(), verificationCode: verificationCode.trim() },
      });

      setVoterSession(res.token, res.votingToken);
      onLoginSuccess(res.voter);
      onNavigate('/voting');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setErrorCode(err.code || null);
      } else {
        setErrorMsg('Gagal menghubungi server autentikasi.');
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
          <img
            src="/src/assets/images/komputama_crest_emblem_1796195345353.jpg"
            alt="Logo Universitas Komputama"
            referrerPolicy="no-referrer"
            className="h-11 w-11 rounded-lg border border-slate-200 object-contain p-1"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-[#0F294A]">
              Login Pemilih Mahasiswa
            </h1>
            <p className="text-xs text-slate-500">
              {electionData?.election.title || 'Pemilihan Presiden BEM Universitas Komputama'}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className={`mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${
              errorCode === 'ALREADY_VOTED'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {errorCode === 'NOT_REGISTERED'
                  ? 'Mahasiswa Tidak Terdaftar'
                  : errorCode === 'ALREADY_VOTED'
                    ? 'Hak Pilih Sudah Digunakan'
                    : 'Verifikasi Gagal'}
              </p>
              <p className="mt-0.5 leading-relaxed">{errorMsg}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div>
            <label htmlFor="voter-nim" className="block text-sm font-semibold text-slate-800">
              Nomor Induk Mahasiswa (NIM)
            </label>
            <div className="relative mt-1.5">
              <UserCheck
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="voter-nim"
                name="nim"
                type="text"
                autoComplete="username"
                placeholder="Contoh: 2023101001"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="voter-code"
              className="block text-sm font-semibold text-slate-800"
            >
              Password / Kode Verifikasi Pemilih
            </label>
            <div className="relative mt-1.5">
              <KeyRound
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="voter-code"
                name="verificationCode"
                type={showCode ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kode verifikasi dari panitia"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
              />
              <button
                type="button"
                onClick={() => setShowCode((s) => !s)}
                aria-label={showCode ? 'Sembunyikan kode verifikasi' : 'Tampilkan kode verifikasi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#173B69] disabled:opacity-60 cursor-pointer"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Memverifikasi Identitas...' : 'Masuk ke Bilik Suara'}</span>
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Informasi Akses Uji Coba DPT:</p>
          <p className="mt-1">
            Gunakan contoh mahasiswa aktif DPT: NIM{' '}
            <span className="font-mono font-semibold text-[#0F294A]">2023101001</span> · Kode
            Verifikasi <span className="font-mono font-semibold text-[#0F294A]">UNIKOM2026</span>
          </p>
        </div>
      </div>
    </main>
  );
}
