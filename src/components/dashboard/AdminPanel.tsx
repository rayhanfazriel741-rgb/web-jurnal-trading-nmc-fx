import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { hashAdminPassword, verifyAdminPassword } from '../../lib/adminCrypto';
import {
  adminSetAccountApproval,
  adminSetMemberApproval,
  fetchAllAdminData,
  getAdminSecurityConfig,
  saveAdminSecurityConfig,
  type AdminSecurityConfig,
  type UserProfile,
} from '../../lib/firestoreService';
import type { ApprovalStatus, TradingAccount } from '../../types/trading';
import { exportRowsToXlsx, formatAccountMoney } from '../../utils/format';

interface AdminPanelProps {
  unlocked: boolean;
  onSetUnlocked: (val: boolean) => void;
  onToast: (msg: string) => void;
}

type AdminTab = 'members' | 'accounts';
type StatusFilter = 'ALL' | ApprovalStatus;

export function AdminPanel({ unlocked, onSetUnlocked, onToast }: AdminPanelProps) {
  const [configLoading, setConfigLoading] = useState(true);
  const [securityConfig, setSecurityConfig] = useState<AdminSecurityConfig | null>(null);

  // Password gate inputs
  const [passwordInput, setPasswordInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Change password modal
  const [showChangePw, setShowChangePw] = useState(false);
  const [oldPw, setOldPw] = useState('');
  const [changeNewPw, setChangeNewPw] = useState('');
  const [changeConfirmPw, setChangeConfirmPw] = useState('');
  const [changePwError, setChangePwError] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  // Admin data state
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('members');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Reject note prompt modal
  const [rejectTarget, setRejectTarget] = useState<
    | { kind: 'member'; id: string; label: string }
    | { kind: 'account'; id: string; ownerId: string; label: string }
    | null
  >(null);
  const [rejectNote, setRejectNote] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setConfigLoading(true);
      try {
        const cfg = await getAdminSecurityConfig();
        if (active) setSecurityConfig(cfg);
      } catch {
        if (active) setAuthMsg('Gagal memuat status keamanan admin.');
      } finally {
        if (active) setConfigLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadData = async () => {
    setLoadingData(true);
    try {
      const data = await fetchAllAdminData();
      setMembers(data.members);
      setAccounts(data.accounts);
    } catch {
      onToast('Gagal memuat daftar member & akun dari Firebase.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (unlocked) {
      void loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  const handleSetupPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setAuthMsg('Password minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthMsg('Konfirmasi password tidak sama.');
      return;
    }
    setAuthSubmitting(true);
    setAuthMsg('');
    try {
      const hashed = await hashAdminPassword(newPassword);
      await saveAdminSecurityConfig(hashed);
      setSecurityConfig({
        ...hashed,
        updatedBy: 'rayhanfazriel741@gmail.com',
      });
      setNewPassword('');
      setConfirmPassword('');
      onSetUnlocked(true);
      onToast('Password Mode Admin berhasil dibuat & panel terbuka.');
    } catch {
      setAuthMsg('Gagal menyimpan password admin ke Firebase.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!securityConfig) return;
    setAuthSubmitting(true);
    setAuthMsg('');
    try {
      const ok = await verifyAdminPassword(passwordInput, securityConfig);
      if (!ok) {
        setAuthMsg('Password admin salah. Silakan coba lagi.');
        return;
      }
      setPasswordInput('');
      onSetUnlocked(true);
    } catch {
      setAuthMsg('Gagal memverifikasi password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!securityConfig) return;
    if (changeNewPw.length < 6) {
      setChangePwError('Password baru minimal 6 karakter.');
      return;
    }
    if (changeNewPw !== changeConfirmPw) {
      setChangePwError('Konfirmasi password baru tidak sama.');
      return;
    }
    setChangingPw(true);
    setChangePwError('');
    try {
      const ok = await verifyAdminPassword(oldPw, securityConfig);
      if (!ok) {
        setChangePwError('Password lama tidak sesuai.');
        return;
      }
      const hashed = await hashAdminPassword(changeNewPw);
      await saveAdminSecurityConfig(hashed);
      setSecurityConfig({ ...hashed, updatedBy: 'rayhanfazriel741@gmail.com' });
      setShowChangePw(false);
      setOldPw('');
      setChangeNewPw('');
      setChangeConfirmPw('');
      onToast('Password Mode Admin berhasil diperbarui.');
    } catch {
      setChangePwError('Gagal memperbarui password admin.');
    } finally {
      setChangingPw(false);
    }
  };

  const stats = useMemo(() => {
    const pendingMembers = members.filter((m) => m.approvalStatus === 'pending').length;
    const approvedMembers = members.filter((m) => m.approvalStatus === 'approved').length;
    const pendingAccounts = accounts.filter((a) => a.approvalStatus === 'pending').length;
    const brokerCounts = new Map<string, number>();
    accounts.forEach((a) => {
      const key = (a.brokerName || 'Lainnya').trim();
      brokerCounts.set(key, (brokerCounts.get(key) ?? 0) + 1);
    });
    let topBroker = '-';
    let topCount = 0;
    brokerCounts.forEach((count, broker) => {
      if (count > topCount) {
        topCount = count;
        topBroker = broker;
      }
    });
    return {
      totalMembers: members.length,
      pendingMembers,
      pendingAccounts,
      totalPending: pendingMembers + pendingAccounts,
      approvedMembers,
      topBroker: topCount > 0 ? `${topBroker} (${topCount})` : '—',
    };
  }, [members, accounts]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'ALL' && m.approvalStatus !== statusFilter) return false;
      if (q) {
        const hay = `${m.displayName} ${m.email} ${m.mtAccountId} ${m.brokerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, statusFilter, search]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (statusFilter !== 'ALL' && a.approvalStatus !== statusFilter) return false;
      if (q) {
        const hay =
          `${a.ownerName} ${a.ownerEmail} ${a.name} ${a.mtAccountId} ${a.brokerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, statusFilter, search]);

  const approveMember = async (member: UserProfile) => {
    setBusyId(member.ownerId);
    try {
      const pendingAccIds = accounts
        .filter((a) => a.ownerId === member.ownerId && a.approvalStatus === 'pending')
        .map((a) => a.id);
      await adminSetMemberApproval({
        userId: member.ownerId,
        status: 'approved',
        note: 'Terverifikasi oleh admin NMC FX.',
        memberPendingAccountIds: pendingAccIds,
      });
      onToast(`${member.displayName} berhasil di-ACC.`);
      await loadData();
    } catch {
      onToast('Gagal menyetujui member.');
    } finally {
      setBusyId(null);
    }
  };

  const approveAccount = async (acc: TradingAccount) => {
    setBusyId(acc.id);
    try {
      await adminSetAccountApproval({
        accountId: acc.id,
        ownerId: acc.ownerId,
        status: 'approved',
        note: 'Akun diverifikasi oleh admin NMC FX.',
      });
      onToast(`Akun ${acc.name} (${acc.mtAccountId}) berhasil di-ACC.`);
      await loadData();
    } catch {
      onToast('Gagal menyetujui akun.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      if (rejectTarget.kind === 'member') {
        await adminSetMemberApproval({
          userId: rejectTarget.id,
          status: 'rejected',
          note: rejectNote.trim() || 'ID MT4/MT5 atau broker belum sesuai.',
        });
      } else {
        await adminSetAccountApproval({
          accountId: rejectTarget.id,
          ownerId: rejectTarget.ownerId,
          status: 'rejected',
          note: rejectNote.trim() || 'Data akun belum valid.',
        });
      }
      onToast(`${rejectTarget.label} ditolak.`);
      setRejectTarget(null);
      setRejectNote('');
      await loadData();
    } catch {
      onToast('Gagal memperbarui status penolakan.');
    } finally {
      setBusyId(null);
    }
  };

  const exportAdminExcel = () => {
    const rows = accounts.map((a) => ({
      Nama_Member: a.ownerName,
      Email: a.ownerEmail,
      Nama_Akun: a.name,
      ID_MT4_MT5: a.mtAccountId,
      Broker: a.brokerName,
      Gaya_Trading: a.tradingStyle,
      Mata_Uang: a.currency,
      Modal_Awal: a.startingBalance,
      Status_ACC: a.approvalStatus.toUpperCase(),
      Catatan_Admin: a.approvalNote,
    }));
    exportRowsToXlsx(rows, 'Akun Member NMC FX', 'nmc-fx-admin-member-broker');
  };

  if (configLoading) {
    return (
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-12 text-center text-sm text-neutral-500">
        Memeriksa konfigurasi keamanan Mode Admin...
      </div>
    );
  }

  // LOCKED / FIRST-TIME SETUP VIEW
  if (!unlocked) {
    const needsSetup = !securityConfig;
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="rounded-2xl border border-orange-500/35 bg-white dark:bg-[#111113] p-7 shadow-2xl">
          <div className="flex items-center gap-3.5 border-b border-neutral-200 dark:border-neutral-800 pb-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              {needsSetup ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-neutral-900 dark:text-white">
                {needsSetup ? 'Buat Password Admin NMC FX' : 'Mode Admin Terkunci'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Khusus rayhanfazriel741@gmail.com
              </p>
            </div>
          </div>

          {needsSetup ? (
            <form onSubmit={handleSetupPassword} className="mt-5 space-y-4">
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Atur password khusus buatan Anda sendiri untuk membuka Panel Admin. Password dienkripsi dengan hash PBKDF2-SHA256 di cloud Firebase.
              </p>
              <label className="block">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Password Baru (min. 6 karakter)
                </span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  autoFocus
                  className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Konfirmasi Password Baru
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </label>
              {authMsg && <p className="text-xs font-medium text-red-500">{authMsg}</p>}
              <button
                type="submit"
                disabled={authSubmitting}
                className="h-10 w-full rounded-lg bg-orange-600 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60 transition-colors"
              >
                {authSubmitting ? 'Menyimpan...' : 'Simpan & Buka Panel Admin'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlock} className="mt-5 space-y-4">
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Masukkan password admin buatan Anda untuk melihat ID MT4/MT5, broker, dan menyetujui (ACC) jurnal member.
              </p>
              <label className="block">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Password Admin
                </span>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                  autoFocus
                  placeholder="••••••••"
                  className="mt-1 h-10 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </label>
              {authMsg && <p className="text-xs font-medium text-red-500">{authMsg}</p>}
              <button
                type="submit"
                disabled={authSubmitting}
                className="h-10 w-full rounded-lg bg-orange-600 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60 transition-colors"
              >
                {authSubmitting ? 'Memverifikasi...' : 'Buka Panel Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // UNLOCKED ADMIN PANEL (Matching Screenshot_2026-12-27_135530)
  return (
    <div className="space-y-6">
      {/* Orange-tinted Admin Hero Banner */}
      <div className="rounded-2xl border border-orange-500/40 bg-orange-500/[0.06] dark:bg-[#1a0f08] p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-lg">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-neutral-900 dark:text-white">
                Panel Admin NMC FX — Cek ID &amp; ACC Jurnal Member
              </h2>
              <p className="mt-1 max-w-xl text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
                Cek ID akun MT4/MT5 &amp; broker member terlebih dahulu, lalu klik{' '}
                <strong className="text-neutral-900 dark:text-white">ACC Jurnal</strong> untuk membuka akses trading jurnal mereka.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setChangePwError('');
                setShowChangePw(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141416] px-3.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Ganti Password</span>
            </button>

            <button
              type="button"
              onClick={() => onSetUnlocked(false)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-orange-500/40 bg-orange-500/10 px-3.5 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-500/20 transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kunci Admin</span>
            </button>

            <button
              type="button"
              disabled={loadingData}
              onClick={loadData}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141416] px-3.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              disabled={accounts.length === 0}
              onClick={exportAdminExcel}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-4 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-50 transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Ekspor Excel (.xlsx)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Total Member</span>
            <Users className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 font-mono text-3xl font-extrabold tabular-nums text-neutral-900 dark:text-white">
            {stats.totalMembers}
          </p>
        </div>

        <div className="rounded-xl border border-orange-500/40 bg-white dark:bg-[#111113] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Menunggu ACC</span>
            <Clock className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 font-mono text-3xl font-extrabold tabular-nums text-orange-500">
            {stats.totalPending}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            {stats.pendingMembers} member · {stats.pendingAccounts} akun baru
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Sudah Di-ACC</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-3 font-mono text-3xl font-extrabold tabular-nums text-emerald-500">
            {stats.approvedMembers}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Broker Terpopuler</span>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-orange-500 truncate">
            {stats.topBroker}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#111113] p-1">
        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            activeTab === 'members'
              ? 'bg-orange-600 text-white'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          Persetujuan Member (ACC)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            activeTab === 'accounts'
              ? 'bg-orange-600 text-white'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          Semua Akun &amp; Broker ({accounts.length})
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-3">
        <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-[#090909] p-1">
          {([
            ['ALL', 'Semua'],
            ['pending', `Menunggu (${activeTab === 'members' ? stats.pendingMembers : stats.pendingAccounts})`],
            ['approved', 'Sudah ACC'],
            ['rejected', 'Ditolak'],
          ] as [StatusFilter, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === key
                  ? 'bg-neutral-900 dark:bg-neutral-800 text-white'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, ID akun, atau broker..."
            className="h-9 w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] pl-8 pr-3 text-xs text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:border-orange-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113]">
        <div className="overflow-x-auto">
          {activeTab === 'members' ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0d0d0f] text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">ID MT4/MT5</th>
                  <th className="px-4 py-3 font-medium">Broker</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/70">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-neutral-500">
                      Tidak ada member yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => (
                    <tr key={m.ownerId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-neutral-900 dark:text-white">
                          {m.displayName}
                        </p>
                        <p className="text-[11px] text-neutral-500">{m.email}</p>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-neutral-900 dark:text-white">
                        {m.mtAccountId || 'Belum diisi'}
                      </td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">
                        {m.brokerName || 'Belum diisi'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            m.approvalStatus === 'approved'
                              ? 'text-emerald-500'
                              : m.approvalStatus === 'rejected'
                              ? 'text-red-500'
                              : 'text-orange-500'
                          }`}
                        >
                          {m.approvalStatus === 'approved'
                            ? 'SUDAH ACC'
                            : m.approvalStatus === 'rejected'
                            ? 'DITOLAK'
                            : 'MENUNGGU'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {m.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={busyId === m.ownerId}
                              onClick={() => approveMember(m)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>ACC Jurnal</span>
                            </button>
                          )}
                          {m.approvalStatus !== 'rejected' &&
                            m.email.toLowerCase() !== 'rayhanfazriel741@gmail.com' && (
                              <button
                                type="button"
                                disabled={busyId === m.ownerId}
                                onClick={() => {
                                  setRejectNote(m.approvalNote || '');
                                  setRejectTarget({
                                    kind: 'member',
                                    id: m.ownerId,
                                    label: m.displayName,
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Tolak</span>
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0d0d0f] text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Pemilik &amp; Akun</th>
                  <th className="px-4 py-3 font-medium">ID MT4/MT5</th>
                  <th className="px-4 py-3 font-medium">Broker</th>
                  <th className="px-4 py-3 font-medium">Gaya &amp; Modal</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/70">
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                      Tidak ada akun trading yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((acc) => (
                    <tr key={acc.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-neutral-900 dark:text-white">
                          {acc.name}{' '}
                          <span className="font-mono text-[10px] text-orange-500">{acc.currency}</span>
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {acc.ownerName} · {acc.ownerEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-neutral-900 dark:text-white">
                        {acc.mtAccountId}
                      </td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">
                        {acc.brokerName}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                        {acc.tradingStyle} · {formatAccountMoney(acc.startingBalance, acc.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            acc.approvalStatus === 'approved'
                              ? 'text-emerald-500'
                              : acc.approvalStatus === 'rejected'
                              ? 'text-red-500'
                              : 'text-orange-500'
                          }`}
                        >
                          {acc.approvalStatus === 'approved'
                            ? 'SUDAH ACC'
                            : acc.approvalStatus === 'rejected'
                            ? 'DITOLAK'
                            : 'MENUNGGU'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {acc.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={busyId === acc.id}
                              onClick={() => approveAccount(acc)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>ACC Akun</span>
                            </button>
                          )}
                          {acc.approvalStatus !== 'rejected' && (
                            <button
                              type="button"
                              disabled={busyId === acc.id}
                              onClick={() => {
                                setRejectNote(acc.approvalNote || '');
                                setRejectTarget({
                                  kind: 'account',
                                  id: acc.id,
                                  ownerId: acc.ownerId,
                                  label: acc.name,
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Tolak</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={confirmReject}
            className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-neutral-900 dark:text-white">
              Tolak Pengajuan: {rejectTarget.label}
            </h3>
            <label className="block">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Alasan / Catatan untuk Member
              </span>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Contoh: Nomor ID MT5 tidak ditemukan di broker yang disebut."
                className="mt-1.5 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 py-2 text-xs text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none resize-none"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Change Admin Password Modal */}
      {showChangePw && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleChangePassword}
            className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111113] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-neutral-900 dark:text-white">
              Ganti Password Mode Admin
            </h3>
            <label className="block">
              <span className="text-xs font-medium text-neutral-500">Password Lama</span>
              <input
                type="password"
                value={oldPw}
                onChange={(e) => setOldPw(e.target.value)}
                required
                className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-neutral-500">Password Baru (min. 6)</span>
              <input
                type="password"
                value={changeNewPw}
                onChange={(e) => setChangeNewPw(e.target.value)}
                required
                minLength={6}
                className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-neutral-500">Konfirmasi Password Baru</span>
              <input
                type="password"
                value={changeConfirmPw}
                onChange={(e) => setChangeConfirmPw(e.target.value)}
                required
                minLength={6}
                className="mt-1 h-9 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#090909] px-3 text-sm text-neutral-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </label>
            {changePwError && <p className="text-xs font-medium text-red-500">{changePwError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowChangePw(false)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={changingPw}
                className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-50"
              >
                {changingPw ? 'Menyimpan...' : 'Simpan Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
