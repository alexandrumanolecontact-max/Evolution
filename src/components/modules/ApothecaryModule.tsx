import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Droplets } from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { ActiveDateBar } from '../ActiveDateBar';
import { getIasiHour } from '../../engine/cityEngine';
import {
  getDayKeyFromISO,
  getDefaultShoppingCycleForDay,
  getPrepBannerForDay,
  getResolvedDayPlan,
  getSeasonForDate,
  getWeekNumberOfYear,
} from '../../engine/nutritionEngine';
import {
  createManualShoppingItem,
  loadNutritionPrefs,
  makeLotPrefKey,
  makeSlotPrefKey,
  saveNutritionPrefs,
} from '../../lib/nutritionStorage';
import type {
  CycleId,
  DayKey,
  FreshAisleName,
  MealCategory,
  NutritionPreferencesState,
} from '../../types/nutrition';
import { NutritionTodayTab } from '../nutrition/NutritionTodayTab';
import { NutritionBatchTab } from '../nutrition/NutritionBatchTab';
import { NutritionShoppingTab } from '../nutrition/NutritionShoppingTab';
import { NutritionAnnualPlanTab } from '../nutrition/NutritionAnnualPlanTab';
import { NutritionPharmacyTab } from '../nutrition/NutritionPharmacyTab';

type NutritionTabId = 'today' | 'batch' | 'shopping' | 'plan' | 'pharmacy';

export const ApothecaryModule: React.FC<{ onOpenHydrationHeatmap?: () => void }> = ({
  onOpenHydrationHeatmap,
}) => {
  const {
    state,
    activeDate,
    activeLog,
    isEditingPastDate,
    addWater,
    setWaterMl,
    toggleGregerItem,
    toggleMealCompleted,
    syncStrengthBoostNutrition,
    addMeasurement,
  } = useCronica();

  const [tab, setTab] = useState<NutritionTabId>('today');
  const [prefs, setPrefs] = useState<NutritionPreferencesState>(() => loadNutritionPrefs());

  const activeYear = useMemo(() => {
    const parsed = parseInt(activeDate.slice(0, 4), 10);
    return Number.isFinite(parsed) ? parsed : 2027;
  }, [activeDate]);

  const currentWeekNum = useMemo(() => getWeekNumberOfYear(activeDate), [activeDate]);
  const currentDayKey = useMemo(() => getDayKeyFromISO(activeDate), [activeDate]);
  const currentSeason = useMemo(() => getSeasonForDate(activeDate), [activeDate]);

  const [selectedWeek, setSelectedWeek] = useState<number>(currentWeekNum);
  const [shoppingCycle, setShoppingCycle] = useState<CycleId>(() =>
    getDefaultShoppingCycleForDay(currentDayKey)
  );
  const [highlightedBatchCycle, setHighlightedBatchCycle] = useState<CycleId | null>(null);

  // Sync selected week & default shopping cycle when activeDate changes (ActiveDateBar / Time Machine)
  useEffect(() => {
    setSelectedWeek(currentWeekNum);
    setShoppingCycle(getDefaultShoppingCycleForDay(currentDayKey));
  }, [currentWeekNum, currentDayKey]);

  // Persist nutrition preferences automatically in localStorage
  useEffect(() => {
    saveNutritionPrefs(prefs);
  }, [prefs]);

  const todayPlan = useMemo(
    () => getResolvedDayPlan(currentWeekNum, currentDayKey, prefs, currentSeason),
    [currentWeekNum, currentDayKey, prefs, currentSeason]
  );

  // D-1 Preparation Card (Sat evening / Sun -> Cycle A; Tue evening / Wed -> Cycle B)
  // When viewing a past date via ActiveDateBar, assume evening (18:00) on Sat/Tue so banner is inspectable.
  const prepBanner = useMemo(() => {
    const hour = isEditingPastDate ? 18 : getIasiHour();
    return getPrepBannerForDay(currentDayKey, currentWeekNum, hour, prefs);
  }, [currentDayKey, currentWeekNum, isEditingPastDate, prefs]);

  const customOverridesCount = useMemo(() => {
    const lotCount = Object.values(prefs.lotServingsOverrides).filter(
      (v) => v !== prefs.globalServings
    ).length;
    const mealCount = Object.values(prefs.mealServingsOverrides).filter(
      (v) => v !== prefs.globalServings
    ).length;
    return lotCount + mealCount;
  }, [prefs.lotServingsOverrides, prefs.mealServingsOverrides, prefs.globalServings]);

  const setGlobalServings = useCallback((servings: 1 | 2) => {
    setPrefs((prev) => ({
      ...prev,
      globalServings: servings,
    }));
  }, []);

  const clearServingsOverrides = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      lotServingsOverrides: {},
      mealServingsOverrides: {},
    }));
  }, []);

  const setLotServings = useCallback((weekNum: number, cycle: CycleId, servings: 1 | 2) => {
    const key = makeLotPrefKey(weekNum, cycle);
    setPrefs((prev) => {
      const next = { ...prev.lotServingsOverrides };
      if (servings === prev.globalServings) {
        delete next[key];
      } else {
        next[key] = servings;
      }
      return {
        ...prev,
        lotServingsOverrides: next,
      };
    });
  }, []);

  const setFastMealServings = useCallback(
    (weekNum: number, dayKey: DayKey, slot: MealCategory, servings: 1 | 2) => {
      const key = makeSlotPrefKey(weekNum, dayKey, slot);
      setPrefs((prev) => {
        const next = { ...prev.mealServingsOverrides };
        if (servings === prev.globalServings) {
          delete next[key];
        } else {
          next[key] = servings;
        }
        return {
          ...prev,
          mealServingsOverrides: next,
        };
      });
    },
    []
  );

  const handleOpenShoppingCycle = useCallback((weekNum: number, cycle: CycleId) => {
    setSelectedWeek(weekNum);
    setShoppingCycle(cycle);
    setTab('shopping');
  }, []);

  const handleOpenBatchCycle = useCallback((weekNum: number, cycle: CycleId) => {
    setSelectedWeek(weekNum);
    setHighlightedBatchCycle(cycle);
    setTab('batch');
  }, []);

  const toggleSupplement = useCallback(
    (suppId: 'proteina' | 'creatina') => {
      setPrefs((prev) => {
        const curDay = prev.supplementsCheckedByDate[activeDate] || {};
        return {
          ...prev,
          supplementsCheckedByDate: {
            ...prev.supplementsCheckedByDate,
            [activeDate]: {
              ...curDay,
              [suppId]: !curDay[suppId],
            },
          },
        };
      });
    },
    [activeDate]
  );

  const toggleStrengthBoost = useCallback(() => {
    const nextActive = !prefs.strengthBoostCheckedByDate[activeDate];
    setPrefs((prev) => ({
      ...prev,
      strengthBoostCheckedByDate: {
        ...prev.strengthBoostCheckedByDate,
        [activeDate]: nextActive,
      },
    }));
    syncStrengthBoostNutrition(nextActive, activeDate);
  }, [activeDate, prefs.strengthBoostCheckedByDate, syncStrengthBoostNutrition]);

  const toggleBatchLotDone = useCallback((weekNum: number, cycle: CycleId) => {
    const key = makeLotPrefKey(weekNum, cycle);
    setPrefs((prev) => ({
      ...prev,
      batchLotsChecked: {
        ...prev.batchLotsChecked,
        [key]: !prev.batchLotsChecked[key],
      },
    }));
  }, []);

  const toggleShoppingItem = useCallback((checkKey: string) => {
    setPrefs((prev) => ({
      ...prev,
      shoppingChecked: {
        ...prev.shoppingChecked,
        [checkKey]: !prev.shoppingChecked[checkKey],
      },
    }));
  }, []);

  const resetShoppingChecks = useCallback((weekNum: number, cycle: CycleId) => {
    const prefix = `${weekNum}:${cycle}:`;
    setPrefs((prev) => {
      const nextChecked = { ...prev.shoppingChecked };
      for (const k of Object.keys(nextChecked)) {
        if (k.startsWith(prefix)) delete nextChecked[k];
      }
      return {
        ...prev,
        shoppingChecked: nextChecked,
        manualShoppingItems: prev.manualShoppingItems.map((m) =>
          m.cycle === cycle ? { ...m, checked: false } : m
        ),
      };
    });
  }, []);

  const addManualShoppingItem = useCallback(
    (name: string, cycle: CycleId, aisle: FreshAisleName) => {
      const item = createManualShoppingItem(name, cycle, aisle);
      setPrefs((prev) => ({
        ...prev,
        manualShoppingItems: [...prev.manualShoppingItems, item],
      }));
    },
    []
  );

  const toggleManualShoppingItem = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      manualShoppingItems: prev.manualShoppingItems.map((m) =>
        m.id === id ? { ...m, checked: !m.checked } : m
      ),
    }));
  }, []);

  const removeManualShoppingItem = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      manualShoppingItems: prev.manualShoppingItems.filter((m) => m.id !== id),
    }));
  }, []);

  return (
    <div className="space-y-4">
      {/* Compact Single-Row Controls: Date on Left · 1 pers / 2 pers on Right */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <ActiveDateBar compact />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {customOverridesCount > 0 && (
            <button
              type="button"
              onClick={clearServingsOverrides}
              className="rounded-full bg-[#FFF4E5] px-2.5 py-1 text-[10.5px] font-semibold text-[#C86D00]"
              title="Resetează excepțiile pe mese"
            >
              Reset ({customOverridesCount})
            </button>
          )}
          <div
            className="ios-segmented inline-flex rounded-full p-0.5 text-[11px] font-semibold"
            title="Porții gătite implicit (macro-urile rămân mereu pentru 1 persoană)"
          >
            {([1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setGlobalServings(n)}
                className={`rounded-full px-2.5 py-1 transition ${
                  prefs.globalServings === n
                    ? 'bg-white text-[#1D1D1F] shadow-2xs dark:bg-[#3A3A3C] dark:text-white'
                    : 'text-[#6E6E73] dark:text-[#98989D]'
                }`}
              >
                {n} pers
              </button>
            ))}
          </div>
          {onOpenHydrationHeatmap && (
            <button
              type="button"
              onClick={onOpenHydrationHeatmap}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.045] text-[#007AFF] transition hover:bg-black/[0.08] dark:bg-white/10 dark:text-[#64D2FF]"
              title="Heatmap Hidratare 28 Zile"
              aria-label="Heatmap Hidratare 28 Zile"
            >
              <Droplets className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clean iOS Segmented Control: Azi · Gătit · Listă · Plan 52 · Farmacie */}
      <div className="ios-segmented grid grid-cols-5 gap-1 rounded-2xl p-1">
        {(
          [
            { id: 'today', label: 'Azi' },
            { id: 'batch', label: 'Gătit' },
            { id: 'shopping', label: 'Listă' },
            { id: 'plan', label: 'Plan 52' },
            { id: 'pharmacy', label: 'Farmacie' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              if (t.id !== 'batch') setHighlightedBatchCycle(null);
            }}
            className={`rounded-xl px-1 py-2 text-[11px] font-semibold transition ${
              tab === t.id
                ? 'bg-white text-[#1D1D1F] shadow-2xs dark:bg-[#3A3A3C] dark:text-white'
                : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#98989D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Azi (Dashboard Zilnic + Card Pregătire D-1) */}
      {tab === 'today' && (
        <NutritionTodayTab
          activeDate={activeDate}
          isEditingPastDate={isEditingPastDate}
          dayPlan={todayPlan}
          prepBanner={prepBanner}
          mealsCompleted={activeLog.mealsCompleted}
          gregerItems={activeLog.gregerItems}
          waterMl={activeLog.waterMl}
          prefs={prefs}
          onOpenShoppingCycle={handleOpenShoppingCycle}
          onOpenBatchCycle={handleOpenBatchCycle}
          onToggleMealCompleted={(completionKey) => {
            const matched = todayPlan.slots.find((s) => s.completionKey === completionKey);
            toggleMealCompleted(
              completionKey,
              activeDate,
              matched
                ? {
                    mealId: matched.meal.id,
                    title: matched.meal.titlu,
                    slotLabel: matched.slotLabel,
                    kcal: matched.meal.macroPer1Persoana.kcal,
                    proteina: matched.meal.macroPer1Persoana.proteina,
                    carbohidrati: matched.meal.macroPer1Persoana.carbohidrati,
                    grasimiTotale: matched.meal.macroPer1Persoana.grasimiTotale,
                    grasimiSaturate: matched.meal.macroPer1Persoana.grasimiSaturate,
                    fibre: matched.meal.macroPer1Persoana.fibre,
                  }
                : undefined
            );
          }}
          onChangeSlotServings={(slot, lotCycle, servings) => {
            if (lotCycle) {
              setLotServings(currentWeekNum, lotCycle, servings);
            } else {
              setFastMealServings(currentWeekNum, currentDayKey, slot, servings);
            }
          }}
          onToggleSupplement={toggleSupplement}
          onToggleStrengthBoost={toggleStrengthBoost}
          onAddWater={(ml) => addWater(ml, activeDate)}
          onSetWaterMl={(ml) => setWaterMl(ml, activeDate)}
          onToggleGregerItem={(itemId) => toggleGregerItem(itemId, activeDate)}
        />
      )}

      {/* Tab 2: Gătit (Batch Cooking — Lot A Duminică 3/6 & Lot B Miercuri 4/8) */}
      {tab === 'batch' && (
        <NutritionBatchTab
          selectedWeek={selectedWeek}
          highlightedCycle={highlightedBatchCycle}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onChangeLotServings={setLotServings}
          onToggleBatchLotDone={toggleBatchLotDone}
          onOpenShoppingCycle={handleOpenShoppingCycle}
        />
      )}

      {/* Tab 3: Cumpărături (Anti-risipă 2×/săptămână: Duminică L–Mi | Miercuri J–D) */}
      {tab === 'shopping' && (
        <NutritionShoppingTab
          selectedWeek={selectedWeek}
          activeCycle={shoppingCycle}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onSelectCycle={setShoppingCycle}
          onChangeLotServings={setLotServings}
          onToggleShoppingItem={toggleShoppingItem}
          onResetShoppingChecks={resetShoppingChecks}
          onAddManualItem={addManualShoppingItem}
          onToggleManualItem={toggleManualShoppingItem}
          onRemoveManualItem={removeManualShoppingItem}
        />
      )}

      {/* Tab 4: Planul pe 1 An (52 Săptămâni — Fix) */}
      {tab === 'plan' && (
        <NutritionAnnualPlanTab
          selectedWeek={selectedWeek}
          currentWeekNum={currentWeekNum}
          currentDayKey={currentDayKey}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onChangeLotServings={setLotServings}
          onChangeFastMealServings={setFastMealServings}
          onOpenBatchCycle={handleOpenBatchCycle}
          onOpenShoppingCycle={handleOpenShoppingCycle}
        />
      )}

      {/* Tab 5: Farmacia din Bucătărie (Condimente, Reguli & Profil Lipidic LDL) */}
      {tab === 'pharmacy' && (
        <NutritionPharmacyTab
          activeDate={activeDate}
          season={currentSeason}
          measurements={state.measurements}
          onAddMeasurement={addMeasurement}
        />
      )}
    </div>
  );
};
