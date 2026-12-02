import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { ApiError, apiRequest } from '../../lib/api';
import type { VoterProfile } from '../../types/election';

interface VotersManagerProps {
  onDataChanged: () => void;
}

export function VotersManager({ onDataChanged }: VotersManagerProps) {
  const [voters, setVoters] = useState<VoterProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'voted' | 'not_voted'>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingVoter, setEditingVoter] = useState<VoterProfile | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState('');

  const [form, setForm] = useState({
    nim: '',
    name: '',
    faculty: 'Fakultas Ilmu Komputer',
    studyProgram: 'Teknik Informatika',
    cohort: '2024',
    email: '',
    verificationCode: 'UNIKOM2026',
    isEligible: true,
  });

  const loadVoters = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ search, filter });
      const res = await apiRequest<{ voters: VoterProfile[] }>(`/api/admin/voters?${qs}`, {
        authRole: 'admin',
      });
      setVoters(res.voters);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat daftar pemilih.');
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => {
    loadVoters();
  }, [loadVoters]);

  const openCreateModal = () => {
    setEditingVoter(null);
    setForm({
      nim: '',
      name: '',
      faculty: 'Fakultas Ilmu Komputer',
      studyProgram: 'Teknik Informatika',
      cohort: '2024',
      email: '',
      verificationCode: 'UNIKOM2026',
      isEligible: true,
    });
    setShowModal(true);
  };

  const openEditModal = (v: VoterProfile) => {
    setEditingVoter(v);
    setForm({
      nim: v.nim,
      name: v.name,
      faculty: v.faculty,
      studyProgram: v.studyProgram,
      cohort: v.cohort,
      email: v.email || '',
      verificationCode: '',
      isEligible: v.isEligible ?? true,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (editingVoter && editingVoter.id) {
        await apiRequest(`/api/admin/voters/${editingVoter.id}`, {
          method: 'PUT',
          authRole: 'admin',
          body: {
            name: form.name,
            faculty: form.faculty,
            studyProgram: form.studyProgram,
            cohort: form.cohort,
            email: form.email,
            isEligible: form.isEligible,
            newVerificationCode: form.verificationCode,
          },
        });
        setSuccessMsg(`Data pemilih ${form.nim} berhasil diperbarui.`);
      } else {
        await apiRequest('/api/admin/voters', {
          method: 'POST',
          authRole: 'admin',
          body: form,
        });
        setSuccessMsg(`Pemilih ${form.nim} berhasil ditambahkan ke DPT.`);
      }
      setShowModal(false);
      await loadVoters();
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal menyimpan data pemilih.');
    }
  };

  const handleDelete = async (v: VoterProfile) => {
    if (!v.id || v.hasVoted) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiRequest(`/api/admin/voters/${v.id}`, {
        method: 'DELETE',
        authRole: 'admin',
      });
      setSuccessMsg(`Pemilih ${v.nim} (${v.name}) dihapus dari DPT.`);
      await loadVoters();
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal menghapus pemilih.');
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const lines = csvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const rows = lines.map((line) => {
      const [nim, name, faculty, studyProgram, cohort, verificationCode, email] = line
        .split(',')
        .map((c) => c.trim());
      return {
        nim: nim || '',
        name: name || '',
        faculty: faculty || 'Fakultas Ilmu Komputer',
        studyProgram: studyProgram || 'Teknik Informatika',
        cohort: cohort || '2024',
        verificationCode: verificationCode || 'UNIKOM2026',
        email: email || '',
      };
    });

    try {
      const res = await apiRequest<{ inserted: number; skipped: number }>(
        '/api/admin/voters/import',
        {
          method: 'POST',
          authRole: 'admin',
          body: { rows },
        },
      );
      setSuccessMsg(`Impor selesai: ${res.inserted} ditambahkan, ${res.skipped} duplikat dilewati.`);
      setShowImportModal(false);
      setCsvText('');
      await loadVoters();
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Format CSV impor pemilih tidak valid.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F294A]">
            Manajemen Data Pemilih (DPT)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Admin hanya dapat melihat status partisipasi (sudah/belum memilih), bukan pilihan suara mahasiswa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Impor Massal CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Pemilih</span>
          </button>
        </div>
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

      {/* Search & Segmented Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari NIM atau nama pemilih"
            placeholder="Cari NIM, nama, fakultas, atau prodi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-[#0F294A] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'voted', label: 'Sudah Memilih' },
            { id: 'not_voted', label: 'Belum Memilih' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-[#0F294A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Voters Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">NIM</th>
              <th className="px-4 py-3">Nama Mahasiswa</th>
              <th className="px-4 py-3">Fakultas / Prodi</th>
              <th className="px-4 py-3">Angkatan</th>
              <th className="px-4 py-3">Status Hak Pilih</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Memuat daftar pemilih...
                </td>
              </tr>
            ) : voters.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Tidak ada data pemilih yang cocok dengan pencarian Anda.
                </td>
              </tr>
            ) : (
              voters.map((v) => (
                <tr key={v.nim} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F294A] tabular-nums">
                    {v.nim}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{v.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {v.faculty} · {v.studyProgram}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                    {v.cohort}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    {!v.isEligible ? (
                      <span className="text-slate-400">Nonaktif</span>
                    ) : v.hasVoted ? (
                      <span className="text-emerald-700">Sudah Memilih</span>
                    ) : (
                      <span className="text-amber-700">Belum Memilih</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(v)}
                        aria-label={`Edit pemilih ${v.name}`}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#0F294A] cursor-pointer"
                      >
                        <Edit2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(v.hasVoted)}
                        onClick={() => handleDelete(v)}
                        aria-label={`Hapus pemilih ${v.name}`}
                        title={
                          v.hasVoted
                            ? 'Pemilih yang sudah memilih tidak dapat dihapus'
                            : 'Hapus pemilih'
                        }
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold text-[#0F294A]">
              {editingVoter ? `Ubah Pemilih · ${editingVoter.nim}` : 'Tambah Pemilih Baru'}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">NIM</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingVoter)}
                  value={form.nim}
                  onChange={(e) => setForm({ ...form, nim: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Angkatan</label>
                <input
                  type="text"
                  required
                  value={form.cohort}
                  onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Nama Lengkap</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Fakultas</label>
                <input
                  type="text"
                  required
                  value={form.faculty}
                  onChange={(e) => setForm({ ...form, faculty: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Program Studi</label>
                <input
                  type="text"
                  required
                  value={form.studyProgram}
                  onChange={(e) => setForm({ ...form, studyProgram: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {editingVoter
                  ? 'Reset Kode Verifikasi (kosongkan jika tidak diubah)'
                  : 'Password / Kode Verifikasi Pemilih'}
              </label>
              <input
                type="text"
                required={!editingVoter}
                minLength={editingVoter ? undefined : 4}
                value={form.verificationCode}
                onChange={(e) => setForm({ ...form, verificationCode: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isEligible}
                onChange={(e) => setForm({ ...form, isEligible: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Mahasiswa aktif berhak memilih (DPT Aktif)</span>
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F294A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#173B69] cursor-pointer"
              >
                Simpan Data
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleBulkImport}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold text-[#0F294A]">
              Impor Massal Daftar Pemilih (CSV)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Masukkan 1 mahasiswa per baris dengan format:{' '}
              <span className="font-mono text-[#0F294A]">
                NIM,Nama,Fakultas,Prodi,Angkatan,KodeVerifikasi
              </span>
            </p>
            <textarea
              rows={6}
              required
              placeholder="2025101099,Budi Santoso,Fakultas Ilmu Komputer,Teknik Informatika,2025,UNIKOM2026"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-[#0F294A] focus:outline-none"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
              >
                Proses Impor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
