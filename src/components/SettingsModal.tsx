import React, { useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Database,
  Download,
  HardDrive,
  Layers,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { ALL_SYNC_TABLES } from '../lib/outboxSync';
import { exportStateAsJsonFile, parseImportedJsonFile } from '../lib/storage';
import { useIosTheme, type IosThemeMode } from '../lib/theme';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const {
    state,
    todayISO,
    updateProfile,
    updateWorkoutProgramState,
    replaceFullState,
    cloudUser,
    cloudConfigured,
    syncStatus,
    syncError,
    outboxStats,
    photoStats,
    refreshDiagnostics,
    signInCloud,
    signUpCloud,
    signOutCloud,
    syncNow,
  } = useCronica();

  const { mode, setMode } = useIosTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      refreshDiagnostics();
    }
  }, [open, refreshDiagnostics]);

  const jsonStateKb = useMemo(() => {
    if (!open) return 0;
    try {
      return Number((new Blob([JSON.stringify(state)]).size / 1024).toFixed(1));
    } catch {
      return 0;
    }
  }, [open, state]);

  if (!open) return null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await parseImportedJsonFile(file);
      replaceFullState(result.state);
      if (result.changed) {
        const extra =
          result.extractedPhotos > 0
            ? ` + ${result.extractedPhotos} poze mutate în cache binar`
            : '';
        setImportMsg(
          `Backup restaurat & migrat automat (v${result.migratedFrom} → v${result.state.schemaVersion}${extra})!`
        );
      } else {
        setImportMsg('Backup restaurat cu succes!');
      }
      refreshDiagnostics();
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Eroare la import.');
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const err = await signInCloud(email, password);
    setAuthMsg(err ? `Eroare: ${err}` : 'Autentificat cu succes! Sincronizarea este activă.');
  };

  const handleSignUp = async () => {
    setAuthMsg(null);
    const err = await signUpCloud(email, password);
    setAuthMsg(err ? `Eroare: ${err}` : 'Cont creat! Verifică emailul sau conectează-te.');
  };

  const photoMb = (photoStats.totalBytes / (1024 * 1024)).toFixed(2);
  const lastSyncLabel = outboxStats.lastSyncAt
    ? new Date(outboxStats.lastSyncAt).toLocaleString('ro-RO', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Niciodată (mod local)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ios-canvas flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-black/10 shadow-2xl sm:rounded-[28px] dark:border-white/15"
      >
        {/* Native iOS Header */}
        <div className="ios-glass-bar shrink-0 border-b px-5 pb-3.5 pt-3">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-black/15 sm:hidden dark:bg-white/20" />
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#1C1C1E] dark:text-white">
                Setări & Date
              </h2>
              <p className="text-xs text-[#8E8E93]">
                Profil personal, temă iOS, backup JSON și stocare locală (v{state.schemaVersion})
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] hover:bg-black/10 dark:bg-white/10 dark:text-[#D1D1D6]"
              aria-label="Închide setările"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="ios-scroll safe-bottom flex-1 space-y-4 overflow-y-auto p-4">
          {/* 1. Appearance (Light / Dark / System iOS) */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              Aspect iOS (Temă)
            </h3>
            <div className="ios-segmented grid grid-cols-3 gap-1 rounded-xl p-1">
              {(
                [
                  { id: 'light', label: 'Luminos', icon: Sun },
                  { id: 'dark', label: 'Întunecat', icon: Moon },
                  { id: 'system', label: 'Auto', icon: Monitor },
                ] as { id: IosThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-white text-[#1C1C1E] shadow-xs dark:bg-[#3A3A3C] dark:text-white'
                        : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Personal Profile & Home Gym Equipment */}
          <section className="ios-card space-y-3 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              Profil & Obiective
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Numele Tău
                </span>
                <input
                  type="text"
                  value={state.profile.displayName}
                  onChange={(e) => updateProfile({ displayName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs font-bold text-[#1C1C1E] dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Oraș / Locație
                </span>
                <input
                  type="text"
                  value={state.profile.location}
                  onChange={(e) => updateProfile({ location: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs font-bold text-[#1C1C1E] dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Start Provocare 30 Zile
                </span>
                <div className="mt-1 flex gap-1">
                  <input
                    type="date"
                    value={state.profile.challengeStartDate}
                    onChange={(e) => updateProfile({ challengeStartDate: e.target.value })}
                    className="w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-2.5 py-2 text-xs font-bold text-[#1C1C1E] tabular-nums dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => updateProfile({ challengeStartDate: todayISO })}
                    className="shrink-0 rounded-xl bg-[#007AFF] px-2.5 text-[10.5px] font-bold text-white"
                  >
                    Azi
                  </button>
                </div>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Țintă Fond Casă (RON)
                </span>
                <input
                  type="number"
                  step={1000}
                  value={state.profile.houseFundGoalRon}
                  onChange={(e) => updateProfile({ houseFundGoalRon: Number(e.target.value) || 50000 })}
                  className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs font-bold text-[#1C1C1E] tabular-nums dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E5E5EA] pt-3 dark:border-white/10">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Bară ganteră goală (kg)
                </span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  value={state.profile.workoutProgramState?.dumbbellHandleKg ?? 1.5}
                  onChange={(e) =>
                    updateWorkoutProgramState({
                      dumbbellHandleKg: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs font-bold text-[#1C1C1E] tabular-nums dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Bară în Z goală (kg)
                </span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={state.profile.workoutProgramState?.ezBarKg ?? 5.5}
                  onChange={(e) =>
                    updateWorkoutProgramState({
                      ezBarKg: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs font-bold text-[#1C1C1E] tabular-nums dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
              </label>
            </div>
          </section>

          {/* 3. Backup & Restore JSON (100% compatible with original Cronica backups!) */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              Backup & Transfer Date (JSON)
            </h3>
            <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
              Această versiune are o bază de date locală complet separată (nu afectează aplicația veche).
              Poți importa oricând un backup JSON exportat din versiunea anterioară <strong>Cronica</strong>!
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportStateAsJsonFile(state)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#007AFF] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0066D6] active:scale-95"
              >
                <Download className="h-4 w-4" /> Exportă Backup
              </button>
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#F2F2F7] px-4 py-2.5 text-xs font-bold text-[#1C1C1E] transition hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:text-white">
                <Upload className="h-4 w-4 text-[#007AFF]" /> Importă JSON
                <input type="file" accept="application/json" className="hidden" onChange={handleImport} />
              </label>
            </div>
            {importMsg && (
              <div className="rounded-xl bg-[#34C759]/12 px-3 py-2 text-xs font-semibold text-[#1E7E34] dark:text-[#30D158]">
                {importMsg}
              </div>
            )}
          </section>

          {/* 4. Local DB Diagnostics */}
          <section className="ios-card space-y-3 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                <Database className="h-3.5 w-3.5 text-[#34C759]" /> Baza de Date Locală
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#34C759]/12 px-2.5 py-0.5 text-[10.5px] font-bold text-[#248A3D] dark:text-[#30D158]">
                <ShieldCheck className="h-3 w-3" /> Schema v{state.schemaVersion}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#F2F2F7] p-2.5 dark:bg-[#2C2C2E]">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#8E8E93]">
                  <Layers className="h-3 w-3 text-[#007AFF]" /> Outbox
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#1C1C1E] tabular-nums dark:text-white">
                  {outboxStats.pendingCount}
                </div>
                <div className="text-[10px] text-[#8E8E93]">în așteptare</div>
              </div>

              <div className="rounded-xl bg-[#F2F2F7] p-2.5 dark:bg-[#2C2C2E]">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#8E8E93]">
                  <HardDrive className="h-3 w-3 text-[#FF9500]" /> Poze Blob
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#1C1C1E] tabular-nums dark:text-white">
                  {photoStats.count}
                </div>
                <div className="text-[10px] text-[#8E8E93] tabular-nums">{photoMb} MB</div>
              </div>

              <div className="rounded-xl bg-[#F2F2F7] p-2.5 dark:bg-[#2C2C2E]">
                <div className="text-[10px] font-bold uppercase text-[#8E8E93]">JSON</div>
                <div className="mt-0.5 font-display text-base font-bold text-[#34C759] tabular-nums">
                  {jsonStateKb} KB
                </div>
                <div className="text-[10px] text-[#8E8E93]">IndexedDB</div>
              </div>
            </div>

            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
              {ALL_SYNC_TABLES.length} tabele structurate · {(state.activityEvents || []).length}{' '}
              evenimente salvate · Ultimul sync cloud: {lastSyncLabel}
            </div>
          </section>

          {/* 5. Optional Supabase Cloud Sync */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                {cloudUser ? (
                  <Cloud className="h-4 w-4 text-[#34C759]" />
                ) : (
                  <CloudOff className="h-4 w-4 text-[#8E8E93]" />
                )}
                Cloud Sync (Opțional)
              </h3>
              <span className="rounded-full bg-[#F2F2F7] px-2.5 py-0.5 text-[10px] font-bold text-[#6E6E73] dark:bg-[#2C2C2E] dark:text-[#98989D]">
                {syncStatus === 'synced'
                  ? 'Sincronizat ✓'
                  : syncStatus === 'syncing'
                    ? 'Se sincronizează...'
                    : 'Mod Local'}
              </span>
            </div>

            {!cloudConfigured ? (
              <div className="rounded-xl bg-[#F2F2F7] p-3 text-xs leading-relaxed text-[#6E6E73] dark:bg-[#2C2C2E] dark:text-[#98989D]">
                Rulează 100% privat în <strong>IndexedDB local</strong>. Când vrei sincronizare cloud
                între telefon și PC, adaugă <code>VITE_SUPABASE_URL</code> și{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> în variabilele de mediu.
              </div>
            ) : cloudUser ? (
              <div className="space-y-2 rounded-xl bg-[#34C759]/12 p-3 text-xs">
                <div className="font-bold text-[#1E7E34] dark:text-[#30D158]">
                  Conectat ca: {cloudUser.email}
                </div>
                {(syncError || outboxStats.lastError) && (
                  <div className="text-[#FF3B30]">{syncError || outboxStats.lastError}</div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={syncNow}
                    className="inline-flex items-center gap-1 rounded-full bg-[#34C759] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Sincronizează
                  </button>
                  <button
                    type="button"
                    onClick={signOutCloud}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Deconectare
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSignIn} className="space-y-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email cont Supabase"
                  className="w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Parolă"
                  className="w-full rounded-xl border border-[#D1D1D6] bg-[#F8F8FA] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
                {authMsg && <div className="text-xs font-semibold text-[#007AFF]">{authMsg}</div>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-full bg-[#007AFF] py-2 text-xs font-bold text-white"
                  >
                    Autentificare
                  </button>
                  <button
                    type="button"
                    onClick={handleSignUp}
                    className="flex-1 rounded-full bg-[#F2F2F7] py-2 text-xs font-bold text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
                  >
                    Creează Cont
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
