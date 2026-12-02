import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { ApiError, apiRequest } from '../../lib/api';
import type { ElectionData } from '../../types/election';

interface ElectionSettingsManagerProps {
  onDataChanged: () => void;
}

export function ElectionSettingsManager({ onDataChanged }: ElectionSettingsManagerProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    period: '',
    description: '',
    startDate: '',
    startTime: '08:00',
    endDate: '',
    endTime: '23:59',
    manualStatus: 'auto' as 'auto' | 'open' | 'closed',
    isActive: true,
    ruleType: 'majority_gt_50' as 'majority_gt_50' | 'majority_gte_50_plus_1' | 'custom_threshold',
    approvalThresholdPercent: 50,
    minQuorumPercent: 20,
    ruleDescription: '',
  });

  useEffect(() => {
    apiRequest<{ election: ElectionData }>('/api/admin/election', { authRole: 'admin' })
      .then((res) => {
        const e = res.election;
        setForm({
          title: e.title,
          period: e.period,
          description: e.description,
          startDate: e.startDate,
          startTime: e.startTime,
          endDate: e.endDate,
          endTime: e.endTime,
          manualStatus: e.manualStatus,
          isActive: e.isActive,
          ruleType: e.ruleType,
          approvalThresholdPercent: e.approvalThresholdPercent,
          minQuorumPercent: e.minQuorumPercent,
          ruleDescription: e.ruleDescription,
        });
      })
      .catch((err) => {
        setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat pengaturan pemilihan.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await apiRequest('/api/admin/election', {
        method: 'PUT',
        authRole: 'admin',
        body: form,
      });
      setSuccessMsg('Pengaturan jadwal, status, dan aturan penetapan hasil berhasil disimpan.');
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal menyimpan pengaturan pemilihan.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F294A]">
            Pengaturan Periode, Jadwal &amp; Aturan Pemilihan
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Atur waktu buka/tutup bilik suara dan ketentuan penetapan hasil sesuai AD/ART KM Universitas Komputama.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {successMsg}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Judul Pemilihan</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nama Periode</label>
            <input
              type="text"
              required
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Deskripsi Pemilihan</label>
          <textarea
            rows={2}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tanggal Mulai</label>
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Jam Mulai</label>
            <input
              type="time"
              required
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Tanggal Berakhir</label>
            <input
              type="date"
              required
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Jam Berakhir</label>
            <input
              type="time"
              required
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Kontrol Status Pemungutan Suara</label>
            <select
              value={form.manualStatus}
              onChange={(e) =>
                setForm({ ...form, manualStatus: e.target.value as typeof form.manualStatus })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="auto">Otomatis Mengikuti Jadwal Mulai - Berakhir</option>
              <option value="open">Paksa Buka Pemungutan Suara Sekarang</option>
              <option value="closed">Tutup Pemungutan Suara</option>
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Aktifkan sistem pemungutan suara</span>
            </label>
          </div>
        </div>
      </div>

      {/* AD/ART Outcome Rules */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-[#0F294A]">
          Aturan Penetapan Hasil (Ketentuan Panitia / AD-ART BEM)
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Metode Penetapan</label>
            <select
              value={form.ruleType}
              onChange={(e) =>
                setForm({ ...form, ruleType: e.target.value as typeof form.ruleType })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="majority_gt_50">Suara SETUJU &gt; 50% Suara Sah</option>
              <option value="majority_gte_50_plus_1">Suara SETUJU ≥ 50% + 1 Suara</option>
              <option value="custom_threshold">Ambang Batas Persentase Kustom</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Ambang Minimal SETUJU (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              disabled={form.ruleType !== 'custom_threshold'}
              value={form.approvalThresholdPercent}
              onChange={(e) =>
                setForm({ ...form, approvalThresholdPercent: Number(e.target.value) || 50 })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Syarat Minimal Kuorum Partisipasi (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.minQuorumPercent}
              onChange={(e) =>
                setForm({ ...form, minQuorumPercent: Number(e.target.value) || 0 })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Redaksi Dasar Aturan Panitia / AD-ART
          </label>
          <textarea
            rows={2}
            required
            value={form.ruleDescription}
            onChange={(e) => setForm({ ...form, ruleDescription: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
    </form>
  );
}
