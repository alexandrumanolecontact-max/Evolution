import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  HeartPulse,
  Leaf,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DIGESTIVE_SAFETY_RULES } from '../../data/biblia2027';
import {
  DIGESTIVE_RULES_52W,
  SPICE_PHARMACY,
} from '../../engine/nutritionEngine';
import type { BodyMeasurement } from '../../types/cronica';
import type { SeasonRecord } from '../../types/nutrition';

interface NutritionPharmacyTabProps {
  activeDate: string;
  season: SeasonRecord;
  measurements: BodyMeasurement[];
  onAddMeasurement: (entry: Omit<BodyMeasurement, 'id'>) => void;
}

export const NutritionPharmacyTab: React.FC<NutritionPharmacyTabProps> = ({
  activeDate,
  season,
  measurements,
  onAddMeasurement,
}) => {
  const [ldlVal, setLdlVal] = useState('');
  const [totalCholVal, setTotalCholVal] = useState('');
  const [hdlVal, setHdlVal] = useState('');
  const [trigVal, setTrigVal] = useState('');
  const [labNote, setLabNote] = useState('');

  const lipidHistory = useMemo(
    () => measurements.filter((m) => m.ldlCholesterol || m.totalCholesterol),
    [measurements]
  );

  const handleSaveLipids = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ldlVal && !totalCholVal) return;
    onAddMeasurement({
      date: activeDate,
      ldlCholesterol: ldlVal ? Number(ldlVal) : undefined,
      totalCholesterol: totalCholVal ? Number(totalCholVal) : undefined,
      hdlCholesterol: hdlVal ? Number(hdlVal) : undefined,
      triglycerides: trigVal ? Number(trigVal) : undefined,
      notes: labNote || 'Profil lipidic înregistrat în Farmacia din Bucătărie',
    });
    setLdlVal('');
    setTotalCholVal('');
    setHdlVal('');
    setTrigVal('');
    setLabNote('');
  };

  return (
    <div className="space-y-4">
      {/* Digestive & Anti-LDL Safety Rules */}
      <div className="rounded-2xl border border-[#C67B4E]/55 bg-[#FFF4E5] p-3.5">
        <h4 className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#D70040]">
          <AlertTriangle className="h-4 w-4" /> Reguli de Siguranță Digestivă & Anti-LDL
        </h4>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#5A3724]">
          {DIGESTIVE_RULES_52W.map((rule, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D70040]" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>

        <div className="mt-3 rounded-xl border border-[#E6C7B3] bg-white/75 p-2.5 text-[11px] text-[#4C4035]">
          <div className="font-bold text-[#248A3D]">
            <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[#007AFF]" />
            Sezon activ ({season.nume}):
          </div>
          <div className="mt-0.5">
            <strong>Fructe:</strong> {season.fruct_sezon}
          </div>
          <div>
            <strong>Legume:</strong> {season.leguma_sezon}
          </div>
          <div className="mt-1 italic text-[#6E6E73]">{season.sfatSezon}</div>
        </div>
      </div>

      {/* Spice Pharmacy (10 Functional Greger Spices) */}
      <div className="space-y-2">
        <h4 className="flex items-center gap-1.5 px-0.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#248A3D]">
          <Leaf className="h-4 w-4" /> Farmacia din Bucătărie ({SPICE_PHARMACY.length} Condimente
          Greger)
        </h4>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SPICE_PHARMACY.map((sp) => (
            <div
              key={sp.nume}
              className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-extrabold text-[#1C1C1E]">{sp.nume}</div>
                <span className="shrink-0 rounded-full bg-[#EBF5EE] px-2 py-0.5 text-[10px] font-bold text-[#1E7E34]">
                  {sp.doza}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#4C4035]">{sp.beneficiu}</p>
              <div className="mt-1.5 text-[10.5px] font-semibold text-[#B25000]">
                La ce se folosește: <span className="font-normal text-[#6E6E73]">{sp.utilizare}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interzis 30 Zile (Anti-LDL) */}
      <div className="rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7] p-3.5">
        <h4 className="text-xs font-extrabold text-[#7A3528]">
          Evită strict (Menține grăsimile saturate sub 15–18 g/zi)
        </h4>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#524438]">
          {DIGESTIVE_SAFETY_RULES.forbidden30Days.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>

      {/* Preserved Cronica LDL Lipid Lab Logger */}
      <div className="space-y-2.5 border-t border-[#E5E5EA] pt-3">
        <h4 className="flex items-center gap-1.5 px-0.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#D70040]">
          <HeartPulse className="h-4 w-4" /> Profil Lipidic & Evoluție LDL
        </h4>

        <div className="rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] p-3 text-xs leading-relaxed text-[#4C4035]">
          Notează aici rezultatele analizelor de sânge (colesterolul inițial + retestarea la{' '}
          <strong>3 luni</strong> și <strong>6 luni</strong> — scăderea tipică așteptată la LDL este
          de <strong>15–25%</strong>).
        </div>

        <form
          onSubmit={handleSaveLipids}
          className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[11px] font-semibold text-[#6E6E73]">
                LDL Colesterol (mg/dL)
              </span>
              <input
                type="number"
                step="0.1"
                value={ldlVal}
                onChange={(e) => setLdlVal(e.target.value)}
                placeholder="ex. 155"
                className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-sm font-bold text-[#1C1C1E] tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#6E6E73]">Colesterol Total</span>
              <input
                type="number"
                step="0.1"
                value={totalCholVal}
                onChange={(e) => setTotalCholVal(e.target.value)}
                placeholder="ex. 235"
                className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-sm font-bold text-[#1C1C1E] tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#6E6E73]">HDL (bun)</span>
              <input
                type="number"
                step="0.1"
                value={hdlVal}
                onChange={(e) => setHdlVal(e.target.value)}
                placeholder="ex. 52"
                className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-sm font-bold text-[#1C1C1E] tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#6E6E73]">Trigliceride</span>
              <input
                type="number"
                step="0.1"
                value={trigVal}
                onChange={(e) => setTrigVal(e.target.value)}
                placeholder="ex. 120"
                className="mt-1 w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-sm font-bold text-[#1C1C1E] tabular-nums"
              />
            </label>
          </div>
          <input
            type="text"
            value={labNote}
            onChange={(e) => setLabNote(e.target.value)}
            placeholder="Notiță (ex. Analize inițiale / Retestare 3 luni Iași)..."
            className="w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-2 text-xs text-[#1C1C1E]"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#248A3D] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1E7E34]"
          >
            Salvează Profil Lipidic
          </button>
        </form>

        {lipidHistory.length > 0 && (
          <div className="space-y-2">
            {lipidHistory.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] p-3 text-xs"
              >
                <div className="flex items-center justify-between font-bold text-[#1C1C1E]">
                  <span>Analize — {m.date}</span>
                  {m.ldlCholesterol && (
                    <span className="rounded-full bg-[#F2F2F7] px-2.5 py-0.5 text-[#D70040] tabular-nums">
                      LDL: {m.ldlCholesterol} mg/dL
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-[#6E6E73] tabular-nums">
                  {m.totalCholesterol && <span>Total: {m.totalCholesterol}</span>}
                  {m.hdlCholesterol && <span>HDL: {m.hdlCholesterol}</span>}
                  {m.triglycerides && <span>Trigliceride: {m.triglycerides}</span>}
                </div>
                {m.notes && <p className="mt-1 italic text-[#6E6E73]">{m.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
