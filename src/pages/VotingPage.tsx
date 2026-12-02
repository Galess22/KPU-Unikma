import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, LogOut, ShieldCheck, XCircle } from 'lucide-react';
import { ApiError, apiRequest, clearVoterSession, getVoterSession } from '../lib/api';
import type { PublicRoute } from '../components/TopNav';
import type { CandidateData, ElectionData, VoterProfile } from '../types/election';

interface VotingPageProps {
  initialVoter: VoterProfile | null;
  onNavigate: (route: PublicRoute) => void;
  onVoteComplete: (message: string) => void;
}

export function VotingPage({ initialVoter, onNavigate, onVoteComplete }: VotingPageProps) {
  const [voter, setVoter] = useState<VoterProfile | null>(initialVoter);
  const [election, setElection] = useState<ElectionData | null>(null);
  const [candidate, setCandidate] = useState<CandidateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChoice, setSelectedChoice] = useState<'SETUJU' | 'TIDAK_SETUJU' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const { bearer } = getVoterSession();
    if (!bearer) {
      onNavigate('/login');
      return;
    }

    let cancelled = false;
    apiRequest<{
      voter: VoterProfile;
      election: ElectionData;
      candidate: CandidateData | null;
    }>('/api/voter/me', { authRole: 'voter' })
      .then((res) => {
        if (cancelled) return;
        if (res.voter.hasVoted) {
          clearVoterSession();
          onNavigate('/login');
          return;
        }
        setVoter(res.voter);
        setElection(res.election);
        setCandidate(res.candidate);
      })
      .catch(() => {
        if (!cancelled) {
          clearVoterSession();
          onNavigate('/login');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [onNavigate]);

  const handleLogout = () => {
    clearVoterSession();
    onNavigate('/login');
  };

  const handleConfirmSubmit = async () => {
    if (!selectedChoice) return;
    const { votingToken } = getVoterSession();
    if (!votingToken) {
      setErrorMsg('Token suara tidak valid. Silakan login kembali.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>('/api/voter/vote', {
        method: 'POST',
        authRole: 'voter',
        body: { choice: selectedChoice, votingToken },
      });
      // Automatic logout immediately after vote is stored
      clearVoterSession();
      onVoteComplete(res.message || 'Terima kasih, suara Anda berhasil direkam.');
      onNavigate('/selesai');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal merekam suara. Silakan coba kembali.');
      }
      setSelectedChoice(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !election || !voter) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Voter Identity Session Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="text-sm">
          <span className="text-slate-500">Pemilih Aktif: </span>
          <span className="font-semibold text-[#0F294A]">{voter.name}</span>
          <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
          <span className="font-mono text-xs font-semibold text-slate-700">{voter.nim}</span>
          <span className="mx-2 text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
          <span className="text-xs text-slate-500 hidden sm:inline">{voter.faculty}</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-700 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Digital Ballot */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-[#0F294A] px-6 py-4 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            <ShieldCheck className="h-4 w-4 text-orange-400 shrink-0" aria-hidden="true" />
            <span>Surat Suara Elektronik Resmi · Rahasia &amp; Terenkripsi</span>
          </div>
          <span className="font-mono text-xs text-orange-300 whitespace-nowrap shrink-0">
            Periode {election.period}
          </span>
        </div>

        {/* Paslon 01 Top Identity Block */}
        {candidate && (
          <div className="border-b border-slate-200 bg-slate-50/70 p-6 sm:p-8">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-44 w-56 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img
                  src={candidate.photoUrl}
                  alt={`Pasangan Calon ${candidate.ballotNumber}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="text-center sm:text-left">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                  Pasangan Calon Nomor Urut {candidate.ballotNumber}
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[#0F294A]">
                  {candidate.presidentName} &amp; {candidate.vicePresidentName}
                </h1>
                <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2 sm:gap-6">
                  <div>
                    <span className="font-semibold text-slate-800">Calon Presiden BEM</span>
                    <p>{candidate.presidentName} · {candidate.presidentNim}</p>
                    <p className="text-slate-500">{candidate.presidentFaculty}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Calon Wakil Presiden BEM</span>
                    <p>{candidate.vicePresidentName} · {candidate.vicePresidentNim}</p>
                    <p className="text-slate-500">{candidate.vicePresidentFaculty}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Referendum Question & 2 Distinct Choice Buttons */}
        <div className="p-6 sm:p-10">
          <h2 className="mx-auto max-w-2xl text-center font-display text-xl font-bold leading-snug text-[#0F294A] sm:text-2xl [text-wrap:balance]">
            Apakah Anda Setuju dengan Pasangan Calon Presiden dan Wakil Presiden BEM Universitas Komputama Periode {election.period}?
          </h2>
          <p className="mt-3 text-center text-sm text-slate-500">
            Pilih salah satu keputusan Anda di bawah ini. Tidak tersedia pilihan abstain atau kandidat lain.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Option 1: SETUJU */}
            <button
              type="button"
              onClick={() => setSelectedChoice('SETUJU')}
              className="group flex flex-col items-center justify-center rounded-2xl border-2 border-emerald-600 bg-emerald-50/40 px-6 py-10 text-center transition-all hover:bg-emerald-600 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30 cursor-pointer"
            >
              <CheckCircle2
                className="h-14 w-14 text-emerald-600 transition-colors group-hover:text-white"
                aria-hidden="true"
              />
              <span className="mt-4 font-display text-2xl font-extrabold tracking-tight text-emerald-900 group-hover:text-white">
                SETUJU
              </span>
              <span className="mt-2 text-xs font-medium text-emerald-800/80 group-hover:text-emerald-50">
                Menyetujui Pasangan Calon Nomor Urut {candidate?.ballotNumber || '01'}
              </span>
            </button>

            {/* Option 2: TIDAK SETUJU */}
            <button
              type="button"
              onClick={() => setSelectedChoice('TIDAK_SETUJU')}
              className="group flex flex-col items-center justify-center rounded-2xl border-2 border-rose-600 bg-rose-50/40 px-6 py-10 text-center transition-all hover:bg-rose-600 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500/30 cursor-pointer"
            >
              <XCircle
                className="h-14 w-14 text-rose-600 transition-colors group-hover:text-white"
                aria-hidden="true"
              />
              <span className="mt-4 font-display text-2xl font-extrabold tracking-tight text-rose-900 group-hover:text-white">
                TIDAK SETUJU
              </span>
              <span className="mt-2 text-xs font-medium text-rose-800/80 group-hover:text-rose-50">
                Tidak Menyetujui Pasangan Calon Nomor Urut {candidate?.ballotNumber || '01'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Confirmation Modal */}
      {selectedChoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xl">
            <h3
              id="confirm-modal-title"
              className="font-display text-lg font-bold text-[#0F294A]"
            >
              Konfirmasi Pengiriman Suara
            </h3>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Pilihan yang akan dikirim:</p>
              <p
                className={`mt-1 font-display text-lg font-extrabold ${
                  selectedChoice === 'SETUJU' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {selectedChoice === 'SETUJU' ? 'SETUJU' : 'TIDAK SETUJU'}
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700">
              Apakah Anda yakin dengan pilihan Anda? Suara yang sudah dikirim tidak dapat diubah kembali.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSelectedChoice(null)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                KEMBALI
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="rounded-xl bg-[#EA580C] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                {submitting ? 'Menyimpan...' : 'KIRIM SUARA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
