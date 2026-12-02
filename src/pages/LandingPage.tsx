import { AlertCircle, ArrowRight, Calendar, Clock, RefreshCw, ShieldCheck, Users, Vote } from 'lucide-react';
import { ElectionStatusInline } from '../components/StatusText';
import type { PublicRoute } from '../components/TopNav';
import type { PublicElectionPayload } from '../types/election';

interface LandingPageProps {
  data: PublicElectionPayload | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (route: PublicRoute) => void;
}

export function LandingPage({ data, loading, error, onRetry, onNavigate }: LandingPageProps) {
  if (!loading && !data) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div
          role="alert"
          className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#0F294A]">
            Gagal Memuat Data Pemilihan
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || 'Koneksi ke server pemilihan sedang mengalami gangguan. Silakan coba lagi.'}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173B69] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Coba Muat Ulang</span>
          </button>
        </div>
      </main>
    );
  }

  if (loading || !data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4 py-8">
              <div className="h-4 w-48 rounded bg-slate-200" />
              <div className="h-12 w-full rounded bg-slate-200" />
              <div className="h-24 w-5/6 rounded bg-slate-200" />
              <div className="h-12 w-48 rounded bg-slate-200" />
            </div>
            <div className="lg:col-span-6 h-80 rounded-2xl bg-slate-200" />
          </div>
        </div>
      </main>
    );
  }

  const { election, candidate, summary } = data;

  return (
    <main>
      {/* Hero Split Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6 py-2">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-slate-600">
                  <span>Komisi Pemilihan Umum Mahasiswa</span>
                  <span aria-hidden="true">·</span>
                  <span>Universitas Komputama</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#0F294A] font-semibold">
                    Periode {election.period}
                  </span>
                </div>

                <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#0F294A] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15] [text-wrap:balance]">
                  E-Voting Pemilihan Presiden BEM
                </h1>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                  {election.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-slate-100 py-3.5">
                  <div className="text-xs font-medium text-slate-500">Status Pemilihan:</div>
                  <ElectionStatusInline
                    statusCode={election.statusCode}
                    statusLabel={election.statusLabel}
                  />
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#EA580C] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Vote className="h-5 w-5" aria-hidden="true" />
                  <span>LOGIN PEMILIH</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/kandidat')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-[#0F294A] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F294A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Profil Pasangan Calon</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#0F294A]">
                <img
                  src="/src/assets/images/campus_hero_komputama_1796195344057.jpg"
                  alt="Kampus Universitas Komputama"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F294A]/90 via-[#0F294A]/35 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-white">
                  <p className="text-xs font-medium text-orange-300">
                    Pemilihan Calon Tunggal · Sistem Referendum
                  </p>
                  <p className="mt-1 font-display text-lg font-bold">
                    {election.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-200">
                    Satu mahasiswa satu suara · Kerahasiaan pilihan dijamin secara kriptografis
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Schedule & Participation Strip */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Calendar className="h-4 w-4 text-[#0F294A]" aria-hidden="true" />
                <span>Pembukaan Pemilihan</span>
              </div>
              <p className="mt-2 font-mono text-sm font-semibold text-[#0F294A] tabular-nums">
                {election.startDate} · {election.startTime} WIB
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Clock className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <span>Penutupan Pemilihan</span>
              </div>
              <p className="mt-2 font-mono text-sm font-semibold text-[#0F294A] tabular-nums">
                {election.endDate} · {election.endTime} WIB
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Users className="h-4 w-4 text-[#0F294A]" aria-hidden="true" />
                <span>Partisipasi Masuk</span>
              </div>
              <p className="mt-2 font-mono text-sm font-semibold text-[#0F294A] tabular-nums">
                {summary.totalVoted} / {summary.totalRegistered} Pemilih ({summary.participationPercent}%)
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Mekanisme Pemungutan</span>
              </div>
              <p className="mt-2 text-sm font-semibold text-[#0F294A]">
                Referendum: SETUJU / TIDAK SETUJU
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pasangan Calon 01 Spotlight */}
      {candidate && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#EA580C]">
                Pasangan Calon Tunggal
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#0F294A] sm:text-3xl">
                Nomor Urut {candidate.ballotNumber} · {candidate.presidentName} &amp;{' '}
                {candidate.vicePresidentName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/kandidat')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F294A] hover:text-[#EA580C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Baca Visi, Misi &amp; Program Kerja Lengkap</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 items-stretch gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:h-full">
                <img
                  src={candidate.photoUrl}
                  alt={`Pasangan Calon ${candidate.ballotNumber}: ${candidate.presidentName} dan ${candidate.vicePresidentName}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-7 space-y-6">
              <div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-b border-slate-100 pb-6">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Calon Presiden BEM</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0F294A]">
                      {candidate.presidentName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 font-mono">
                      NIM {candidate.presidentNim}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{candidate.presidentFaculty}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Calon Wakil Presiden BEM</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#0F294A]">
                      {candidate.vicePresidentName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 font-mono">
                      NIM {candidate.vicePresidentNim}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{candidate.vicePresidentFaculty}</p>
                  </div>
                </div>

                <div className="mt-6">
                  <h4 className="text-xs font-semibold text-slate-500">Visi Pasangan Calon</h4>
                  <p className="mt-2 text-base font-medium leading-relaxed text-slate-800">
                    “{candidate.vision}”
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <span className="text-xs text-slate-500">
                  {candidate.mission.length} Misi Utama · {candidate.programs.length} Program Kerja Unggulan
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/kandidat')}
                  className="rounded-lg bg-[#0F294A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#173B69] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Lihat Detail Paslon
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tata Cara Pemungutan Suara */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#0F294A]">
              Alur Pemungutan Suara Elektronik
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Pemilihan dilakukan secara daring dengan jaminan satu NIM satu hak suara dan pemisahan identitas pemilih dari kotak suara.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6">
              <h3 className="font-display text-base font-bold text-[#0F294A]">
                01. Verifikasi Identitas NIM
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Masuk menggunakan Nomor Induk Mahasiswa (NIM) dan kode verifikasi yang telah dibagikan oleh panitia kepada pemilih terdaftar.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6">
              <h3 className="font-display text-base font-bold text-[#0F294A]">
                02. Tinjau Profil Paslon 01
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pelajari rekam jejak, visi, misi, dan program kerja pasangan calon tunggal Presiden dan Wakil Presiden BEM Universitas Komputama.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6">
              <h3 className="font-display text-base font-bold text-[#0F294A]">
                03. Pilih SETUJU atau TIDAK SETUJU
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Tentukan pilihan Anda pada surat suara referendum, konfirmasi pengiriman suara, dan sistem akan mencatat suara secara anonim.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-[#0F294A] text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-sm font-bold text-white">
              E-Voting BEM Universitas Komputama
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Komisi Pemilihan Umum Mahasiswa (KPUM) · Periode {election.period}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('/kandidat')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Pasangan Calon
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/hasil')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Hasil Pemilihan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/login')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Portal Panitia
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
