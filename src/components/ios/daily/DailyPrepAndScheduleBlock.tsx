import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronDown,
  ShoppingBasket,
} from 'lucide-react';
import { useCronica } from '../../../context/CronicaContext';
import {
  formatScaledQuantity2027,
  resolveNutritionDay2027,
  SHOPPING_CATEGORIES_ORDER,
  type ResolvedActiveNutritionDay2027,
} from '../../../data/nutritionPlan2027';
import { addDaysISO, getDayOfWeekRo } from '../../../engine/cityEngine';
import { SmoothCollapse } from '../SmoothCollapse';
import type { AppTabId } from '../TodayDashboard';

interface DailyPrepAndScheduleBlockProps {
  resolvedDay: ResolvedActiveNutritionDay2027;
  isFuture?: boolean;
  onOpenTab: (tab: AppTabId, subTab?: string) => void;
}

/** Finds the ISO date of the next Sunday or Wednesday strictly after `isoDate` */
function getNextShopCookDateISO(isoDate: string): string {
  for (let delta = 1; delta <= 7; delta++) {
    const candidate = addDaysISO(isoDate, delta);
    const dow = getDayOfWeekRo(candidate); // 1=Mon..7=Sun
    if (dow === 7 || dow === 3) return candidate;
  }
  return addDaysISO(isoDate, 1);
}

export const DailyPrepAndScheduleBlock: React.FC<DailyPrepAndScheduleBlockProps> = ({
  resolvedDay,
  isFuture = false,
  onOpenTab,
}) => {
  const {
    state,
    activeDate,
    toggleTripShoppingItem,
    toggleCookedTrip,
    toggleCookedStep,
  } = useCronica();

  const [expanded, setExpanded] = useState(false);
  const [innerTab, setInnerTab] = useState<'shop' | 'cook'>('shop');

  const dow = getDayOfWeekRo(activeDate); // 1=Mon..7=Sun (2=Tue, 6=Sat -> eve of shopping!)
  const isEveOfShopping = dow === 6 || dow === 2;
  const [batchScope, setBatchScope] = useState<'current' | 'next'>(
    isEveOfShopping ? 'next' : 'current'
  );

  useEffect(() => {
    setBatchScope(dow === 6 || dow === 2 ? 'next' : 'current');
  }, [activeDate, dow]);

  const batchPrefs = state.profile.nutritionBatchPrefs;
  const multiplier: 1 | 2 = batchPrefs?.servingsMultiplier === 2 ? 2 : 1;
  const overrideCode = isFuture ? null : (batchPrefs?.selectedWeekOverride ?? null);

  // Resolve upcoming Sun/Wed batch so user can shop in advance (e.g. Saturday or Tuesday evening!)
  const nextResolvedDay = useMemo(() => {
    const nextDate = getNextShopCookDateISO(activeDate);
    return resolveNutritionDay2027(nextDate, overrideCode);
  }, [activeDate, overrideCode]);

  const showingNextBatch = !resolvedDay.isShoppingCookDay && batchScope === 'next';
  const displayedDay = showingNextBatch ? nextResolvedDay : resolvedDay;
  const tripKey = overrideCode
    ? `${displayedDay.shoppingTripKey}-S${overrideCode}`
    : displayedDay.shoppingTripKey;

  const batch = displayedDay.activeBatch;
  const checkedShopIds = batchPrefs?.checkedShoppingItemsByTrip?.[tripKey] || [];
  const totalShop = batch.shoppingList.length;
  const checkedShop = batch.shoppingList.filter((i) => checkedShopIds.includes(i.id)).length;
  const shopPct = totalShop > 0 ? Math.round((checkedShop / totalShop) * 100) : 0;

  const cookedStepIds = batchPrefs?.cookedStepsByTrip?.[tripKey] || [];
  const isLotCooked = Boolean(batchPrefs?.cookedTrips?.[tripKey]);

  const isShoppingOrCookDay = resolvedDay.isShoppingCookDay;
  const allShopDone = totalShop > 0 && checkedShop >= totalShop;
  const allPrepDone = isShoppingOrCookDay && allShopDone && isLotCooked;
  const nextShopDayLabel =
    nextResolvedDay.activeBatchId === 'sunday'
      ? `Duminică (Dum–Mar · ${nextResolvedDay.weekPlan.code})`
      : `Miercuri (Mie–Sâm · ${nextResolvedDay.weekPlan.code})`;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#7D8984]">
          Cumpărături & gătit
        </h2>
        <span className="rounded-full bg-[#E09132]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#B06C19] dark:bg-[#F2B05C]/16 dark:text-[#F2B05C]">
          {displayedDay.weekPlan.code} · {isShoppingOrCookDay ? 'Cumpărături & gătit' : showingNextBatch ? `În avans: ${batch.cookDayName}` : batch.daysRangeLabel}
        </span>
      </div>

      <div
        className={`ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[26px] dark:divide-white/10 ${
          isShoppingOrCookDay || isEveOfShopping
            ? 'bg-gradient-to-br from-[#FBF2E2] via-[#F9F4E8] to-[#ECF7F1] dark:border-[#F7B259]/30 dark:from-[#342417]/92 dark:via-[#22222E]/90 dark:to-[#132C29]/90'
            : 'bg-gradient-to-br from-[#F9F5EB]/92 via-[#F7F4EC]/90 to-[#F1EEF8]/90 dark:border-[#F7B259]/18 dark:from-[#232030]/88 dark:via-[#152631]/88 dark:to-[#13262A]/88'
        }`}
      >
        {(isShoppingOrCookDay || isEveOfShopping) && (
          <div className="h-1 w-full bg-gradient-to-r from-[#E09132] via-[#F5B45B] to-[#38A169]" />
        )}

        <div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition ${
                  allPrepDone
                    ? 'bg-gradient-to-br from-[#38A169] to-[#5CC78B] text-white shadow-[0_6px_14px_rgba(56,161,105,0.28)]'
                    : isShoppingOrCookDay || isEveOfShopping
                      ? 'bg-gradient-to-br from-[#E09132] to-[#F3B252] text-white shadow-[0_6px_14px_rgba(224,145,50,0.3)]'
                      : 'bg-gradient-to-br from-[#EFECE4] to-[#E6E2D7] text-[#56635E] dark:from-[#25302C] dark:to-[#202925] dark:text-[#9AA7A1]'
                }`}
              >
                <ShoppingBasket className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-bold text-[#18221F] dark:text-white">
                  {isShoppingOrCookDay
                    ? allPrepDone && !isFuture
                      ? `${batch.label} (${batch.daysRangeLabel}) gata ✓`
                      : `Cumpărături & gătit · ${batch.cookDayName}`
                    : isEveOfShopping
                      ? `Mâine e zi de cumpărături (${nextResolvedDay.activeBatch.cookDayName})`
                      : isFuture
                        ? 'Fără cumpărături în această zi'
                        : 'Fără cumpărături azi'}
                </div>
                <div className="truncate text-xs text-[#7D8984] tabular-nums">
                  {isShoppingOrCookDay || showingNextBatch
                    ? `${batch.daysRangeLabel} · ${checkedShop}/${totalShop} produse${isLotCooked ? ' · Gătit ✓' : ` · ${batch.cookTimeMin}m paralel`}`
                    : `Următoarea sesiune: ${nextShopDayLabel}`}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isShoppingOrCookDay && (!allPrepDone || isFuture) && (
                <span className="rounded-full bg-gradient-to-r from-[#E09132] to-[#E9A645] px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-xs">
                  {isFuture ? 'Zi gătit' : 'Azi'}
                </span>
              )}
              {!isShoppingOrCookDay && isEveOfShopping && (
                <span className="rounded-full bg-[#E09132]/18 px-2.5 py-0.5 text-[10.5px] font-bold text-[#B06C19] dark:bg-[#F2B05C]/22 dark:text-[#FFC878]">
                  În avans
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-[#7D8984] transition-transform duration-300 ${
                  expanded ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {checkedShop > 0 && !expanded && (
            <div className="px-4 pb-3">
              <div className="h-1 w-full overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E09132] to-[#38A169] transition-all duration-500"
                  style={{ width: `${shopPct}%` }}
                />
              </div>
            </div>
          )}

          <SmoothCollapse open={expanded}>
            <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
              {/* Switch between Current Batch & Next Batch on non-shopping days so advance shopping works effortlessly! */}
              {!isShoppingOrCookDay && (
                <div className="ios-segmented mb-3 grid grid-cols-2 gap-1 rounded-full p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setBatchScope('next')}
                    className={`rounded-full py-1 transition ${
                      batchScope === 'next'
                        ? 'bg-[#FCF9F2] text-[#B06C19] shadow-2xs dark:bg-[#36281A] dark:text-[#FFC878]'
                        : 'text-[#7D8984] dark:text-[#9CB8B1]'
                    }`}
                  >
                    Următorul: {nextResolvedDay.activeBatch.cookDayName}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchScope('current')}
                    className={`rounded-full py-1 transition ${
                      batchScope === 'current'
                        ? 'bg-[#FCF9F2] text-[#18221F] shadow-2xs dark:bg-[#223F49] dark:text-white'
                        : 'text-[#7D8984] dark:text-[#9CB8B1]'
                    }`}
                  >
                    Lot curent ({resolvedDay.activeBatch.daysRangeLabel})
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="ios-segmented inline-flex rounded-full p-0.5 text-[11.5px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setInnerTab('shop')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                      innerTab === 'shop'
                        ? 'bg-[#FCF9F2] text-[#18221F] shadow-2xs dark:bg-[#223F49] dark:text-white'
                        : 'text-[#7D8984] dark:text-[#9CB8B1]'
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
                        ? 'bg-[#FCF9F2] text-[#18221F] shadow-2xs dark:bg-[#223F49] dark:text-white'
                        : 'text-[#7D8984] dark:text-[#9CB8B1]'
                    }`}
                  >
                    <ChefHat className="h-3 w-3" />
                    Gătit {batch.cookTimeMin}m {isLotCooked ? '✓' : ''}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTab('nutrition')}
                  className="text-[11px] font-bold text-[#2E856E] dark:text-[#52BFA0]"
                >
                  Nutriție →
                </button>
              </div>

              {innerTab === 'shop' ? (
                <div className="mt-3 space-y-3">
                  <div className="text-[11px] text-[#7D8984]">
                    {displayedDay.weekPlan.code} · {batch.daysRangeLabel} · {multiplier}× · poți
                    bifa produsele oricând (inclusiv în avans).
                  </div>

                  {SHOPPING_CATEGORIES_ORDER.map((cat) => {
                    const items = batch.shoppingList.filter((i) => i.category === cat);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#7D8984]">
                          {cat}
                        </div>
                        <div className="divide-y divide-black/[0.04] rounded-2xl bg-[#FAF7F0]/90 px-3 dark:divide-white/5 dark:bg-[#12222B]/90">
                          {items.map((item) => {
                            const checked = checkedShopIds.includes(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => toggleTripShoppingItem(tripKey, item.id)}
                                className="flex w-full items-center gap-2.5 py-2 text-left text-xs transition active:scale-[0.99]"
                              >
                                <span
                                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                                    checked
                                      ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                                      : 'border-[#D3CEC2] dark:border-[#58655E]'
                                  }`}
                                >
                                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                                </span>
                                <span
                                  className={`min-w-0 flex-1 truncate ${
                                    checked
                                      ? 'text-[#7D8984] line-through'
                                      : 'text-[#18221F] dark:text-white'
                                  }`}
                                >
                                  {item.name}
                                </span>
                                <span className="shrink-0 font-semibold text-[#7D8984] tabular-nums">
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
                  <div className="text-[11px] text-[#7D8984]">{batch.summary}</div>

                  <div className="divide-y divide-black/[0.04] rounded-2xl bg-[#FAF7F0]/90 px-3 dark:divide-white/5 dark:bg-[#12222B]/90">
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
                                ? 'animate-check-pop border-[#38A169] bg-[#38A169] text-white'
                                : 'border-[#D3CEC2] dark:border-[#58655E]'
                            }`}
                          >
                            {done && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div
                              className={`font-semibold ${
                                done
                                  ? 'text-[#7D8984] line-through'
                                  : 'text-[#18221F] dark:text-white'
                              }`}
                            >
                              {step.minuteMark} · {step.title}
                            </div>
                            <div className="mt-0.5 text-[11px] leading-snug text-[#7D8984]">
                              {step.detail}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCookedTrip(tripKey)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                      isLotCooked
                        ? 'bg-[#38A169]/16 text-[#227248] dark:text-[#61CF93]'
                        : 'bg-gradient-to-r from-[#2E856E] to-[#38A169] text-white shadow-sm'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    {isLotCooked ? 'Lot gătit & porționat' : 'Marchează tot lotul gătit'}
                  </button>
                </div>
              )}
            </div>
          </SmoothCollapse>
        </div>
      </div>
    </section>
  );
};
