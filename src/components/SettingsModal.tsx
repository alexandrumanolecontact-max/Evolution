import React, { useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Database,
  Download,
  FlaskConical,
  HardDrive,
  Layers,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { daysBetweenISO } from '../engine/cityEngine';
import { countPreLaunchTestEntries } from '../lib/officialStart';
import { ALL_SYNC_TABLES } from '../lib/outboxSync';
import { exportStateAsJsonFile, parseImportedJsonFile } from '../lib/storage';
import { useIosTheme, type IosThemeMode } from '../lib/theme';
import {
  MONTHLY_WEATHER_THEMES,
  useMonthlyWeatherTheme,
} from '../lib/monthlyThemes';
import { usePwaInstall } from '../lib/usePwaInstall';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const {
    state,
    todayISO,
    activeDate,
    officialStartDate,
    isTestMode,
    resetTestDataForOfficialStart,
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

  const { mode, isDark, setMode } = useIosTheme();
  const monthly = useMonthlyWeatherTheme(activeDate, isDark);
  const pwa = usePwaInstall();
  const [confirmTestReset, setConfirmTestReset] = useState(false);
  const testCounts = countPreLaunchTestEntries(state, officialStartDate);
  const daysUntilOfficial = isTestMode ? Math.max(0, daysBetweenISO(todayISO, officialStartDate)) : 0;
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
              <h2 className="font-display text-lg font-extrabold text-[#1E2623] dark:text-white">
                Setări & Date
              </h2>
              <p className="text-xs text-[#848F8A]">
                Profil personal, temă, backup JSON și stocare locală (v{state.schemaVersion})
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#606B66] hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]"
              aria-label="Închide setările"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="ios-scroll safe-bottom flex-1 space-y-4 overflow-y-auto p-4">
          {/* 1. Appearance (Light / Dark / System) */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#848F8A]">
              Aspect (Temă)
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
                        ? 'bg-[#FAF7F0] text-[#1E2623] shadow-xs dark:bg-[#1E3D47] dark:text-white dark:ring-1 dark:ring-[#52D1AA]/28'
                        : 'text-[#606B66] dark:text-[#A2BAB4]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 12 Monthly Weather Themes Quick Picker */}
            <div className="space-y-2 border-t border-black/[0.06] pt-3 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#1E2623] dark:text-white">
                    {monthly.theme.emoji} Atmosferă pe Luni · {monthly.theme.nameRo}
                  </div>
                  <div className="text-[10.5px] text-[#606B66] dark:text-[#9BA6A0]">
                    {monthly.theme.weatherTitle}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => monthly.setOverrideMonth(null)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                      monthly.isAuto
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-black/[0.06] text-[#606B66] dark:bg-white/10 dark:text-[#D5E6E1]'
                    }`}
                  >
                    Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => monthly.setEffectsEnabled(!monthly.effectsEnabled)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                      monthly.effectsEnabled
                        ? 'bg-black/[0.08] text-[#1E2623] dark:bg-white/14 dark:text-white'
                        : 'bg-black/[0.04] text-[#848F8A] dark:bg-white/[0.05]'
                    }`}
                  >
                    Meteo: {monthly.effectsEnabled ? 'On' : 'Off'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                {MONTHLY_WEATHER_THEMES.map((m) => {
                  const active = monthly.theme.month === m.month;
                  return (
                    <button
                      key={m.month}
                      type="button"
                      onClick={() => monthly.setOverrideMonth(m.month)}
                      title={`${m.nameRo} — ${m.weatherTitle}`}
                      className={`flex flex-col items-center rounded-xl border py-1.5 text-[10.5px] font-bold transition active:scale-95 ${
                        active
                          ? 'border-[var(--month-accent)] bg-black/[0.06] text-[#1E2623] ring-1 ring-[var(--month-accent)]/40 dark:bg-white/12 dark:text-white'
                          : 'border-black/[0.06] bg-black/[0.02] text-[#606B66] hover:bg-black/[0.05] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#A2BAB4]'
                      }`}
                    >
                      <span className="text-sm leading-none">{m.emoji}</span>
                      <span className="mt-1">{m.shortRo}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Personal Profile & Home Gym Equipment */}
          <section className="ios-card space-y-3 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#848F8A]">
              Profil & Obiective
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
                  Numele Tău
                </span>
                <input
                  type="text"
                  value={state.profile.displayName}
                  onChange={(e) => updateProfile({ displayName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs font-bold text-[#1E2623] dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
                  Oraș / Locație
                </span>
                <input
                  type="text"
                  value={state.profile.location}
                  onChange={(e) => updateProfile({ location: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs font-bold text-[#1E2623] dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
                Start Provocare 30 Zile
              </span>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="date"
                  value={state.profile.challengeStartDate}
                  onChange={(e) => updateProfile({ challengeStartDate: e.target.value })}
                  className="w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-2.5 py-2 text-xs font-bold text-[#1E2623] tabular-nums dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => updateProfile({ challengeStartDate: todayISO })}
                  className="shrink-0 rounded-xl bg-[#3B7A69] px-3 text-[10.5px] font-bold text-white"
                >
                  Azi
                </button>
              </div>
            </label>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E4DFD4] pt-3 dark:border-white/10">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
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
                  className="mt-1 w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs font-bold text-[#1E2623] tabular-nums dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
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
                  className="mt-1 w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs font-bold text-[#1E2623] tabular-nums dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
              </label>
            </div>
          </section>

          {/* 2B. Official Start Date & Test Mode Reset (4 Ianuarie 2027) */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#848F8A]">
                {isTestMode ? (
                  <FlaskConical className="h-3.5 w-3.5 text-[#7269C4]" />
                ) : (
                  <Rocket className="h-3.5 w-3.5 text-[#2E856E]" />
                )}
                Start Oficial · 4 Ianuarie 2027
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  isTestMode
                    ? 'bg-[#7269C4]/14 text-[#5B52A8] dark:bg-[#A39CE8]/20 dark:text-[#BDB7F4]'
                    : 'bg-[#38A169]/15 text-[#227248] dark:bg-[#61CF93]/20 dark:text-[#7CE0A8]'
                }`}
              >
                {isTestMode ? `Mod Test · ${daysUntilOfficial}z rămase` : 'Activ oficial ✓'}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
              {isTestMode
                ? 'Tot ce înregistrezi până pe 3 ianuarie 2027 este în mod de test. Pe Luni, 4 ianuarie 2027 aplicația curăță automat datele de test și începe colectarea oficială de la Sesiunea #1 și Ziua 1/30 (profilul, cărțile, orarul și pregătirile tale rămân salvate).'
                : 'Colectarea oficială a început pe 4 ianuarie 2027. Toate statisticile, streak-urile și expediția alpină reflectă parcursul tău real.'}
            </p>

            {isTestMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EFECE4] px-3 py-2.5 text-xs dark:bg-[#142731]">
                <span className="text-[11px] font-medium text-[#606B66] tabular-nums dark:text-[#9BA6A0]">
                  Date de test salvate: <strong>{testCounts.testDaysCount} zile</strong> ·{' '}
                  <strong>{testCounts.testWorkoutsCount} antrenamente</strong>
                </span>

                {confirmTestReset ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        resetTestDataForOfficialStart();
                        setConfirmTestReset(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#D4524C] px-3 py-1 text-[11px] font-bold text-white active:scale-95"
                    >
                      <Trash2 className="h-3 w-3" /> Confirmă
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTestReset(false)}
                      className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#56635E] dark:bg-[#1B211E] dark:text-[#CFD7D2]"
                    >
                      Anulează
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={testCounts.totalTestItems === 0}
                    onClick={() => setConfirmTestReset(true)}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#B84A32] shadow-2xs transition hover:bg-[#FAECE9] active:scale-95 disabled:opacity-40 dark:bg-[#1B211E] dark:text-[#F08D76]"
                  >
                    <Trash2 className="h-3 w-3" /> Curăță datele de test
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 3. Backup & Restore JSON (100% compatible with original Cronica backups!) */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#848F8A]">
              Backup & Transfer Date (JSON)
            </h3>
            <p className="text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
              Această versiune are o bază de date locală complet separată (nu afectează aplicația veche).
              Poți importa oricând un backup JSON exportat din versiunea anterioară <strong>Cronica</strong>!
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportStateAsJsonFile(state)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B7A69] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#2E6455] active:scale-95"
              >
                <Download className="h-4 w-4" /> Exportă Backup
              </button>
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EFECE4] px-4 py-2.5 text-xs font-bold text-[#1E2623] transition hover:bg-[#E4DFD4] dark:bg-[#142731] dark:text-white">
                <Upload className="h-4 w-4 text-[#3B7A69]" /> Importă JSON
                <input type="file" accept="application/json" className="hidden" onChange={handleImport} />
              </label>
            </div>
            {importMsg && (
              <div className="rounded-xl bg-[#4E9671]/12 px-3 py-2 text-xs font-semibold text-[#2D6A4E] dark:text-[#72C198]">
                {importMsg}
              </div>
            )}
          </section>

          {/* 4. Local DB Diagnostics */}
          <section className="ios-card space-y-3 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#848F8A]">
                <Database className="h-3.5 w-3.5 text-[#4E9671]" /> Baza de Date Locală
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#4E9671]/12 px-2.5 py-0.5 text-[10.5px] font-bold text-[#2D6A4E] dark:text-[#72C198]">
                <ShieldCheck className="h-3 w-3" /> Schema v{state.schemaVersion}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#EFECE4] p-2.5 dark:bg-[#142731]">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#848F8A]">
                  <Layers className="h-3 w-3 text-[#3B7A69]" /> Outbox
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#1E2623] tabular-nums dark:text-white">
                  {outboxStats.pendingCount}
                </div>
                <div className="text-[10px] text-[#848F8A]">în așteptare</div>
              </div>

              <div className="rounded-xl bg-[#EFECE4] p-2.5 dark:bg-[#142731]">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#848F8A]">
                  <HardDrive className="h-3 w-3 text-[#C78A42]" /> Poze Blob
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#1E2623] tabular-nums dark:text-white">
                  {photoStats.count}
                </div>
                <div className="text-[10px] text-[#848F8A] tabular-nums">{photoMb} MB</div>
              </div>

              <div className="rounded-xl bg-[#EFECE4] p-2.5 dark:bg-[#142731]">
                <div className="text-[10px] font-bold uppercase text-[#848F8A]">JSON</div>
                <div className="mt-0.5 font-display text-base font-bold text-[#4E9671] tabular-nums">
                  {jsonStateKb} KB
                </div>
                <div className="text-[10px] text-[#848F8A]">IndexedDB</div>
              </div>
            </div>

            <div className="text-[11px] text-[#606B66] dark:text-[#9BA6A0]">
              {ALL_SYNC_TABLES.length} tabele structurate · {(state.activityEvents || []).length}{' '}
              evenimente salvate · Ultimul sync cloud: {lastSyncLabel}
            </div>
          </section>

          {/* 5. Optional Supabase Cloud Sync */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#848F8A]">
                {cloudUser ? (
                  <Cloud className="h-4 w-4 text-[#4E9671]" />
                ) : (
                  <CloudOff className="h-4 w-4 text-[#848F8A]" />
                )}
                Cloud Sync (Opțional)
              </h3>
              <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[10px] font-bold text-[#606B66] dark:bg-[#142731] dark:text-[#9BA6A0]">
                {syncStatus === 'synced'
                  ? 'Sincronizat ✓'
                  : syncStatus === 'syncing'
                    ? 'Se sincronizează...'
                    : 'Mod Local'}
              </span>
            </div>

            {!cloudConfigured ? (
              <div className="rounded-xl bg-[#EFECE4] p-3 text-xs leading-relaxed text-[#606B66] dark:bg-[#142731] dark:text-[#9BA6A0]">
                Rulează 100% privat în <strong>IndexedDB local</strong>. Când vrei sincronizare cloud
                între telefon și PC, adaugă <code>VITE_SUPABASE_URL</code> și{' '}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> în variabilele de mediu.
              </div>
            ) : cloudUser ? (
              <div className="space-y-2 rounded-xl bg-[#4E9671]/12 p-3 text-xs">
                <div className="font-bold text-[#2D6A4E] dark:text-[#72C198]">
                  Conectat ca: {cloudUser.email}
                </div>
                {(syncError || outboxStats.lastError) && (
                  <div className="text-[#C2524B]">{syncError || outboxStats.lastError}</div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={syncNow}
                    className="inline-flex items-center gap-1 rounded-full bg-[#4E9671] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Sincronizează
                  </button>
                  <button
                    type="button"
                    onClick={signOutCloud}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1E2623] dark:bg-[#142731] dark:text-white"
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
                  className="w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Parolă"
                  className="w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#142731] dark:text-white"
                />
                {authMsg && <div className="text-xs font-semibold text-[#3B7A69]">{authMsg}</div>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-full bg-[#3B7A69] py-2 text-xs font-bold text-white"
                  >
                    Autentificare
                  </button>
                  <button
                    type="button"
                    onClick={handleSignUp}
                    className="flex-1 rounded-full bg-[#EFECE4] py-2 text-xs font-bold text-[#1E2623] dark:bg-[#142731] dark:text-white"
                  >
                    Creează Cont
                  </button>
                </div>
              </form>
            )}
          </section>
          {/* 6. Install as Mobile / Desktop App (PWA) */}
          <section className="ios-card space-y-2.5 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#848F8A]">
                <Smartphone className="h-3.5 w-3.5 text-[#2E856E] dark:text-[#52D1AA]" />
                Aplicație pe Telefon
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  pwa.isInstalled
                    ? 'bg-[#38A169]/15 text-[#227248] dark:bg-[#5EE09A]/20 dark:text-[#86F0B3]'
                    : 'bg-[#2E856E]/12 text-[#1D6B57] dark:bg-[#52D1AA]/18 dark:text-[#86ECD0]'
                }`}
              >
                {pwa.isInstalled ? 'Instalat ✓' : 'PWA Offline'}
              </span>
            </div>

            {pwa.isInstalled ? (
              <p className="text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
                Rulezi deja <strong>Cronica</strong> ca aplicație instalată full-screen, cu cache
                offline și sincronizare cloud.
              </p>
            ) : pwa.canPromptInstall ? (
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
                  Instalează <strong>Cronica</strong> direct pe ecranul principal — se deschide
                  full-screen ca o aplicație nativă și funcționează și fără internet.
                </p>
                <button
                  type="button"
                  disabled={pwa.installing}
                  onClick={() => {
                    void pwa.triggerInstall();
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#2E856E] to-[#2F95B8] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {pwa.installing ? 'Se instalează...' : 'Instalează aplicația acum'}
                </button>
              </div>
            ) : (
              <div className="space-y-1.5 rounded-xl bg-[#EFECE4] p-3 text-xs leading-relaxed text-[#485B56] dark:bg-[#142731] dark:text-[#A8C2BC]">
                <div>
                  <strong>Android (Chrome):</strong> meniu <strong>⋮</strong> (sus dreapta) →{' '}
                  <strong>Instalează aplicația / Add to Home screen</strong>.
                </div>
                <div>
                  <strong>iPhone (Safari):</strong> butonul <strong>Share (↑)</strong> (jos) →{' '}
                  <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
