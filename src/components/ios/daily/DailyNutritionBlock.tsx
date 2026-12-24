import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Droplets,
  Leaf,
  Minus,
  Plus,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import {
  buildMealGeminiPrompt2027,
  DAILY_SUPPLEMENTS_2027,
  formatScaledQuantity2027,
  type BatchMealSpec2027,
  type ResolvedActiveNutritionDay2027,
} from '../../../data/nutritionPlan2027';
import { DAILY_GREGER_CHECKLIST } from '../../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../../lib/nutritionStorage';
import type { DailyLog } from '../../../types/cronica';

interface DailyNutritionBlockProps {
  activeDate: string;
  activeLog: DailyLog;
  resolvedDay: ResolvedActiveNutritionDay2027;
}

export const DailyNutritionBlock: React.FC<DailyNutritionBlockProps> = ({
  activeDate,
  activeLog,
  resolvedDay,
}) => {
  const {
    state,
    addWater,
    toggleMealCompleted,
    toggleHabit,
    toggleGregerItem,
    updateNutritionBatchPrefs,
    toggleDailySupplements2027,
  } = useCronica();

  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);
  const [showGreger, setShowGreger] = useState(false);
  const [copiedMealId, setCopiedMealId] = useState<string | null>(null);

  const batchPrefs = state.profile.nutritionBatchPrefs;
  const multiplier: 1 | 2 = batchPrefs?.servingsMultiplier === 2 ? 2 : 1;
  const supplementsChecked = Boolean(batchPrefs?.supplementsCheckedByDate?.[activeDate]);

  const waterMl = activeLog.waterMl || 0;
  const waterPct = Math.min(100, Math.round((waterMl / 2000) * 100));
  const mealsCompleted = activeLog.mealsCompleted || [];

  const eatenMacros = useMemo(() => {
    return resolvedDay.todayMeals.reduce(
      (acc, meal) => {
        if (!mealsCompleted.includes(meal.completionKey)) return acc;
        return {
          kcal: acc.kcal + meal.macros1Pers.kcal,
          proteina: acc.proteina + meal.macros1Pers.proteina,
        };
      },
      { kcal: 0, proteina: 0 }
    );
  }, [resolvedDay.todayMeals, mealsCompleted]);

  const mealsDoneCount = resolvedDay.todayMeals.filter((m) =>
    mealsCompleted.includes(m.completionKey)
  ).length;

  const gregerDoneCount = DAILY_GREGER_CHECKLIST.filter((item) =>
    item.id === 'apa'
      ? waterMl >= 2000 || (activeLog.gregerItems || []).includes('apa')
      : (activeLog.gregerItems || []).includes(item.id)
  ).length;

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

  return (
    <section className="space-y-2">
      {/* Header row with live 1-person macros + 1× / 2× toggle on one clean line */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="shrink-0 text-xs font-semibold uppercase tracking-wider text-[#848F8A]">
            Mâncare · {mealsDoneCount}/4
          </h2>
          <span className="truncate text-[11px] font-medium text-[#848F8A] tabular-nums">
            {eatenMacros.kcal} kcal · {eatenMacros.proteina}g P
          </span>
        </div>

        <div className="ios-segmented inline-flex shrink-0 rounded-full p-0.5 text-[10.5px] font-semibold">
          {([1, 2] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => updateNutritionBatchPrefs({ servingsMultiplier: cnt })}
              className={`rounded-full px-2 py-0.5 transition ${
                multiplier === cnt
                  ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                  : 'text-[#848F8A]'
              }`}
            >
              {cnt}×
            </button>
          ))}
        </div>
      </div>

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        {/* TOP ROW: HYDRATION (auto-syncs habits #1 & #6) */}
        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#4C8FA6]/14 text-[#4C8FA6] dark:text-[#74B9CF]">
                <Droplets className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[14px] font-semibold text-[#1E2623] dark:text-white">
                    Apă
                  </span>
                  {waterMl >= 2000 ? (
                    <span className="rounded-full bg-[#4E9671]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#2D6A4E] dark:text-[#72C198]">
                      2 L ✓
                    </span>
                  ) : waterMl >= 500 ? (
                    <span className="rounded-full bg-[#4C8FA6]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#3B7A69] dark:text-[#74B9CF]">
                      Dimineață ✓
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-[#848F8A] tabular-nums">
                  {(waterMl / 1000).toFixed(2)} / 2.00 L
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {waterMl > 0 && (
                <button
                  type="button"
                  onClick={() => addWater(-250, activeDate)}
                  aria-label="Scade 250 ml"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.05] text-[#606B66] transition active:scale-95 dark:bg-white/10 dark:text-[#CFD7D2]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => addWater(250, activeDate)}
                className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-[#1E2623] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white"
              >
                <Plus className="h-3 w-3" /> 250
              </button>
              <button
                type="button"
                onClick={() => addWater(500, activeDate)}
                className="inline-flex items-center gap-0.5 rounded-full bg-[#4C8FA6] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3F7B90] active:scale-95"
              >
                <Plus className="h-3 w-3" /> 500
              </button>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#4C8FA6] transition-all duration-500"
              style={{ width: `${waterPct}%` }}
            />
          </div>
        </div>

        {/* 4 DAILY MEALS FROM 2027 BATCH PLAN (1-tap check + tap to expand) */}
        {resolvedDay.todayMeals.map((meal) => {
          const done = mealsCompleted.includes(meal.completionKey);
          const isOpen = expandedMealId === meal.id;
          const m = meal.macros1Pers;

          return (
            <div key={meal.id}>
              <div className="flex items-center gap-3 px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => handleToggleMeal(meal)}
                  aria-label={`Bifează ${meal.slotLabel}`}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
                    done
                      ? 'border-[#4E9671] bg-[#4E9671] text-white'
                      : 'border-[#D3CEC2] dark:border-[#58655E]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </button>

                <button
                  type="button"
                  onClick={() => setExpandedMealId((cur) => (cur === meal.id ? null : meal.id))}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <div
                      className={`truncate text-[14px] font-medium ${
                        done
                          ? 'text-[#848F8A] line-through'
                          : 'text-[#1E2623] dark:text-white'
                      }`}
                    >
                      {meal.title}
                    </div>
                    <div className="truncate text-[11px] text-[#848F8A] tabular-nums">
                      {meal.slotLabel} · {meal.prepStyle} · {m.kcal} kcal · {m.proteina}g P
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#848F8A]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#848F8A]" />
                  )}
                </button>
              </div>

              {isOpen && (
                <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                  <div className="rounded-2xl bg-white/85 p-3 dark:bg-[#1B211E]">
                    <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-[#848F8A]">
                      <span>Ingrediente ({multiplier}×)</span>
                      <span>{meal.portionsLabel}</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      {meal.ingredients1Pers.map((ing, idx) => (
                        <div
                          key={`${ing.name}-${idx}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate text-[#1E2623] dark:text-[#E6E3DA]">
                            {ing.name}
                            {ing.lockedToSinglePerson && multiplier === 2 && (
                              <span className="ml-1 text-[10px] text-[#848F8A]">(1×)</span>
                            )}
                          </span>
                          <span className="shrink-0 font-medium text-[#848F8A] tabular-nums">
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
                      <div className="mt-2 border-t border-black/[0.05] pt-2 text-[11px] text-[#848F8A] dark:border-white/10">
                        Condimente: {meal.spices.join(', ')}
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 border-t border-black/[0.05] pt-2 text-[10.5px] text-[#848F8A] tabular-nums dark:border-white/10">
                      <span>{m.kcal} kcal</span>
                      <span>P {m.proteina}g</span>
                      <span>C {m.carbohidrati}g</span>
                      <span>Gr {m.grasimiTotale}g</span>
                      <span>Sat {m.grasimiSaturate}g</span>
                      <span>Fibre {m.fibre}g</span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleMeal(meal)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition active:scale-95 ${
                        done
                          ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                          : 'bg-[#3B7A69] text-white hover:bg-[#2E6455]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      {done ? 'Masă bifată ✓' : 'Marchează mâncat ✓'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyMealPrompt(meal)}
                      className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-2 text-xs font-semibold text-[#1E2623] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedMealId === meal.id ? 'Copiat ✓' : 'Rețetă Gemini'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* BOTTOM STRIP: SUPPLEMENTS + NUTRITION HABITS + GREGER */}
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {/* Daily Supplements (2 scoops protein + creatine) */}
            <button
              type="button"
              onClick={() => toggleDailySupplements2027(activeDate)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                supplementsChecked
                  ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                  : 'bg-black/[0.05] text-[#1E2623] dark:bg-white/10 dark:text-white'
              }`}
            >
              {supplementsChecked && <Check className="h-3 w-3 stroke-[3]" />}
              {DAILY_SUPPLEMENTS_2027.shortLabel}
            </button>

            {/* Zero Junk habit */}
            <button
              type="button"
              onClick={() => toggleHabit('no_junk', activeDate)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                activeLog.habits.no_junk
                  ? 'bg-[#3B7A69]/15 text-[#3B7A69] dark:text-[#74B9CF]'
                  : 'bg-black/[0.05] text-[#1E2623] dark:bg-white/10 dark:text-white'
              }`}
            >
              {activeLog.habits.no_junk && <Check className="h-3 w-3 stroke-[3]" />}
              Zero junk
            </button>

            {/* Menu Respected (LDL) habit */}
            <button
              type="button"
              onClick={() => toggleHabit('menu_respected', activeDate)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                activeLog.habits.menu_respected
                  ? 'bg-[#3B7A69]/15 text-[#3B7A69] dark:text-[#74B9CF]'
                  : 'bg-black/[0.05] text-[#1E2623] dark:bg-white/10 dark:text-white'
              }`}
            >
              {activeLog.habits.menu_respected && <Check className="h-3 w-3 stroke-[3]" />}
              Meniu LDL
            </button>
          </div>

          {/* Subtle collapsible Dr. Greger checklist */}
          <div>
            <button
              type="button"
              onClick={() => setShowGreger((v) => !v)}
              className="flex w-full items-center justify-between text-xs text-[#848F8A] hover:text-[#1E2623] dark:hover:text-white"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Leaf className="h-3.5 w-3.5 text-[#4E9671]" />
                Dr. Greger · {gregerDoneCount}/{DAILY_GREGER_CHECKLIST.length}
              </span>
              {showGreger ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showGreger && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {DAILY_GREGER_CHECKLIST.map((item) => {
                  const checked =
                    item.id === 'apa'
                      ? waterMl >= 2000 || (activeLog.gregerItems || []).includes('apa')
                      : (activeLog.gregerItems || []).includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleGregerItem(item.id, activeDate)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                        checked
                          ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                          : 'bg-black/[0.04] text-[#606B66] dark:bg-white/10 dark:text-[#9BA6A0]'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
