import { AlertCircle, ArrowLeft, Briefcase, CheckSquare, Compass, RefreshCw, Vote } from 'lucide-react';
import type { PublicRoute } from '../components/TopNav';
import type { PublicElectionPayload } from '../types/election';

interface CandidatePageProps {
  data: PublicElectionPayload | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (route: PublicRoute) => void;
}

export function CandidatePage({ data, loading, error, onRetry, onNavigate }: CandidatePageProps) {
  if (!loading && !data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
          <h1 className="mt-3 font-display text-lg font-bold text-[#0F294A]">
            Gagal Memuat Profil Pasangan Calon
          </h1>
          <p className="mt-2 text-sm text-slate-600">{error || 'Silakan coba muat ulang.'}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F294A] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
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
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </main>
    );
  }

  const { election, candidate } = data;

  if (!candidate) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F294A]">
          Data Pasangan Calon Belum Tersedia
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Panitia pemilihan belum mempublikasikan profil pasangan calon.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F294A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Vote className="h-4 w-4" aria-hidden="true" />
          <span>Gunakan Hak Suara</span>
        </button>
      </div>

      {/* Main Candidate Identity Card */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-[#0F294A] relative">
            <img
              src={candidate.photoUrl}
              alt={`Pasangan Calon Nomor Urut ${candidate.ballotNumber}`}
              referrerPolicy="no-referrer"
              className="h-80 w-full object-cover lg:h-full"
            />
            <div className="absolute top-4 left-4 rounded-lg bg-[#0F294A]/90 px-4 py-2 text-white backdrop-blur-sm">
              <span className="text-xs font-medium text-orange-300">Nomor Urut</span>
              <p className="font-mono text-2xl font-bold leading-none mt-0.5">
                {candidate.ballotNumber}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#EA580C]">
                Pasangan Calon Tunggal · Periode {election.period}
              </p>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0F294A] sm:text-3xl [text-wrap:balance]">
                {candidate.presidentName} &amp; {candidate.vicePresidentName}
              </h1>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-xs font-semibold text-[#EA580C]">Calon Presiden BEM</p>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#0F294A]">
                    {candidate.presidentName}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-slate-600">
                    NIM {candidate.presidentNim}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {candidate.presidentFaculty}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {candidate.presidentBio}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-xs font-semibold text-[#EA580C]">Calon Wakil Presiden BEM</p>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#0F294A]">
                    {candidate.vicePresidentName}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-slate-600">
                    NIM {candidate.vicePresidentNim}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {candidate.vicePresidentFaculty}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {candidate.vicePresidentBio}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visi & Misi */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-[#0F294A] p-6 sm:p-8 text-white">
          <div className="flex items-center gap-2.5 text-orange-400">
            <Compass className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-white">Visi</h2>
          </div>
          <p className="mt-4 text-base sm:text-lg font-medium leading-relaxed text-slate-100">
            “{candidate.vision}”
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-[#0F294A]">
            <CheckSquare className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0F294A]">Misi</h2>
          </div>
          <ol className="mt-4 space-y-3.5">
            {candidate.mission.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                <span className="mt-0.5 font-mono text-xs font-bold text-[#EA580C] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Program Kerja */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <Briefcase className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#0F294A]">
            Program Kerja Prioritas
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {candidate.programs.map((prog, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
            >
              <p className="font-mono text-xs font-semibold text-[#EA580C]">
                Program {String(idx + 1).padStart(2, '0')}
              </p>
              <h3 className="mt-1 font-display text-base font-bold text-[#0F294A]">
                {prog.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {prog.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
