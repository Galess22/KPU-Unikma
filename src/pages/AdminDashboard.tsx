import { useCallback, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  CalendarCog,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  FacultyBarChart,
  ParticipationDoughnutChart,
  VoteBarChart,
  VoteDoughnutChart,
} from '../components/Charts';
import { ElectionStatusInline } from '../components/StatusText';
import { CandidateManager } from '../components/admin/CandidateManager';
import { ElectionSettingsManager } from '../components/admin/ElectionSettingsManager';
import { VotersManager } from '../components/admin/VotersManager';
import { ApiError, apiRequest, clearAdminToken, getAdminToken } from '../lib/api';
import { exportResultsToExcel, exportResultsToPdf } from '../lib/export-reports';
import { auth } from '../lib/firebase';
import type { PublicRoute } from '../components/TopNav';
import type { ActivityLogItem, AdminDashboardPayload, AdminUser } from '../types/election';

type AdminTab =
  | 'dashboard'
  | 'voters'
  | 'candidate'
  | 'settings'
  | 'results'
  | 'reports'
  | 'logs'
  | 'account';

interface AdminDashboardProps {
  adminUser: AdminUser | null;
  onNavigate: (route: PublicRoute) => void;
  onLogout: () => void;
}

export function AdminDashboard({ adminUser, onNavigate, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [adminsList, setAdminsList] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [accountMsg, setAccountMsg] = useState<string | null>(null);

  const [accountForm, setAccountForm] = useState({
    name: adminUser?.name || '',
    currentPassword: '',
    newPassword: '',
  });

  const [newAdminForm, setNewAdminForm] = useState({
    name: '',
    email: '',
    role: 'panitia' as 'panitia' | 'super_admin',
    password: '',
  });

  const fetchDashboard = useCallback(async () => {
    if (!getAdminToken()) {
      onNavigate('/admin/login');
      return;
    }
    try {
      const data = await apiRequest<AdminDashboardPayload>('/api/admin/dashboard', {
        authRole: 'admin',
      });
      setDashboard(data);
      setErrorMsg(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAdminToken();
        onNavigate('/admin/login');
        return;
      }
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  }, [onNavigate]);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await apiRequest<{ logs: ActivityLogItem[] }>('/api/admin/logs', {
        authRole: 'admin',
      });
      setLogs(res.logs);
    } catch {
      // handled gracefully
    }
  }, []);

  const fetchAccountData = useCallback(async () => {
    try {
      const res = await apiRequest<{ currentUser: AdminUser; admins: AdminUser[] }>(
        '/api/admin/account',
        { authRole: 'admin' },
      );
      setAdminsList(res.admins);
      if (res.currentUser?.name) {
        setAccountForm((prev) => ({ ...prev, name: res.currentUser.name }));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (activeTab === 'logs') fetchLogs();
    if (activeTab === 'account') fetchAccountData();
  }, [activeTab, fetchLogs, fetchAccountData]);

  const handleLogout = async () => {
    clearAdminToken();
    try {
      await signOut(auth);
    } catch {
      // ignore if signed in via local scrypt auth
    }
    onLogout();
    onNavigate('/');
  };

  const handleExport = async (format: 'Excel' | 'PDF') => {
    if (!dashboard) return;
    if (format === 'Excel') {
      exportResultsToExcel(
        dashboard.election,
        dashboard.candidate,
        dashboard.results,
        dashboard.facultyTurnout,
      );
    } else {
      exportResultsToPdf(
        dashboard.election,
        dashboard.candidate,
        dashboard.results,
        dashboard.facultyTurnout,
      );
    }
    await apiRequest('/api/admin/reports/log-export', {
      method: 'POST',
      authRole: 'admin',
      body: { format },
    }).catch(() => {});
    fetchDashboard();
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);
    setErrorMsg(null);
    try {
      await apiRequest('/api/admin/account', {
        method: 'PUT',
        authRole: 'admin',
        body: accountForm,
      });
      setAccountMsg('Profil akun administrator berhasil diperbarui.');
      setAccountForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      fetchAccountData();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memperbarui akun.');
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);
    setErrorMsg(null);
    try {
      await apiRequest('/api/admin/admins', {
        method: 'POST',
        authRole: 'admin',
        body: newAdminForm,
      });
      setAccountMsg(`Panitia ${newAdminForm.email} berhasil ditambahkan.`);
      setNewAdminForm({ name: '', email: '', role: 'panitia', password: '' });
      fetchAccountData();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal menambahkan akun panitia.');
    }
  };

  const menuItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'voters', label: 'Data Pemilih', icon: Users },
    { id: 'candidate', label: 'Data Pasangan Calon', icon: UserCheck },
    { id: 'settings', label: 'Pengaturan Pemilihan', icon: CalendarCog },
    { id: 'results', label: 'Hasil Pemilihan', icon: BarChart3 },
    { id: 'reports', label: 'Laporan dan Ekspor', icon: Download },
    { id: 'logs', label: 'Log Aktivitas', icon: Activity },
    { id: 'account', label: 'Pengaturan Akun', icon: Settings },
  ];

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[264px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-[#0F294A] text-white">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <img
            src="/src/assets/images/komputama_crest_emblem_1796195345353.jpg"
            alt="Logo Komputama"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-md bg-white object-contain p-0.5"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-white">KPUM Komputama</p>
            <p className="truncate text-[11px] text-slate-300">Panel Administrator</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Menu Admin">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#EA580C] text-white font-semibold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[264px] flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Toggle menu admin"
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="truncate text-sm font-semibold text-[#0F294A]">
              Panel Panitia / {menuItems.find((m) => m.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={fetchDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-[#0F294A]">
                {adminUser?.name || 'Administrator'}
              </p>
              <p className="text-[11px] text-slate-500">{adminUser?.email}</p>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-200 bg-[#0F294A] px-4 py-3 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#EA580C] text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {errorMsg && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            >
              {errorMsg}
            </div>
          )}

          {loading || !dashboard ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {dashboard.election.title} · Periode {dashboard.election.period}
                      </p>
                      <h1 className="mt-1 font-display text-xl font-bold text-[#0F294A]">
                        Ringkasan Real-Time Pemilihan
                      </h1>
                    </div>
                    <ElectionStatusInline
                      statusCode={dashboard.election.statusCode}
                      statusLabel={dashboard.election.statusLabel}
                    />
                  </div>

                  {/* 6 Required KPI Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Total Pemilih Terdaftar (DPT)</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-[#0F294A] tabular-nums">
                        {dashboard.results.totalRegistered}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Mahasiswa aktif berhak pilih</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Sudah Memilih</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
                        {dashboard.results.totalVoted}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Surat suara masuk terverifikasi</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Belum Memilih</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-amber-700 tabular-nums">
                        {dashboard.results.notVoted}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Pemilih belum menggunakan hak suara</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Total Suara SETUJU</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-[#0F294A] tabular-nums">
                        {dashboard.results.agreeVotes}
                      </p>
                      <p className="mt-1 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                        {dashboard.results.agreePercent}% dari suara sah
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">Total Suara TIDAK SETUJU</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-[#EA580C] tabular-nums">
                        {dashboard.results.disagreeVotes}
                      </p>
                      <p className="mt-1 font-mono text-xs font-semibold text-rose-700 tabular-nums">
                        {dashboard.results.disagreePercent}% dari suara sah
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-[#0F294A] p-5 text-white">
                      <p className="text-xs font-medium text-slate-300">Persentase Partisipasi Pemilih</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
                        {dashboard.results.participationPercent}%
                      </p>
                      <p className="mt-1 text-xs text-orange-300">
                        Syarat kuorum: {dashboard.election.minQuorumPercent}%
                      </p>
                    </div>
                  </div>

                  {/* Charts */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h2 className="font-display text-base font-bold text-[#0F294A] mb-4">
                        Perbandingan SETUJU vs TIDAK SETUJU
                      </h2>
                      <VoteDoughnutChart
                        agreeVotes={dashboard.results.agreeVotes}
                        disagreeVotes={dashboard.results.disagreeVotes}
                      />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h2 className="font-display text-base font-bold text-[#0F294A] mb-4">
                        Persentase Partisipasi Pemilih
                      </h2>
                      <ParticipationDoughnutChart
                        totalVoted={dashboard.results.totalVoted}
                        notVoted={dashboard.results.notVoted}
                      />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h2 className="font-display text-base font-bold text-[#0F294A] mb-4">
                        Partisipasi per Fakultas
                      </h2>
                      <FacultyBarChart dataList={dashboard.facultyTurnout} />
                    </div>
                  </div>

                  {/* Privacy Guarantee & Recent Logs */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6">
                      <div className="flex items-center gap-2 text-[#0F294A]">
                        <ShieldCheck className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
                        <h2 className="font-display text-base font-bold">
                          Jaminan Kerahasiaan &amp; Integritas
                        </h2>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        Tabel <span className="font-mono text-xs">ballots</span> menyimpan suara secara anonim tanpa referensi NIM atau ID pemilih. Administrator tidak dapat mengedit, menghapus, atau melacak pilihan masing-masing mahasiswa.
                      </p>
                    </div>

                    <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-bold text-[#0F294A]">
                          Aktivitas Panitia Terbaru
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectTab('logs')}
                          className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                        >
                          Lihat Semua
                        </button>
                      </div>
                      <div className="mt-4 divide-y divide-slate-100">
                        {dashboard.recentLogs.map((log) => (
                          <div key={log.id} className="py-2.5 text-xs flex justify-between gap-4">
                            <div>
                              <span className="font-semibold text-[#0F294A]">{log.action}</span>
                              <span className="mx-1.5 text-slate-300">·</span>
                              <span className="text-slate-600">{log.details}</span>
                            </div>
                            <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                              {new Date(log.createdAt).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. DATA PEMILIH */}
              {activeTab === 'voters' && <VotersManager onDataChanged={fetchDashboard} />}

              {/* 3. DATA PASANGAN CALON */}
              {activeTab === 'candidate' && <CandidateManager onDataChanged={fetchDashboard} />}

              {/* 4. PENGATURAN PEMILIHAN */}
              {activeTab === 'settings' && (
                <ElectionSettingsManager onDataChanged={fetchDashboard} />
              )}

              {/* 5. HASIL PEMILIHAN */}
              {activeTab === 'results' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F294A]">
                      Rekapitulasi Hasil Pemilihan
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Status penetapan dihitung otomatis sesuai ketentuan panitia / AD-ART yang dikonfigurasi.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-[#0F294A] p-6 text-white">
                    <p className="text-xs font-semibold text-orange-300">Status Penetapan Hasil</p>
                    <h3 className="mt-1 font-display text-2xl font-bold">
                      {dashboard.results.outcomeLabel}
                    </h3>
                    <p className="mt-2 text-sm text-slate-200">
                      {dashboard.results.outcomeExplanation}
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-6 py-3.5">Keterangan</th>
                          <th className="px-6 py-3.5 text-right">Hasil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-6 py-3.5 font-medium text-slate-800">
                            Total Pemilih Terdaftar
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                            {dashboard.results.totalRegistered}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 font-medium text-slate-800">
                            Total Partisipasi
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                            {dashboard.results.totalVoted}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 font-medium text-emerald-800">
                            Suara Setuju
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                            {dashboard.results.agreeVotes} ({dashboard.results.agreePercent}%)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 font-medium text-rose-800">
                            Suara Tidak Setuju
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-semibold text-rose-700 tabular-nums">
                            {dashboard.results.disagreeVotes} ({dashboard.results.disagreePercent}%)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 font-medium text-slate-800">
                            Tidak Menggunakan Hak Pilih
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                            {dashboard.results.notVoted}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 font-medium text-slate-800">
                            Persentase Partisipasi
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-bold text-[#0F294A] tabular-nums">
                            {dashboard.results.participationPercent}%
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-bold text-[#0F294A] mb-4">
                        Diagram Lingkaran Perbandingan Suara
                      </h3>
                      <VoteDoughnutChart
                        agreeVotes={dashboard.results.agreeVotes}
                        disagreeVotes={dashboard.results.disagreeVotes}
                      />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-bold text-[#0F294A] mb-4">
                        Diagram Batang Perbandingan Suara
                      </h3>
                      <VoteBarChart
                        agreeVotes={dashboard.results.agreeVotes}
                        disagreeVotes={dashboard.results.disagreeVotes}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 6. LAPORAN DAN EKSPOR */}
              {activeTab === 'reports' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F294A]">
                      Laporan &amp; Ekspor Berita Acara Pemilihan
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Unduh rekapitulasi hasil resmi pemilihan dan partisipasi per fakultas dalam format Excel atau PDF.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
                      <div>
                        <FileSpreadsheet className="h-10 w-10 text-emerald-700" aria-hidden="true" />
                        <h3 className="mt-4 font-display text-lg font-bold text-[#0F294A]">
                          Ekspor Spreadsheet Excel (.xlsx)
                        </h3>
                        <p className="mt-2 text-sm text-slate-600">
                          Berisi lembar rekapitulasi suara sah, persentase persetujuan, ketentuan AD/ART, serta rincian partisipasi tiap fakultas.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExport('Excel')}
                        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Unduh Laporan Excel</span>
                      </button>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
                      <div>
                        <FileText className="h-10 w-10 text-[#EA580C]" aria-hidden="true" />
                        <h3 className="mt-4 font-display text-lg font-bold text-[#0F294A]">
                          Ekspor Berita Acara PDF (.pdf)
                        </h3>
                        <p className="mt-2 text-sm text-slate-600">
                          Dokumen berita acara resmi siap cetak dengan kop KPUM Universitas Komputama, tabel rekapitulasi, dan status penetapan.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExport('PDF')}
                        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#173B69] cursor-pointer"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Unduh Berita Acara PDF</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. LOG AKTIVITAS */}
              {activeTab === 'logs' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F294A]">
                      Log Aktivitas Administrator
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Catatan audit seluruh perubahan DPT, profil pasangan calon, pengaturan pemilihan, dan ekspor laporan.
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Waktu</th>
                          <th className="px-4 py-3">Aktor</th>
                          <th className="px-4 py-3">Aksi</th>
                          <th className="px-4 py-3">Rincian Aktivitas</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {logs.map((log) => (
                          <tr key={log.id}>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                              {new Date(log.createdAt).toLocaleString('id-ID')}
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-[#0F294A]">
                              {log.actorName}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-[#EA580C]">
                              {log.action}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-700">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 8. PENGATURAN AKUN */}
              {activeTab === 'account' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F294A]">
                      Pengaturan Akun &amp; Tim Panitia
                    </h2>
                  </div>

                  {accountMsg && (
                    <div
                      role="status"
                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                    >
                      {accountMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <form
                      onSubmit={handleUpdateAccount}
                      className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
                    >
                      <h3 className="font-display text-base font-bold text-[#0F294A]">
                        Profil Akun Saya
                      </h3>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          required
                          value={accountForm.name}
                          onChange={(e) =>
                            setAccountForm({ ...accountForm, name: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Password Saat Ini (jika mengubah password)
                        </label>
                        <input
                          type="password"
                          value={accountForm.currentPassword}
                          onChange={(e) =>
                            setAccountForm({ ...accountForm, currentPassword: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Password Baru (min. 8 karakter)
                        </label>
                        <input
                          type="password"
                          minLength={8}
                          value={accountForm.newPassword}
                          onChange={(e) =>
                            setAccountForm({ ...accountForm, newPassword: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="rounded-xl bg-[#0F294A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173B69] cursor-pointer"
                      >
                        Simpan Profil
                      </button>
                    </form>

                    <form
                      onSubmit={handleCreateAdmin}
                      className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
                    >
                      <h3 className="font-display text-base font-bold text-[#0F294A]">
                        Tambah Anggota Panitia Baru
                      </h3>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Nama</label>
                        <input
                          type="text"
                          required
                          value={newAdminForm.name}
                          onChange={(e) =>
                            setNewAdminForm({ ...newAdminForm, name: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Email (untuk login atau Google Sign-In)
                        </label>
                        <input
                          type="email"
                          required
                          value={newAdminForm.email}
                          onChange={(e) =>
                            setNewAdminForm({ ...newAdminForm, email: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">Peran</label>
                          <select
                            value={newAdminForm.role}
                            onChange={(e) =>
                              setNewAdminForm({
                                ...newAdminForm,
                                role: e.target.value as 'panitia' | 'super_admin',
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                          >
                            <option value="panitia">Panitia</option>
                            <option value="super_admin">Super Admin</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Password Opsional
                          </label>
                          <input
                            type="password"
                            minLength={8}
                            value={newAdminForm.password}
                            onChange={(e) =>
                              setNewAdminForm({ ...newAdminForm, password: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
                      >
                        Tambah Panitia
                      </button>
                    </form>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Nama</th>
                          <th className="px-4 py-3">Email</th>
                          <th className="px-4 py-3">Peran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminsList.map((adm) => (
                          <tr key={adm.id}>
                            <td className="px-4 py-3 font-medium text-slate-900">{adm.name}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-600">
                              {adm.email}
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-[#0F294A]">
                              {adm.role === 'super_admin' ? 'Super Admin' : 'Panitia'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
