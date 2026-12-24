import type { CityComputation, CronicaState } from '../types/cronica';

export type MonumentKind = 'monument_heart' | 'monument_guild' | 'monument_tennis';

export interface CampaignStepProgress {
  label: string;
  currentText: string;
  percent: number;
  done: boolean;
}

export interface LegendaryCampaignStatus {
  id: 'clean_heart' | 'first_5_photo' | 'back_on_court';
  title: string;
  subtitle: string;
  horizonLabel: string;
  domain: 'apothecary' | 'guild' | 'barracks';
  rewardMonumentName: string;
  rewardMonumentKind: MonumentKind;
  rewardNote: string;
  /** Fixed prestigious monument coordinates on the 3200x1800 Grand Valley map once unlocked */
  mapAnchor: { xPct: number; yPct: number };
  overallPercent: number;
  completed: boolean;
  steps: CampaignStepProgress[];
}

export function computeLegendaryCampaigns(
  state: CronicaState,
  city: CityComputation
): LegendaryCampaignStatus[] {
  const logs = Object.values(state.dailyLogs);

  // 1. Campania „Inimă Curată” (90 zile anti-LDL + profil lipidic retestat)
  const cleanDays = city.stats.cleanDietDays;
  const gregerDays = logs.filter((l) => (l.gregerItems?.length || 0) >= 4).length;
  const lipidEntries = state.measurements.filter((m) => typeof m.ldlCholesterol === 'number');
  const lipidRetested = lipidEntries.length >= 2;
  const cleanPct = Math.min(100, Math.round((cleanDays / 90) * 100));
  const gregerPct = Math.min(100, Math.round((gregerDays / 60) * 100));
  const lipidPct = lipidRetested ? 100 : lipidEntries.length === 1 ? 50 : 0;
  const heartOverall = Math.round(cleanPct * 0.5 + gregerPct * 0.25 + lipidPct * 0.25);

  // 2. Campania „Ritm de Lucru · 3h/zi” (consecvență zilnică de lucru, fără proiect specific)
  const workByDate = new Map<string, number>();
  for (const s of state.deepWorkSessions) {
    workByDate.set(s.date, (workByDate.get(s.date) || 0) + s.durationMin);
  }
  const days3hWork = new Set<string>();
  for (const [date, mins] of workByDate.entries()) {
    if (mins >= 180) days3hWork.add(date);
  }
  for (const l of logs) {
    if (l.habits?.deep_work) days3hWork.add(l.date);
  }
  const days3hCount = days3hWork.size;
  const totalWorkHours = city.stats.totalDeepWorkHours;
  const days3hPct = Math.min(100, Math.round((days3hCount / 30) * 100));
  const hoursPct = Math.min(100, Math.round((totalWorkHours / 90) * 100));
  const guildOverall = Math.round(days3hPct * 0.55 + hoursPct * 0.45);

  // 3. Campania „Înapoi pe Teren” (32 antrenamente Lower pain-free + greutate țintă -> Teren Tenis)
  const painFreeLower = state.workouts.filter(
    (w) => (w.templateId === 'lower_a' || w.templateId === 'lower_b') && w.kneePainFree
  ).length;
  const lowerPct = Math.min(100, Math.round((painFreeLower / 32) * 100));
  const startKg = state.profile.startingWeightKg;
  const targetKg = state.profile.targetWeightKg;
  const latestKg = city.stats.latestWeightKg;
  const weightDrop = Math.max(0, startKg - latestKg);
  const weightGoal = Math.max(1, startKg - targetKg);
  const weightPct = Math.min(100, Math.round((weightDrop / weightGoal) * 100));
  const tennisOverall = Math.round(lowerPct * 0.65 + weightPct * 0.35);

  return [
    {
      id: 'clean_heart',
      title: 'Inimă Curată',
      subtitle: '90 zile protocol anti-LDL & digestie blândă + noul profil lipidic',
      horizonLabel: '90 zile · Nutriție',
      domain: 'apothecary',
      rewardMonumentName: 'Inimă Curată 90z',
      rewardMonumentKind: 'monument_heart',
      rewardNote: 'Deblochează distincția de sănătate cardiovasculară și profil lipidic optim',
      mapAnchor: { xPct: 73.5, yPct: 50.0 },
      overallPercent: heartOverall,
      completed: cleanDays >= 90 && lipidRetested,
      steps: [
        {
          label: 'Zile meniu curat anti-LDL (<15–18g gr. sat.)',
          currentText: `${cleanDays} / 90 zile`,
          percent: cleanPct,
          done: cleanDays >= 90,
        },
        {
          label: 'Zile cu ≥4 elemente Greger sigure (in, ovăz, fructe pădure)',
          currentText: `${gregerDays} / 60 zile`,
          percent: gregerPct,
          done: gregerDays >= 60,
        },
        {
          label: 'Profil lipidic inițial + retestare LDL la 3 luni',
          currentText: `${lipidEntries.length} / 2 analize LDL`,
          percent: lipidPct,
          done: lipidRetested,
        },
      ],
    },
    {
      id: 'first_5_photo',
      title: 'Ritm de Lucru · 3h/zi',
      subtitle: 'Construiește disciplina zilnică de 3 ore de lucru focusat, indiferent de proiect',
      horizonLabel: '60 zile · Lucru',
      domain: 'guild',
      rewardMonumentName: 'Disciplină 3h/zi',
      rewardMonumentKind: 'monument_guild',
      rewardNote: 'Consolidează un ritm stabil de lucru pe care îl poți aplica oricărui proiect alegi',
      mapAnchor: { xPct: 37.5, yPct: 71.5 },
      overallPercent: guildOverall,
      completed: days3hCount >= 30 && totalWorkHours >= 90,
      steps: [
        {
          label: 'Zile cu ținta de 3 ore de lucru completată',
          currentText: `${days3hCount} / 30 zile`,
          percent: days3hPct,
          done: days3hCount >= 30,
        },
        {
          label: 'Total ore de lucru focusat cumulate',
          currentText: `${totalWorkHours} / 90 ore`,
          percent: hoursPct,
          done: totalWorkHours >= 90,
        },
      ],
    },
    {
      id: 'back_on_court',
      title: 'Înapoi pe Terenul de Tenis',
      subtitle: 'Stabilizarea rotulelor + recompoziție corporală fără durere',
      horizonLabel: '120 zile · Sală',
      domain: 'barracks',
      rewardMonumentName: 'Pregătit pentru Tenis',
      rewardMonumentKind: 'monument_tennis',
      rewardNote: 'Confirmă stabilitatea genunchilor pentru revenirea completă pe teren',
      mapAnchor: { xPct: 33.5, yPct: 57.0 },
      overallPercent: tennisOverall,
      completed: painFreeLower >= 32 && latestKg <= targetKg + 1,
      steps: [
        {
          label: 'Antrenamente Lower A/B fără durere în rotule',
          currentText: `${painFreeLower} / 32 sesiuni`,
          percent: lowerPct,
          done: painFreeLower >= 32,
        },
        {
          label: `Scădere în greutate spre ținta de ${targetKg} kg`,
          currentText: `${latestKg} kg (țintă ${targetKg} kg)`,
          percent: weightPct,
          done: latestKg <= targetKg + 1,
        },
      ],
    },
  ];
}
