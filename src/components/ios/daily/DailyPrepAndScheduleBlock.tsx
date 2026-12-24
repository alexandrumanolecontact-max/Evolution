import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  ShoppingBasket,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import {
  formatScaledQuantity2027,
  SHOPPING_CATEGORIES_ORDER,
  type ResolvedActiveNutritionDay2027,
} from '../../../data/nutritionPlan2027';
import { getDayOfWeekRo } from '../../../engine/cityEngine';
import type { AppTabId } from '../TodayDashboard';

interface DailyPrepAndScheduleBlockProps {
  activeDate: string;
  resolvedDay: ResolvedActiveNutritionDay2027;
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

export const DailyPrepAndScheduleBlock: React.FC<DailyPrepAndScheduleBlockProps> = ({
  activeDate,
  resolvedDay,
  onOpenTab,
}) => {
  const {
    state,
    incrementFacultySession,
    toggleTripShoppingItem,
    toggleCookedTrip,
    toggleCookedStep,
  } = useCronica();

  const [expanded, setExpanded] = useState(false);
  const [innerTab, setInnerTab] = useState<'shop' | 'cook'>('shop');
  const [facultyTickedToday, setFacultyTickedToday] = useState<Record<string, boolean>>({});

  const batchPrefs = state.profile.nutritionBatchPrefs;
  const multiplier: 1 | 2 = batchPrefs?.servingsMultiplier === 2 ? 2 : 1;
  const overrideCode = batchPrefs?.selectedWeekOverride;
  const tripKey = overrideCode
    ? `${resolvedDay.shoppingTripKey}-S${overrideCode}`
    : resolvedDay.shoppingTripKey;

  const batch = resolvedDay.activeBatch;
  const checkedShopIds = batchPrefs?.checkedShoppingItemsByTrip?.[tripKey] || [];
  const totalShop = batch.shoppingList.length;
  const checkedShop = batch.shoppingList.filter((i) => checkedShopIds.includes(i.id)).length;

  const cookedStepIds = batchPrefs?.cookedStepsByTrip?.[tripKey] || [];
  const isLotCooked = Boolean(batchPrefs?.cookedTrips?.[tripKey]);

  const todayDow = useMemo(() => getDayOfWeekRo(activeDate), [activeDate]);
  const todayCourses = useMemo(
    () => state.facultyCourses.filter((c) => c.dayOfWeek === todayDow),
    [state.facultyCourses, todayDow]
  );

  const isShoppingOrCookDay = resolvedDay.isShoppingCookDay;
  const allShopDone = totalShop > 0 && checkedShop >= totalShop;
  const allPrepDone = isShoppingOrCookDay && allShopDone && isLotCooked;
  const nextShopDayLabel =
    resolvedDay.activeBatchId === 'sunday'
      ? 'Miercuri (Mie–Sâm · 4 zile)'
      : 'Duminică (Dum–Mar · 3 zile)';

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#848F8A]">
          Programul zilei
        </h2>
        <span className="text-[11px] font-medium text-[#848F8A]">
          {resolvedDay.weekPlan.code} · {isShoppingOrCookDay ? 'Cumpărături & gătit' : 'Fără cumpărături azi'}
        </span>
      </div>

      <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
        {/* Row 1: Shopping & Batch Cooking Status (strict Sun–Tue / Wed–Sat schedule) */}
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
                <div className="truncate text-[14px] font-semibold text-[#1E2623] dark:text-white">
                  {isShoppingOrCookDay
                    ? allPrepDone
                      ? `${batch.label} (${batch.daysRangeLabel}) gata ✓`
                      : `Cumpărături & gătit · ${batch.cookDayName}`
                    : 'Fără cumpărături azi'}
                </div>
                <div className="truncate text-xs text-[#848F8A] tabular-nums">
                  {isShoppingOrCookDay
                    ? `${batch.daysRangeLabel} · ${checkedShop}/${totalShop} produse · ${isLotCooked ? 'Gătit ✓' : `${batch.cookTimeMin}m paralel`}`
                    : `Lot activ: ${batch.daysRangeLabel} · Următoarea: ${nextShopDayLabel}`}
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
                    Listă ({checkedShop}/{totalShop})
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
                    Gătit {batch.cookTimeMin}m {isLotCooked ? '✓' : ''}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTab('nutrition')}
                  className="text-[11px] font-medium text-[#3B7A69] dark:text-[#68B59E]"
                >
                  Nutriție →
                </button>
              </div>

              {innerTab === 'shop' ? (
                <div className="mt-3 space-y-3">
                  <div className="text-[11px] text-[#848F8A]">
                    {resolvedDay.weekPlan.code} · {batch.daysRangeLabel} · {multiplier}× · sincronizat live cu Nutriție.
                  </div>

                  {SHOPPING_CATEGORIES_ORDER.map((cat) => {
                    const items = batch.shoppingList.filter((i) => i.category === cat);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#848F8A]">
                          {cat}
                        </div>
                        <div className="divide-y divide-black/[0.04] rounded-2xl bg-white/80 px-3 dark:divide-white/5 dark:bg-[#1B211E]">
                          {items.map((item) => {
                            const checked = checkedShopIds.includes(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => toggleTripShoppingItem(tripKey, item.id)}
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
                                  {formatScaledQuantity2027(item.quantity, item.unit, multiplier)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  <div className="text-[11px] text-[#848F8A]">{batch.summary}</div>

                  <div className="divide-y divide-black/[0.04] rounded-2xl bg-white/85 px-3 dark:divide-white/5 dark:bg-[#1B211E]">
                    {batch.parallelSteps.map((step) => {
                      const done = cookedStepIds.includes(step.id);
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => toggleCookedStep(tripKey, step.id)}
                          className="flex w-full items-start gap-2.5 py-2.5 text-left text-xs"
                        >
                          <span
                            className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                              done
                                ? 'border-[#4E9671] bg-[#4E9671] text-white'
                                : 'border-[#D3CEC2] dark:border-[#58655E]'
                            }`}
                          >
                            {done && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div
                              className={`font-semibold ${
                                done
                                  ? 'text-[#848F8A] line-through'
                                  : 'text-[#1E2623] dark:text-white'
                              }`}
                            >
                              <span className="mr-1 text-[#8D5C21] dark:text-[#E3AA64]">
                                {step.minuteMark}
                              </span>
                              {step.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#848F8A]">{step.detail}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCookedTrip(tripKey)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition active:scale-95 ${
                      isLotCooked
                        ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                        : 'bg-[#3B7A69] text-white hover:bg-[#2E6455]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    {isLotCooked ? 'Lot gătit & la frigider ✓' : 'Marchează Lotul Gătit ✓'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Row 2+: Today's Faculty Courses */}
        {todayCourses.map((course) => {
          const ticked = Boolean(facultyTickedToday[course.id]);
          return (
            <div key={course.id} className="flex items-center justify-between gap-3 px-4 py-3">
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
