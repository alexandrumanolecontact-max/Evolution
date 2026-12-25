import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Droplets,
  Edit3,
  Eye,
  EyeOff,
  Leaf,
  Package,
  Pause,
  Pill,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Sun,
  Timer,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { ActiveDateBar } from '../ActiveDateBar';
import {
  buildMealGeminiPrompt2027,
  DAILY_SUPPLEMENTS_2027,
  formatScaledQuantity2027,
  getShoppingTripKey2027,
  getWeekPlan2027,
  MONTHLY_PANTRY_ITEMS_2027,
  NUTRITION_WEEKS_2027,
  resolveNutritionDay2027,
  SHOPPING_CATEGORIES_ORDER,
  type BatchMealSpec2027,
  type BatchSlotId,
  type NutritionWeekIndex,
} from '../../data/nutritionPlan2027';
import {
  DAILY_GREGER_CHECKLIST,
  getSeasonForDate,
  resolveDailyNutritionSummary,
} from '../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../lib/nutritionStorage';
import { playGentleChime } from '../../lib/chime';
import type { LoggedMealNutrition } from '../../types/cronica';
import { NutritionPharmacyTab } from '../nutrition/NutritionPharmacyTab';
import { CustomMealForm, type CustomMealTargetKey } from '../nutrition/CustomMealForm';
import { SmoothCollapse } from '../ios/SmoothCollapse';
import { WaterWaveCard } from '../ios/WaterWaveCard';

function getSlotBadgeClass(completionKey: string): string {
  switch (completionKey) {
    case 'mic_dejun':
      return 'bg-[#E09132]/14 text-[#A96414] dark:bg-[#F0A94E]/20 dark:text-[#F0A94E]';
    case 'pranz':
      return 'bg-[#38A169]/14 text-[#1E7246] dark:bg-[#61CF93]/20 dark:text-[#61CF93]';
    case 'gustare':
      return 'bg-[#2F95B8]/14 text-[#1A6B88] dark:bg-[#5CC3E3]/20 dark:text-[#5CC3E3]';
    case 'cina':
      return 'bg-[#7269C4]/14 text-[#5047A0] dark:bg-[#A39CE8]/20 dark:text-[#B5B0F2]';
    default:
      return 'bg-[#2E856E]/14 text-[#1E6A56] dark:bg-[#5CC5A5]/20 dark:text-[#7CD7BB]';
  }
}

type NutritionTabId = 'today' | 'batch' | 'shopping' | 'pharmacy';

export const ApothecaryModule: React.FC<{ onOpenHydrationHeatmap?: () => void }> = ({
  onOpenHydrationHeatmap,
}) => {
  const {
    state,
    activeDate,
    activeLog,
    isViewingFutureDate,
    addWater,
    setWaterMl,
    toggleGregerItem,
    toggleMealCompleted,
    logCustomMeal,
    removeCustomMeal,
    addMeasurement,
    updateNutritionBatchPrefs,
    toggleTripShoppingItem,
    resetTripShoppingItems,
    toggleDailySupplements2027,
    toggleCookedTrip,
    toggleCookedStep,
  } = useCronica();

  const batchPrefs = state.profile.nutritionBatchPrefs || {
    servingsMultiplier: 1 as const,
    checkedShoppingItemsByTrip: {},
    selectedWeekOverride: null,
    supplementsCheckedByDate: {},
    cookedTrips: {},
    cookedStepsByTrip: {},
  };

  const multiplier: 1 | 2 = batchPrefs.servingsMultiplier === 2 ? 2 : 1;
  const selectedWeekOverride: NutritionWeekIndex | null =
    batchPrefs.selectedWeekOverride === 1 ||
    batchPrefs.selectedWeekOverride === 2 ||
    batchPrefs.selectedWeekOverride === 3 ||
    batchPrefs.selectedWeekOverride === 4
      ? batchPrefs.selectedWeekOverride
      : null;

  const resolvedDay = useMemo(
    () => resolveNutritionDay2027(activeDate, selectedWeekOverride),
    [activeDate, selectedWeekOverride]
  );

  const legacySeason = useMemo(() => getSeasonForDate(activeDate), [activeDate]);

  const [tab, setTab] = useState<NutritionTabId>('today');
  const [viewedBatchId, setViewedBatchId] = useState<BatchSlotId>(resolvedDay.activeBatchId);
  const [showSeasonDetail, setShowSeasonDetail] = useState(false);
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTarget, setCustomTarget] = useState<CustomMealTargetKey>('extra');
  const [editingCustomEntry, setEditingCustomEntry] = useState<{
    entryKey: string;
    meal: LoggedMealNutrition;
  } | null>(null);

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

  // Shopping tab local toggles
  const [hideCheckedShop, setHideCheckedShop] = useState(false);
  const [showPantry, setShowPantry] = useState(false);

  // Parallel 60-minute Batch Cooking Timer
  const [cookTimerRunning, setCookTimerRunning] = useState(false);
  const [cookSecondsLeft, setCookSecondsLeft] = useState<number>(
    resolvedDay.activeBatch.cookTimeMin * 60
  );
  const [cookTimerLabel, setCookTimerLabel] = useState<string>('Sesiune completă');

  useEffect(() => {
    setViewedBatchId(resolvedDay.activeBatchId);
  }, [resolvedDay.activeBatchId, activeDate]);

  const viewedWeekPlan = useMemo(
    () => getWeekPlan2027(resolvedDay.effectiveWeekIndex),
    [resolvedDay.effectiveWeekIndex]
  );

  const viewedBatch =
    viewedBatchId === 'sunday' ? viewedWeekPlan.sundayBatch : viewedWeekPlan.wednesdayBatch;

  const viewedTripKey = useMemo(() => {
    const base = getShoppingTripKey2027(activeDate, viewedBatchId);
    // Include week override code when user previews another S1..S4 week so lists stay cleanly separated
    return selectedWeekOverride ? `${base}-S${selectedWeekOverride}` : base;
  }, [activeDate, viewedBatchId, selectedWeekOverride]);

  useEffect(() => {
    if (!cookTimerRunning) {
      setCookSecondsLeft(viewedBatch.cookTimeMin * 60);
      setCookTimerLabel(`Lot ${viewedBatch.cookDayName} (${viewedBatch.cookTimeMin} min)`);
    }
  }, [viewedBatch.cookTimeMin, viewedBatch.cookDayName, cookTimerRunning]);

  useEffect(() => {
    if (!cookTimerRunning) return;
    const id = window.setInterval(() => {
      setCookSecondsLeft((s) => {
        if (s <= 1) {
          setCookTimerRunning(false);
          playGentleChime('complete');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cookTimerRunning]);

  // Eaten 1-person macros for activeDate (single source of truth: planned + replaced + extra custom meals!)
  const mealsCompleted = activeLog.mealsCompleted || [];
  const nutritionMap = activeLog.mealsNutritionLog || {};
  const eatenMacros = useMemo(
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

  const openCustomFormFor = (target: CustomMealTargetKey) => {
    setCustomTarget(target);
    setShowCustomForm(true);
    setExpandedMealId(null);
  };

  const eatenCount = resolvedDay.todayMeals.filter((m) =>
    mealsCompleted.includes(m.completionKey)
  ).length;

  const supplementsChecked = Boolean(batchPrefs.supplementsCheckedByDate?.[activeDate]);
  const waterMl = activeLog.waterMl || 0;

  const gregerItems = activeLog.gregerItems || [];
  const gregerDoneCount = DAILY_GREGER_CHECKLIST.filter((item) =>
    item.id === 'apa' ? waterMl >= 2250 || gregerItems.includes('apa') : gregerItems.includes(item.id)
  ).length;

  // Shopping state for viewedTripKey
  const checkedShopIds = batchPrefs.checkedShoppingItemsByTrip[viewedTripKey] || [];
  const totalShopItems = viewedBatch.shoppingList.length;
  const checkedShopCount = viewedBatch.shoppingList.filter((i) =>
    checkedShopIds.includes(i.id)
  ).length;

  // Cooking steps state for viewedTripKey
  const cookedStepIds = batchPrefs.cookedStepsByTrip?.[viewedTripKey] || [];
  const isTripCooked = Boolean(batchPrefs.cookedTrips?.[viewedTripKey]);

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

  const handleCopyMealRecipe = async (meal: BatchMealSpec2027) => {
    const prompt = buildMealGeminiPrompt2027(meal, multiplier, resolvedDay.season);
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedId(meal.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleCopyShoppingList = async () => {
    const lines: string[] = [
      `🛒 ${viewedWeekPlan.code} ${viewedBatch.label} (${viewedBatch.daysRangeLabel}) · ${multiplier === 2 ? '2 persoane (2×)' : '1 persoană (1×)'}`,
      `Sesiune: ${viewedTripKey} · Sezon: ${resolvedDay.season.name}`,
      '',
    ];
    for (const cat of SHOPPING_CATEGORIES_ORDER) {
      const items = viewedBatch.shoppingList.filter((i) => i.category === cat);
      if (items.length === 0) continue;
      lines.push(`▸ ${cat}`);
      for (const item of items) {
        const done = checkedShopIds.includes(item.id);
        const qty = formatScaledQuantity2027(item.quantity, item.unit, multiplier);
        lines.push(`  ${done ? '[x]' : '[ ]'} ${item.name} — ${qty}`);
      }
      lines.push('');
    }
    const ok = await copyTextToClipboard(lines.join('\n').trim());
    if (ok) {
      setCopiedId('shopping_list');
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const kcalTarget = resolvedDay.dailyTargetMacros1Pers.kcal || 2050;
  const proteinTarget = resolvedDay.dailyTargetMacros1Pers.proteina || 150;
  const satLimit = 14;
  const satOver = eatenMacros.grasimiSaturate > satLimit;

  const timerMinDisplay = String(Math.floor(cookSecondsLeft / 60)).padStart(2, '0');
  const timerSecDisplay = String(cookSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      {/* 1. COMPACT TOP BAR: Date + 1×/2× Multiplier + Hydration Heatmap */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <ActiveDateBar compact />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="ios-segmented inline-flex rounded-full p-0.5 text-[11px] font-semibold"
            title="Multiplicator porții pentru cumpărături și gătit (macro-urile rămân pentru 1 persoană)"
          >
            {(
              [
                { v: 1 as const, label: '1× Eu' },
                { v: 2 as const, label: '2× (2 pers)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => updateNutritionBatchPrefs({ servingsMultiplier: opt.v })}
                className={`rounded-full px-2.5 py-1 transition ${
                  multiplier === opt.v
                    ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                    : 'text-[#606B66] dark:text-[#9BA6A0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {onOpenHydrationHeatmap && (
            <button
              type="button"
              onClick={onOpenHydrationHeatmap}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.045] text-[#4C8FA6] transition hover:bg-black/[0.08] dark:bg-white/10 dark:text-[#74B9CF]"
              title="Heatmap Hidratare 28 Zile"
              aria-label="Heatmap Hidratare 28 Zile"
            >
              <Droplets className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. WEEK ROTATION SELECTOR (S1..S4) + SEASONAL ADAPTATION BADGE */}
      <div className="ios-card rounded-[22px] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {NUTRITION_WEEKS_2027.map((wk) => {
              const isSelected = resolvedDay.effectiveWeekIndex === wk.weekIndex;
              const isAuto = resolvedDay.autoWeekIndex === wk.weekIndex;
              return (
                <button
                  key={wk.weekIndex}
                  type="button"
                  onClick={() =>
                    updateNutritionBatchPrefs({
                      selectedWeekOverride:
                        wk.weekIndex === resolvedDay.autoWeekIndex ? null : wk.weekIndex,
                    })
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all duration-200 active:scale-95 ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#2E856E] to-[#38A169] text-white shadow-sm shadow-[#2E856E]/25'
                      : 'bg-[#EFECE4] text-[#606B66] hover:text-[#1E2623] dark:bg-[#242C28] dark:text-[#9BA6A0]'
                  }`}
                  title={wk.title}
                >
                  {wk.code}
                  {isAuto && !selectedWeekOverride ? ' ·' : ''}
                </button>
              );
            })}
            {selectedWeekOverride && (
              <button
                type="button"
                onClick={() => updateNutritionBatchPrefs({ selectedWeekOverride: null })}
                className="ml-1 text-[10.5px] font-semibold text-[#3B7A69] underline dark:text-[#68B59E]"
              >
                Auto (S{resolvedDay.autoWeekIndex})
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSeasonDetail((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-[#EBF4EE] px-2.5 py-1 text-[10.5px] font-semibold text-[#2D6A4E] transition hover:opacity-90 dark:bg-[#4E9671]/20 dark:text-[#72C198]"
          >
            <Sun className="h-3 w-3" />
            {resolvedDay.season.badgeText}
            {showSeasonDetail ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs">
          <span className="font-semibold text-[#1E2623] dark:text-white">
            {resolvedDay.weekPlan.code} — {resolvedDay.weekPlan.title}
          </span>
          <span className="text-[11px] text-[#848F8A]">
            {resolvedDay.activeBatch.label} · {resolvedDay.activeBatch.daysRangeLabel}
          </span>
        </div>

        <SmoothCollapse open={showSeasonDetail}>
          <div className="mt-2.5 space-y-1.5 border-t border-[#E4DFD4] pt-2.5 dark:border-white/10">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#2D6A4E] dark:text-[#72C198]">
              Adaptare sezonieră ({resolvedDay.season.name}) — înlocuiri recomandate
            </div>
            {resolvedDay.season.substitutions.map((sub, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#EFECE4] px-3 py-2 text-[11px] dark:bg-[#242C28]"
              >
                <span className="font-semibold text-[#1E2623] dark:text-white">{sub.to}</span>
                <span className="text-[#848F8A]"> (în loc de {sub.from})</span>
                <div className="text-[10.5px] text-[#606B66] dark:text-[#9BA6A0]">{sub.note}</div>
              </div>
            ))}
          </div>
        </SmoothCollapse>
      </div>

      {/* 3. HIGHLIGHTED SHOPPING & COOKING DAY BANNER (AUTOMATIC ON SUNDAY & WEDNESDAY) */}
      {resolvedDay.isShoppingCookDay && (
        <div className="ios-card relative overflow-hidden rounded-[26px] border-[#E09132]/35 bg-gradient-to-br from-[#FFF5E6] via-[#FFF9F0] to-[#FCFBF8] p-4 dark:border-[#F0A94E]/30 dark:from-[#2B2216] dark:via-[#211E17] dark:to-[#18201D]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#E09132]/18 blur-2xl"
          />
          <div className="relative z-10 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E09132] to-[#E06D53] text-white shadow-md shadow-[#E09132]/25">
              <ShoppingBasket className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#B86E18] dark:text-[#F0A94E]">
                Zi de Cumpărături & Gătit ({resolvedDay.dayNameRo})
              </div>
              <div className="mt-0.5 text-[14px] font-bold text-[#1E2623] dark:text-white">
                Pregătești mesele pentru {resolvedDay.activeBatch.daysRangeLabel}
              </div>
              <p className="mt-0.5 text-xs text-[#606B66] dark:text-[#9BA6A0]">
                {resolvedDay.activeBatch.summary}
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setViewedBatchId(resolvedDay.activeBatchId);
                setTab('shopping');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#2E856E] to-[#38A169] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#2E856E]/25 transition hover:brightness-105 active:scale-[0.98]"
            >
              <ShoppingBasket className="h-3.5 w-3.5" />
              Deschide Lista de Cumpărături
            </button>
            <button
              type="button"
              onClick={() => {
                setViewedBatchId(resolvedDay.activeBatchId);
                setTab('batch');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E09132] to-[#E06D53] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#E09132]/25 transition hover:brightness-105 active:scale-[0.98]"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Mod Gătit Paralel ({resolvedDay.activeBatch.cookTimeMin} min)
            </button>
          </div>
        </div>
      )}

      {/* 4. COLORFUL 4-TAB SEGMENTED CONTROL: Azi · Gătit 60m · Listă · Farmacie */}
      <div className="ios-segmented grid grid-cols-4 gap-1 rounded-2xl p-1">
        {(
          [
            { id: 'today', label: 'Azi', activeColor: 'text-[#1E7246] dark:text-[#61CF93]' },
            { id: 'batch', label: 'Gătit 60m', activeColor: 'text-[#B86E18] dark:text-[#F0A94E]' },
            { id: 'shopping', label: 'Listă', activeColor: 'text-[#1D6E8A] dark:text-[#7FD3EE]' },
            { id: 'pharmacy', label: 'Farmacie', activeColor: 'text-[#5249A2] dark:text-[#BDB7F4]' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-1.5 py-2 text-[11.5px] font-semibold transition-all duration-200 active:scale-[0.97] ${
              tab === t.id
                ? `bg-white shadow-sm dark:bg-[#2A3631] ${t.activeColor}`
                : 'text-[#606B66] hover:text-[#1E2623] dark:text-[#9BA6A0]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* =====================================================================
          TAB 1: MENIU AZI (4 MESE + SUPLIMENTE + APĂ + GREGER)
         ===================================================================== */}
      {tab === 'today' && (
        <div key="today" className="animate-view-enter space-y-4">
          {/* Live 1-Person Daily Macro Summary */}
          <div className="ios-card rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#848F8A]">
                  {resolvedDay.dayNameRo}, {activeDate} · {resolvedDay.activeBatch.label}
                </div>
                <div className="font-display text-sm font-bold text-[#1E2623] dark:text-white">
                  {isViewingFutureDate
                    ? 'Meniu planificat (previzualizare · 1 pers.)'
                    : 'Progres nutrițional azi (strict 1 pers.)'}
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                  isViewingFutureDate
                    ? 'bg-[#2F95B8]/14 text-[#1D6E8A] dark:bg-[#5CC3E3]/20 dark:text-[#7FD3EE]'
                    : eatenCount >= 3
                      ? 'bg-[#EBF4EE] text-[#2D6A4E] dark:bg-[#4E9671]/20 dark:text-[#72C198]'
                      : 'bg-[#EFECE4] text-[#606B66] dark:bg-[#242C28] dark:text-[#9BA6A0]'
                }`}
              >
                {isViewingFutureDate
                  ? `~${kcalTarget} kcal · ~${proteinTarget}g P`
                  : `${eatenCount}/4 mese ${eatenCount >= 3 ? '✓' : ''}`}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5 rounded-2xl bg-[#EFECE4] p-3 dark:bg-[#242C28]">
              <div>
                <div className="flex items-baseline justify-between text-[10.5px] font-bold">
                  <span className="text-[#606B66] dark:text-[#9BA6A0]">Kcal</span>
                  <span className="text-[#1E2623] tabular-nums dark:text-white">
                    {eatenMacros.kcal}/{kcalTarget}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    style={{ width: `${Math.min(100, Math.round((eatenMacros.kcal / kcalTarget) * 100))}%` }}
                    className="h-full rounded-full bg-[#C78A42] transition-all duration-300"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-[10.5px] font-bold">
                  <span className="text-[#606B66] dark:text-[#9BA6A0]">Proteină</span>
                  <span className="text-[#2D6A4E] tabular-nums dark:text-[#72C198]">
                    {eatenMacros.proteina}/{proteinTarget}g
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    style={{
                      width: `${Math.min(100, Math.round((eatenMacros.proteina / proteinTarget) * 100))}%`,
                    }}
                    className="h-full rounded-full bg-[#4E9671] transition-all duration-300"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-[10.5px] font-bold">
                  <span className="text-[#606B66] dark:text-[#9BA6A0]">Gr. sat.</span>
                  <span
                    className={`tabular-nums ${
                      satOver
                        ? 'text-[#C2524B]'
                        : 'text-[#8D5C21] dark:text-[#E3AA64]'
                    }`}
                  >
                    {eatenMacros.grasimiSaturate}/{satLimit}g
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    style={{
                      width: `${Math.min(100, Math.round((eatenMacros.grasimiSaturate / satLimit) * 100))}%`,
                    }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      satOver ? 'bg-[#C2524B]' : 'bg-[#C96E5B]'
                    }`}
                  />
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#606B66] tabular-nums dark:text-[#9BA6A0]">
              <span>
                Carbs <strong className="text-[#1E2623] dark:text-white">{eatenMacros.carbohidrati}g</strong> · Grăsimi{' '}
                <strong className="text-[#1E2623] dark:text-white">{eatenMacros.grasimiTotale}g</strong> · Fibre{' '}
                <strong className="text-[#2D6A4E] dark:text-[#72C198]">{eatenMacros.fibre}g</strong>
              </span>
              <span className="text-[10.5px]">
                {eatenCount >= 3 ? 'Obicei #4 bifat automat ✓' : '≥3 mese bifează obiceiul #4'}
              </span>
            </div>
          </div>

          {/* 4 Exact Daily Meals (Planned or Replaced) + Extra Custom Meals */}
          <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
            {resolvedDay.todayMeals.map((meal) => {
              const customReplacement = nutritionMap[meal.completionKey]?.isCustom
                ? nutritionMap[meal.completionKey]
                : null;
              const done = mealsCompleted.includes(meal.completionKey);
              const isOpen = expandedMealId === meal.id;
              const m = customReplacement || meal.macros1Pers;

              return (
                <div key={meal.id}>
                  <div className="flex items-center gap-3 px-4 py-3.5">
                    {!isViewingFutureDate && (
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
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all active:scale-90 ${
                          done
                            ? customReplacement
                              ? 'animate-check-pop border-[#E09132] bg-gradient-to-br from-[#E09132] to-[#E06D53] text-white shadow-sm shadow-[#E09132]/30'
                              : 'animate-check-pop border-[#38A169] bg-gradient-to-br from-[#2E856E] to-[#38A169] text-white shadow-sm shadow-[#38A169]/30'
                            : 'border-[#D3CEC2] hover:border-[#38A169]/60 dark:border-[#58655E]'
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
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${getSlotBadgeClass(
                              meal.completionKey
                            )}`}
                          >
                            {meal.slotLabel}
                          </span>
                          {customReplacement ? (
                            <span className="rounded-full bg-[#FAF1E4] px-2 py-0.5 text-[9.5px] font-semibold text-[#8D5C21] dark:bg-[#E3AA64]/20 dark:text-[#E3AA64]">
                              Înlocuit
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#EFECE4] px-2 py-0.5 text-[9.5px] font-semibold text-[#606B66] dark:bg-[#242C28] dark:text-[#9BA6A0]">
                              {meal.prepStyle}
                            </span>
                          )}
                          {!customReplacement && meal.subtitle && (
                            <span className="truncate text-[10px] text-[#848F8A]">
                              · {meal.subtitle}
                            </span>
                          )}
                        </div>
                        <div
                          className={`mt-0.5 text-[14px] font-semibold leading-snug ${
                            done && !customReplacement
                              ? 'text-[#848F8A] line-through'
                              : 'text-[#1E2623] dark:text-white'
                          }`}
                        >
                          {customReplacement ? customReplacement.title : meal.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#848F8A] tabular-nums">
                          {m.kcal} kcal · {m.proteina}g P · {m.grasimiSaturate}g sat · {m.fibre}g fibre
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#848F8A] transition-transform duration-300 ${
                          isOpen ? 'rotate-180 text-[#2E856E]' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <SmoothCollapse open={isOpen}>
                    <div className="border-t border-black/[0.05] bg-black/[0.015] px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                      {customReplacement ? (
                        <div className="space-y-2.5">
                          <div className="rounded-2xl bg-white/85 p-3 text-xs dark:bg-[#1B211E]">
                            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8D5C21] dark:text-[#E3AA64]">
                              Masă introdusă manual (în loc de {meal.slotLabel})
                            </div>
                            <div className="mt-1 font-semibold text-[#1E2623] dark:text-white">
                              {customReplacement.title}
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#606B66] tabular-nums dark:text-[#9BA6A0]">
                              <span>{customReplacement.kcal} kcal</span>
                              <span>P {customReplacement.proteina}g</span>
                              <span>C {customReplacement.carbohidrati}g</span>
                              <span>Gr {customReplacement.grasimiTotale}g</span>
                              <span>Sat {customReplacement.grasimiSaturate}g</span>
                              <span>Fibre {customReplacement.fibre}g</span>
                            </div>
                            <div className="mt-2 border-t border-black/[0.05] pt-2 text-[11px] text-[#848F8A] dark:border-white/10">
                              În plan era: {meal.title}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openCustomFormFor(meal.completionKey)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-black/[0.05] py-2 text-xs font-semibold text-[#1E2623] dark:bg-white/10 dark:text-white"
                            >
                              <RefreshCw className="h-3 w-3" /> Modifică
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                removeCustomMeal(meal.completionKey, activeDate);
                                setExpandedMealId(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FAECE9] px-3.5 py-2 text-xs font-semibold text-[#B55C4B]"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Revino la plan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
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
                                      <span className="ml-1 text-[10px] text-[#848F8A]">
                                        (strict 1×)
                                      </span>
                                    )}
                                  </span>
                                  <span className="shrink-0 font-medium text-[#606B66] tabular-nums dark:text-[#9BA6A0]">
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
                            {meal.digestiveNote && (
                              <div className="mt-1.5 text-[11px] text-[#2D6A4E] dark:text-[#72C198]">
                                ✓ {meal.digestiveNote}
                              </div>
                            )}
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {!isViewingFutureDate && (
                              <>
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
                                  {done ? 'Masă bifată ✓' : 'Mâncat ✓'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openCustomFormFor(meal.completionKey)}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#FAF1E4] px-3 py-2 text-xs font-semibold text-[#8D5C21] transition active:scale-95 dark:bg-[#E3AA64]/18 dark:text-[#E3AA64]"
                                >
                                  <RefreshCw className="h-3 w-3" /> Înlocuiește
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyMealRecipe(meal)}
                              className={`inline-flex items-center justify-center gap-1 rounded-full bg-black/[0.05] px-3 py-2 text-xs font-semibold text-[#1E2623] transition hover:bg-black/10 active:scale-95 dark:bg-white/10 dark:text-white ${
                                isViewingFutureDate ? 'flex-1' : ''
                              }`}
                            >
                              <Copy className="h-3.5 w-3.5" />
                              {copiedId === meal.id ? 'Copiat ✓' : 'Copiază rețeta (Gemini)'}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </SmoothCollapse>
                </div>
              );
            })}

            {/* Extra custom meals logged today */}
            {extraMeals.map(([entryKey, item]) => (
              <div
                key={entryKey}
                className="flex items-center justify-between gap-3 bg-[#FAF1E4]/45 px-4 py-3 dark:bg-[#E3AA64]/[0.07]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13.5px] font-semibold text-[#1E2623] dark:text-white">
                      {item.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#FAF1E4] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8D5C21] dark:bg-[#E3AA64]/20 dark:text-[#E3AA64]">
                      În plus
                    </span>
                  </div>
                  <div className="text-[11px] text-[#606B66] tabular-nums dark:text-[#9BA6A0]">
                    {item.kcal} kcal · P {item.proteina}g
                    {item.carbohidrati > 0 ? ` · C ${item.carbohidrati}g` : ''}
                    {item.grasimiTotale > 0 ? ` · Gr ${item.grasimiTotale}g` : ''}
                    {item.grasimiSaturate > 0 ? ` · Sat ${item.grasimiSaturate}g` : ''}
                    {item.fibre > 0 ? ` · Fibre ${item.fibre}g` : ''}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!isViewingFutureDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomTarget('extra');
                        setEditingCustomEntry({ entryKey, meal: item });
                        setShowCustomForm(true);
                      }}
                      aria-label={`Editează ${item.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#848F8A] transition hover:bg-black/[0.06] hover:text-[#1E2623] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeCustomMeal(entryKey, activeDate)}
                    aria-label={`Șterge ${item.title}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#848F8A] transition hover:bg-[#FAECE9] hover:text-[#B55C4B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {/* Inline trigger or CustomMealForm (hidden on future dates) */}
            {!isViewingFutureDate && (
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
                    className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#D3CEC2] py-2.5 text-xs font-semibold text-[#3B7A69] transition hover:border-[#3B7A69] hover:bg-[#3B7A69]/[0.05] active:scale-[0.99] dark:border-white/15 dark:text-[#68B59E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adaugă masă manuală (în plus / în loc de)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Daily Supplements Quick Pill */}
          {!isViewingFutureDate && (
            <button
              type="button"
              onClick={() => toggleDailySupplements2027(activeDate)}
            className={`ios-card flex w-full items-center justify-between gap-3 rounded-[22px] px-4 py-3.5 text-left transition active:scale-[0.99] ${
              supplementsChecked ? 'ring-1.5 ring-[#4E9671]' : ''
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                  supplementsChecked
                    ? 'bg-[#4E9671] text-white'
                    : 'bg-[#3B7A69]/12 text-[#3B7A69] dark:bg-[#68B59E]/20 dark:text-[#68B59E]'
                }`}
              >
                {supplementsChecked ? <Check className="h-4.5 w-4.5 stroke-[3]" /> : <Pill className="h-4.5 w-4.5" />}
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[#1E2623] dark:text-white">
                  Suplimente zilnice
                </div>
                <div className="truncate text-xs text-[#848F8A]">
                  {DAILY_SUPPLEMENTS_2027.label}
                </div>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                supplementsChecked
                  ? 'bg-[#4E9671]/15 text-[#2D6A4E] dark:text-[#72C198]'
                  : 'bg-[#EFECE4] text-[#606B66] dark:bg-[#242C28] dark:text-[#9BA6A0]'
              }`}
            >
              {supplementsChecked ? 'Luat ✓' : 'Bifează'}
            </span>
          </button>
          )}

          {/* Animated Liquid Ocean Wave Hydration Card (Habits #1 & #6 side effects) */}
          <div className="ios-card overflow-hidden rounded-[26px]">
            <WaterWaveCard
              waterMl={waterMl}
              readOnly={isViewingFutureDate}
              onAddWater={(delta) => addWater(delta, activeDate)}
            />
            {!isViewingFutureDate && waterMl < 2250 && (
              <div className="flex items-center justify-between border-t border-black/[0.05] bg-white/75 px-4 py-2 text-[11px] dark:border-white/10 dark:bg-[#171F1C]/80">
                <span className="text-[#848F8A]">Bifează automat obiceiurile #1 & #6</span>
                <button
                  type="button"
                  onClick={() => setWaterMl(2250, activeDate)}
                  className="font-semibold text-[#2F95B8] hover:underline dark:text-[#5CC3E3]"
                >
                  Setează 2.25 L direct →
                </button>
              </div>
            )}
          </div>

          {/* Preserved Daily Dr. Greger Checklist (hidden on future dates) */}
          {!isViewingFutureDate && (
            <div className="ios-card rounded-[24px] p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4E] dark:text-[#72C198]">
                <Leaf className="h-4 w-4" /> Checklist Greger Zilnic
              </span>
              <span className="text-xs font-bold text-[#606B66] tabular-nums dark:text-[#9BA6A0]">
                {gregerDoneCount}/{DAILY_GREGER_CHECKLIST.length}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {DAILY_GREGER_CHECKLIST.map((item) => {
                const checked =
                  item.id === 'apa'
                    ? waterMl >= 2250 || gregerItems.includes('apa')
                    : gregerItems.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleGregerItem(item.id, activeDate)}
                    title={item.motiv}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition active:scale-95 ${
                      checked
                        ? 'bg-[#4E9671]/16 text-[#2D6A4E] dark:bg-[#4E9671]/25 dark:text-[#72C198]'
                        : 'bg-[#EFECE4] text-[#606B66] dark:bg-[#242C28] dark:text-[#9BA6A0]'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2: MOD GĂTIT PARALEL ÎN 60 MINUTE + REȚETE LOT
         ===================================================================== */}
      {tab === 'batch' && (
        <div key="batch" className="animate-view-enter space-y-4">
          {/* Batch Switcher: Duminică (3 zile) vs Miercuri (4 zile) */}
          <div className="ios-segmented grid grid-cols-2 gap-1 rounded-2xl p-1">
            {(
              [
                { id: 'sunday' as const, label: 'Duminică (Dum–Mar · 3 zile)' },
                { id: 'wednesday' as const, label: 'Miercuri (Mie–Sâm · 4 zile)' },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setViewedBatchId(b.id);
                  setCookTimerRunning(false);
                }}
                className={`rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                  viewedBatchId === b.id
                    ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                    : 'text-[#606B66] dark:text-[#9BA6A0]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Rich Jewel-Gradient 60-Minute Parallel Batch Timer Card */}
          <div className="relative overflow-hidden rounded-[26px] border border-white/15 bg-gradient-to-br from-[#173A32] via-[#1D4B41] to-[#1A3544] p-5 text-white shadow-[0_14px_34px_-12px_rgba(23,58,50,0.48)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#5CC3E3]/22 blur-2xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-[#61CF93]/20 blur-2xl"
            />
            <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#7FDDA8]">
                <Timer className="h-4 w-4" /> Gătit Paralel · {viewedBatch.cookTimeMin} min
              </span>
              <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-white/90">
                {multiplier === 2 ? '2× (2 pers.)' : '1× (1 pers.)'} · {viewedTripKey}
              </span>
            </div>

            <div className="relative z-10 mt-3 text-center">
              <div className="text-[11px] text-white/70">{cookTimerLabel}</div>
              <div className="my-2 font-display text-5xl font-bold tracking-tight tabular-nums">
                {timerMinDisplay}:{timerSecDisplay}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setCookTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#38A169] to-[#2F95B8] px-5 py-2 text-xs font-bold text-white shadow-md shadow-[#2F95B8]/30 transition hover:brightness-105 active:scale-95"
                >
                  {cookTimerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {cookTimerRunning ? 'Pauză' : 'Pornește'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCookTimerRunning(false);
                    setCookSecondsLeft(viewedBatch.cookTimeMin * 60);
                    setCookTimerLabel(`Lot ${viewedBatch.cookDayName} (${viewedBatch.cookTimeMin} min)`);
                  }}
                  className="rounded-full bg-white/12 p-2 text-white/85 transition hover:bg-white/22 active:scale-95"
                  aria-label="Resetează timer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Chronological 4-Step Parallel Guide */}
          <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
            <div className="flex items-center justify-between px-4 py-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#3B7A69] dark:text-[#68B59E]">
                  Flux Cronologic Paralel ({cookedStepIds.length}/{viewedBatch.parallelSteps.length})
                </div>
                <div className="text-[11px] text-[#848F8A]">
                  Bifează pașii pe măsură ce îi termini — tot lotul gata într-o oră
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleCookedTrip(viewedTripKey)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                  isTripCooked
                    ? 'bg-[#4E9671]/16 text-[#2D6A4E] dark:text-[#72C198]'
                    : 'bg-[#3B7A69] text-white'
                }`}
              >
                {isTripCooked ? 'Lot gătit ✓' : 'Gata lotul ✓'}
              </button>
            </div>

            {viewedBatch.parallelSteps.map((step) => {
              const done = cookedStepIds.includes(step.id);
              return (
                <div key={step.id} className="flex items-start gap-3 px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleCookedStep(viewedTripKey, step.id)}
                    className={`mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                      done
                        ? 'border-[#4E9671] bg-[#4E9671] text-white'
                        : 'border-[#D3CEC2] dark:border-[#58655E]'
                    }`}
                  >
                    {done && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold ${
                          done ? 'text-[#848F8A] line-through' : 'text-[#1E2623] dark:text-white'
                        }`}
                      >
                        <span className="mr-1.5 rounded-md bg-[#FAF1E4] px-1.5 py-0.5 text-[10px] font-bold text-[#8D5C21] tabular-nums dark:bg-[#E3AA64]/20 dark:text-[#E3AA64]">
                          {step.minuteMark}
                        </span>
                        {step.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCookTimerRunning(true);
                          setCookSecondsLeft(step.durationMin * 60);
                          setCookTimerLabel(`${step.minuteMark} · ${step.title}`);
                          playGentleChime('step');
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFECE4] px-2 py-0.5 text-[10px] font-semibold text-[#606B66] tabular-nums hover:text-[#1E2623] dark:bg-[#242C28] dark:text-[#9BA6A0]"
                      >
                        <Clock className="h-2.5 w-2.5" /> {step.durationMin}m
                      </button>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
                      {step.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scaled Batch Recipes Summary (1× / 2×) */}
          <div className="space-y-2">
            <h4 className="px-1 text-xs font-semibold uppercase tracking-wider text-[#848F8A]">
              Preparatele lotului ({viewedBatch.daysRangeLabel} · {multiplier}×)
            </h4>
            <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[24px] dark:divide-white/10">
              {viewedBatch.meals.map((meal) => (
                <div key={meal.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3B7A69] dark:text-[#68B59E]">
                        {meal.slotLabel} {meal.subtitle ? `· ${meal.subtitle}` : ''} · {meal.portionsLabel}
                      </div>
                      <div className="mt-0.5 text-[13.5px] font-bold text-[#1E2623] dark:text-white">
                        {meal.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyMealRecipe(meal)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFECE4] px-2.5 py-1 text-[10.5px] font-semibold text-[#1E2623] dark:bg-[#242C28] dark:text-white"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === meal.id ? 'Copiat ✓' : 'Gemini'}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-[#606B66] dark:text-[#9BA6A0]">
                    {meal.ingredients1Pers.map((ing, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-[#EFECE4] px-2 py-0.5 tabular-nums dark:bg-[#242C28]"
                      >
                        {ing.name}:{' '}
                        <strong className="text-[#1E2623] dark:text-white">
                          {formatScaledQuantity2027(
                            ing.quantity,
                            ing.unit,
                            multiplier,
                            Boolean(ing.lockedToSinglePerson)
                          )}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: LISTA DE CUMPĂRĂTURI PERSISTENTĂ PER LOT + CĂMARA LUNARĂ
         ===================================================================== */}
      {tab === 'shopping' && (
        <div key="shopping" className="animate-view-enter space-y-4">
          {/* Batch Switcher: Duminică (3 zile) vs Miercuri (4 zile) */}
          <div className="ios-segmented grid grid-cols-2 gap-1 rounded-2xl p-1">
            {(
              [
                { id: 'sunday' as const, label: 'Duminică (Dum–Mar · 3z)' },
                { id: 'wednesday' as const, label: 'Miercuri (Mie–Sâm · 4z)' },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setViewedBatchId(b.id)}
                className={`rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                  viewedBatchId === b.id
                    ? 'bg-white text-[#1E2623] shadow-2xs dark:bg-[#2F3934] dark:text-white'
                    : 'text-[#606B66] dark:text-[#9BA6A0]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Shopping Progress & Action Controls */}
          <div className="ios-card rounded-[24px] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-[#848F8A] tabular-nums">
                  Sesiune {viewedTripKey} · {multiplier === 2 ? '2× (2 pers.)' : '1× (Doar eu)'}
                </div>
                <div className="font-display text-sm font-bold text-[#1E2623] tabular-nums dark:text-white">
                  {checkedShopCount} / {totalShopItems} produse în coș
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHideCheckedShop((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    hideCheckedShop
                      ? 'bg-[#3B7A69] text-white'
                      : 'bg-[#EFECE4] text-[#606B66] dark:bg-[#242C28] dark:text-[#9BA6A0]'
                  }`}
                >
                  {hideCheckedShop ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {hideCheckedShop ? 'Arată toate' : 'Ascunde bifate'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyShoppingList}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EFECE4] px-2.5 py-1.5 text-[11px] font-semibold text-[#1E2623] dark:bg-[#242C28] dark:text-white"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === 'shopping_list' ? 'Copiat ✓' : 'Copiază'}
                </button>
                {checkedShopCount > 0 && (
                  <button
                    type="button"
                    onClick={() => resetTripShoppingItems(viewedTripKey)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FAECE9] px-2.5 py-1.5 text-[11px] font-semibold text-[#B55C4B]"
                    title="Resetează bifările listei"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#4E9671] transition-all duration-300"
                style={{
                  width: `${totalShopItems > 0 ? Math.round((checkedShopCount / totalShopItems) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          {/* Grouped Supermarket Aisles */}
          <div className="space-y-3">
            {SHOPPING_CATEGORIES_ORDER.map((category) => {
              const items = viewedBatch.shoppingList.filter(
                (i) => i.category === category && (!hideCheckedShop || !checkedShopIds.includes(i.id))
              );
              if (items.length === 0) return null;
              return (
                <div key={category} className="space-y-1.5">
                  <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-[#848F8A]">
                    {category}
                  </div>
                  <div className="ios-card divide-y divide-black/[0.05] overflow-hidden rounded-[22px] dark:divide-white/10">
                    {items.map((item) => {
                      const done = checkedShopIds.includes(item.id);
                      const qtyStr = formatScaledQuantity2027(item.quantity, item.unit, multiplier);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleTripShoppingItem(viewedTripKey, item.id)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                              done
                                ? 'border-[#4E9671] bg-[#4E9671] text-white'
                                : 'border-[#D3CEC2] dark:border-[#58655E]'
                            }`}
                          >
                            {done && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[13.5px] font-medium ${
                                done
                                  ? 'text-[#848F8A] line-through'
                                  : 'text-[#1E2623] dark:text-white'
                              }`}
                            >
                              {item.name}
                              {item.pantryOptional && (
                                <span className="ml-1.5 rounded-full bg-[#FAF1E4] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8D5C21]">
                                  opțional
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-[#848F8A]">
                              {item.usedIn.join(' · ')}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#EFECE4] px-2.5 py-1 text-xs font-bold text-[#1E2623] tabular-nums dark:bg-[#242C28] dark:text-white">
                            {qtyStr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Collapsible Monthly Pantry Verification */}
          <div className="ios-card overflow-hidden rounded-[24px]">
            <button
              type="button"
              onClick={() => setShowPantry((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#6F6AA6]/12 text-[#6F6AA6] dark:text-[#A9A4DC]">
                  <Package className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="text-[14px] font-semibold text-[#1E2623] dark:text-white">
                    Cămara Lunară (Verifică înainte să pleci)
                  </div>
                  <div className="text-[11px] text-[#848F8A]">
                    Ovăz, in măcinat, orez, linte roșie, paste, passata, ulei, condimente & suplimente
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#848F8A] transition-transform duration-300 ${
                  showPantry ? 'rotate-180 text-[#7269C4]' : ''
                }`}
              />
            </button>

            <SmoothCollapse open={showPantry}>
              <div className="divide-y divide-black/[0.05] border-t border-black/[0.06] px-4 pb-3 dark:divide-white/10 dark:border-white/10">
                {MONTHLY_PANTRY_ITEMS_2027.map((p) => (
                  <div key={p.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1E2623] dark:text-white">
                        {p.name}
                      </span>
                      <span className="shrink-0 rounded-full bg-[#EFECE4] px-2 py-0.5 text-[9.5px] font-medium text-[#606B66] dark:bg-[#242C28] dark:text-[#9BA6A0]">
                        {p.group}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#848F8A]">{p.stockTip}</div>
                  </div>
                ))}
              </div>
            </SmoothCollapse>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: FARMACIA DIN BUCĂTĂRIE (ALERTE DIGESTIVE, CONDIMENTE & LDL)
         ===================================================================== */}
      {tab === 'pharmacy' && (
        <div key="pharmacy" className="animate-view-enter space-y-4">
          <div className="ios-card rounded-[24px] p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3B7A69] dark:text-[#68B59E]">
              <Sparkles className="h-4 w-4" /> Adaptare Sezonieră — {resolvedDay.season.name}
            </div>
            <div className="mt-2.5 space-y-1.5">
              {resolvedDay.season.substitutions.map((s, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#EFECE4] px-3 py-2 text-xs dark:bg-[#242C28]"
                >
                  <strong className="text-[#1E2623] dark:text-white">{s.to}</strong>{' '}
                  <span className="text-[#848F8A]">(în loc de {s.from})</span>
                  <div className="mt-0.5 text-[11px] text-[#606B66] dark:text-[#9BA6A0]">
                    {s.note}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <NutritionPharmacyTab
            activeDate={activeDate}
            season={legacySeason}
            measurements={state.measurements}
            onAddMeasurement={addMeasurement}
          />
        </div>
      )}
    </div>
  );
};
