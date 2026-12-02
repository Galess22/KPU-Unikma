import { CheckCircle2, Home } from 'lucide-react';
import type { PublicRoute } from '../components/TopNav';

interface CompletionPageProps {
  toastMessage: string | null;
  onNavigate: (route: PublicRoute) => void;
}

export function CompletionPage({ toastMessage, onNavigate }: CompletionPageProps) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      {toastMessage && (
        <div
          role="status"
          className="mb-6 flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
        </div>

        <h1 className="mt-6 font-display text-2xl font-extrabold text-[#0F294A]">
          Suara Anda Telah Berhasil Direkam
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Terima kasih telah berpartisipasi dalam Pemilihan Presiden dan Wakil Presiden BEM Universitas Komputama. Pilihan suara Anda disimpan secara anonim dan sesi akun Anda telah otomatis diakhiri demi keamanan.
        </p>

        <div className="mt-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-6 py-3 text-sm font-bold text-white hover:bg-[#173B69] transition-colors cursor-pointer"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Halaman Utama</span>
          </button>
        </div>
      </section>
    </main>
  );
}
