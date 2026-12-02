import { useEffect, useState } from 'react';
import { ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../lib/api';
import type { CandidateData, ProgramItem } from '../../types/election';

interface CandidateManagerProps {
  onDataChanged: () => void;
}

export function CandidateManager({ onDataChanged }: CandidateManagerProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [ballotNumber, setBallotNumber] = useState('01');
  const [presidentName, setPresidentName] = useState('');
  const [presidentNim, setPresidentNim] = useState('');
  const [presidentFaculty, setPresidentFaculty] = useState('');
  const [presidentBio, setPresidentBio] = useState('');
  const [vicePresidentName, setVicePresidentName] = useState('');
  const [vicePresidentNim, setVicePresidentNim] = useState('');
  const [vicePresidentFaculty, setVicePresidentFaculty] = useState('');
  const [vicePresidentBio, setVicePresidentBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [vision, setVision] = useState('');
  const [mission, setMission] = useState<string[]>(['']);
  const [programs, setPrograms] = useState<ProgramItem[]>([{ title: '', description: '' }]);

  useEffect(() => {
    apiRequest<{ candidate: CandidateData | null }>('/api/admin/candidate', { authRole: 'admin' })
      .then((res) => {
        if (res.candidate) {
          const c = res.candidate;
          setBallotNumber(c.ballotNumber);
          setPresidentName(c.presidentName);
          setPresidentNim(c.presidentNim);
          setPresidentFaculty(c.presidentFaculty);
          setPresidentBio(c.presidentBio);
          setVicePresidentName(c.vicePresidentName);
          setVicePresidentNim(c.vicePresidentNim);
          setVicePresidentFaculty(c.vicePresidentFaculty);
          setVicePresidentBio(c.vicePresidentBio);
          setPhotoUrl(c.photoUrl);
          setVision(c.vision);
          setMission(c.mission.length ? c.mission : ['']);
          setPrograms(c.programs.length ? c.programs : [{ title: '', description: '' }]);
        }
      })
      .catch((err) => {
        setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat pasangan calon.');
      })
      .finally(() => setLoading(false));
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Ukuran foto maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await apiRequest('/api/admin/candidate', {
        method: 'PUT',
        authRole: 'admin',
        body: {
          ballotNumber,
          presidentName,
          presidentNim,
          presidentFaculty,
          presidentBio,
          vicePresidentName,
          vicePresidentNim,
          vicePresidentFaculty,
          vicePresidentBio,
          photoUrl,
          vision,
          mission: mission.map((m) => m.trim()).filter(Boolean),
          programs: programs.filter((p) => p.title.trim() && p.description.trim()),
        },
      });
      setSuccessMsg('Data Pasangan Calon Tunggal berhasil diperbarui.');
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal menyimpan data paslon.');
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
            Data Pasangan Calon Tunggal (Nomor Urut {ballotNumber})
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Kelola profil, foto resmi, visi, misi, dan program kerja pasangan calon Presiden dan Wakil Presiden BEM.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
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

      {/* Photo & Ballot Number */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-base font-bold text-[#0F294A]">Foto Pasangan Calon</h3>
        <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="h-40 w-56 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img
              src={photoUrl || '/src/assets/images/paslon_portrait_pair_1796195344527.jpg'}
              alt="Preview Pasangan Calon"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                <ImagePlus className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <span>Unggah Foto Baru (PNG/JPG, maks 2MB)</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="sr-only" />
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Nomor Urut</label>
              <input
                type="text"
                required
                value={ballotNumber}
                onChange={(e) => setBallotNumber(e.target.value)}
                className="mt-1 w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* President & Vice President Profiles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0F294A]">Calon Presiden BEM</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nama Lengkap</label>
            <input
              type="text"
              required
              value={presidentName}
              onChange={(e) => setPresidentName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">NIM</label>
              <input
                type="text"
                required
                value={presidentNim}
                onChange={(e) => setPresidentNim(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Fakultas / Prodi</label>
              <input
                type="text"
                required
                value={presidentFaculty}
                onChange={(e) => setPresidentFaculty(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Profil Singkat</label>
            <textarea
              rows={3}
              required
              value={presidentBio}
              onChange={(e) => setPresidentBio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0F294A]">Calon Wakil Presiden BEM</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nama Lengkap</label>
            <input
              type="text"
              required
              value={vicePresidentName}
              onChange={(e) => setVicePresidentName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">NIM</label>
              <input
                type="text"
                required
                value={vicePresidentNim}
                onChange={(e) => setVicePresidentNim(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Fakultas / Prodi</label>
              <input
                type="text"
                required
                value={vicePresidentFaculty}
                onChange={(e) => setVicePresidentFaculty(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Profil Singkat</label>
            <textarea
              rows={3}
              required
              value={vicePresidentBio}
              onChange={(e) => setVicePresidentBio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Vision & Mission */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <label className="block font-display text-base font-bold text-[#0F294A]">Visi</label>
          <textarea
            rows={2}
            required
            value={vision}
            onChange={(e) => setVision(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="font-display text-base font-bold text-[#0F294A]">Misi</label>
            <button
              type="button"
              onClick={() => setMission([...mission, ''])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Poin Misi</span>
            </button>
          </div>
          <div className="mt-2 space-y-2.5">
            {mission.map((m, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-400 w-6">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <input
                  type="text"
                  required
                  value={m}
                  onChange={(e) => {
                    const copy = [...mission];
                    copy[idx] = e.target.value;
                    setMission(copy);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {mission.length > 1 && (
                  <button
                    type="button"
                    aria-label="Hapus poin misi"
                    onClick={() => setMission(mission.filter((_, i) => i !== idx))}
                    className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Work Programs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#0F294A]">Program Kerja</h3>
          <button
            type="button"
            onClick={() => setPrograms([...programs, { title: '', description: '' }])}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah Program Kerja</span>
          </button>
        </div>

        <div className="space-y-4">
          {programs.map((prog, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#EA580C]">
                  Program {String(idx + 1).padStart(2, '0')}
                </span>
                {programs.length > 1 && (
                  <button
                    type="button"
                    aria-label="Hapus program kerja"
                    onClick={() => setPrograms(programs.filter((_, i) => i !== idx))}
                    className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                placeholder="Nama program kerja"
                value={prog.title}
                onChange={(e) => {
                  const copy = [...programs];
                  copy[idx] = { ...copy[idx], title: e.target.value };
                  setPrograms(copy);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              />
              <textarea
                rows={2}
                required
                placeholder="Deskripsi program kerja"
                value={prog.description}
                onChange={(e) => {
                  const copy = [...programs];
                  copy[idx] = { ...copy[idx], description: e.target.value };
                  setPrograms(copy);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
