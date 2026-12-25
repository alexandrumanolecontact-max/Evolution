import React, { useEffect, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import type { LoggedMealNutrition } from '../../types/cronica';

export type CustomMealTargetKey =
  | 'extra'
  | 'nut_mic_dejun'
  | 'nut_pranz'
  | 'nut_gustare'
  | 'nut_cina';

interface CustomMealFormProps {
  initialTargetKey?: CustomMealTargetKey;
  initialMeal?: {
    entryKey: string;
    meal: LoggedMealNutrition;
  } | null;
  recentPresets?: LoggedMealNutrition[];
  onSave: (entry: {
    title: string;
    targetSlotKey: CustomMealTargetKey;
    kcal: number;
    proteina: number;
    carbohidrati: number;
    grasimiTotale: number;
    grasimiSaturate: number;
    fibre: number;
    existingEntryKey?: string;
  }) => void;
  onCancel: () => void;
}

const TARGET_OPTIONS: { key: CustomMealTargetKey; label: string }[] = [
  { key: 'extra', label: 'În plus' },
  { key: 'nut_mic_dejun', label: 'În loc Mic Dejun' },
  { key: 'nut_pranz', label: 'În loc Prânz' },
  { key: 'nut_gustare', label: 'În loc Gustare' },
  { key: 'nut_cina', label: 'În loc Cină' },
];

export const CustomMealForm: React.FC<CustomMealFormProps> = ({
  initialTargetKey = 'extra',
  initialMeal = null,
  recentPresets = [],
  onSave,
  onCancel,
}) => {
  const [targetSlotKey, setTargetSlotKey] = useState<CustomMealTargetKey>(initialTargetKey);
  const [title, setTitle] = useState(initialMeal?.meal.title || '');
  const [kcal, setKcal] = useState(initialMeal ? String(initialMeal.meal.kcal || '') : '');
  const [proteina, setProteina] = useState(initialMeal ? String(initialMeal.meal.proteina || '') : '');
  const [carbohidrati, setCarbohidrati] = useState(
    initialMeal?.meal.carbohidrati ? String(initialMeal.meal.carbohidrati) : ''
  );
  const [grasimiTotale, setGrasimiTotale] = useState(
    initialMeal?.meal.grasimiTotale ? String(initialMeal.meal.grasimiTotale) : ''
  );
  const [grasimiSaturate, setGrasimiSaturate] = useState(
    initialMeal ? String(initialMeal.meal.grasimiSaturate || '') : ''
  );
  const [fibre, setFibre] = useState(initialMeal?.meal.fibre ? String(initialMeal.meal.fibre) : '');

  useEffect(() => {
    setTargetSlotKey(initialTargetKey);
  }, [initialTargetKey]);

  useEffect(() => {
    if (initialMeal) {
      setTitle(initialMeal.meal.title || '');
      setKcal(initialMeal.meal.kcal ? String(initialMeal.meal.kcal) : '');
      setProteina(initialMeal.meal.proteina ? String(initialMeal.meal.proteina) : '');
      setCarbohidrati(initialMeal.meal.carbohidrati ? String(initialMeal.meal.carbohidrati) : '');
      setGrasimiTotale(initialMeal.meal.grasimiTotale ? String(initialMeal.meal.grasimiTotale) : '');
      setGrasimiSaturate(initialMeal.meal.grasimiSaturate ? String(initialMeal.meal.grasimiSaturate) : '');
      setFibre(initialMeal.meal.fibre ? String(initialMeal.meal.fibre) : '');
    }
  }, [initialMeal]);

  const applyPreset = (preset: LoggedMealNutrition) => {
    setTitle(preset.title);
    setKcal(preset.kcal ? String(preset.kcal) : '');
    setProteina(preset.proteina ? String(preset.proteina) : '');
    setCarbohidrati(preset.carbohidrati ? String(preset.carbohidrati) : '');
    setGrasimiTotale(preset.grasimiTotale ? String(preset.grasimiTotale) : '');
    setGrasimiSaturate(preset.grasimiSaturate ? String(preset.grasimiSaturate) : '');
    setFibre(preset.fibre ? String(preset.fibre) : '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      targetSlotKey,
      kcal: Number(kcal) || 0,
      proteina: Number(proteina) || 0,
      carbohidrati: Number(carbohidrati) || 0,
      grasimiTotale: Number(grasimiTotale) || 0,
      grasimiSaturate: Number(grasimiSaturate) || 0,
      fibre: Number(fibre) || 0,
      existingEntryKey: initialMeal?.entryKey,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-[#3B7A69]/25 bg-[#F4F2EC]/80 p-3.5 dark:border-[#68B59E]/25 dark:bg-[#132630]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#1E2623] dark:text-white">
          {initialMeal ? 'Editează masa introdusă manual' : 'Adaugă ce ai mâncat azi'}
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="flex h-6 w-6 items-center justify-center rounded-full bg-black/[0.06] text-[#606B66] hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]"
          aria-label="Închide formular"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 1-Tap Recent Custom Meal Presets */}
      {!initialMeal && recentPresets.length > 0 && (
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#606B66] dark:text-[#9CB8B1]">
            <Sparkles className="h-3 w-3 text-[#E09132]" />
            Folosite recent (1 tap)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentPresets.slice(0, 5).map((p) => (
              <button
                key={`${p.title}-${p.kcal}`}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-full border border-[#2E856E]/22 bg-white/85 px-2.5 py-1 text-[10.5px] font-semibold text-[#1E2623] transition hover:border-[#2E856E] active:scale-95 dark:border-[#52D1AA]/25 dark:bg-[#102029] dark:text-[#D9ECE6]"
              >
                {p.title}{' '}
                <span className="text-[#7D8984] tabular-nums">({p.kcal} kcal)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode pills: Extra vs Replace planned meal (locked to current mode when editing an extra entry) */}
      {!initialMeal && (
        <div className="flex flex-wrap gap-1.5">
          {TARGET_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setTargetSlotKey(opt.key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                targetSlotKey === opt.key
                  ? 'bg-[#3B7A69] text-white'
                  : 'bg-white/85 text-[#606B66] hover:text-[#1E2623] dark:bg-[#102029] dark:text-[#9CB8B1]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Meal Name */}
      <input
        type="text"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Ce ai mâncat? (ex. Ciorbă + friptură în vizită, 2 felii pizza...)"
        className="w-full rounded-xl border border-[#D3CEC2] bg-white px-3 py-2 text-xs font-medium text-[#1E2623] outline-none focus:border-[#3B7A69] dark:border-white/15 dark:bg-[#102029] dark:text-white"
      />

      {/* Primary Macros: Kcal, Protein, Sat Fat */}
      <div className="grid grid-cols-3 gap-2">
        <label className="block rounded-xl bg-white/90 px-2.5 py-1.5 dark:bg-[#102029]">
          <span className="block text-[10px] font-semibold text-[#606B66] dark:text-[#9CB8B1]">
            Calorii (kcal)
          </span>
          <input
            type="number"
            min={0}
            max={5000}
            step={1}
            value={kcal}
            onChange={(e) => setKcal(e.target.value)}
            placeholder="ex. 550"
            className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#1E2623] outline-none tabular-nums dark:text-white"
          />
        </label>
        <label className="block rounded-xl bg-white/90 px-2.5 py-1.5 dark:bg-[#102029]">
          <span className="block text-[10px] font-semibold text-[#2D6A4E] dark:text-[#72C198]">
            Proteină (g)
          </span>
          <input
            type="number"
            min={0}
            max={300}
            step="0.5"
            value={proteina}
            onChange={(e) => setProteina(e.target.value)}
            placeholder="ex. 32"
            className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#1E2623] outline-none tabular-nums dark:text-white"
          />
        </label>
        <label className="block rounded-xl bg-white/90 px-2.5 py-1.5 dark:bg-[#102029]">
          <span className="block text-[10px] font-semibold text-[#8D5C21] dark:text-[#F2B05C]">
            Gr. sat. (g)
          </span>
          <input
            type="number"
            min={0}
            max={150}
            step="0.5"
            value={grasimiSaturate}
            onChange={(e) => setGrasimiSaturate(e.target.value)}
            placeholder="ex. 6"
            className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#1E2623] outline-none tabular-nums dark:text-white"
          />
        </label>
      </div>

      {/* Secondary Optional Macros: Carbs, Total Fat, Fiber */}
      <div className="grid grid-cols-3 gap-2">
        <label className="block rounded-xl bg-white/75 px-2.5 py-1.5 dark:bg-[#102029]/80">
          <span className="block text-[10px] font-medium text-[#848F8A]">Carbs (g)</span>
          <input
            type="number"
            min={0}
            max={500}
            step="0.5"
            value={carbohidrati}
            onChange={(e) => setCarbohidrati(e.target.value)}
            placeholder="opțional"
            className="mt-0.5 w-full bg-transparent text-xs font-semibold text-[#1E2623] outline-none tabular-nums dark:text-white"
          />
        </label>
        <label className="block rounded-xl bg-white/75 px-2.5 py-1.5 dark:bg-[#102029]/80">
          <span className="block text-[10px] font-medium text-[#848F8A]">Grăsimi (g)</span>
          <input
            type="number"
            min={0}
            max={300}
            step="0.5"
            value={grasimiTotale}
            onChange={(e) => setGrasimiTotale(e.target.value)}
            placeholder="opțional"
            className="mt-0.5 w-full bg-transparent text-xs font-semibold text-[#1E2623] outline-none tabular-nums dark:text-white"
          />
        </label>
        <label className="block rounded-xl bg-white/75 px-2.5 py-1.5 dark:bg-[#102029]/80">
          <span className="block text-[10px] font-medium text-[#848F8A]">Fibre (g)</span>
          <input
            type="number"
            min={0}
            max={150}
            step="0.5"
            value={fibre}
            onChange={(e) => setFibre(e.target.value)}
            placeholder="opțional"
            className="mt-0.5 w-full bg-transparent text-xs font-semibold text-[#1E2623] outline-none tabular-nums dark:text-white"
          />
        </label>
      </div>

      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="submit"
          disabled={!title.trim()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B7A69] py-2 text-xs font-semibold text-white transition hover:bg-[#2E6455] active:scale-[0.98] disabled:opacity-45"
        >
          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          {initialMeal
            ? 'Actualizează masa'
            : `Salvează ${Number(kcal) > 0 ? `(+${Math.round(Number(kcal))} kcal)` : 'masa'}`}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full bg-black/[0.05] px-3.5 py-2 text-xs font-medium text-[#606B66] dark:bg-white/10 dark:text-[#CFD7D2]"
        >
          Anulează
        </button>
      </div>
    </form>
  );
};
