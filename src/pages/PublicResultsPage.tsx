import { AlertCircle, Lock, RefreshCw, Users } from 'lucide-react';
import { ParticipationDoughnutChart, VoteBarChart, VoteDoughnutChart } from '../components/Charts';
import { ElectionStatusInline } from '../components/StatusText';
import type { PublicElectionPayload } from '../types/election';

interface PublicResultsPageProps {
  data: PublicElectionPayload | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function PublicResultsPage({ data, loading, error, onRetry }: PublicResultsPageProps) {
  if (!loading && !data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
          <h1 className="mt-3 font-display text-lg font-bold text-[#0F294A]">
            Gagal Memuat Hasil Pemilihan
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
      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      </main>
    );
  }

  const { election, summary } = data;
  const results = summary.publicResults;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#EA580C]">
            Rekapitulasi Resmi · Periode {election.period}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#0F294A] sm:text-3xl">
            Hasil Pemilihan Presiden BEM
          </h1>
        </div>
        <ElectionStatusInline
          statusCode={election.statusCode}
          statusLabel={election.statusLabel}
        />
      </div>

      {!summary.resultsVisible || !results ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 sm:p-10">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F294A]">
                <Lock className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <span>Rekapitulasi Perolehan Suara Ditutup Selama Pemungutan Berlangsung</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Demi menjaga objektivitas pemilih, perbandingan suara SETUJU dan TIDAK SETUJU hanya dipublikasikan setelah periode pemungutan suara resmi ditutup oleh Panitia Pemilihan. Statistik partisipasi pemilih tetap dapat dipantau secara terbuka.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-4 min-w-[240px]">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Users className="h-4 w-4 text-[#0F294A]" aria-hidden="true" />
                <span>Partisipasi Masuk</span>
              </div>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0F294A] tabular-nums">
                {summary.totalVoted} / {summary.totalRegistered}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#EA580C] font-semibold tabular-nums">
                {summary.participationPercent}% dari DPT
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="mt-8 rounded-2xl border border-slate-200 bg-[#0F294A] p-6 sm:p-8 text-white">
            <p className="text-xs font-semibold text-orange-300">Penetapan Hasil Berdasarkan AD/ART</p>
            <h2 className="mt-1 font-display text-2xl font-bold">{results.outcomeLabel}</h2>
            <p className="mt-2 text-sm text-slate-200">{results.outcomeExplanation}</p>
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-6 py-3.5">Keterangan</th>
                  <th className="px-6 py-3.5 text-right">Hasil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-800">Total Pemilih Terdaftar</td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">{results.totalRegistered}</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-800">Total Partisipasi</td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">{results.totalVoted}</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-emerald-800">Suara Setuju</td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                    {results.agreeVotes} ({results.agreePercent}%)
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-rose-800">Suara Tidak Setuju</td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold text-rose-700 tabular-nums">
                    {results.disagreeVotes} ({results.disagreePercent}%)
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-800">Tidak Menggunakan Hak Pilih</td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">{results.notVoted}</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 font-medium text-slate-800">Persentase Partisipasi</td>
                  <td className="px-6 py-3.5 text-right font-mono font-bold text-[#0F294A] tabular-nums">
                    {results.participationPercent}%
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-[#0F294A] mb-4">
                Diagram Lingkaran Suara
              </h3>
              <VoteDoughnutChart
                agreeVotes={results.agreeVotes}
                disagreeVotes={results.disagreeVotes}
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-[#0F294A] mb-4">
                Diagram Batang Perolehan
              </h3>
              <VoteBarChart
                agreeVotes={results.agreeVotes}
                disagreeVotes={results.disagreeVotes}
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-[#0F294A] mb-4">
                Partisipasi Pemilih
              </h3>
              <ParticipationDoughnutChart
                totalVoted={results.totalVoted}
                notVoted={results.notVoted}
              />
            </div>
          </section>
        </>
      )}
    </main>
  );
}
