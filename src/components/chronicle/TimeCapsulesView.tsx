import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Lock,
  MailOpen,
  ScrollText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { addDaysISO, daysBetweenISO } from '../../engine/cityEngine';
import type { TimeCapsuleLetter } from '../../types/cronica';

const SEAL_STYLES: Record<
  TimeCapsuleLetter['sealColor'],
  { label: string; bg: string; ring: string; dark: string }
> = {
  crimson: { label: 'Roșu', bg: '#C2524B', ring: '#FF6961', dark: '#C02820' },
  gold: { label: 'Portocaliu', bg: '#C78A42', ring: '#E3AA64', dark: '#8D5C21' },
  forest: { label: 'Verde', bg: '#4E9671', ring: '#63DA81', dark: '#2D6A4E' },
  royal: { label: 'Albastru', bg: '#3B7A69', ring: '#5AC8FA', dark: '#005EC4' },
};

const WaxSealEmblem: React.FC<{
  color: TimeCapsuleLetter['sealColor'];
  cracking?: boolean;
  ready?: boolean;
}> = ({ color, cracking, ready }) => {
  const s = SEAL_STYLES[color] || SEAL_STYLES.crimson;
  return (
    <div
      className={`relative flex h-14 w-14 items-center justify-center ${
        cracking ? 'animate-wax-crack' : ready ? 'animate-float-slow' : ''
      }`}
    >
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_4px_6px_rgba(30,15,8,0.45)]" aria-hidden="true">
        {/* Irregular organic hand-pressed wax seal silhouette */}
        <path
          d="M32 5 C41 4, 52 9, 56 18 C61 27, 60 40, 54 48 C48 56, 38 60, 28 59 C18 58, 9 52, 6 42 C3 32, 6 20, 13 13 C19 7, 25 6, 32 5 Z"
          fill={s.bg}
          stroke={s.dark}
          strokeWidth="2"
        />
        <circle cx="32" cy="32" r="20" fill="none" stroke={s.ring} strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="32" cy="32" r="15" fill={s.dark} opacity="0.35" />
        {/* Medieval crown/crest inside seal */}
        <path
          d="M23 36 L25 26 L30 30 L32 23 L34 30 L39 26 L41 36 Z"
          fill="#F9E6BC"
          opacity="0.92"
        />
      </svg>
    </div>
  );
};

export const TimeCapsulesView: React.FC = () => {
  const { state, city, todayISO, addTimeCapsule, unsealTimeCapsule, deleteTimeCapsule } = useCronica();

  const [title, setTitle] = useState('');
  const [unlockDate, setUnlockDate] = useState(() => addDaysISO(todayISO, 180));
  const [sealColor, setSealColor] = useState<TimeCapsuleLetter['sealColor']>('crimson');
  const [body, setBody] = useState('');

  // Track which capsule is actively playing the wax-seal crack animation!
  const [crackingId, setCrackingId] = useState<string | null>(null);
  const [justOpenedId, setJustOpenedId] = useState<string | null>(null);

  const capsules = state.timeCapsules || [];

  const { readyList, sealedList, openedList } = useMemo(() => {
    const ready: TimeCapsuleLetter[] = [];
    const sealed: TimeCapsuleLetter[] = [];
    const opened: TimeCapsuleLetter[] = [];
    for (const c of capsules) {
      if (c.openedAt) opened.push(c);
      else if (c.unlockDate <= todayISO) ready.push(c);
      else sealed.push(c);
    }
    return { readyList: ready, sealedList: sealed, openedList: opened };
  }, [capsules, todayISO]);

  const handleSealLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addTimeCapsule({
      title: title.trim(),
      unlockDate: unlockDate || addDaysISO(todayISO, 30),
      body: body.trim(),
      sealColor,
    });
    setTitle('');
    setBody('');
  };

  const handleBreakSeal = (id: string) => {
    if (crackingId) return;
    setCrackingId(id);
    window.setTimeout(() => {
      unsealTimeCapsule(id);
      setCrackingId(null);
      setJustOpenedId(id);
    }, 820);
  };

  const createInstantDemoLetter = () => {
    addTimeCapsule({
      title: 'Scrisoare de Test — Desigilare Instant',
      unlockDate: todayISO,
      sealColor: 'gold',
      body: `Salut, eu cel din viitor! Aceasta este o scrisoare demonstrativă ca să testezi momentul în care deschizi o capsulă după 6 luni sau 1 an. Când o scrii pe cea reală, notează exact de ce ai pornit această schimbare și cum te simți!`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Intro Banner */}
      <div className="rounded-2xl border border-[#D3CEC2] bg-gradient-to-br from-[#EFE3CC] to-[#E6D4B2] p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#3B7A69]">
              <ScrollText className="h-3.5 w-3.5" /> Capsule ale Timpului
            </div>
            <h3 className="mt-0.5 font-display text-sm font-bold text-[#1E2623]">
              Scrisori către Viitor
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#606B66]">
              Scrie azi un mesaj sincer către tine peste 30 de zile, 6 luni sau 1 an. Capsula rămâne{' '}
              <strong>blocată</strong> până la data aleasă și salvează progresul tău de azi ca să
              compari <em>„Tu atunci vs. Tu acum”</em>!
            </p>
          </div>
        </div>
      </div>

      {/* 1. READY TO UNSEAL (Golden Glowing Envelopes!) */}
      {readyList.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A6A2C]">
            <Sparkles className="h-4 w-4 text-[#D49A3A]" /> Gata de Desigilat ({readyList.length})
          </div>
          {readyList.map((c) => {
            const isCracking = crackingId === c.id;
            return (
              <div
                key={c.id}
                className="relative overflow-hidden rounded-2xl border border-[#3B7A69]/30 bg-[#EAF2EF] p-4 shadow-sm"
              >
                <div className="relative flex items-center gap-3.5">
                  <WaxSealEmblem color={c.sealColor} cracking={isCracking} ready />
                  <div className="min-w-0 flex-1">
                    <span className="rounded-full bg-[#2D6A4E] px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                      Deblocată · {c.unlockDate}
                    </span>
                    <h4 className="mt-1 font-display text-sm font-bold text-[#1E2623]">{c.title}</h4>
                    <div className="text-[11px] text-[#606B66] tabular-nums">
                      Scrisă pe {c.writtenAt} · Atunci: {c.snapshot.streak}z streak · {c.snapshot.weightKg} kg
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isCracking}
                    onClick={() => handleBreakSeal(c.id)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B7A69] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#2E6455] active:scale-95 disabled:opacity-70"
                  >
                    <MailOpen className="h-4 w-4" />
                    {isCracking ? 'Se deschide capsula...' : 'Deschide Capsula'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTimeCapsule(c.id)}
                    className="rounded-xl p-2 text-[#8C7B68] hover:text-[#C2524B]"
                    aria-label="Șterge scrisoarea"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. COMPOSE NEW SEALED LETTER */}
      <form
        onSubmit={handleSealLetter}
        className="space-y-2.5 rounded-2xl border border-[#E4DFD4] bg-[#EFECE4] p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1E2623]">Sigilează o Scrisoare Nouă</span>
          {capsules.length === 0 && (
            <button
              type="button"
              onClick={createInstantDemoLetter}
              className="rounded-lg bg-[#E4DFD4] px-2 py-1 text-[10px] font-bold text-[#3B4540] hover:bg-[#D5C3A2]"
            >
              + Testează desigilarea
            </button>
          )}
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ex. De ce pornesc schimbarea pe 4 ianuarie 2027..."
          className="w-full rounded-xl border border-[#D3CEC2] bg-white px-3 py-2 text-xs font-semibold text-[#1E2623]"
        />

        {/* Quick Unlock Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#606B66]">
            <span>Data Desigilării</span>
            <input
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              className="rounded-lg border border-[#D3CEC2] bg-white px-2 py-0.5 text-[11px] font-bold text-[#1E2623] tabular-nums"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { label: '+30 zile', date: addDaysISO(todayISO, 30) },
              { label: '4 Iul 2027 (6 Luni)', date: '2027-07-04' },
              { label: '31 Dec 2027', date: '2027-12-31' },
              { label: '+1 An', date: addDaysISO(todayISO, 365) },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setUnlockDate(p.date)}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  unlockDate === p.date
                    ? 'bg-[#1E2925] text-[#E3AA64]'
                    : 'bg-[#FFFFFF] text-[#606B66] hover:bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Wax Seal Color Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase text-[#606B66]">Culoare:</span>
          {(Object.keys(SEAL_STYLES) as TimeCapsuleLetter['sealColor'][]).map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setSealColor(col)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                sealColor === col
                  ? 'border-[#1E2623] bg-white text-[#1E2623] shadow-2xs'
                  : 'border-transparent bg-[#E4DFD4] text-[#606B66]'
              }`}
            >
              <span
                style={{ backgroundColor: SEAL_STYLES[col].bg }}
                className="h-2.5 w-2.5 rounded-full"
              />
              {SEAL_STYLES[col].label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Dragă eu din viitor, azi simt că... Îmi promit că... Unde sper să fim când deschizi această scrisoare..."
          className="w-full rounded-xl border border-[#D3CEC2] bg-white px-3 py-2 font-serif-editorial text-sm leading-relaxed text-[#1E2623]"
        />

        {/* Auto-Captured Today Snapshot Preview */}
        <div className="rounded-xl bg-[#FFFFFF] px-3 py-2 text-[10px] text-[#606B66] tabular-nums">
          <strong>Amprenta salvată:</strong> {city.stats.latestWeightKg} kg · Streak {city.currentStreak}z ·{' '}
          {city.stats.totalWorkouts} antrenamente · {city.stats.totalPagesRead} pagini citite
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#3B7A69] py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#2E6455]"
        >
          <Lock className="h-3.5 w-3.5" /> Salvează Capsula ({unlockDate})
        </button>
      </form>

      {/* 3. LOCKED / WAITING SEALED LETTERS */}
      {sealedList.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#606B66]">
            Sigilate în Așteptare ({sealedList.length})
          </div>
          {sealedList.map((c) => {
            const daysLeft = Math.max(1, daysBetweenISO(todayISO, c.unlockDate));
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-3.5"
              >
                <WaxSealEmblem color={c.sealColor} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#3B7A69] tabular-nums">
                    <Lock className="h-3 w-3" /> Se deblochează peste {daysLeft}{' '}
                    {daysLeft === 1 ? 'zi' : 'zile'}
                  </div>
                  <h4 className="truncate font-display text-sm font-bold text-[#1E2623]">{c.title}</h4>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#606B66] tabular-nums">
                    <span className="inline-flex items-center gap-0.5">
                      <Calendar className="h-3 w-3" /> {c.writtenAt} → {c.unlockDate}
                    </span>
                    <span>
                      · Atunci: {c.snapshot.streak}z streak, {c.snapshot.weightKg} kg
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTimeCapsule(c.id)}
                  className="p-1 text-[#A49482] hover:text-[#C2524B]"
                  aria-label="Șterge scrisoarea"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. OPENED LETTERS ARCHIVE ("Tu Atunci vs. Tu Acum") */}
      {openedList.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4E]">
            <CheckCircle2 className="h-4 w-4" /> Arhiva Scrisorilor Desigilate ({openedList.length})
          </div>
          {openedList.map((c) => {
            const weightDelta = Number((city.stats.latestWeightKg - c.snapshot.weightKg).toFixed(1));
            const thDelta = city.townHallLevel - c.snapshot.townHallLevel;
            return (
              <article
                key={c.id}
                className={`rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-4 shadow-2xs ${
                  justOpenedId === c.id ? 'animate-parchment-unfold ring-2 ring-[#3B7A69]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-[#E4DFD4] pb-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[#3B7A69] tabular-nums">
                      Scrisă pe {c.writtenAt} · Deschisă pe {(c.openedAt || todayISO).slice(0, 10)}
                    </div>
                    <h4 className="mt-0.5 font-display text-sm font-bold text-[#1E2623]">{c.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTimeCapsule(c.id)}
                    className="p-1 text-[#848F8A] hover:text-[#C2524B]"
                    aria-label="Șterge scrisoarea"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Letter Body */}
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#3B4540]">
                  {c.body}
                </p>

                {/* Then vs Now Comparison Strip */}
                <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EFECE4] p-2.5 text-center text-[10px] tabular-nums">
                  <div>
                    <div className="font-bold uppercase text-[#606B66]">Streak</div>
                    <div className="mt-0.5 font-bold text-[#1E2623]">
                      {c.snapshot.streak}z → {city.currentStreak}z
                      {thDelta > 0 && <span className="ml-1 text-[#2D6A4E]">(↑)</span>}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold uppercase text-[#606B66]">Greutate</div>
                    <div className="mt-0.5 font-bold text-[#1E2623]">
                      {c.snapshot.weightKg} → {city.stats.latestWeightKg} kg
                      {weightDelta !== 0 && (
                        <span className={`ml-1 ${weightDelta < 0 ? 'text-[#2D6A4E]' : 'text-[#8A5434]'}`}>
                          ({weightDelta > 0 ? `+${weightDelta}` : weightDelta})
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold uppercase text-[#606B66]">Pagini Citite</div>
                    <div className="mt-0.5 font-bold text-[#1E2623]">
                      {c.snapshot.totalPagesRead} → {city.stats.totalPagesRead}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
