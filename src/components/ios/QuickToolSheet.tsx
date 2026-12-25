import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Camera,
  Check,
  Droplets,
  Dumbbell,
  ImagePlus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { SecondaryModuleId } from '../../types/cronica';
import { useCronica } from '../../context/CronicaContext';
import { addDaysISO } from '../../engine/cityEngine';
import { savePhotoBlob } from '../../lib/photoStore';
import { CronicaPhoto } from '../CronicaPhoto';

interface QuickToolSheetProps {
  moduleId: SecondaryModuleId | null;
  onClose: () => void;
}

const TOOL_META: Record<
  SecondaryModuleId,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }>; accent: string }
> = {
  blacksmith: {
    title: 'Recorduri Personale (PR)',
    subtitle: 'Cele mai bune greutăți și 1RM estimat din toate antrenamentele',
    icon: Award,
    accent: '#C96E5B',
  },
  photo_studio: {
    title: 'Studio Foto Iași',
    subtitle: 'Pachete editabile & galerie de portofoliu',
    icon: Camera,
    accent: '#C78A42',
  },
  watermill: {
    title: 'Analizor Hidratare (28 Zile)',
    subtitle: 'Constanța hidratării tale zilnice (țintă 2.25 L)',
    icon: Droplets,
    accent: '#4C8FA6',
  },
  tennis_court: {
    title: 'Jurnal Revenire Tenis',
    subtitle: 'Progresie în siguranță pentru stabilitatea rotulelor',
    icon: Activity,
    accent: '#4E9671',
  },
};

export const QuickToolSheet: React.FC<QuickToolSheetProps> = ({ moduleId, onClose }) => {
  const {
    state,
    todayISO,
    cloudUser,
    updatePhotoPackage,
    addPortfolioShot,
    deletePortfolioShot,
    addWorkout,
  } = useCronica();

  const [shotTitle, setShotTitle] = useState('');
  const [shotCategory, setShotCategory] = useState('Evenimente');
  const [shotPhotoPath, setShotPhotoPath] = useState<string | undefined>(undefined);

  const [tennisDuration, setTennisDuration] = useState(35);
  const [tennisIntensity, setTennisIntensity] = useState('Lovituri ușoare de pe loc');
  const [tennisKneeOk, setTennisKneeOk] = useState(true);
  const [tennisNote, setTennisNote] = useState('');

  const personalRecords = useMemo(() => {
    const map = new Map<
      string,
      { name: string; maxKg: number; bestReps: number; bestEst1Rm: number; maxSetVol: number; bestDate: string }
    >();
    for (const w of state.workouts) {
      for (const ex of w.exercises) {
        for (const s of ex.sets) {
          if (!s.done) continue;
          const est1Rm = s.weightKg > 0 ? Math.round(s.weightKg * (1 + s.reps / 30)) : 0;
          const setVol = (s.weightKg > 0 ? s.weightKg : 15) * s.reps;
          const cur = map.get(ex.exerciseId);
          if (!cur || s.weightKg > cur.maxKg || (s.weightKg === cur.maxKg && s.reps > cur.bestReps)) {
            map.set(ex.exerciseId, {
              name: ex.name,
              maxKg: s.weightKg,
              bestReps: s.reps,
              bestEst1Rm: Math.max(est1Rm, cur?.bestEst1Rm || 0),
              maxSetVol: Math.max(setVol, cur?.maxSetVol || 0),
              bestDate: w.date,
            });
          }
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.maxKg - a.maxKg);
  }, [state.workouts]);

  const hydration28Days = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const date = addDaysISO(todayISO, i - 27);
      const ml = state.dailyLogs[date]?.waterMl || 0;
      return { date, ml };
    });
  }, [state.dailyLogs, todayISO]);

  if (!moduleId) return null;

  const meta = TOOL_META[moduleId];
  const Icon = meta.icon;
  const tennisWorkouts = state.workouts.filter((w) => w.templateId === 'tennis');
  const avgHydrationL = Number(
    (hydration28Days.reduce((s, d) => s + d.ml, 0) / 28 / 1000).toFixed(2)
  );
  const daysAtTarget = hydration28Days.filter((d) => d.ml >= 2250).length;

  const handleUploadShot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const photoPath = await savePhotoBlob('portfolio', file, cloudUser?.id);
      setShotPhotoPath(photoPath);
    } catch {
      // ignore
    }
  };

  const handleAddShot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shotPhotoPath || !shotTitle.trim()) return;
    addPortfolioShot({
      title: shotTitle.trim(),
      category: shotCategory,
      photoPath: shotPhotoPath,
      date: todayISO,
    });
    setShotTitle('');
    setShotPhotoPath(undefined);
  };

  const handleLogTennis = (e: React.FormEvent) => {
    e.preventDefault();
    addWorkout({
      date: todayISO,
      templateId: 'tennis',
      title: `Tenis · ${tennisIntensity}`,
      durationMin: tennisDuration,
      totalVolumeKg: 0,
      treadmillKm: Number((tennisDuration * 0.06).toFixed(1)),
      kneePainFree: tennisKneeOk,
      exercises: [],
      notes: tennisNote.trim() || undefined,
    });
    setTennisNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ios-canvas flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-black/10 shadow-2xl sm:rounded-[28px] dark:border-white/15"
        role="dialog"
        aria-label={meta.title}
      >
        {/* iOS Modal Header */}
        <div className="ios-glass-bar shrink-0 border-b px-4 pb-3 pt-2.5">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-black/15 sm:hidden dark:bg-white/20" />
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ backgroundColor: meta.accent }}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-base font-bold text-[#1E2623] dark:text-white">
                {meta.title}
              </h2>
              <p className="truncate text-xs text-[#848F8A]">{meta.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-[#606B66] transition hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]"
              aria-label="Închide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="ios-scroll safe-bottom flex-1 space-y-4 overflow-y-auto p-4">
          {moduleId === 'blacksmith' && (
            <div className="space-y-3">
              {personalRecords.length === 0 ? (
                <div className="ios-card rounded-2xl p-6 text-center text-xs text-[#606B66] dark:text-[#9BA6A0]">
                  Salvează primul antrenament de forță (Upper A/B sau Lower A/B) în secțiunea{' '}
                  <strong className="text-[#1E2623] dark:text-white">Sală</strong> ca să îți apară
                  automat toate Recordurile Personale și 1RM-ul estimat.
                </div>
              ) : (
                <div className="divide-y divide-[#E4DFD4] overflow-hidden rounded-2xl bg-white shadow-xs dark:divide-white/10 dark:bg-[#1B211E]">
                  {personalRecords.map((pr) => (
                    <div key={pr.name} className="flex items-center justify-between gap-2 px-3.5 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2623] dark:text-white">
                          <Dumbbell className="h-3.5 w-3.5 shrink-0 text-[#C96E5B]" />
                          <span className="truncate">{pr.name}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#848F8A]">
                          {pr.bestDate} · Volum serie: {pr.maxSetVol} kg
                        </div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <div className="font-display text-sm font-extrabold text-[#C96E5B]">
                          {pr.maxKg > 0 ? `${pr.maxKg} kg × ${pr.bestReps}` : `${pr.bestReps} rep`}
                        </div>
                        {pr.bestEst1Rm > 0 && (
                          <div className="text-[10.5px] font-semibold text-[#848F8A]">
                            1RM est. ~{pr.bestEst1Rm} kg
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {moduleId === 'photo_studio' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-[#848F8A]">
                  Cele 3 Pachete Foto Iași (Editabile)
                </h3>
                {state.photoPackages.map((pkg) => (
                  <div key={pkg.id} className="ios-card space-y-2 rounded-2xl p-3.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={pkg.name}
                        onChange={(e) => updatePhotoPackage(pkg.id, { name: e.target.value })}
                        className="flex-1 rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-1.5 text-xs font-bold text-[#1E2623] dark:border-white/15 dark:bg-[#242C28] dark:text-white"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step={100}
                          value={pkg.priceRon}
                          onChange={(e) =>
                            updatePhotoPackage(pkg.id, { priceRon: Number(e.target.value) || 0 })
                          }
                          className="w-20 rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-2.5 py-1.5 text-right text-xs font-bold text-[#2D6A4E] tabular-nums dark:border-white/15 dark:bg-[#242C28] dark:text-[#72C198]"
                        />
                        <span className="text-[10.5px] font-bold text-[#848F8A]">RON</span>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={pkg.deliverables}
                      onChange={(e) => updatePhotoPackage(pkg.id, { deliverables: e.target.value })}
                      className="w-full rounded-xl border border-[#E4DFD4] bg-[#F6F4EE] px-3 py-1.5 text-xs text-[#3B4540] dark:border-white/15 dark:bg-[#242C28] dark:text-[#CFD7D2]"
                    />
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddShot} className="ios-card space-y-2.5 rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2623] dark:text-white">
                  <Camera className="h-4 w-4 text-[#C78A42]" /> Galerie Portofoliu (
                  {state.portfolioShots.length}/30)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={shotTitle}
                    onChange={(e) => setShotTitle(e.target.value)}
                    placeholder="Titlu cadru"
                    className="rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#242C28] dark:text-white"
                  />
                  <select
                    value={shotCategory}
                    onChange={(e) => setShotCategory(e.target.value)}
                    className="rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#242C28] dark:text-white"
                  >
                    <option value="Evenimente">Evenimente</option>
                    <option value="Portret">Portret / Cuplu</option>
                    <option value="Brand Local">Brand / Local Iași</option>
                    <option value="Behind the Scenes">Behind the Scenes</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFECE4] px-3.5 py-2 text-xs font-semibold text-[#1E2623] dark:bg-[#242C28] dark:text-white">
                    <ImagePlus className="h-4 w-4 text-[#C78A42]" />
                    {shotPhotoPath ? 'Cadru salvat ✓' : 'Alege fotografie'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadShot} />
                  </label>
                  <button
                    type="submit"
                    disabled={!shotPhotoPath || !shotTitle.trim()}
                    className="rounded-full bg-[#3B7A69] px-4 py-2 text-xs font-bold text-white disabled:opacity-45"
                  >
                    Adaugă
                  </button>
                </div>
              </form>

              {state.portfolioShots.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {state.portfolioShots.map((s) => (
                    <div key={s.id} className="ios-card overflow-hidden rounded-2xl">
                      {(s.photoPath || s.photoDataUrl) && (
                        <CronicaPhoto
                          photoPath={s.photoPath}
                          legacyDataUrl={s.photoDataUrl}
                          alt={s.title}
                          className="h-28 w-full object-cover"
                        />
                      )}
                      <div className="flex items-center justify-between p-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#1E2623] dark:text-white">
                            {s.title}
                          </div>
                          <div className="text-[10.5px] text-[#848F8A]">{s.category}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deletePortfolioShot(s.id)}
                          className="p-1 text-[#848F8A] hover:text-[#C2524B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {moduleId === 'watermill' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="ios-card rounded-2xl p-3.5 text-center">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#848F8A]">
                    Medie 28 Zile
                  </div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-[#3B7A69] tabular-nums dark:text-[#74B9CF]">
                    {avgHydrationL} L/zi
                  </div>
                </div>
                <div className="ios-card rounded-2xl p-3.5 text-center">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#848F8A]">
                    Zile ≥ 2.25 L
                  </div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-[#4E9671] tabular-nums">
                    {daysAtTarget} / 28
                  </div>
                </div>
              </div>

              <div className="ios-card rounded-2xl p-4">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[#1E2623] dark:text-white">
                  <Droplets className="h-4 w-4 text-[#4C8FA6]" /> Heatmap Ultimele 28 Zile
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {hydration28Days.map((d) => {
                    const cls =
                      d.ml >= 2250
                        ? 'bg-[#3B7A69] text-white'
                        : d.ml >= 1250
                          ? 'bg-[#4C8FA6]/45 text-[#004E75] dark:text-white'
                          : d.ml > 0
                            ? 'bg-[#4C8FA6]/20 text-[#3B7A69] dark:text-[#74B9CF]'
                            : 'bg-[#EFECE4] text-[#848F8A] dark:bg-[#242C28]';
                    return (
                      <div
                        key={d.date}
                        title={`${d.date}: ${(d.ml / 1000).toFixed(2)} L`}
                        className={`flex flex-col items-center justify-center rounded-xl py-2 text-[10.5px] font-bold tabular-nums ${cls}`}
                      >
                        <span>{d.date.slice(8)}</span>
                        <span className="text-[8.5px] opacity-85">
                          {d.ml > 0 ? `${(d.ml / 1000).toFixed(1)}L` : '·'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {moduleId === 'tennis_court' && (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-[#4E9671]/12 p-3.5 text-xs text-[#2D6A4E] dark:text-[#72C198]">
                <ShieldCheck className="mr-1.5 inline h-4 w-4" />
                <strong>Revenire controlată la tenis:</strong> 4–6 săptămâni progresiv — începe cu
                lovituri ușoare de pe loc (30 min), fără sprinturi laterale bruște!
              </div>

              <form onSubmit={handleLogTennis} className="ios-card space-y-3 rounded-2xl p-4">
                <div className="text-xs font-bold text-[#1E2623] dark:text-white">
                  Înregistrează Sesiune de Tenis
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
                      Durată (min)
                    </span>
                    <input
                      type="number"
                      min={15}
                      max={180}
                      value={tennisDuration}
                      onChange={(e) => setTennisDuration(Number(e.target.value) || 30)}
                      className="mt-1 w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs font-bold tabular-nums dark:border-white/15 dark:bg-[#242C28] dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-[#606B66] dark:text-[#9BA6A0]">
                      Intensitate
                    </span>
                    <select
                      value={tennisIntensity}
                      onChange={(e) => setTennisIntensity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-2.5 py-2 text-xs font-semibold dark:border-white/15 dark:bg-[#242C28] dark:text-white"
                    >
                      <option value="Lovituri ușoare de pe loc">Lovituri ușoare (30m)</option>
                      <option value="Raliuri controlate">Raliuri controlate</option>
                      <option value="Meci amical">Meci amical complet</option>
                    </select>
                  </label>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1E2623] dark:text-white">
                  <input
                    type="checkbox"
                    checked={tennisKneeOk}
                    onChange={(e) => setTennisKneeOk(e.target.checked)}
                    className="h-4 w-4 accent-[#4E9671]"
                  />
                  Rotulele s-au simțit 100% stabile și fără durere
                </label>
                <input
                  type="text"
                  value={tennisNote}
                  onChange={(e) => setTennisNote(e.target.value)}
                  placeholder="Notiță teren / partener / senzații..."
                  className="w-full rounded-xl border border-[#D3CEC2] bg-[#F6F4EE] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#242C28] dark:text-white"
                />
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#4E9671] py-2.5 text-xs font-bold text-white transition hover:bg-[#3E805E] active:scale-95"
                >
                  <Check className="h-4 w-4" /> Salvează Sesiunea (+75 XP)
                </button>
              </form>

              {tennisWorkouts.length > 0 && (
                <div className="space-y-2">
                  {tennisWorkouts.map((w) => (
                    <div key={w.id} className="ios-card rounded-2xl p-3 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#1E2623] dark:text-white">
                        <span>{w.title}</span>
                        <span className="text-[#4E9671] tabular-nums">{w.durationMin} min</span>
                      </div>
                      <div className="text-[11px] text-[#848F8A]">{w.date}</div>
                      {w.notes && <p className="mt-1 text-[#606B66] dark:text-[#9BA6A0]">{w.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
