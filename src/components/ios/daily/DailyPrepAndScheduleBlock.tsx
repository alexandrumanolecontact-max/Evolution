import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Copy,
  GraduationCap,
  ShoppingBasket,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import { getDayOfWeekRo, getIasiHour } from '../../../engine/cityEngine';
import {
  buildBatchLotGeminiPrompt,
  computeCycleBatchPlans,
  computeCycleShoppingPlan,
  formatQuantity,
  getDefaultShoppingCycleForDay,
  getNextWeekNumber,
  getPrepBannerForDay,
} from '../../../engine/nutritionEngine';
import {
  copyTextToClipboard,
  makeLotPrefKey,
  makeShoppingCheckKey,
} from '../../../lib/nutritionStorage';
import type {
  CycleId,
  DayKey,
  NutritionPreferencesState,
  SeasonRecord,
} from '../../../types/nutrition';
import type { AppTabId } from '../TodayDashboard';

interface DailyPrepAndScheduleBlockProps {
  activeDate: string;
  weekNum: number;
  dayKey: DayKey;
  season: SeasonRecord;
  prefs: NutritionPreferencesState;
  setPrefs: (
    updater:
      | NutritionPreferencesState
      | ((prev: NutritionPreferencesState) => NutritionPreferencesState)
  ) => void;
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

export const DailyPrepAndScheduleBlock: React.FC<DailyPrepAndScheduleBlockProps> = ({
  activeDate,
  weekNum,
  dayKey,
  season,
  prefs,
  setPrefs,
  onOpenTab,
}) => {
  const { state, incrementFacultySession } = useCronica();

  const [expanded, setExpanded] = useState(false);
  const [innerTab, setInnerTab] = useState<'shop' | 'cook'>('shop');
  const [copiedBatch, setCopiedBatch] = useState(false);
  const [facultyTickedToday, setFacultyTickedToday] = useState<Record<string, boolean>>({});

  const prepBanner = useMemo(
    () => getPrepBannerForDay(dayKey, weekNum, getIasiHour(), prefs),
    [dayKey, weekNum, prefs]
  );

  // Determine the active cycle to show when user expands Shopping/Batch right from Azi
  const targetCycle: CycleId = useMemo(() => {
    if (prepBanner) return prepBanner.targetCycle;
    return getDefaultShoppingCycleForDay(dayKey);
  }, [prepBanner, dayKey]);

  const targetWeekNum = useMemo(() => {
    if (prepBanner) return prepBanner.targetWeekNum;
    if (dayKey === 'sambata' || dayKey === 'duminica') return getNextWeekNumber(weekNum);
    return weekNum;
  }, [prepBanner, dayKey, weekNum]);

  const shoppingPlan = useMemo(
    () => computeCycleShoppingPlan(targetWeekNum, targetCycle, prefs, season),
    [targetWeekNum, targetCycle, prefs, season]
  );

  const batchPlan = useMemo(() => {
    const plans = computeCycleBatchPlans(targetWeekNum, prefs, season);
    return plans.find((p) => p.cycle === targetCycle) || plans[0];
  }, [targetWeekNum, targetCycle, prefs, season]);

  const lotPrefKey = makeLotPrefKey(targetWeekNum, targetCycle);
  const isLotCooked = Boolean(prefs.batchLotsChecked[lotPrefKey]);

  const manualCycleItems = useMemo(
    () => prefs.manualShoppingItems.filter((m) => m.cycle === targetCycle),
    [prefs.manualShoppingItems, targetCycle]
  );

  const freshStats = useMemo(() => {
    let total = 0;
    let checked = 0;
    for (const grp of shoppingPlan.freshAisles) {
      for (const item of grp.items) {
        total++;
        const k = makeShoppingCheckKey(targetWeekNum, targetCycle, 'fresh', item.key);
        if (prefs.shoppingChecked[k]) checked++;
      }
    }
    for (const m of manualCycleItems) {
      total++;
      if (m.checked) checked++;
    }
    return { total, checked };
  }, [shoppingPlan.freshAisles, manualCycleItems, prefs.shoppingChecked, targetWeekNum, targetCycle]);

  const todayDow = useMemo(() => getDayOfWeekRo(activeDate), [activeDate]);
  const todayCourses = useMemo(
    () => state.facultyCourses.filter((c) => c.dayOfWeek === todayDow),
    [state.facultyCourses, todayDow]
  );

  const toggleFreshItem = (itemKey: string) => {
    const k = makeShoppingCheckKey(targetWeekNum, targetCycle, 'fresh', itemKey);
    setPrefs((prev) => ({
      ...prev,
      shoppingChecked: {
        ...prev.shoppingChecked,
        [k]: !prev.shoppingChecked[k],
      },
    }));
  };

  const toggleManualItem = (id: string) => {
    setPrefs((prev) => ({
      ...prev,
      manualShoppingItems: prev.manualShoppingItems.map((m) =>
        m.id === id ? { ...m, checked: !m.checked } : m
      ),
    }));
  };

  const toggleLotCooked = () => {
    setPrefs((prev) => ({
      ...prev,
      batchLotsChecked: {
        ...prev.batchLotsChecked,
        [lotPrefKey]: !prev.batchLotsChecked[lotPrefKey],
      },
    }));
  };

  const handleCopyBatchPrompt = async () => {
    if (!batchPlan) return;
    const prompt = buildBatchLotGeminiPrompt(batchPlan, season);
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedBatch(true);
      window.setTimeout(() => setCopiedBatch(false), 2200);
    }
  };

  const isShoppingOrCookDay = Boolean(prepBanner);
  const allShopDone = freshStats.total > 0 && freshStats.checked >= freshStats.total;
  const allPrepDone = isShoppingOrCookDay && allShopDone && isLotCooked;
  const nextShopDayLabel = targetCycle === 'A' ? 'Duminică (Lot A · L–Mi)' : 'Miercuri (Lot B · J–D)';

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#848F8A]">
          Programul zilei
        </h2>
        <span className="text-[11px] font-medium text-[#848F8A]">
          {isShoppingOrCookDay ? 'Cumpărături & gătit' : 'Fără cumpărături azi'}
        </span>
      </div>

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        {/* Row 1: Shopping & Batch Cooking Status (always visible so you immediately know if today is shopping day) */}
        <div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                  allPrepDone
                    ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                    : isShoppingOrCookDay
                      ? 'bg-[#C78A42]/15 text-[#8D5C21] dark:text-[#E3AA64]'
                      : 'bg-black/[0.05] text-[#848F8A] dark:bg-white/10'
                }`}
              >
                <ShoppingBasket className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[14px] font-semibold text-[#1E2623] dark:text-white">
                    {isShoppingOrCookDay
                      ? allPrepDone
                        ? `Cumpărături & Lot ${targetCycle} gata ✓`
                        : `Cumpărături & gătit · Lot ${targetCycle}`
                      : 'Fără cumpărături azi'}
                  </span>
                </div>
                <div className="truncate text-xs text-[#848F8A] tabular-nums">
                  {isShoppingOrCookDay
                    ? `${freshStats.checked}/${freshStats.total} produse · ${isLotCooked ? 'Lot gătit ✓' : `De gătit: ${batchPlan?.meal.titlu}`}`
                    : `Următorul ciclu: ${nextShopDayLabel} · ${freshStats.checked}/${freshStats.total} bifate`}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isShoppingOrCookDay && !allPrepDone && (
                <span className="rounded-full bg-[#C78A42]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#8D5C21] dark:text-[#E3AA64]">
                  Azi
                </span>
              )}
              {expanded ? (
                <ChevronUp className="h-4 w-4 text-[#848F8A]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#848F8A]" />
              )}
            </div>
          </button>

          {expanded && (
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              {/* Inner iOS segmented control: Lista Proaspătă vs Gătit Lot A/B */}
              <div className="flex items-center justify-between gap-2">
                <div className="ios-segmented inline-flex rounded-full p-0.5 text-[11.5px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setInnerTab('shop')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                      innerTab === 'shop'
                        ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                        : 'text-[#848F8A]'
                    }`}
                  >
                    <ShoppingBasket className="h-3 w-3" />
                    Proaspăt ({freshStats.checked}/{freshStats.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInnerTab('cook')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                      innerTab === 'cook'
                        ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                        : 'text-[#848F8A]'
                    }`}
                  >
                    <ChefHat className="h-3 w-3" />
                    Lot {targetCycle} {isLotCooked ? '✓' : ''}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTab('nutrition')}
                  className="text-[11px] font-medium text-[#3B7A69] dark:text-[#68B59E]"
                >
                  Lista completă →
                </button>
              </div>

              {innerTab === 'shop' ? (
                <div className="mt-3 space-y-3">
                  <div className="text-[11px] text-[#848F8A]">
                    {shoppingPlan.coversLabel} · {shoppingPlan.lotServings} pers. · se sincronizează automat cu Nutriție.
                  </div>

                  {shoppingPlan.freshAisles.map((grp) => (
                    <div key={grp.aisle} className="space-y-1">
                      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#848F8A]">
                        {grp.aisle}
                      </div>
                      <div className="divide-y divide-black/[0.04] rounded-2xl bg-white/80 px-3 dark:divide-white/5 dark:bg-[#1B211E]">
                        {grp.items.map((item) => {
                          const k = makeShoppingCheckKey(
                            targetWeekNum,
                            targetCycle,
                            'fresh',
                            item.key
                          );
                          const checked = Boolean(prefs.shoppingChecked[k]);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => toggleFreshItem(item.key)}
                              className="flex w-full items-center gap-2.5 py-2 text-left text-xs"
                            >
                              <span
                                className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                                  checked
                                    ? 'border-[#4E9671] bg-[#4E9671] text-white'
                                    : 'border-[#D3CEC2] dark:border-[#58655E]'
                                }`}
                              >
                                {checked && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <span
                                className={`min-w-0 flex-1 truncate ${
                                  checked
                                    ? 'text-[#848F8A] line-through'
                                    : 'text-[#1E2623] dark:text-white'
                                }`}
                              >
                                {item.name}
                              </span>
                              <span className="shrink-0 font-medium text-[#848F8A] tabular-nums">
                                {formatQuantity(item.quantity, item.unit)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {manualCycleItems.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#848F8A]">
                        Adăugate manual
                      </div>
                      <div className="divide-y divide-black/[0.04] rounded-2xl bg-white/80 px-3 dark:divide-white/5 dark:bg-[#1B211E]">
                        {manualCycleItems.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => toggleManualItem(m.id)}
                            className="flex w-full items-center gap-2.5 py-2 text-left text-xs"
                          >
                            <span
                              className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                                m.checked
                                  ? 'border-[#4E9671] bg-[#4E9671] text-white'
                                  : 'border-[#D3CEC2] dark:border-[#58655E]'
                              }`}
                            >
                              {m.checked && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={`flex-1 truncate ${
                                m.checked
                                  ? 'text-[#848F8A] line-through'
                                  : 'text-[#1E2623] dark:text-white'
                              }`}
                            >
                              {m.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                batchPlan && (
                  <div className="mt-3 space-y-3">
                    <div className="rounded-2xl bg-white/85 p-3.5 dark:bg-[#1B211E]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#3B7A69] dark:text-[#74B9CF]">
                            {batchPlan.lotLabel} · {batchPlan.totalPortions} porții ({batchPlan.servings} pers.)
                          </div>
                          <div className="mt-0.5 text-sm font-bold text-[#1E2623] dark:text-white">
                            {batchPlan.meal.titlu}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#848F8A]">
                            Acoperă: {batchPlan.daysLabel} · ~{batchPlan.meal.timpMinute} min
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 space-y-1 border-t border-black/[0.05] pt-2.5 text-xs dark:border-white/10">
                        {batchPlan.ingredients.map((ing, idx) => (
                          <div
                            key={`${ing.normalizedName}-${idx}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate text-[#1E2623] dark:text-[#E6E3DA]">
                              {ing.displayName}
                            </span>
                            <span className="shrink-0 font-medium text-[#848F8A] tabular-nums">
                              {formatQuantity(ing.scaledQuantity, ing.unitate)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleLotCooked}
                          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-95 ${
                            isLotCooked
                              ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                              : 'bg-[#3B7A69] text-white hover:bg-[#2E6455]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          {isLotCooked ? 'Lot gătit & la frigider ✓' : 'Marchează Lotul Gătit ✓'}
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyBatchPrompt}
                          className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-2 text-xs font-semibold text-[#1E2623] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          {copiedBatch ? 'Copiat ✓' : 'Gemini'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Row 2+: Today's Faculty Courses (only renders when today actually has courses) */}
        {todayCourses.map((course) => {
          const ticked = Boolean(facultyTickedToday[course.id]);
          return (
            <div
              key={course.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#6F6AA6]/12 text-[#6F6AA6] dark:text-[#A9A4DC]">
                  <GraduationCap className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold text-[#1E2623] dark:text-white">
                    {course.name}
                  </div>
                  <div className="text-xs text-[#848F8A] tabular-nums">
                    {course.timeSlot} · {course.type} · {course.completedSessions} prezențe
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={ticked}
                onClick={() => {
                  incrementFacultySession(course.id);
                  setFacultyTickedToday((prev) => ({ ...prev, [course.id]: true }));
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                  ticked
                    ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                    : 'bg-black/[0.05] text-[#1E2623] hover:bg-black/10 dark:bg-white/10 dark:text-white'
                }`}
              >
                {ticked ? 'Prezent ✓' : '+ Prezent'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
