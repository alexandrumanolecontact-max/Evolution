import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Edit3,
  Leaf,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import {
  buildMealGeminiPrompt2027,
  DAILY_SUPPLEMENTS_2027,
  formatScaledQuantity2027,
  type BatchMealSpec2027,
  type MealSlotId,
  type ResolvedActiveNutritionDay2027,
} from '../../../data/nutritionPlan2027';
import {
  DAILY_GREGER_CHECKLIST,
  resolveDailyNutritionSummary,
} from '../../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../../lib/nutritionStorage';
import type { DailyLog, LoggedMealNutrition } from '../../../types/cronica';
import { CustomMealForm, type CustomMealTargetKey } from '../../nutrition/CustomMealForm';
import { SmoothCollapse } from '../SmoothCollapse';
import { WaterWaveCard } from '../WaterWaveCard';

interface DailyNutritionBlockProps {
  activeDate: string;
  activeLog: DailyLog;
  resolvedDay: ResolvedActiveNutritionDay2027;
  isFuture?: boolean;
}

const SLOT_BADGE_STYLE: Record<MealSlotId, string> = {
  mic_dejun: 'bg-[#FEF3DF] text-[#B06C19] dark:bg-[#F2B05C]/18 dark:text-[#F2B05C]',
  pranz: 'bg-[#E6F5EC] text-[#227248] dark:bg-[#61CF93]/18 dark:text-[#61CF93]',
  gustare: 'bg-[#E5F4FA] text-[#1E6F8D] dark:bg-[#5CC3E3]/18 dark:text-[#5CC3E3]',
  cina: 'bg-[#EFEDFB] text-[#5B52A8] dark:bg-[#9E96EB]/18 dark:text-[#9E96EB]',
};

export const DailyNutritionBlock: React.FC<DailyNutritionBlockProps> = ({
  activeDate,
  activeLog,
  resolvedDay,
  isFuture = false,
}) => {
  const {
    state,
    addWater,
    toggleMealCompleted,
    logCustomMeal,
    removeCustomMeal,
    toggleHabit,
    toggleGregerItem,
    updateNutritionBatchPrefs,
    toggleDailySupplements2027,
  } = useCronica();

  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);
  const [showGreger, setShowGreger] = useState(false);
  const [copiedMealId, setCopiedMealId] = useState<string | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTarget, setCustomTarget] = useState<CustomMealTargetKey>('extra');
  const [editingCustomEntry, setEditingCustomEntry] = useState<{
    entryKey: string;
    meal: LoggedMealNutrition;
  } | null>(null);

  // Build up to 5 recent unique custom meals from history for 1-tap quick logging!
  const recentCustomPresets = useMemo(() => {
    const seen = new Set<string>();
    const list: LoggedMealNutrition[] = [];
    const logs = Object.values(state.dailyLogs).sort((a, b) => b.date.localeCompare(a.date));
    for (const l of logs) {
      for (const m of Object.values(l.mealsNutritionLog || {})) {
        if (!m.isCustom) continue;
        const key = `${m.title.trim().toLowerCase()}|${m.kcal}`;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(m);
        if (list.length >= 5) return list;
      }
    }
    return list;
  }, [state.dailyLogs]);

  const batchPrefs = state.profile.nutritionBatchPrefs;
  const multiplier: 1 | 2 = batchPrefs?.servingsMultiplier === 2 ? 2 : 1;
  const supplementsChecked = Boolean(batchPrefs?.supplementsCheckedByDate?.[activeDate]);

  const waterMl = activeLog.waterMl || 0;
  const mealsCompleted = activeLog.mealsCompleted || [];
  const nutritionMap = activeLog.mealsNutritionLog || {};

  const dailyTotals = useMemo(
    () => resolveDailyNutritionSummary(activeLog, activeDate),
    [activeLog, activeDate]
  );

  const extraMeals = useMemo(
    () =>
      Object.entries(nutritionMap).filter(
        ([k, m]) => k.startsWith('custom_') || (m.isCustom && !m.replacesSlotKey)
      ),
    [nutritionMap]
  );

  const mealsDoneCount = resolvedDay.todayMeals.filter((m) =>
    mealsCompleted.includes(m.completionKey)
  ).length;

  const gregerDoneCount = DAILY_GREGER_CHECKLIST.filter((item) =>
    item.id === 'apa'
      ? waterMl >= 2250 || (activeLog.gregerItems || []).includes('apa')
      : (activeLog.gregerItems || []).includes(item.id)
  ).length;

  const kcalTarget = resolvedDay.dailyTargetMacros1Pers.kcal || 2050;
  const protTarget = resolvedDay.dailyTargetMacros1Pers.proteina || 150;

  const handleToggleMeal = (meal: BatchMealSpec2027) => {
    toggleMealCompleted(meal.completionKey, activeDate, {
      mealId: meal.id,
      title: meal.title,
      slotLabel: meal.slotLabel,
      kcal: meal.macros1Pers.kcal,
      proteina: meal.macros1Pers.proteina,
      carbohidrati: meal.macros1Pers.carbohidrati,
      grasimiTotale: meal.macros1Pers.grasimiTotale,
      grasimiSaturate: meal.macros1Pers.grasimiSaturate,
      fibre: meal.macros1Pers.fibre,
    });
  };

  const handleCopyMealPrompt = async (meal: BatchMealSpec2027) => {
    const prompt = buildMealGeminiPrompt2027(meal, multiplier, resolvedDay.season);
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedMealId(meal.id);
      window.setTimeout(() => setCopiedMealId(null), 2200);
    }
  };

  const openCustomFormFor = (
    target: CustomMealTargetKey,
    editItem?: { entryKey: string; meal: LoggedMealNutrition }
  ) => {
    setCustomTarget(target);
    setEditingCustomEntry(editItem || null);
    setShowCustomForm(true);
    setExpandedMealId(null);
  };

  return (
    <section className="space-y-2">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="shrink-0 text-xs font-bold uppercase tracking-wider text-[#7D8984]">
            {isFuture
              ? `Meniu planificat · ${resolvedDay.weekPlan.code}`
              : `Mâncare · ${mealsDoneCount}/4${extraMeals.length > 0 ? `+${extraMeals.length}` : ''}`}
          </h2>
          <span className="truncate text-[11px] font-semibold text-[#2E856E] tabular-nums dark:text-[#52BFA0]">
            {isFuture
              ? `~${kcalTarget} kcal · ~${protTarget}g P`
              : `${dailyTotals.kcal} kcal · ${dailyTotals.proteina}g P`}
          </span>
        </div>

        <div className="ios-segmented inline-flex shrink-0 rounded-full p-0.5 text-[10.5px] font-bold">
          {([1, 2] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => updateNutritionBatchPrefs({ servingsMultiplier: cnt })}
              className={`rounded-full px-2.5 py-0.5 transition ${
                multiplier === cnt
                  ? 'bg-[#FCF9F2] text-[#18221F] shadow-2xs dark:bg-[#223F49] dark:text-white'
                  : 'text-[#7D8984] dark:text-[#9CB8B1]'
              }`}
            >
              {cnt}×
            </button>
          ))}
        </div>
      </div>

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[26px] bg-gradient-to-br from-[#ECF7F1]/92 via-[#F6F4EC]/90 to-[#EBF5F8]/90 dark:divide-white/10 dark:border-[#5EE09A]/22 dark:from-[#112E2A]/90 dark:via-[#132531]/88 dark:to-[#162333]/88">
        {/* TOP ROW: ANIMATED LIQUID WATER WAVE CARD */}
        <WaterWaveCard
          waterMl={waterMl}
          readOnly={isFuture}
          onAddWater={(ml) => addWater(ml, activeDate)}
        />

        {/* LIVE COLORFUL 3-MACRO MINI BAR RIBBON (WHEN ANY MEAL IS LOGGED) */}
        {dailyTotals.kcal > 0 && (
          <div className="grid grid-cols-3 gap-2.5 bg-[#E7F4ED]/85 px-4 py-2.5 dark:bg-[#102A2B]/85">
            <div>
              <div className="flex justify-between text-[10px] font-bold tabular-nums">
                <span className="text-[#7D8984]">Kcal</span>
                <span className="text-[#18221F] dark:text-white">{dailyTotals.kcal}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E09132] to-[#F5B45B] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((dailyTotals.kcal / kcalTarget) * 100))}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-bold tabular-nums">
                <span className="text-[#7D8984]">Proteină</span>
                <span className="text-[#227248] dark:text-[#61CF93]">{dailyTotals.proteina}g</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2E856E] to-[#5CC78B] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((dailyTotals.proteina / protTarget) * 100))}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-bold tabular-nums">
                <span className="text-[#7D8984]">Saturate</span>
                <span
                  className={
                    dailyTotals.grasimiSaturate > 14
                      ? 'text-[#D4524C]'
                      : 'text-[#B06C19] dark:text-[#F2B05C]'
                  }
                >
                  {dailyTotals.grasimiSaturate}/14g
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    dailyTotals.grasimiSaturate > 14
                      ? 'bg-[#D4524C]'
                      : 'bg-gradient-to-r from-[#E06D53] to-[#F29C7E]'
                  }`}
                  style={{ width: `${Math.min(100, Math.round((dailyTotals.grasimiSaturate / 14) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* 4 DAILY MEALS WITH COLOR-CODED SLOT PILLS & SMOOTH COLLAPSE */}
        {resolvedDay.todayMeals.map((meal) => {
          const customReplacement = nutritionMap[meal.completionKey]?.isCustom
            ? nutritionMap[meal.completionKey]
            : null;
          const done = mealsCompleted.includes(meal.completionKey);
          const isOpen = expandedMealId === meal.id;
          const m = customReplacement || meal.macros1Pers;

          return (
            <div key={meal.id}>
              <div className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-black/[0.012] dark:hover:bg-white/[0.02]">
                {!isFuture && (
                  <button
                    type="button"
                    onClick={() =>
                      customReplacement
                        ? removeCustomMeal(meal.completionKey, activeDate)
                        : handleToggleMeal(meal)
                    }
                    aria-label={
                      customReplacement
                        ? `Șterge înlocuirea pentru ${meal.slotLabel}`
                        : `Bifează ${meal.slotLabel}`
                    }
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
                      done
                        ? customReplacement
                          ? 'animate-check-pop border-[#E09132] bg-gradient-to-br from-[#E09132] to-[#F3B252] text-white shadow-xs'
                          : 'animate-check-pop border-[#38A169] bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_4px_10px_rgba(56,161,105,0.28)]'
                        : 'border-[#D3CEC2] hover:border-[#38A169] dark:border-[#58655E]'
                    }`}
                  >
                    {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setExpandedMealId((cur) => (cur === meal.id ? null : meal.id))}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                          SLOT_BADGE_STYLE[meal.slot]
                        }`}
                      >
                        {meal.slotLabel}
                      </span>
                      {customReplacement && (
                        <span className="shrink-0 rounded-full bg-[#FEF3DF] px-1.5 py-0.5 text-[9.5px] font-bold text-[#B06C19] dark:bg-[#F2B05C]/20 dark:text-[#F2B05C]">
                          Înlocuit
                        </span>
                      )}
                      <span className="truncate text-[10.5px] font-semibold text-[#7D8984] tabular-nums">
                        {m.kcal} kcal · {m.proteina}g P
                      </span>
                    </div>
                    <div
                      className={`mt-1 truncate text-[13.5px] font-semibold ${
                        done && !customReplacement
                          ? 'text-[#7D8984] line-through'
                          : 'text-[#18221F] dark:text-white'
                      }`}
                    >
                      {customReplacement ? customReplacement.title : meal.title}
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#7D8984] transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              <SmoothCollapse open={isOpen}>
                <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                  {customReplacement ? (
                    <div className="space-y-2.5">
                      <div className="rounded-2xl bg-[#FAF7F0]/90 p-3 text-xs dark:bg-[#12222B]/90">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#B06C19] dark:text-[#F2B05C]">
                          Masă introdusă manual (în loc de {meal.slotLabel})
                        </div>
                        <div className="mt-1 font-bold text-[#18221F] dark:text-white">
                          {customReplacement.title}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#56635E] tabular-nums dark:text-[#9AA7A1]">
                          <span>{customReplacement.kcal} kcal</span>
                          <span>P {customReplacement.proteina}g</span>
                          <span>C {customReplacement.carbohidrati}g</span>
                          <span>Gr {customReplacement.grasimiTotale}g</span>
                          <span>Sat {customReplacement.grasimiSaturate}g</span>
                          <span>Fibre {customReplacement.fibre}g</span>
                        </div>
                        <div className="mt-2 border-t border-black/[0.05] pt-2 text-[11px] text-[#7D8984] dark:border-white/10">
                          În plan era: {meal.title}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCustomFormFor(meal.completionKey)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-black/[0.05] py-2 text-xs font-bold text-[#18221F] dark:bg-white/10 dark:text-white"
                        >
                          <RefreshCw className="h-3 w-3" /> Modifică
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            removeCustomMeal(meal.completionKey, activeDate);
                            setExpandedMealId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FAECE9] px-3.5 py-2 text-xs font-bold text-[#C2524B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Revino la plan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-2xl bg-[#FAF7F0]/90 p-3 dark:bg-[#12222B]/90">
                        <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-[#7D8984]">
                          <span>Ingrediente ({multiplier}×)</span>
                          <span>{meal.portionsLabel}</span>
                        </div>
                        <div className="space-y-1 text-xs">
                          {meal.ingredients1Pers.map((ing, idx) => (
                            <div
                              key={`${ing.name}-${idx}`}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate text-[#18221F] dark:text-[#E6E3DA]">
                                {ing.name}
                                {ing.lockedToSinglePerson && multiplier === 2 && (
                                  <span className="ml-1 text-[10px] text-[#7D8984]">(1×)</span>
                                )}
                              </span>
                              <span className="shrink-0 font-semibold text-[#7D8984] tabular-nums">
                                {formatScaledQuantity2027(
                                  ing.quantity,
                                  ing.unit,
                                  multiplier,
                                  Boolean(ing.lockedToSinglePerson)
                                )}
                              </span>
                            </div>
                          ))}
                        </div>

                        {meal.spices.length > 0 && (
                          <div className="mt-2 border-t border-black/[0.05] pt-2 text-[11px] text-[#7D8984] dark:border-white/10">
                            Condimente: {meal.spices.join(', ')}
                          </div>
                        )}

                        <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 border-t border-black/[0.05] pt-2 text-[10.5px] text-[#7D8984] tabular-nums dark:border-white/10">
                          <span>{meal.macros1Pers.kcal} kcal</span>
                          <span>P {meal.macros1Pers.proteina}g</span>
                          <span>C {meal.macros1Pers.carbohidrati}g</span>
                          <span>Gr {meal.macros1Pers.grasimiTotale}g</span>
                          <span>Sat {meal.macros1Pers.grasimiSaturate}g</span>
                          <span>Fibre {meal.macros1Pers.fibre}g</span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {!isFuture && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleMeal(meal)}
                              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition active:scale-95 ${
                                done
                                  ? 'bg-[#38A169]/15 text-[#227248] dark:text-[#61CF93]'
                                  : 'bg-gradient-to-r from-[#2E856E] to-[#38A169] text-white shadow-xs'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              {done ? 'Masă bifată' : 'Mâncat'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openCustomFormFor(meal.completionKey)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FEF3DF] px-3 py-2 text-xs font-bold text-[#B06C19] transition active:scale-95 dark:bg-[#F2B05C]/18 dark:text-[#F2B05C]"
                            >
                              <RefreshCw className="h-3 w-3" /> Înlocuiește
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyMealPrompt(meal)}
                          className={`inline-flex items-center justify-center gap-1 rounded-full bg-black/[0.05] px-3 py-2 text-xs font-bold text-[#18221F] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white ${
                            isFuture ? 'flex-1' : ''
                          }`}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          {copiedMealId === meal.id ? 'Copiat ✓' : 'Copiază rețeta (Gemini)'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </SmoothCollapse>
            </div>
          );
        })}

        {/* EXTRA CUSTOM MEALS LOGGED TODAY */}
        {extraMeals.map(([entryKey, item]) => (
          <div
            key={entryKey}
            className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#FBF1DF] to-[#F7F3EA] px-4 py-3 dark:from-[#2F2418]/90 dark:to-[#18252E]/90"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13.5px] font-bold text-[#18221F] dark:text-white">
                  {item.title}
                </span>
                <span className="shrink-0 rounded-full bg-[#FEF3DF] px-2 py-0.5 text-[9.5px] font-bold text-[#B06C19] dark:bg-[#F2B05C]/20 dark:text-[#F2B05C]">
                  În plus
                </span>
              </div>
              <div className="text-[11px] text-[#56635E] tabular-nums dark:text-[#9AA7A1]">
                {item.kcal} kcal · P {item.proteina}g
                {item.carbohidrati > 0 ? ` · C ${item.carbohidrati}g` : ''}
                {item.grasimiTotale > 0 ? ` · Gr ${item.grasimiTotale}g` : ''}
                {item.grasimiSaturate > 0 ? ` · Sat ${item.grasimiSaturate}g` : ''}
                {item.fibre > 0 ? ` · Fibre ${item.fibre}g` : ''}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {!isFuture && (
                <button
                  type="button"
                  onClick={() => openCustomFormFor('extra', { entryKey, meal: item })}
                  aria-label={`Editează ${item.title}`}
                  title="Editează"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#7D8984] transition hover:bg-black/[0.06] hover:text-[#18221F] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => removeCustomMeal(entryKey, activeDate)}
                aria-label={`Șterge ${item.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#7D8984] transition hover:bg-[#FAECE9] hover:text-[#D4524C]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* ADD CUSTOM / OFF-PLAN MEAL TRIGGER OR INLINE FORM (HIDDEN ON FUTURE DATES) */}
        {!isFuture && (
          <div className="p-3.5">
            {showCustomForm ? (
              <CustomMealForm
                initialTargetKey={customTarget}
                initialMeal={editingCustomEntry}
                recentPresets={recentCustomPresets}
                onSave={(entry) => {
                  logCustomMeal(entry, activeDate);
                  setShowCustomForm(false);
                  setEditingCustomEntry(null);
                }}
                onCancel={() => {
                  setShowCustomForm(false);
                  setEditingCustomEntry(null);
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => openCustomFormFor('extra')}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#2E856E]/35 bg-[#2E856E]/[0.04] py-2.5 text-xs font-bold text-[#2E856E] transition hover:border-[#2E856E] hover:bg-[#2E856E]/[0.08] active:scale-[0.99] dark:border-[#52BFA0]/30 dark:bg-[#52BFA0]/[0.06] dark:text-[#52BFA0]"
              >
                <Plus className="h-3.5 w-3.5" />
                Adaugă masă manuală (în plus / în loc de)
              </button>
            )}
          </div>
        )}

        {/* BOTTOM STRIP: SUPPLEMENTS + NUTRITION HABITS + GREGER (HIDDEN ON FUTURE DATES) */}
        {!isFuture && (
          <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => toggleDailySupplements2027(activeDate)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                supplementsChecked
                  ? 'animate-check-pop bg-[#38A169]/16 text-[#227248] ring-1 ring-[#38A169]/30 dark:text-[#61CF93]'
                  : 'bg-[#F0EDE5] text-[#18221F] hover:bg-[#E6E2D7] dark:bg-white/10 dark:text-white'
              }`}
            >
              {supplementsChecked && <Check className="h-3 w-3 stroke-[3]" />}
              {DAILY_SUPPLEMENTS_2027.shortLabel}
              {mealsCompleted.includes('nut_gustare') && supplementsChecked && (
                <span className="text-[10px] opacity-75">· cu Gustarea</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleHabit('no_junk', activeDate)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                activeLog.habits.no_junk
                  ? 'animate-check-pop bg-[#2E856E]/15 text-[#2E856E] ring-1 ring-[#2E856E]/30 dark:text-[#52BFA0]'
                  : 'bg-[#F0EDE5] text-[#18221F] hover:bg-[#E6E2D7] dark:bg-white/10 dark:text-white'
              }`}
            >
              {activeLog.habits.no_junk && <Check className="h-3 w-3 stroke-[3]" />}
              Zero junk
            </button>

            <button
              type="button"
              onClick={() => toggleHabit('menu_respected', activeDate)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                activeLog.habits.menu_respected
                  ? 'animate-check-pop bg-[#2E856E]/15 text-[#2E856E] ring-1 ring-[#2E856E]/30 dark:text-[#52BFA0]'
                  : 'bg-[#F0EDE5] text-[#18221F] hover:bg-[#E6E2D7] dark:bg-white/10 dark:text-white'
              }`}
            >
              {activeLog.habits.menu_respected && <Check className="h-3 w-3 stroke-[3]" />}
              Meniu LDL
            </button>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowGreger((v) => !v)}
              className="flex w-full items-center justify-between text-xs text-[#7D8984] hover:text-[#18221F] dark:hover:text-white"
            >
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Leaf className="h-3.5 w-3.5 text-[#38A169]" />
                Dr. Greger · {gregerDoneCount}/{DAILY_GREGER_CHECKLIST.length}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  showGreger ? 'rotate-180' : ''
                }`}
              />
            </button>

            <SmoothCollapse open={showGreger}>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {DAILY_GREGER_CHECKLIST.map((item) => {
                  const checked =
                    item.id === 'apa'
                      ? waterMl >= 2250 || (activeLog.gregerItems || []).includes('apa')
                      : (activeLog.gregerItems || []).includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleGregerItem(item.id, activeDate)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                        checked
                          ? 'animate-check-pop bg-[#38A169]/16 text-[#227248] dark:text-[#61CF93]'
                          : 'bg-[#F0EDE5] text-[#56635E] dark:bg-white/10 dark:text-[#9AA7A1]'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </SmoothCollapse>
          </div>
        </div>
        )}
      </div>
    </section>
  );
};
