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
  buildGeminiRecipePrompt,
  DAILY_GREGER_CHECKLIST,
  formatQuantity,
} from '../../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../../lib/nutritionStorage';
import type { DailyLog } from '../../../types/cronica';
import type {
  NutritionPreferencesState,
  ResolvedDayPlan,
  ResolvedMealSlot,
} from '../../../types/nutrition';

interface DailyNutritionBlockProps {
  activeDate: string;
  activeLog: DailyLog;
  dayPlan: ResolvedDayPlan;
  prefs: NutritionPreferencesState;
  setPrefs: (
    updater:
      | NutritionPreferencesState
      | ((prev: NutritionPreferencesState) => NutritionPreferencesState)
  ) => void;
}

export const DailyNutritionBlock: React.FC<DailyNutritionBlockProps> = ({
  activeDate,
  activeLog,
  dayPlan,
  prefs,
  setPrefs,
}) => {
  const {
    addWater,
    toggleMealCompleted,
    toggleHabit,
    toggleGregerItem,
    syncStrengthBoostNutrition,
  } = useCronica();

  const [expandedSlotKey, setExpandedSlotKey] = useState<string | null>(null);
  const [showGreger, setShowGreger] = useState(false);
  const [copiedMealKey, setCopiedMealKey] = useState<string | null>(null);

  const isForta = dayPlan.sport.tip === 'FORTA';
  const boostChecked = Boolean(prefs.strengthBoostCheckedByDate[activeDate]);
  const suppState = prefs.supplementsCheckedByDate[activeDate] || {};
  const waterMl = activeLog.waterMl || 0;
  const waterPct = Math.min(100, Math.round((waterMl / 2000) * 100));

  const eatenMacros = useMemo(() => {
    const done = activeLog.mealsCompleted || [];
    const base = dayPlan.slots.reduce(
      (acc, slot) => {
        if (!done.includes(slot.completionKey)) return acc;
        return {
          kcal: acc.kcal + slot.meal.macroPer1Persoana.kcal,
          proteina: acc.proteina + slot.meal.macroPer1Persoana.proteina,
          grasimiSaturate:
            Math.round((acc.grasimiSaturate + slot.meal.macroPer1Persoana.grasimiSaturate) * 10) /
            10,
        };
      },
      { kcal: 0, proteina: 0, grasimiSaturate: 0 }
    );
    if (isForta && boostChecked) {
      base.kcal += 160;
      base.proteina += 3;
      base.grasimiSaturate = Math.round((base.grasimiSaturate + 0.6) * 10) / 10;
    }
    return base;
  }, [dayPlan.slots, activeLog.mealsCompleted, isForta, boostChecked]);

  const mealsDoneCount = dayPlan.slots.filter((s) =>
    (activeLog.mealsCompleted || []).includes(s.completionKey)
  ).length;

  const gregerDoneCount = DAILY_GREGER_CHECKLIST.filter((item) =>
    item.id === 'apa'
      ? waterMl >= 2000 || (activeLog.gregerItems || []).includes('apa')
      : (activeLog.gregerItems || []).includes(item.id)
  ).length;

  const toggleSupplement = (suppId: 'proteina' | 'creatina') => {
    setPrefs((prev) => {
      const current = prev.supplementsCheckedByDate[activeDate] || {};
      return {
        ...prev,
        supplementsCheckedByDate: {
          ...prev.supplementsCheckedByDate,
          [activeDate]: {
            ...current,
            [suppId]: !current[suppId],
          },
        },
      };
    });
  };

  const toggleBoost = () => {
    const nextVal = !boostChecked;
    setPrefs((prev) => ({
      ...prev,
      strengthBoostCheckedByDate: {
        ...prev.strengthBoostCheckedByDate,
        [activeDate]: nextVal,
      },
    }));
    syncStrengthBoostNutrition(nextVal, activeDate);
  };

  const handleToggleMeal = (slot: ResolvedMealSlot) => {
    toggleMealCompleted(slot.completionKey, activeDate, {
      mealId: slot.meal.id,
      title: slot.meal.titlu,
      slotLabel: slot.slotLabel,
      kcal: slot.meal.macroPer1Persoana.kcal,
      proteina: slot.meal.macroPer1Persoana.proteina,
      carbohidrati: slot.meal.macroPer1Persoana.carbohidrati,
      grasimiTotale: slot.meal.macroPer1Persoana.grasimiTotale,
      grasimiSaturate: slot.meal.macroPer1Persoana.grasimiSaturate,
      fibre: slot.meal.macroPer1Persoana.fibre,
    });
  };

  const handleCopyMealPrompt = async (slot: ResolvedMealSlot) => {
    const prompt = buildGeminiRecipePrompt(slot, dayPlan.season);
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedMealKey(slot.completionKey);
      window.setTimeout(() => setCopiedMealKey(null), 2200);
    }
  };

  return (
    <section className="space-y-2">
      {/* Header row with live 1-person macros + 1p / 2p toggle on one clean line */}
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
              onClick={() => setPrefs((prev) => ({ ...prev, globalServings: cnt }))}
              className={`rounded-full px-2 py-0.5 transition ${
                prefs.globalServings === cnt
                  ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                  : 'text-[#848F8A]'
              }`}
            >
              {cnt} pers
            </button>
          ))}
        </div>
      </div>

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        {/* TOP ROW: HYDRATION (auto-syncs water_morning & water_full habits) */}
        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#4C8FA6]/14 text-[#3B7A69] dark:text-[#74B9CF]">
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

        {/* 4 FIXED DAILY MEALS (1-tap check circle + tap row to expand ingredients & Gemini recipe) */}
        {dayPlan.slots.map((slot) => {
          const done = (activeLog.mealsCompleted || []).includes(slot.completionKey);
          const isOpen = expandedSlotKey === slot.completionKey;
          const m = slot.meal.macroPer1Persoana;

          return (
            <div key={slot.completionKey}>
              <div className="flex items-center gap-3 px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => handleToggleMeal(slot)}
                  aria-label={`Bifează ${slot.slotLabel}`}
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
                  onClick={() =>
                    setExpandedSlotKey((cur) =>
                      cur === slot.completionKey ? null : slot.completionKey
                    )
                  }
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
                      {slot.meal.titlu}
                    </div>
                    <div className="truncate text-[11px] text-[#848F8A]">
                      {slot.slotLabel}
                      {slot.lotCycle ? ` · Lot ${slot.lotCycle}${slot.isLotCooked ? ' ✓' : ''}` : ''}
                      {' · '}
                      {m.kcal} kcal · {m.proteina}g P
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
                  {slot.lotPortionLabel && (
                    <div className="mb-2 text-[11px] font-medium text-[#3B7A69] dark:text-[#74B9CF]">
                      {slot.lotPortionLabel} {slot.isLotCooked ? '· gătit ✓' : '· de pregătit'}
                    </div>
                  )}

                  {/* Scaled ingredients list */}
                  <div className="rounded-2xl bg-white/85 p-3 dark:bg-[#1B211E]">
                    <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-[#848F8A]">
                      <span>Ingrediente ({slot.servings} pers.)</span>
                      <span>~{slot.meal.timpMinute} min</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      {slot.ingredients.map((ing, idx) => (
                        <div
                          key={`${ing.normalizedName}-${idx}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate text-[#1E2623] dark:text-[#E6E3DA]">
                            {ing.displayName}
                            {ing.lockedToSinglePerson && slot.servings === 2 && (
                              <span className="ml-1 text-[10px] text-[#848F8A]">(1 pers.)</span>
                            )}
                          </span>
                          <span className="shrink-0 font-medium text-[#848F8A] tabular-nums">
                            {formatQuantity(ing.scaledQuantity, ing.unitate)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {slot.meal.condimente.length > 0 && (
                      <div className="mt-2 border-t border-black/[0.05] pt-2 text-[11px] text-[#848F8A] dark:border-white/10">
                        Condimente: {slot.meal.condimente.join(', ')}
                      </div>
                    )}

                    {/* All 6 macros (1 pers) */}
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
                      onClick={() => handleToggleMeal(slot)}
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
                      onClick={() => handleCopyMealPrompt(slot)}
                      className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-2 text-xs font-semibold text-[#1E2623] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedMealKey === slot.completionKey ? 'Copiat ✓' : 'Rețetă Gemini'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* BOTTOM STRIP: SUPPLEMENTS + NUTRITION HABITS + OPTIONAL GREGER */}
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {/* Whey 22g */}
            <button
              type="button"
              onClick={() => toggleSupplement('proteina')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                suppState.proteina
                  ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                  : 'bg-black/[0.05] text-[#1E2623] dark:bg-white/10 dark:text-white'
              }`}
            >
              {suppState.proteina && <Check className="h-3 w-3 stroke-[3]" />}
              Whey 22g
            </button>

            {/* Creatine 2.4g */}
            <button
              type="button"
              onClick={() => toggleSupplement('creatina')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                suppState.creatina
                  ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                  : 'bg-black/[0.05] text-[#1E2623] dark:bg-white/10 dark:text-white'
              }`}
            >
              {suppState.creatina && <Check className="h-3 w-3 stroke-[3]" />}
              Creatină 2.4g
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

            {/* Optional Strength Day Boost */}
            {isForta && (
              <button
                type="button"
                onClick={toggleBoost}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                  boostChecked
                    ? 'bg-[#C78A42]/20 text-[#8D5C21] dark:text-[#E3AA64]'
                    : 'bg-black/[0.05] text-[#1E2623] dark:bg-white/10 dark:text-white'
                }`}
              >
                {boostChecked && <Check className="h-3 w-3 stroke-[3]" />}
                Boost Forță +160
              </button>
            )}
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
