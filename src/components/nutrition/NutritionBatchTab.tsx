import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flame,
  Refrigerator,
  ShoppingBasket,
} from 'lucide-react';
import {
  buildBatchLotGeminiPrompt,
  computeCycleBatchPlans,
  formatQuantity,
  getRotationWeekId,
  getRotationWeekPlan,
  getSeasonForWeek,
  getWeekDateRangeLabel,
} from '../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../lib/nutritionStorage';
import type {
  AggregatedIngredient,
  CycleBatchPlan,
  CycleId,
  NutritionPreferencesState,
} from '../../types/nutrition';

interface NutritionBatchTabProps {
  selectedWeek: number;
  highlightedCycle?: CycleId | null;
  year: number;
  prefs: NutritionPreferencesState;
  onSelectWeek: (weekNum: number) => void;
  onChangeLotServings: (weekNum: number, cycle: CycleId, servings: 1 | 2) => void;
  onToggleBatchLotDone: (weekNum: number, cycle: CycleId) => void;
  onOpenShoppingCycle: (weekNum: number, cycle: CycleId) => void;
}

const PotIngredientBox: React.FC<{
  title: string;
  items: AggregatedIngredient[];
  accent: string;
}> = ({ title, items, accent }) => {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-[#E5E5EA] bg-white/90 p-2.5">
      <div className={`mb-1.5 text-[10px] font-extrabold uppercase tracking-wider ${accent}`}>
        {title}
      </div>
      <ul className="divide-y divide-[#EFE5D1]">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex items-baseline justify-between gap-2 py-1 text-[11.5px]"
          >
            <span className="text-[#3B3128]">{item.name}</span>
            <span className="shrink-0 font-extrabold text-[#1C1C1E] tabular-nums">
              {formatQuantity(item.quantity, item.unit)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const NutritionBatchTab: React.FC<NutritionBatchTabProps> = ({
  selectedWeek,
  highlightedCycle = null,
  year,
  prefs,
  onSelectWeek,
  onChangeLotServings,
  onToggleBatchLotDone,
  onOpenShoppingCycle,
}) => {
  const [copiedCycle, setCopiedCycle] = useState<CycleId | null>(null);

  const season = useMemo(() => getSeasonForWeek(selectedWeek, year), [selectedWeek, year]);
  const rotationPlan = useMemo(() => getRotationWeekPlan(selectedWeek), [selectedWeek]);
  const [lotA, lotB] = useMemo(
    () => computeCycleBatchPlans(selectedWeek, prefs, season),
    [selectedWeek, prefs, season]
  );

  const lots: CycleBatchPlan[] = [lotA, lotB];

  const handleCopyLot = async (lot: CycleBatchPlan) => {
    const ok = await copyTextToClipboard(buildBatchLotGeminiPrompt(lot, season));
    if (ok) {
      setCopiedCycle(lot.cycle);
      window.setTimeout(() => setCopiedCycle(null), 2000);
    }
  };

  return (
    <div className="space-y-3">
      {/* Week Header */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#D1D1D6] bg-[#F2F2F7] px-3 py-2.5">
        <button
          type="button"
          disabled={selectedWeek <= 1}
          onClick={() => onSelectWeek(Math.max(1, selectedWeek - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D1D1D6] bg-white text-[#1C1C1E] disabled:opacity-40"
          aria-label="Săptămâna anterioară"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <div className="text-xs font-extrabold text-[#1C1C1E]">
            Gătit (Batch) · Săptămâna {selectedWeek}/52 · Ciclul S{getRotationWeekId(selectedWeek)}
          </div>
          <div className="text-[10.5px] font-medium text-[#6E6E73]">
            {rotationPlan.nume} ({getWeekDateRangeLabel(selectedWeek, year)}) · {season.nume}
          </div>
        </div>
        <button
          type="button"
          disabled={selectedWeek >= 52}
          onClick={() => onSelectWeek(Math.min(52, selectedWeek + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D1D1D6] bg-white text-[#1C1C1E] disabled:opacity-40"
          aria-label="Săptămâna următoare"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Zero-Decision Rule Explanation */}
      <div className="rounded-xl border border-[#FF9500]/50 bg-[#FCF4E1] px-3 py-2 text-[11px] leading-relaxed text-[#61451B]">
        <ChefHat className="mr-1 inline h-3.5 w-3.5 text-[#007AFF]" />
        <strong>1 singur fel per sesiune:</strong> gătești Duminică (Lot A, 3 zile) și Miercuri
        seara (Lot B, 4 zile). Schimbarea pe <strong>2 pers</strong> dublează automat oala și Lista
        de Cumpărături aferentă.
      </div>

      {/* Exact 2 Sessions: Lot A & Lot B */}
      {lots.map((lot) => {
        const isHighlighted = highlightedCycle === lot.cycle;
        return (
          <div
            key={lot.cycle}
            className={`rounded-2xl border p-3.5 transition ${
              lot.isCooked
                ? 'border-[#248A3D]/60 bg-[#EBF5EE]'
                : isHighlighted
                  ? 'border-[#007AFF] bg-[#FDF6E6] ring-2 ring-[#007AFF]/50'
                  : 'border-[#FF9500]/65 bg-[#FFFFFF]'
            }`}
          >
            {/* Header row: Lot badge + Cook day + Per-Lot [1 pers | 2 pers] toggle */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#007AFF] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    <Flame className="h-3 w-3" /> {lot.lotLabel} · {lot.cookDayLabel}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#6E6E73]">
                    <Clock className="h-3 w-3" /> ~{lot.meal.timpMinute} min
                  </span>
                  <span className="rounded-full bg-[#F2F2F7] px-2 py-0.5 text-[10px] font-extrabold text-[#5E3A0E] tabular-nums">
                    {lot.totalPortions} porții
                  </span>
                </div>

                <h4 className="mt-1.5 font-display text-[15px] font-extrabold leading-snug text-[#1C1C1E]">
                  {lot.meal.titlu}
                </h4>
                <p className="mt-0.5 text-[11px] text-[#6E6E73]">
                  Acoperă prânzul pentru: <strong>{lot.daysLabel}</strong> ({lot.daysCount} zile ×{' '}
                  {lot.servings} pers.)
                </p>
              </div>

              {/* Per-Lot 1 pers / 2 pers selector */}
              <div className="flex shrink-0 items-center rounded-xl border border-[#D1D1D6] bg-white p-0.5">
                {([1, 2] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onChangeLotServings(selectedWeek, lot.cycle, n)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                      lot.servings === n
                        ? n === 2
                          ? 'bg-[#007AFF] text-white shadow-xs'
                          : 'bg-[#1C1C1E] text-[#FFFFFF] shadow-xs'
                        : 'text-[#6E6E73] hover:text-[#1C1C1E]'
                    }`}
                  >
                    {n === 1 ? `1 pers (${lot.daysCount})` : `2 pers (${lot.daysCount * 2})`}
                  </button>
                ))}
              </div>
            </div>

            {/* Checkbox "Am gătit Lotul" */}
            <button
              type="button"
              onClick={() => onToggleBatchLotDone(selectedWeek, lot.cycle)}
              className={`mt-2.5 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition ${
                lot.isCooked
                  ? 'border-[#248A3D] bg-[#248A3D] text-white'
                  : 'border-[#D1D1D6] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]'
              }`}
            >
              <span className="flex items-center gap-2">
                {lot.isCooked ? (
                  <Refrigerator className="h-4 w-4 shrink-0" />
                ) : (
                  <Check className="h-4 w-4 shrink-0 text-[#248A3D]" />
                )}
                {lot.isCooked
                  ? `Gătit & gata în frigider ✓ (${lot.daysLabel})`
                  : `Bifează când termini: Am gătit ${lot.lotLabel}`}
              </span>
              <span className="text-[10px] font-bold opacity-85">
                {lot.isCooked ? 'Activ pe zile' : 'Pornește badge'}
              </span>
            </button>

            {/* Visual description of dish */}
            <p className="mt-2.5 rounded-xl border border-[#E5E5EA] bg-white/80 px-2.5 py-2 text-[11.5px] leading-relaxed text-[#4C4035]">
              {lot.meal.descriereVizuala}
            </p>

            {/* Total Pot/Pan Ingredients */}
            <div className="mt-2.5">
              <div className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E6E73]">
                Total ingrediente de pus în oală / tavă ({lot.totalPortions} porții)
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <PotIngredientBox
                  title="Carne & Proteină"
                  items={lot.meats}
                  accent="text-[#D70040]"
                />
                <PotIngredientBox
                  title="Garnitură & Bază"
                  items={lot.sidesAndBase}
                  accent="text-[#7A561E]"
                />
                <PotIngredientBox
                  title="Legume"
                  items={lot.vegetables}
                  accent="text-[#2E6340]"
                />
              </div>
            </div>

            {/* Spices */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-bold uppercase text-[#6E6E73]">Condimente:</span>
              {lot.meal.condimente.map((sp, i) => (
                <span
                  key={i}
                  className="rounded-full border border-[#DECFA8] bg-white px-2 py-0.5 text-[10px] font-medium text-[#5A462B]"
                >
                  {sp}
                </span>
              ))}
            </div>

            {/* Bottom Action Bar: Copy Recipe for Gemini + Open Matching Shopping List */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5EA] pt-2.5">
              <button
                type="button"
                onClick={() => onOpenShoppingCycle(selectedWeek, lot.cycle)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#248A3D]/40 bg-[#EBF5EE] px-2.5 py-1.5 text-[11px] font-bold text-[#244A31] hover:bg-[#EBF5EE]"
              >
                <ShoppingBasket className="h-3.5 w-3.5" />
                Lista de {lot.cycle === 'A' ? 'Duminică' : 'Miercuri'}
              </button>

              <button
                type="button"
                onClick={() => handleCopyLot(lot)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  copiedCycle === lot.cycle
                    ? 'border-[#248A3D] bg-[#248A3D] text-white'
                    : 'border-[#D1D1D6] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]'
                }`}
              >
                {copiedCycle === lot.cycle ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copiat ✓
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#007AFF]" /> Copiază pt. Gemini (
                    {lot.totalPortions} porții)
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
