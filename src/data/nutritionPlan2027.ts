import { addDaysISO, daysBetweenISO, getDayOfWeekRo } from '../engine/cityEngine';

/**
 * Cronica — Sistem Anual de Nutriție & Batch Cooking (2027)
 *
 * Aliniat STRICT pe programul real:
 *  • Sesiunea 1 (Duminică): Cumpărături + Gătit Duminică → acoperă exact 3 zile: Duminică, Luni, Marți
 *  • Sesiunea 2 (Miercuri): Cumpărături + Gătit Miercuri → acoperă exact 4 zile: Miercuri, Joi, Vineri, Sâmbătă
 *
 * Start oficial rotație S1..S4: Duminică, 3 ianuarie 2027 (prima sesiune de cumpărături & gătit pentru 4 ianuarie).
 * Date calculate determinist pe fusul orar Europe/Bucharest.
 *
 * Profil nutrițional de bază (1 persoană / zi):
 *  • ~2.000–2.100 kcal/zi
 *  • ~145–155 g proteină/zi (inclusiv shake 2 cupe ~22 g P + 2.4 g creatină)
 *  • < 14 g grăsimi saturate/zi (anti-LDL)
 *  • 100% compatibil Greger + digestie blândă (fără prăjeli, fără coji tari/nuci întregi, legume bine gătite)
 */

export type NutritionWeekIndex = 1 | 2 | 3 | 4;
export type BatchSlotId = 'sunday' | 'wednesday';
export type MealSlotId = 'mic_dejun' | 'pranz' | 'gustare' | 'cina';
export type ShoppingCategory2027 =
  | 'Carne & Pește'
  | 'Lactate & Ouă'
  | 'Legume & Fructe'
  | 'Pâine & Conserve';

export type SeasonId2027 = 'iarna' | 'primavara' | 'vara' | 'toamna';

export interface NutritionMacros2027 {
  kcal: number;
  proteina: number;
  carbohidrati: number;
  grasimiTotale: number;
  grasimiSaturate: number;
  fibre: number;
}

export interface MealIngredientSpec2027 {
  name: string;
  quantity: number;
  unit: string;
  /** If true, stays in Cămara Lunară rather than fresh batch list (unless optional) */
  isPantry?: boolean;
  /** References ShoppingItem2027.id for automated cross-checking of fresh ingredients */
  shoppingItemId?: string;
  /** Supplements stay strictly 1× even when cooking for 2 persons */
  lockedToSinglePerson?: boolean;
}

export interface BatchMealSpec2027 {
  id: string;
  slot: MealSlotId;
  slotLabel: string;
  completionKey: 'nut_mic_dejun' | 'nut_pranz' | 'nut_gustare' | 'nut_cina';
  title: string;
  subtitle?: string;
  portionsLabel: string;
  prepStyle: 'Batch' | 'Rapid' | 'Asamblare 3 min';
  /** Applies to all days in the batch, or specifically Mie–Joi ('early') vs Vin–Sâm ('late') */
  subSplit?: 'all' | 'early' | 'late';
  macros1Pers: NutritionMacros2027;
  ingredients1Pers: MealIngredientSpec2027[];
  spices: string[];
  digestiveNote?: string;
}

export interface ShoppingItem2027 {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: ShoppingCategory2027;
  pantryOptional?: boolean;
  usedIn: string[];
}

export interface ParallelCookStep2027 {
  id: string;
  minuteMark: string; // e.g. 'Min 0', 'Min 10', 'Min 25', 'Min 45', 'Min 55'
  durationMin: number;
  title: string;
  detail: string;
}

export interface NutritionBatch2027 {
  id: BatchSlotId;
  code: 'SUN' | 'WED';
  label: string; // 'Lot Duminică' | 'Lot Miercuri'
  cookDayName: 'Duminică' | 'Miercuri';
  days: readonly string[];
  daysRangeLabel: string; // 'Dum–Mar (3 zile)' | 'Mie–Sâm (4 zile)'
  daysCount: 3 | 4;
  cookTimeMin: 55 | 60;
  summary: string;
  meals: BatchMealSpec2027[];
  parallelSteps: ParallelCookStep2027[];
  shoppingList: ShoppingItem2027[];
}

export interface NutritionWeekPlan2027 {
  weekIndex: NutritionWeekIndex;
  code: 'S1' | 'S2' | 'S3' | 'S4';
  title: string;
  subtitle: string;
  sundayBatch: NutritionBatch2027;
  wednesdayBatch: NutritionBatch2027;
}

export interface SeasonalAdaptation2027 {
  id: SeasonId2027;
  name: string;
  months: number[];
  badgeText: string;
  substitutions: {
    from: string;
    to: string;
    note: string;
  }[];
}

export interface MonthlyPantryItem2027 {
  id: string;
  name: string;
  stockTip: string;
  group: 'Cereale & Leguminoase' | 'Sosuri & Grăsimi' | 'Condimente & Ceai' | 'Suplimente';
}

/** First official Sunday shopping & cooking session of the 2027 program (for Monday Jan 4 start) */
export const NUTRITION_ANCHOR_SUNDAY_ISO = '2027-01-03';

export const SHOPPING_CATEGORIES_ORDER: ShoppingCategory2027[] = [
  'Carne & Pește',
  'Lactate & Ouă',
  'Legume & Fructe',
  'Pâine & Conserve',
];

export const SEASONAL_ADAPTATIONS_2027: SeasonalAdaptation2027[] = [
  {
    id: 'iarna',
    name: 'Iarnă',
    months: [12, 1, 2],
    badgeText: 'Iarnă · Reconfortant',
    substitutions: [
      { from: 'Fructe proaspete', to: 'Afine/zmeură congelate & mere coapte cu scorțișoară', note: 'Bogate în antioxidanți și foarte blânde digestiv' },
      { from: 'Dovlecel de vară', to: 'Dovleac plăcintar copt, păstârnac & conopidă', note: 'Dulceață naturală în piureuri și supe cremă' },
      { from: 'Roșii proaspete', to: 'Passata fină de roșii (fără coji și semințe)', note: '100% sigură pentru digestie și bogată în licopen' },
      { from: 'Spanac proaspăt', to: 'Spanac baby sau congelat tocat fin', note: 'Gătit rapid 2 min în omlete și frittata' },
    ],
  },
  {
    id: 'primavara',
    name: 'Primăvară',
    months: [3, 4, 5],
    badgeText: 'Primăvară · Verde & Ușor',
    substitutions: [
      { from: 'Spanac congelat', to: 'Spanac proaspăt fraged & leurdă tocată fin', note: 'Clorofilă + gust proaspăt în frittata și omlete' },
      { from: 'Fructe de iarnă', to: 'Căpșuni bine coapte & afine', note: 'Indice glicemic scăzut, ideal cu Skyr și ovăz' },
      { from: 'Cartofi vechi', to: 'Cartofi noi fierți/copți (curățați de coajă)', note: 'Textură cremoasă la salata caldă și garnituri' },
      { from: 'Conopidă', to: 'Broccoli fraged & dovlecel nou la abur', note: 'Gătire moale în 7–8 minute' },
    ],
  },
  {
    id: 'vara',
    name: 'Vară',
    months: [6, 7, 8],
    badgeText: 'Vară · Proaspăt & Lejer',
    substitutions: [
      { from: 'Mere / pere', to: 'Piersici, caise sau nectarine curățate de coajă', note: 'Hidratante și ușor de digerat după antrenament' },
      { from: 'Passata la sticlă', to: 'Roșii proaspete dulci, opărite și decojite', note: 'Sos mediteranean și grecesc extrem de aromat' },
      { from: 'Dovleac plăcintar', to: 'Dovlecel fraged & ardei kapia copt decojit', note: 'Ușoare și răcoritoare la cuptor sau tigaie' },
      { from: 'Fructe congelate', to: 'Afine, zmeură și mure proaspete de sezon', note: 'Maximum de polifenoli Greger zilnic' },
    ],
  },
  {
    id: 'toamna',
    name: 'Toamnă',
    months: [9, 10, 11],
    badgeText: 'Toamnă · Arome Calde',
    substitutions: [
      { from: 'Dovlecel', to: 'Dovleac plăcintar copt & cartof dulce de sezon', note: 'Ideal în tocănițe, curry și supe cremă' },
      { from: 'Fructe de vară', to: 'Pere moi și mere dulci (curățate de coajă)', note: 'Pectină solubilă excelentă pentru scăderea LDL' },
      { from: 'Broccoli de vară', to: 'Conopidă proaspătă & fasole verde fideluță', note: 'Gătite moale la abur sau cuptor' },
      { from: 'Roșii de vară', to: 'Passata fină + ardei kapia copt și decojit', note: 'Bază aromată pentru papricaș și tocănițe' },
    ],
  },
];

export const MONTHLY_PANTRY_ITEMS_2027: MonthlyPantryItem2027[] = [
  { id: 'pan_ovaz', name: 'Fulgi de ovăz (fini / clasici)', stockTip: '1.5–2 kg / lună · fibre beta-glucan anti-LDL', group: 'Cereale & Leguminoase' },
  { id: 'pan_in', name: 'Semințe de in măcinate', stockTip: '1 lg/zi (păstrate la frigider după deschidere)', group: 'Cereale & Leguminoase' },
  { id: 'pan_orez_basmati', name: 'Orez basmati & orez jasmin', stockTip: '2 kg / lună · digestie foarte ușoară', group: 'Cereale & Leguminoase' },
  { id: 'pan_linte', name: 'Linte roșie decorticată', stockTip: '1 kg / lună · fierbe în 12 min, zero coajă tare', group: 'Cereale & Leguminoase' },
  { id: 'pan_paste', name: 'Paste (grâu dur / integrale fine) & Quinoa / Mălai', stockTip: '1 kg paste + 500 g quinoa/mălai', group: 'Cereale & Leguminoase' },
  { id: 'pan_passata', name: 'Passata fină de roșii (fără coji/semințe)', stockTip: '4–5 sticle / lună (bază mediteraneană & bolognese)', group: 'Sosuri & Grăsimi' },
  { id: 'pan_ulei', name: 'Ulei de măsline extravirgin', stockTip: 'Adăugat la final (1 lgt/masă, anti-LDL)', group: 'Sosuri & Grăsimi' },
  { id: 'pan_sos_soia', name: 'Sos de soia redus în sare & Muștar Dijon', stockTip: 'Pentru Teriyaki (S2) și Somon Dijon (S1)', group: 'Sosuri & Grăsimi' },
  { id: 'pan_condimente', name: 'Condimente Greger (turmeric, piper, scorțișoară, oregano, boia afumată, chimion, cimbru, rozmarin, busuioc, curry, cacao)', stockTip: 'Fără amestecuri cu zahăr sau ulei de palmier', group: 'Condimente & Ceai' },
  { id: 'pan_drojdie', name: 'Drojdie inactivă (fulgi)', stockTip: 'Gust umami/parmezan cu 0% grăsimi saturate', group: 'Condimente & Ceai' },
  { id: 'pan_ceai', name: 'Ceai verde (frunze / plicuri de calitate)', stockTip: '1 cană zilnic la micul dejun (catechine EGCG)', group: 'Condimente & Ceai' },
  { id: 'pan_whey', name: 'Pudră proteică (Izolat/Whey — 2 cupe ≈ 22 g P/zi)', stockTip: '1–1.5 kg / lună · strict 1 persoană', group: 'Suplimente' },
  { id: 'pan_creatina', name: 'Creatină monohidrată (2.4–3 g/zi)', stockTip: 'Zilnic în shake (cu 2.25 L apă/zi) · strict 1 persoană', group: 'Suplimente' },
];

export const DAILY_SUPPLEMENTS_2027 = {
  label: '2 cupe proteină (~22g P) + 2.4g creatină',
  shortLabel: 'Proteină + Creatină',
  proteinDose: '2 cupe (~22 g proteină)',
  creatineDose: '2.4 g creatină monohidrată',
};

export const NUTRITION_WEEKS_2027: NutritionWeekPlan2027[] = [
  // =========================================================================
  // S1 — MEDITERANEAN & RECONFORTANT
  // =========================================================================
  {
    weekIndex: 1,
    code: 'S1',
    title: 'Mediteranean & Reconfortant',
    subtitle: 'Pui mediteranean, cod cu piure fin, tocăniță de curcan, somon Dijon & supă cremă de linte',
    sundayBatch: {
      id: 'sunday',
      code: 'SUN',
      label: 'Lot Duminică',
      cookDayName: 'Duminică',
      days: ['Duminică', 'Luni', 'Marți'],
      daysRangeLabel: 'Dum–Mar (3 zile)',
      daysCount: 3,
      cookTimeMin: 55,
      summary: 'Pui mediteranean la tavă + orez basmati (3 prânzuri) & Cod la cuptor cu piure cartof-conopidă (3 cine).',
      meals: [
        {
          id: 's1_sun_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Terci cremos cu afine & Skyr',
          portionsLabel: 'Rapid dimineața (3 zile)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 465, proteina: 29, carbohidrati: 64, grasimiTotale: 10, grasimiSaturate: 1.6, fibre: 11.5 },
          ingredients1Pers: [
            { name: 'Fulgi de ovăz', quantity: 60, unit: 'g', isPantry: true },
            { name: 'Skyr 0%', quantity: 150, unit: 'g', shoppingItemId: 's1_sun_skyr' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Fructe de pădure / afine', quantity: 80, unit: 'g', shoppingItemId: 's1_sun_berries' },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Scorțișoară Ceylon'],
        },
        {
          id: 's1_sun_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Pui mediteranean la tavă cu sos de roșii, orez basmati & legume coapte',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 675, proteina: 51, carbohidrati: 77, grasimiTotale: 16.5, grasimiSaturate: 2.9, fibre: 7.5 },
          ingredients1Pers: [
            { name: 'Piept de pui', quantity: 180, unit: 'g', shoppingItemId: 's1_sun_pui' },
            { name: 'Passata fină de roșii', quantity: 120, unit: 'g', isPantry: true },
            { name: 'Orez basmati (crud)', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Dovlecel', quantity: 120, unit: 'g', shoppingItemId: 's1_sun_dovlecel' },
            { name: 'Morcov', quantity: 80, unit: 'g', shoppingItemId: 's1_sun_morcov' },
            { name: 'Usturoi copt', quantity: 1, unit: 'cățel', shoppingItemId: 's1_sun_usturoi' },
            { name: 'Ulei de măsline extravirgin (la final)', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Oregano', 'Busuioc', 'Piper negru'],
          digestiveNote: 'Legume tăiate cuburi și coapte până devin moi.',
        },
        {
          id: 's1_sun_gustare',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină) & banană',
          portionsLabel: 'Zilnic (Dum–Mar)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 245, proteina: 24, carbohidrati: 32, grasimiTotale: 2, grasimiSaturate: 0.7, fibre: 3.2 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Banană coaptă', quantity: 1, unit: 'buc', shoppingItemId: 's1_sun_banane' },
          ],
          spices: [],
        },
        {
          id: 's1_sun_cina',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Cod / Șalău la cuptor cu lămâie & piure fin de cartof cu conopidă',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 635, proteina: 45, carbohidrati: 59, grasimiTotale: 19, grasimiSaturate: 3.1, fibre: 8.8 },
          ingredients1Pers: [
            { name: 'File cod / șalău', quantity: 185, unit: 'g', shoppingItemId: 's1_sun_cod' },
            { name: 'Cartofi albi', quantity: 170, unit: 'g', shoppingItemId: 's1_sun_cartofi' },
            { name: 'Conopidă', quantity: 110, unit: 'g', shoppingItemId: 's1_sun_conopida' },
            { name: 'Lămâie', quantity: 0.5, unit: 'buc', shoppingItemId: 's1_sun_lamai' },
            { name: 'Mărar proaspăt', quantity: 10, unit: 'g', shoppingItemId: 's1_sun_marar' },
            { name: 'Ulei de măsline extravirgin (în piure)', quantity: 12, unit: 'ml', isPantry: true },
          ],
          spices: ['Mărar', 'Piper alb', 'Sare iodată moderat'],
          digestiveNote: 'Conopida fiartă bine și pasată fin cu cartoful — 0 balonare.',
        },
      ],
      parallelSteps: [
        { id: 's1s_1', minuteMark: 'Min 0', durationMin: 10, title: 'Cuptor 200°C + oale pe foc', detail: 'Preîncălzește cuptorul la 200°C. Pune pe foc oala cu orez basmati (195g crud) și oala cu cartofi + conopidă cuburi pentru piure.' },
        { id: 's1s_2', minuteMark: 'Min 10', durationMin: 15, title: 'Tava 1: Pui mediteranean & legume', detail: 'Așază pieptul de pui, dovlecelul, morcovul și usturoiul în tavă cu passata și oregano. Bagă la cuptor 28–30 min.' },
        { id: 's1s_3', minuteMark: 'Min 25', durationMin: 15, title: 'Tava 2: Cod la cuptor + piure fin', detail: 'Pune fileurile de cod pe hârtie de copt cu lămâie și mărar (16–18 min la 200°C). Scurge și pasează cartofii + conopida cu ulei de măsline.' },
        { id: 's1s_4', minuteMark: 'Min 45', durationMin: 10, title: 'Porționare în 6 caserole', detail: 'Împarte puiul + orezul în 3 caserole (Prânz Dum–Mar) și codul + piureul în 3 caserole (Cină Dum–Mar). Adaugă uleiul de măsline la final.' },
      ],
      shoppingList: [
        { id: 's1_sun_pui', name: 'Piept de pui dezosat', quantity: 540, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (3 porții)'] },
        { id: 's1_sun_cod', name: 'File cod / șalău (proaspăt sau congelat)', quantity: 560, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină (3 porții)'] },
        { id: 's1_sun_skyr', name: 'Skyr 0% grăsime', quantity: 450, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (3 zile)'] },
        { id: 's1_sun_berries', name: 'Fructe de pădure / afine', quantity: 240, unit: 'g', category: 'Legume & Fructe', usedIn: ['Mic Dejun (3 zile)'] },
        { id: 's1_sun_banane', name: 'Banane', quantity: 3, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Gustare (3 zile)'] },
        { id: 's1_sun_dovlecel', name: 'Dovlecei', quantity: 360, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (3 porții)'] },
        { id: 's1_sun_morcov', name: 'Morcovi', quantity: 240, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (3 porții)'] },
        { id: 's1_sun_cartofi', name: 'Cartofi albi', quantity: 510, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină (3 porții)'] },
        { id: 's1_sun_conopida', name: 'Conopidă', quantity: 330, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină (3 porții)'] },
        { id: 's1_sun_usturoi', name: 'Usturoi', quantity: 1, unit: 'căpățână', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's1_sun_lamai', name: 'Lămâi', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Cină'] },
        { id: 's1_sun_marar', name: 'Mărar proaspăt', quantity: 1, unit: 'legătură', category: 'Legume & Fructe', usedIn: ['Cină'] },
      ],
    },
    wednesdayBatch: {
      id: 'wednesday',
      code: 'WED',
      label: 'Lot Miercuri',
      cookDayName: 'Miercuri',
      days: ['Miercuri', 'Joi', 'Vineri', 'Sâmbătă'],
      daysRangeLabel: 'Mie–Sâm (4 zile)',
      daysCount: 4,
      cookTimeMin: 60,
      summary: 'Tocăniță curcan cu cartof dulce (4 prânzuri), Somon Dijon (Mie–Joi) & Supă cremă linte + pui (Vin–Sâm).',
      meals: [
        {
          id: 's1_wed_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Omletă pufoasă cu spanac, pâine cu maia & iaurt 2% cu in',
          portionsLabel: 'Rapid dimineața (4 zile)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 485, proteina: 36, carbohidrati: 43, grasimiTotale: 16, grasimiSaturate: 3.4, fibre: 7.5 },
          ingredients1Pers: [
            { name: 'Ou întreg', quantity: 1, unit: 'buc', shoppingItemId: 's1_wed_oua' },
            { name: 'Albuș pasteurizat (≈ 4 albușuri)', quantity: 120, unit: 'ml', shoppingItemId: 's1_wed_albus' },
            { name: 'Spanac baby', quantity: 70, unit: 'g', shoppingItemId: 's1_wed_spanac' },
            { name: 'Pâine cu maia', quantity: 2, unit: 'felii', shoppingItemId: 's1_wed_paine' },
            { name: 'Iaurt grecesc 2%', quantity: 100, unit: 'g', shoppingItemId: 's1_wed_iaurt' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Piper negru', 'Turmeric praf'],
        },
        {
          id: 's1_wed_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Tocăniță aromată de curcan cu cartof dulce, ardei copt decojit & turmeric',
          portionsLabel: 'Lot Miercuri · 4 porții (Mie–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 645, proteina: 50, carbohidrati: 68, grasimiTotale: 15, grasimiSaturate: 2.6, fibre: 9.5 },
          ingredients1Pers: [
            { name: 'Piept de curcan', quantity: 175, unit: 'g', shoppingItemId: 's1_wed_curcan' },
            { name: 'Cartof dulce', quantity: 190, unit: 'g', shoppingItemId: 's1_wed_cartof_dulce' },
            { name: 'Ardei gras/kapia (copt, fără coajă)', quantity: 80, unit: 'g', shoppingItemId: 's1_wed_ardei' },
            { name: 'Morcov', quantity: 75, unit: 'g', shoppingItemId: 's1_wed_morcov' },
            { name: 'Passata fină de roșii', quantity: 100, unit: 'g', isPantry: true },
            { name: 'Usturoi', quantity: 1, unit: 'cățel', shoppingItemId: 's1_wed_usturoi' },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Turmeric', 'Piper negru', 'Boia dulce'],
          digestiveNote: 'Ardeiul copt decojit elimină complet coaja indigestă.',
        },
        {
          id: 's1_wed_gustare_early',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină) & măr / pară curățat',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Mie–Joi (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'early',
          macros1Pers: { kcal: 235, proteina: 23, carbohidrati: 30, grasimiTotale: 2, grasimiSaturate: 0.6, fibre: 4.0 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Măr / pară (curățat de coajă)', quantity: 1, unit: 'buc', shoppingItemId: 's1_wed_mere' },
          ],
          spices: [],
        },
        {
          id: 's1_wed_gustare_late',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Skyr 0% (200g) cu afine + Shake proteic (creatină)',
          subtitle: 'Vineri – Sâmbătă',
          portionsLabel: 'Vin–Sâm (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'late',
          macros1Pers: { kcal: 295, proteina: 44, carbohidrati: 24, grasimiTotale: 2.2, grasimiSaturate: 0.7, fibre: 3.0 },
          ingredients1Pers: [
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's1_wed_skyr' },
            { name: 'Afine', quantity: 60, unit: 'g', shoppingItemId: 's1_wed_afine' },
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
          ],
          spices: [],
        },
        {
          id: 's1_wed_cina_early',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Somon la cuptor cu muștar Dijon, broccoli la abur & cartofi natur',
          subtitle: 'Miercuri – Joi (proaspăt, max 48h)',
          portionsLabel: 'Lot Miercuri · 2 porții (Mie–Joi)',
          prepStyle: 'Batch',
          subSplit: 'early',
          macros1Pers: { kcal: 685, proteina: 41, carbohidrati: 55, grasimiTotale: 30, grasimiSaturate: 5.1, fibre: 8.2 },
          ingredients1Pers: [
            { name: 'File somon', quantity: 155, unit: 'g', shoppingItemId: 's1_wed_somon' },
            { name: 'Muștar Dijon', quantity: 10, unit: 'g', isPantry: true, shoppingItemId: 's1_wed_dijon' },
            { name: 'Lămâie', quantity: 0.5, unit: 'buc', shoppingItemId: 's1_wed_lamaie' },
            { name: 'Broccoli (gătit moale la abur)', quantity: 150, unit: 'g', shoppingItemId: 's1_wed_broccoli' },
            { name: 'Cartofi natur', quantity: 190, unit: 'g', shoppingItemId: 's1_wed_cartofi' },
          ],
          spices: ['Mărar', 'Piper negru'],
        },
        {
          id: 's1_wed_cina_late',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Supă cremă de linte roșie cu ghimbir & piept de pui tras la tigaie',
          subtitle: 'Vineri – Sâmbătă (rezistă perfect 4 zile)',
          portionsLabel: 'Lot Miercuri · 2 porții (Vin–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'late',
          macros1Pers: { kcal: 635, proteina: 53, carbohidrati: 62, grasimiTotale: 14, grasimiSaturate: 2.3, fibre: 10.5 },
          ingredients1Pers: [
            { name: 'Linte roșie decorticată', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Piept de pui', quantity: 155, unit: 'g', shoppingItemId: 's1_wed_pui' },
            { name: 'Morcov', quantity: 55, unit: 'g', shoppingItemId: 's1_wed_morcov' },
            { name: 'Ghimbir proaspăt ras', quantity: 10, unit: 'g', shoppingItemId: 's1_wed_ghimbir' },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Turmeric', 'Chimion', 'Piper negru'],
        },
      ],
      parallelSteps: [
        { id: 's1w_1', minuteMark: 'Min 0', durationMin: 12, title: 'Cuptor 200°C + oala de tocăniță', detail: 'Coace ardeii 15 min pentru decojire ușoară. Pune pe foc oala mare cu curcanul, cartoful dulce, morcovul, usturoiul, passata și turmeric (fierbe 30 min).' },
        { id: 's1w_2', minuteMark: 'Min 12', durationMin: 15, title: 'Oala 2: Supă cremă de linte roșie', detail: 'Fierbe lintea roșie (130g) cu morcov și ghimbir ras (15 min) + oala 3 cu cartofii natur și broccoli la abur deasupra.' },
        { id: 's1w_3', minuteMark: 'Min 28', durationMin: 17, title: 'Somon la cuptor + pui la tigaie', detail: 'Unge somonul cu Dijon și lămâie și coace-l 15 min (200°C). În paralel, rumenește rapid pieptul de pui cuburi pentru Vin–Sâm.' },
        { id: 's1w_4', minuteMark: 'Min 45', durationMin: 15, title: 'Blend supă + 8 caserole etichetate', detail: 'Pasează supa cremă de linte. Porționează: 4× Tocăniță curcan (Mie–Sâm), 2× Somon+cartofi+broccoli (Mie–Joi), 2× Supă linte+pui (Vin–Sâm).' },
      ],
      shoppingList: [
        { id: 's1_wed_curcan', name: 'Piept de curcan', quantity: 700, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (4 porții)'] },
        { id: 's1_wed_somon', name: 'File somon proaspăt', quantity: 310, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Mie–Joi (2 porții)'] },
        { id: 's1_wed_pui', name: 'Piept de pui', quantity: 310, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Vin–Sâm (2 porții)'] },
        { id: 's1_wed_oua', name: 'Ouă', quantity: 4, unit: 'buc', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's1_wed_albus', name: 'Albuș lichid pasteurizat', quantity: 500, unit: 'ml', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's1_wed_iaurt', name: 'Iaurt grecesc 2%', quantity: 400, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's1_wed_skyr', name: 'Skyr 0% grăsime', quantity: 400, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Gustare Vin–Sâm'] },
        { id: 's1_wed_spanac', name: 'Spanac baby', quantity: 280, unit: 'g', category: 'Legume & Fructe', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's1_wed_cartof_dulce', name: 'Cartofi dulci', quantity: 760, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (4 porții)'] },
        { id: 's1_wed_ardei', name: 'Ardei gras / kapia', quantity: 320, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (4 porții)'] },
        { id: 's1_wed_morcov', name: 'Morcovi', quantity: 410, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz', 'Supă linte'] },
        { id: 's1_wed_broccoli', name: 'Broccoli', quantity: 300, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's1_wed_cartofi', name: 'Cartofi albi', quantity: 380, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's1_wed_mere', name: 'Mere / pere', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Gustare Mie–Joi'] },
        { id: 's1_wed_afine', name: 'Afine', quantity: 120, unit: 'g', category: 'Legume & Fructe', usedIn: ['Gustare Vin–Sâm'] },
        { id: 's1_wed_usturoi', name: 'Usturoi', quantity: 1, unit: 'căpățână', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's1_wed_ghimbir', name: 'Ghimbir proaspăt', quantity: 30, unit: 'g', category: 'Legume & Fructe', usedIn: ['Supă linte'] },
        { id: 's1_wed_lamaie', name: 'Lămâie', quantity: 1, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's1_wed_paine', name: 'Pâine cu maia (min. 8 felii)', quantity: 1, unit: 'buc', category: 'Pâine & Conserve', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's1_wed_dijon', name: 'Muștar Dijon (fără zahăr)', quantity: 1, unit: 'borcan', category: 'Pâine & Conserve', pantryOptional: true, usedIn: ['Cină Mie–Joi'] },
      ],
    },
  },

  // =========================================================================
  // S2 — ASIATIC BLÂND & ITALIENESC CURAT
  // =========================================================================
  {
    weekIndex: 2,
    code: 'S2',
    title: 'Asiatic Blând & Italienesc Curat',
    subtitle: 'Pui Teriyaki curat, chifteluțe curcan italiene, curry blând fără cocos gras & păstrăv cu cartof dulce',
    sundayBatch: {
      id: 'sunday',
      code: 'SUN',
      label: 'Lot Duminică',
      cookDayName: 'Duminică',
      days: ['Duminică', 'Luni', 'Marți'],
      daysRangeLabel: 'Dum–Mar (3 zile)',
      daysCount: 3,
      cookTimeMin: 55,
      summary: 'Overnight Oats pregătite în borcane + Pui Teriyaki curat (3 prânzuri) & Chifteluțe curcan italiene (3 cine).',
      meals: [
        {
          id: 's2_sun_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Overnight Oats ciocolată-zmeură & Skyr',
          portionsLabel: '3 borcane pregătite Duminică',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 495, proteina: 34, carbohidrati: 68, grasimiTotale: 10, grasimiSaturate: 1.8, fibre: 12.5 },
          ingredients1Pers: [
            { name: 'Fulgi de ovăz', quantity: 60, unit: 'g', isPantry: true },
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's2_sun_skyr' },
            { name: 'Banană (jumătate)', quantity: 0.5, unit: 'buc', shoppingItemId: 's2_sun_banane' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Cacao crudă', quantity: 5, unit: 'g', isPantry: true },
            { name: 'Zmeură', quantity: 60, unit: 'g', shoppingItemId: 's2_sun_zmeura' },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Cacao crudă', 'Scorțișoară'],
        },
        {
          id: 's2_sun_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Pui Teriyaki curat (fără zahăr) cu orez jasmin, broccoli & morcov',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 645, proteina: 51, carbohidrati: 74, grasimiTotale: 14, grasimiSaturate: 2.4, fibre: 7.2 },
          ingredients1Pers: [
            { name: 'Piept de pui', quantity: 180, unit: 'g', shoppingItemId: 's2_sun_pui' },
            { name: 'Sos de soia redus în sare', quantity: 15, unit: 'ml', isPantry: true, shoppingItemId: 's2_sun_soia' },
            { name: 'Ghimbir proaspăt ras', quantity: 8, unit: 'g', shoppingItemId: 's2_sun_ghimbir' },
            { name: 'Usturoi', quantity: 1, unit: 'cățel', shoppingItemId: 's2_sun_usturoi' },
            { name: 'Lămâie (zeamă)', quantity: 0.3, unit: 'buc', shoppingItemId: 's2_sun_lamaie' },
            { name: 'Orez jasmin (crud)', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Broccoli (înăbușit moale)', quantity: 120, unit: 'g', shoppingItemId: 's2_sun_broccoli' },
            { name: 'Morcov', quantity: 80, unit: 'g', shoppingItemId: 's2_sun_morcov' },
          ],
          spices: ['Ghimbir', 'Piper negru'],
        },
        {
          id: 's2_sun_gustare',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină) & brânză cottage 2%',
          portionsLabel: 'Zilnic (Dum–Mar)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 245, proteina: 38, carbohidrati: 9, grasimiTotale: 5.5, grasimiSaturate: 2.5, fibre: 0.5 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Brânză cottage 2%', quantity: 150, unit: 'g', shoppingItemId: 's2_sun_cottage' },
          ],
          spices: [],
        },
        {
          id: 's2_sun_cina',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Chifteluțe de curcan la cuptor în sos de roșii cu dovlecel ras & paste',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 660, proteina: 45, carbohidrati: 68, grasimiTotale: 19, grasimiSaturate: 3.6, fibre: 8.5 },
          ingredients1Pers: [
            { name: 'Carne tocată slabă curcan', quantity: 165, unit: 'g', shoppingItemId: 's2_sun_curcan_tocat' },
            { name: 'Dovlecel ras', quantity: 100, unit: 'g', shoppingItemId: 's2_sun_dovlecel' },
            { name: 'Passata fină de roșii', quantity: 120, unit: 'g', isPantry: true },
            { name: 'Paste bine fierte (cântărite crude)', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Drojdie inactivă (fulgi)', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Oregano', 'Busuioc', 'Cimbru'],
        },
      ],
      parallelSteps: [
        { id: 's2s_1', minuteMark: 'Min 0', durationMin: 10, title: 'Cuptor 200°C + orez & paste', detail: 'Preîncălzește cuptorul. Pune orezul jasmin la fiert și oala de apă pentru paste.' },
        { id: 's2s_2', minuteMark: 'Min 10', durationMin: 15, title: 'Chifteluțe curcan la cuptor', detail: 'Amestecă carnea tocată de curcan cu jumătate din dovlecelul ras și ierburi italiene; formează 12–15 chifteluțe și coace-le 22 min la 200°C.' },
        { id: 's2s_3', minuteMark: 'Min 25', durationMin: 15, title: 'Pui Teriyaki + sos roșii italian', detail: 'Gătește puiul cuburi cu sos de soia, ghimbir, usturoi, lămâie, broccoli și morcov acoperit cu capac. Separat, încălzește passata cu restul de dovlecel ras.' },
        { id: 's2s_4', minuteMark: 'Min 42', durationMin: 13, title: '3 borcane Overnight Oats + 6 caserole', detail: 'Asamblează cele 3 borcane de mic dejun, pune chifteluțele în sos peste paste (presară drojdie inactivă) și porționează puiul Teriyaki cu orez jasmin.' },
      ],
      shoppingList: [
        { id: 's2_sun_pui', name: 'Piept de pui', quantity: 540, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (3 porții)'] },
        { id: 's2_sun_curcan_tocat', name: 'Carne tocată slabă de curcan (<5% gr.)', quantity: 500, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină (3 porții)'] },
        { id: 's2_sun_skyr', name: 'Skyr 0% grăsime', quantity: 600, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (3 borcane)'] },
        { id: 's2_sun_cottage', name: 'Brânză cottage 2%', quantity: 450, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Gustare (3 zile)'] },
        { id: 's2_sun_zmeura', name: 'Zmeură (proaspătă/congelată)', quantity: 180, unit: 'g', category: 'Legume & Fructe', usedIn: ['Mic Dejun'] },
        { id: 's2_sun_banane', name: 'Banane', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Mic Dejun'] },
        { id: 's2_sun_broccoli', name: 'Broccoli', quantity: 360, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's2_sun_morcov', name: 'Morcovi', quantity: 240, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's2_sun_dovlecel', name: 'Dovlecei', quantity: 300, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină'] },
        { id: 's2_sun_ghimbir', name: 'Ghimbir proaspăt', quantity: 30, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's2_sun_usturoi', name: 'Usturoi', quantity: 1, unit: 'căpățână', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's2_sun_lamaie', name: 'Lămâie', quantity: 1, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's2_sun_soia', name: 'Sos de soia redus în sare', quantity: 1, unit: 'sticlă', category: 'Pâine & Conserve', pantryOptional: true, usedIn: ['Prânz'] },
      ],
    },
    wednesdayBatch: {
      id: 'wednesday',
      code: 'WED',
      label: 'Lot Miercuri',
      cookDayName: 'Miercuri',
      days: ['Miercuri', 'Joi', 'Vineri', 'Sâmbătă'],
      daysRangeLabel: 'Mie–Sâm (4 zile)',
      daysCount: 4,
      cookTimeMin: 60,
      summary: 'Curry blând pui & linte (4 prânzuri), Păstrăv cu cartof dulce (Mie–Joi) & Supă cremă dovleac + curcan (Vin–Sâm).',
      meals: [
        {
          id: 's2_wed_md_early',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Clătite proteice digestive cu banană, Skyr & in',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Mie–Joi (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'early',
          macros1Pers: { kcal: 475, proteina: 35, carbohidrati: 58, grasimiTotale: 11, grasimiSaturate: 2.3, fibre: 9.0 },
          ingredients1Pers: [
            { name: 'Fulgi de ovăz măcinați', quantity: 50, unit: 'g', isPantry: true },
            { name: 'Ou întreg', quantity: 1, unit: 'buc', shoppingItemId: 's2_wed_oua' },
            { name: 'Albuș pasteurizat (≈ 3 albușuri)', quantity: 90, unit: 'ml', shoppingItemId: 's2_wed_albus' },
            { name: 'Banană (jumătate)', quantity: 0.5, unit: 'buc', shoppingItemId: 's2_wed_banane' },
            { name: 'Skyr 0%', quantity: 100, unit: 'g', shoppingItemId: 's2_wed_skyr' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Scorțișoară'],
        },
        {
          id: 's2_wed_md_late',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Omletă cu dovlecel ras, pâine maia & iaurt 2% cu in',
          subtitle: 'Vineri – Sâmbătă',
          portionsLabel: 'Vin–Sâm (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'late',
          macros1Pers: { kcal: 480, proteina: 35, carbohidrati: 44, grasimiTotale: 16, grasimiSaturate: 3.4, fibre: 7.2 },
          ingredients1Pers: [
            { name: 'Ou întreg', quantity: 1, unit: 'buc', shoppingItemId: 's2_wed_oua' },
            { name: 'Albuș pasteurizat (≈ 4 albușuri)', quantity: 120, unit: 'ml', shoppingItemId: 's2_wed_albus' },
            { name: 'Dovlecel ras', quantity: 100, unit: 'g', shoppingItemId: 's2_wed_dovlecel' },
            { name: 'Pâine cu maia', quantity: 2, unit: 'felii', shoppingItemId: 's2_wed_paine' },
            { name: 'Iaurt grecesc 2%', quantity: 100, unit: 'g', shoppingItemId: 's2_wed_iaurt' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Piper negru', 'Mărar uscat'],
        },
        {
          id: 's2_wed_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Curry blând antiinflamator de pui (passata + linte pasată) cu conopidă & orez',
          portionsLabel: 'Lot Miercuri · 4 porții (Mie–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 685, proteina: 54, carbohidrati: 84, grasimiTotale: 13.5, grasimiSaturate: 2.3, fibre: 10.5 },
          ingredients1Pers: [
            { name: 'Piept de pui', quantity: 175, unit: 'g', shoppingItemId: 's2_wed_pui' },
            { name: 'Passata fină de roșii', quantity: 100, unit: 'g', isPantry: true },
            { name: 'Linte roșie decorticată (pentru cremozitate)', quantity: 35, unit: 'g', isPantry: true },
            { name: 'Conopidă', quantity: 110, unit: 'g', shoppingItemId: 's2_wed_conopida' },
            { name: 'Morcov', quantity: 75, unit: 'g', shoppingItemId: 's2_wed_morcov' },
            { name: 'Orez basmati (crud)', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Curry blând', 'Turmeric', 'Piper negru'],
          digestiveNote: 'Zero lapte de cocos gras — cremozitatea vine din lintea roșie pasată.',
        },
        {
          id: 's2_wed_gustare_early',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină) & banană',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Mie–Joi (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'early',
          macros1Pers: { kcal: 245, proteina: 24, carbohidrati: 32, grasimiTotale: 2, grasimiSaturate: 0.7, fibre: 3.2 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Banană', quantity: 1, unit: 'buc', shoppingItemId: 's2_wed_banane' },
          ],
          spices: [],
        },
        {
          id: 's2_wed_gustare_late',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină) & măr curățat',
          subtitle: 'Vineri – Sâmbătă',
          portionsLabel: 'Vin–Sâm (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'late',
          macros1Pers: { kcal: 230, proteina: 23, carbohidrati: 28, grasimiTotale: 2, grasimiSaturate: 0.6, fibre: 3.8 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Măr curățat de coajă', quantity: 1, unit: 'buc', shoppingItemId: 's2_wed_mere' },
          ],
          spices: [],
        },
        {
          id: 's2_wed_cina_early',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'File păstrăv / macrou la cuptor cu cimbru, cartof dulce & fasole verde',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Lot Miercuri · 2 porții (Mie–Joi)',
          prepStyle: 'Batch',
          subSplit: 'early',
          macros1Pers: { kcal: 640, proteina: 40, carbohidrati: 52, grasimiTotale: 27, grasimiSaturate: 4.9, fibre: 9.2 },
          ingredients1Pers: [
            { name: 'File păstrăv / macrou', quantity: 165, unit: 'g', shoppingItemId: 's2_wed_pastrav' },
            { name: 'Cartof dulce', quantity: 180, unit: 'g', shoppingItemId: 's2_wed_cartof_dulce' },
            { name: 'Fasole verde fideluță (bine fiartă)', quantity: 140, unit: 'g', shoppingItemId: 's2_wed_fasole' },
          ],
          spices: ['Cimbru', 'Piper negru'],
        },
        {
          id: 's2_wed_cina_late',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Supă cremă de dovleac & morcov cu piept de curcan la cuptor',
          subtitle: 'Vineri – Sâmbătă',
          portionsLabel: 'Lot Miercuri · 2 porții (Vin–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'late',
          macros1Pers: { kcal: 615, proteina: 49, carbohidrati: 58, grasimiTotale: 17, grasimiSaturate: 2.8, fibre: 8.8 },
          ingredients1Pers: [
            { name: 'Piept de curcan', quantity: 165, unit: 'g', shoppingItemId: 's2_wed_curcan' },
            { name: 'Dovleac plăcintar', quantity: 160, unit: 'g', shoppingItemId: 's2_wed_dovleac' },
            { name: 'Morcov', quantity: 60, unit: 'g', shoppingItemId: 's2_wed_morcov' },
            { name: 'Cartofi albi', quantity: 100, unit: 'g', shoppingItemId: 's2_wed_cartofi' },
            { name: 'Ulei de măsline extravirgin', quantity: 12, unit: 'ml', isPantry: true },
          ],
          spices: ['Rozmarin', 'Turmeric', 'Piper negru'],
        },
      ],
      parallelSteps: [
        { id: 's2w_1', minuteMark: 'Min 0', durationMin: 12, title: 'Cuptor 200°C + orez & supă dovleac', detail: 'Pune la fiert orezul basmati (260g) și oala de supă (dovleac + morcov + cartof cuburi, 25 min). Bagă cartoful dulce la cuptor 10 min înainte de pește.' },
        { id: 's2w_2', minuteMark: 'Min 12', durationMin: 18, title: 'Oala mare: Curry blând de pui', detail: 'Gătește puiul cu passata, 140g linte roșie, conopidă, morcov, curry blând și turmeric până lintea se topește într-un sos cremos (25 min).' },
        { id: 's2w_3', minuteMark: 'Min 28', durationMin: 17, title: 'Tava: Păstrăv + Piept curcan cu rozmarin', detail: 'Coace în tavă păstrăvul cu cimbru (15 min) și pieptul de curcan cu rozmarin (22 min). Fierbe bine fasolea verde fideluță (12 min).' },
        { id: 's2w_4', minuteMark: 'Min 45', durationMin: 15, title: 'Blend supă + 8 caserole', detail: 'Pasează supa cremă de dovleac cu ulei de măsline. Împarte: 4× Curry pui + orez, 2× Păstrăv + cartof dulce + fasole verde, 2× Supă + curcan.' },
      ],
      shoppingList: [
        { id: 's2_wed_pui', name: 'Piept de pui', quantity: 700, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (4 porții)'] },
        { id: 's2_wed_curcan', name: 'Piept de curcan', quantity: 330, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Vin–Sâm'] },
        { id: 's2_wed_pastrav', name: 'File păstrăv / macrou', quantity: 330, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Mie–Joi'] },
        { id: 's2_wed_oua', name: 'Ouă', quantity: 4, unit: 'buc', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's2_wed_albus', name: 'Albuș lichid pasteurizat', quantity: 450, unit: 'ml', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's2_wed_skyr', name: 'Skyr 0% grăsime', quantity: 200, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun Mie–Joi'] },
        { id: 's2_wed_iaurt', name: 'Iaurt grecesc 2%', quantity: 200, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun Vin–Sâm'] },
        { id: 's2_wed_banane', name: 'Banane', quantity: 3, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Mic Dejun Mie–Joi', 'Gustare Mie–Joi'] },
        { id: 's2_wed_mere', name: 'Mere', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Gustare Vin–Sâm'] },
        { id: 's2_wed_dovlecel', name: 'Dovlecel', quantity: 200, unit: 'g', category: 'Legume & Fructe', usedIn: ['Mic Dejun Vin–Sâm'] },
        { id: 's2_wed_conopida', name: 'Conopidă', quantity: 440, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (4 porții)'] },
        { id: 's2_wed_morcov', name: 'Morcovi', quantity: 420, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz', 'Supă dovleac'] },
        { id: 's2_wed_cartof_dulce', name: 'Cartofi dulci', quantity: 360, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's2_wed_fasole', name: 'Fasole verde fideluță (proaspătă/congelată)', quantity: 280, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's2_wed_dovleac', name: 'Dovleac plăcintar', quantity: 320, unit: 'g', category: 'Legume & Fructe', usedIn: ['Supă Vin–Sâm'] },
        { id: 's2_wed_cartofi', name: 'Cartofi albi', quantity: 200, unit: 'g', category: 'Legume & Fructe', usedIn: ['Supă Vin–Sâm'] },
        { id: 's2_wed_paine', name: 'Pâine cu maia (min. 4 felii)', quantity: 1, unit: 'buc', category: 'Pâine & Conserve', usedIn: ['Mic Dejun Vin–Sâm'] },
      ],
    },
  },

  // =========================================================================
  // S3 — ROMÂNESC SĂNĂTOS & GRECESC
  // =========================================================================
  {
    weekIndex: 3,
    code: 'S3',
    title: 'Românesc Sănătos & Grecesc',
    subtitle: 'Frittata la tavă, papricaș ușor, merluciu grecesc, mâncărică fasole verde & salată caldă cu macrou',
    sundayBatch: {
      id: 'sunday',
      code: 'SUN',
      label: 'Lot Duminică',
      cookDayName: 'Duminică',
      days: ['Duminică', 'Luni', 'Marți'],
      daysRangeLabel: 'Dum–Mar (3 zile)',
      daysCount: 3,
      cookTimeMin: 55,
      summary: 'Frittata la tavă (0 gătit dimineața!), Papricaș ușor de pui (3 prânzuri) & Merluciu grecesc cu piure (3 cine).',
      meals: [
        {
          id: 's3_sun_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Frittata la tavă (dovlecel & spanac), pâine maia & iaurt 2% cu in',
          portionsLabel: 'Coaptă Duminică · 3 porții (0 gătit dimineața)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 485, proteina: 36, carbohidrati: 44, grasimiTotale: 16, grasimiSaturate: 3.4, fibre: 7.8 },
          ingredients1Pers: [
            { name: 'Ou întreg', quantity: 1, unit: 'buc', shoppingItemId: 's3_sun_oua' },
            { name: 'Albuș pasteurizat (≈ 4 albușuri)', quantity: 120, unit: 'ml', shoppingItemId: 's3_sun_albus' },
            { name: 'Dovlecel cubulețe', quantity: 80, unit: 'g', shoppingItemId: 's3_sun_dovlecel' },
            { name: 'Spanac baby', quantity: 50, unit: 'g', shoppingItemId: 's3_sun_spanac' },
            { name: 'Pâine cu maia', quantity: 2, unit: 'felii', shoppingItemId: 's3_sun_paine' },
            { name: 'Iaurt grecesc 2%', quantity: 100, unit: 'g', shoppingItemId: 's3_sun_iaurt' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Piper negru', 'Oregano'],
        },
        {
          id: 's3_sun_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Papricaș ușor de pui (iaurt 2% & boia afumată) cu mămăliguță / cartofi natur',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 625, proteina: 53, carbohidrati: 62, grasimiTotale: 14, grasimiSaturate: 2.9, fibre: 7.0 },
          ingredients1Pers: [
            { name: 'Piept de pui', quantity: 180, unit: 'g', shoppingItemId: 's3_sun_pui' },
            { name: 'Iaurt grecesc 2% (dres la final)', quantity: 50, unit: 'g', shoppingItemId: 's3_sun_iaurt' },
            { name: 'Cartofi natur (sau 60g mălai)', quantity: 180, unit: 'g', shoppingItemId: 's3_sun_cartofi' },
            { name: 'Dovlecel', quantity: 100, unit: 'g', shoppingItemId: 's3_sun_dovlecel' },
            { name: 'Morcov', quantity: 75, unit: 'g', shoppingItemId: 's3_sun_morcov' },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Boia afumată', 'Boia dulce', 'Piper negru'],
        },
        {
          id: 's3_sun_gustare',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină), Skyr 0% (200g) & fructe de pădure',
          portionsLabel: 'Zilnic (Dum–Mar)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 300, proteina: 44, carbohidrati: 25, grasimiTotale: 2.2, grasimiSaturate: 0.7, fibre: 3.6 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's3_sun_skyr' },
            { name: 'Fructe de pădure', quantity: 70, unit: 'g', shoppingItemId: 's3_sun_berries' },
          ],
          spices: [],
        },
        {
          id: 's3_sun_cina',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Merluciu / Cod stil grecesc la tavă cu piure de cartof & spanac înăbușit',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 625, proteina: 44, carbohidrati: 59, grasimiTotale: 19, grasimiSaturate: 3.0, fibre: 7.4 },
          ingredients1Pers: [
            { name: 'File merluciu / cod', quantity: 175, unit: 'g', shoppingItemId: 's3_sun_cod' },
            { name: 'Passata fină de roșii', quantity: 100, unit: 'g', isPantry: true },
            { name: 'Usturoi', quantity: 1, unit: 'cățel', shoppingItemId: 's3_sun_usturoi' },
            { name: 'Lămâie', quantity: 0.5, unit: 'buc', shoppingItemId: 's3_sun_lamai' },
            { name: 'Cartofi albi (piure)', quantity: 170, unit: 'g', shoppingItemId: 's3_sun_cartofi' },
            { name: 'Spanac baby', quantity: 60, unit: 'g', shoppingItemId: 's3_sun_spanac' },
            { name: 'Ulei de măsline extravirgin', quantity: 12, unit: 'ml', isPantry: true },
          ],
          spices: ['Oregano', 'Busuioc', 'Piper negru'],
        },
      ],
      parallelSteps: [
        { id: 's3s_1', minuteMark: 'Min 0', durationMin: 12, title: 'Cuptor 190°C + oala de cartofi + papricaș', detail: 'Pune cartofii (1 kg total, împărțiți pt. natur + piure) la fiert. Pornește cratița de papricaș cu piept de pui, morcov, dovlecel și boia afumată.' },
        { id: 's3s_2', minuteMark: 'Min 12', durationMin: 15, title: 'Tava 1: Frittata la cuptor (3 porții)', detail: 'Bate 3 ouă + 360ml albuș cu dovlecel cubulețe și spanac, toarnă într-o tavă cu hârtie de copt și coace 20 min la 190°C.' },
        { id: 's3s_3', minuteMark: 'Min 28', durationMin: 16, title: 'Tava 2: Merluciu grecesc + dres papricaș', detail: 'Așază merluciul cu passata, usturoi, oregano și lămâie la cuptor 16 min. Oprește focul la papricaș și drege sosul cu 150g iaurt grecesc 2%.' },
        { id: 's3s_4', minuteMark: 'Min 44', durationMin: 11, title: 'Piure cu spanac + 9 caserole (incl. Mic Dejun)', detail: 'Pasează jumătate din cartofi cu ulei de măsline și înăbușă spanacul 2 min. Porționează Frittata (3), Papricașul (3) și Merluciul (3).' },
      ],
      shoppingList: [
        { id: 's3_sun_pui', name: 'Piept de pui', quantity: 540, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (3 porții)'] },
        { id: 's3_sun_cod', name: 'File merluciu / cod', quantity: 530, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină (3 porții)'] },
        { id: 's3_sun_oua', name: 'Ouă', quantity: 3, unit: 'buc', category: 'Lactate & Ouă', usedIn: ['Frittata (3 porții)'] },
        { id: 's3_sun_albus', name: 'Albuș lichid pasteurizat', quantity: 400, unit: 'ml', category: 'Lactate & Ouă', usedIn: ['Frittata (3 porții)'] },
        { id: 's3_sun_iaurt', name: 'Iaurt grecesc 2%', quantity: 450, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun', 'Papricaș'] },
        { id: 's3_sun_skyr', name: 'Skyr 0% grăsime', quantity: 600, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Gustare (3 zile)'] },
        { id: 's3_sun_berries', name: 'Fructe de pădure', quantity: 210, unit: 'g', category: 'Legume & Fructe', usedIn: ['Gustare'] },
        { id: 's3_sun_dovlecel', name: 'Dovlecei', quantity: 540, unit: 'g', category: 'Legume & Fructe', usedIn: ['Frittata', 'Papricaș'] },
        { id: 's3_sun_spanac', name: 'Spanac baby', quantity: 330, unit: 'g', category: 'Legume & Fructe', usedIn: ['Frittata', 'Cină'] },
        { id: 's3_sun_morcov', name: 'Morcovi', quantity: 225, unit: 'g', category: 'Legume & Fructe', usedIn: ['Papricaș'] },
        { id: 's3_sun_cartofi', name: 'Cartofi albi', quantity: 1050, unit: 'g', category: 'Legume & Fructe', usedIn: ['Papricaș', 'Piure Cină'] },
        { id: 's3_sun_usturoi', name: 'Usturoi', quantity: 1, unit: 'căpățână', category: 'Legume & Fructe', usedIn: ['Cină'] },
        { id: 's3_sun_lamai', name: 'Lămâi', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Cină'] },
        { id: 's3_sun_paine', name: 'Pâine cu maia (min. 6 felii)', quantity: 1, unit: 'buc', category: 'Pâine & Conserve', usedIn: ['Mic Dejun'] },
      ],
    },
    wednesdayBatch: {
      id: 'wednesday',
      code: 'WED',
      label: 'Lot Miercuri',
      cookDayName: 'Miercuri',
      days: ['Miercuri', 'Joi', 'Vineri', 'Sâmbătă'],
      daysRangeLabel: 'Mie–Sâm (4 zile)',
      daysCount: 4,
      cookTimeMin: 60,
      summary: 'Mâncărică fasole verde cu curcan (4 prânzuri), Somon cu quinoa (Mie–Joi) & Salată caldă cu macrou/sardine (Vin–Sâm).',
      meals: [
        {
          id: 's3_wed_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Terci „plăcintă cu mere” (măr ras, scorțișoară, Skyr 200g & in)',
          portionsLabel: 'Rapid dimineața (4 zile)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 475, proteina: 33, carbohidrati: 66, grasimiTotale: 9.5, grasimiSaturate: 1.5, fibre: 11.8 },
          ingredients1Pers: [
            { name: 'Fulgi de ovăz', quantity: 60, unit: 'g', isPantry: true },
            { name: 'Măr curățat și ras (jumătate)', quantity: 0.5, unit: 'buc', shoppingItemId: 's3_wed_mere' },
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's3_wed_skyr' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Scorțișoară Ceylon'],
        },
        {
          id: 's3_wed_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Mâncărică scăzută de fasole verde fideluță cu curcan & cartofi la cuptor',
          portionsLabel: 'Lot Miercuri · 4 porții (Mie–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 610, proteina: 51, carbohidrati: 63, grasimiTotale: 14, grasimiSaturate: 2.3, fibre: 11.2 },
          ingredients1Pers: [
            { name: 'Piept de curcan', quantity: 175, unit: 'g', shoppingItemId: 's3_wed_curcan' },
            { name: 'Fasole verde fideluță (bine fiartă)', quantity: 160, unit: 'g', shoppingItemId: 's3_wed_fasole' },
            { name: 'Passata fină de roșii', quantity: 100, unit: 'g', isPantry: true },
            { name: 'Cartofi cuburi la cuptor', quantity: 185, unit: 'g', shoppingItemId: 's3_wed_cartofi' },
            { name: 'Usturoi', quantity: 1, unit: 'cățel', shoppingItemId: 's3_wed_usturoi' },
            { name: 'Mărar proaspăt', quantity: 8, unit: 'g', shoppingItemId: 's3_wed_marar' },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Mărar', 'Boia dulce', 'Piper negru'],
        },
        {
          id: 's3_wed_gustare',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină), cottage 2% & pară moale / banană',
          portionsLabel: 'Zilnic (Mie–Sâm)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 335, proteina: 39, carbohidrati: 32, grasimiTotale: 5.8, grasimiSaturate: 2.5, fibre: 4.0 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Brânză cottage 2%', quantity: 150, unit: 'g', shoppingItemId: 's3_wed_cottage' },
            { name: 'Pară moale fără coajă / banană', quantity: 1, unit: 'buc', shoppingItemId: 's3_wed_fructe_gustare' },
          ],
          spices: [],
        },
        {
          id: 's3_wed_cina_early',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Somon la cuptor cu ierburi, quinoa / orez & dovlecel cu morcov copți',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Lot Miercuri · 2 porții (Mie–Joi)',
          prepStyle: 'Batch',
          subSplit: 'early',
          macros1Pers: { kcal: 665, proteina: 40, carbohidrati: 55, grasimiTotale: 29, grasimiSaturate: 5.0, fibre: 8.4 },
          ingredients1Pers: [
            { name: 'File somon', quantity: 150, unit: 'g', shoppingItemId: 's3_wed_somon' },
            { name: 'Quinoa / orez (crud)', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Dovlecel', quantity: 100, unit: 'g', shoppingItemId: 's3_wed_dovlecel' },
            { name: 'Morcov', quantity: 80, unit: 'g', shoppingItemId: 's3_wed_morcov' },
          ],
          spices: ['Cimbru', 'Oregano', 'Piper negru'],
        },
        {
          id: 's3_wed_cina_late',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Salată caldă de cartofi natur cu macrou/sardine, lămâie & broccoli la abur',
          subtitle: 'Vineri – Sâmbătă (asamblare 3 min)',
          portionsLabel: 'Asamblare 3 min · 2 porții (Vin–Sâm)',
          prepStyle: 'Asamblare 3 min',
          subSplit: 'late',
          macros1Pers: { kcal: 610, proteina: 36, carbohidrati: 51, grasimiTotale: 27, grasimiSaturate: 5.2, fibre: 7.8 },
          ingredients1Pers: [
            { name: 'Macrou / sardine conservă (suc propriu / ulei măsline scurs)', quantity: 1, unit: 'conservă', shoppingItemId: 's3_wed_conserve' },
            { name: 'Cartofi natur (fierți Miercuri)', quantity: 210, unit: 'g', shoppingItemId: 's3_wed_cartofi' },
            { name: 'Broccoli la abur (gătit Miercuri)', quantity: 140, unit: 'g', shoppingItemId: 's3_wed_broccoli' },
            { name: 'Lămâie', quantity: 0.5, unit: 'buc', shoppingItemId: 's3_wed_lamaie' },
            { name: 'Pătrunjel proaspăt', quantity: 10, unit: 'g', shoppingItemId: 's3_wed_patrunjel' },
          ],
          spices: ['Pătrunjel', 'Piper negru'],
          digestiveNote: 'Conservele se deschid proaspăt Vin–Sâm peste cartofii încălziți 2 min.',
        },
      ],
      parallelSteps: [
        { id: 's3w_1', minuteMark: 'Min 0', durationMin: 12, title: 'Cuptor 200°C + cratița de fasole verde', detail: 'Bagă cartofii cuburi (740g) la cuptor. Pune pe foc mâncărica de fasole verde fideluță cu piept de curcan, passata și usturoi (30 min).' },
        { id: 's3w_2', minuteMark: 'Min 12', durationMin: 15, title: 'Quinoa + cartofi natur & broccoli', detail: 'Fierbe quinoa/orezul (130g) pentru Mie–Joi și fierbe 420g cartofi natur + 280g broccoli la abur (bază gata pentru Vin–Sâm).' },
        { id: 's3w_3', minuteMark: 'Min 28', durationMin: 17, title: 'Tava: Somon + dovlecel & morcov', detail: 'Coace fileurile de somon cu ierburi alături de dovlecel și morcov felii (16 min la 200°C).' },
        { id: 's3w_4', minuteMark: 'Min 45', durationMin: 15, title: 'Porționare în 8 caserole', detail: 'Adaugă mărarul în mâncărică. Porționează: 4× Curcan cu fasole verde & cartofi, 2× Somon cu quinoa, 2× Bază cartofi+broccoli (Vin–Sâm adaugi conserva + lămâie).' },
      ],
      shoppingList: [
        { id: 's3_wed_curcan', name: 'Piept de curcan', quantity: 700, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (4 porții)'] },
        { id: 's3_wed_somon', name: 'File somon proaspăt', quantity: 300, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Mie–Joi'] },
        { id: 's3_wed_skyr', name: 'Skyr 0% grăsime', quantity: 800, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's3_wed_cottage', name: 'Brânză cottage 2%', quantity: 600, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Gustare (4 zile)'] },
        { id: 's3_wed_mere', name: 'Mere', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's3_wed_fructe_gustare', name: 'Pere moi / banane', quantity: 4, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Gustare (4 zile)'] },
        { id: 's3_wed_fasole', name: 'Fasole verde fideluță (proaspătă/congelată)', quantity: 640, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (4 porții)'] },
        { id: 's3_wed_cartofi', name: 'Cartofi albi', quantity: 1160, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz', 'Cină Vin–Sâm'] },
        { id: 's3_wed_dovlecel', name: 'Dovlecel', quantity: 200, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's3_wed_morcov', name: 'Morcovi', quantity: 160, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's3_wed_broccoli', name: 'Broccoli', quantity: 280, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Vin–Sâm'] },
        { id: 's3_wed_usturoi', name: 'Usturoi', quantity: 1, unit: 'căpățână', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's3_wed_lamaie', name: 'Lămâie', quantity: 1, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Cină Vin–Sâm'] },
        { id: 's3_wed_marar', name: 'Mărar proaspăt', quantity: 1, unit: 'legătură', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's3_wed_patrunjel', name: 'Pătrunjel proaspăt', quantity: 1, unit: 'legătură', category: 'Legume & Fructe', usedIn: ['Cină Vin–Sâm'] },
        { id: 's3_wed_conserve', name: 'Conserve macrou / sardine (suc propriu / ulei măsline)', quantity: 2, unit: 'buc', category: 'Pâine & Conserve', usedIn: ['Cină Vin–Sâm'] },
      ],
    },
  },

  // =========================================================================
  // S4 — TEX-MEX BLÂND & BISTRO
  // =========================================================================
  {
    weekIndex: 4,
    code: 'S4',
    title: 'Tex-Mex Blând & Bistro',
    subtitle: 'Chili ușor curcan cu linte roșie, chiftele pește alb, paste Bolognese curate & pui cremos cu ciuperci',
    sundayBatch: {
      id: 'sunday',
      code: 'SUN',
      label: 'Lot Duminică',
      cookDayName: 'Duminică',
      days: ['Duminică', 'Luni', 'Marți'],
      daysRangeLabel: 'Dum–Mar (3 zile)',
      daysCount: 3,
      cookTimeMin: 55,
      summary: 'Chili ușor curcan cu linte roșie + orez (3 prânzuri) & Chiftele pește alb la cuptor cu cartof dulce (3 cine).',
      meals: [
        {
          id: 's4_sun_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Terci proteic clasic (ovăz, Skyr 200g, in & afine)',
          portionsLabel: 'Rapid dimineața (3 zile)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 495, proteina: 34, carbohidrati: 66, grasimiTotale: 10, grasimiSaturate: 1.6, fibre: 11.8 },
          ingredients1Pers: [
            { name: 'Fulgi de ovăz', quantity: 60, unit: 'g', isPantry: true },
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's4_sun_skyr' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Afine', quantity: 80, unit: 'g', shoppingItemId: 's4_sun_afine' },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Scorțișoară Ceylon'],
        },
        {
          id: 's4_sun_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Chili ușor de curcan cu linte roșie decorticată, morcov ras & orez basmati',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 695, proteina: 53, carbohidrati: 85, grasimiTotale: 15, grasimiSaturate: 2.9, fibre: 10.8 },
          ingredients1Pers: [
            { name: 'Carne tocată slabă curcan', quantity: 170, unit: 'g', shoppingItemId: 's4_sun_curcan_tocat' },
            { name: 'Linte roșie decorticată', quantity: 40, unit: 'g', isPantry: true },
            { name: 'Passata fină de roșii', quantity: 120, unit: 'g', isPantry: true },
            { name: 'Morcov ras', quantity: 80, unit: 'g', shoppingItemId: 's4_sun_morcov' },
            { name: 'Orez basmati (crud)', quantity: 65, unit: 'g', isPantry: true },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Chimion', 'Boia afumată', 'Oregano'],
          digestiveNote: 'Linte roșie decorticată în locul fasolei boabe — zero coji tari.',
        },
        {
          id: 's4_sun_gustare',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină) & banană',
          portionsLabel: 'Zilnic (Dum–Mar)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 245, proteina: 24, carbohidrati: 32, grasimiTotale: 2, grasimiSaturate: 0.7, fibre: 3.2 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Banană', quantity: 1, unit: 'buc', shoppingItemId: 's4_sun_banane' },
          ],
          spices: [],
        },
        {
          id: 's4_sun_cina',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Chiftele de pește alb la cuptor cu piure de cartof dulce & broccoli la abur',
          portionsLabel: 'Lot Duminică · 3 porții (Dum–Mar)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 615, proteina: 44, carbohidrati: 62, grasimiTotale: 19, grasimiSaturate: 3.3, fibre: 9.8 },
          ingredients1Pers: [
            { name: 'File cod / merluciu', quantity: 170, unit: 'g', shoppingItemId: 's4_sun_cod' },
            { name: 'Ou (pentru legare)', quantity: 0.5, unit: 'buc', shoppingItemId: 's4_sun_oua' },
            { name: 'Ovăz măcinat', quantity: 20, unit: 'g', isPantry: true },
            { name: 'Mărar proaspăt', quantity: 10, unit: 'g', shoppingItemId: 's4_sun_marar' },
            { name: 'Cartof dulce (piure)', quantity: 185, unit: 'g', shoppingItemId: 's4_sun_cartof_dulce' },
            { name: 'Broccoli la abur', quantity: 140, unit: 'g', shoppingItemId: 's4_sun_broccoli' },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Mărar', 'Piper alb'],
        },
      ],
      parallelSteps: [
        { id: 's4s_1', minuteMark: 'Min 0', durationMin: 12, title: 'Cuptor 200°C + orez & cartof dulce', detail: 'Pune orezul basmati (195g) și cartoful dulce cuburi (555g) la fiert; pregătește sita de abur pentru broccoli.' },
        { id: 's4s_2', minuteMark: 'Min 12', durationMin: 16, title: 'Oala mare: Chili ușor de curcan', detail: 'Gătește curcanul tocat cu morcov ras, 120g linte roșie, passata, chimion și boia afumată (fierbe 22 min la foc mic).' },
        { id: 's4s_3', minuteMark: 'Min 26', durationMin: 18, title: 'Tava: Chiftele de pește alb la cuptor', detail: 'Toacă mărunt peștele, amestecă cu 2 ouă, 60g ovăz măcinat și mărar; formează 9–12 chiftele și coace 18 min la 200°C. Gătește broccoli la abur 8 min.' },
        { id: 's4s_4', minuteMark: 'Min 44', durationMin: 11, title: 'Piure cartof dulce + 6 caserole', detail: 'Pasează cartoful dulce cu ulei de măsline. Porționează: 3× Chili curcan + orez (Prânz Dum–Mar) și 3× Chiftele pește + piure + broccoli (Cină Dum–Mar).' },
      ],
      shoppingList: [
        { id: 's4_sun_curcan_tocat', name: 'Carne tocată slabă de curcan (<5% gr.)', quantity: 510, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (3 porții)'] },
        { id: 's4_sun_cod', name: 'File cod / merluciu', quantity: 510, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină (3 porții)'] },
        { id: 's4_sun_skyr', name: 'Skyr 0% grăsime', quantity: 600, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (3 zile)'] },
        { id: 's4_sun_oua', name: 'Ouă', quantity: 2, unit: 'buc', category: 'Lactate & Ouă', usedIn: ['Chiftele pește'] },
        { id: 's4_sun_afine', name: 'Afine', quantity: 240, unit: 'g', category: 'Legume & Fructe', usedIn: ['Mic Dejun (3 zile)'] },
        { id: 's4_sun_banane', name: 'Banane', quantity: 3, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Gustare (3 zile)'] },
        { id: 's4_sun_morcov', name: 'Morcovi', quantity: 240, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz'] },
        { id: 's4_sun_cartof_dulce', name: 'Cartofi dulci', quantity: 560, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină (3 porții)'] },
        { id: 's4_sun_broccoli', name: 'Broccoli', quantity: 420, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină (3 porții)'] },
        { id: 's4_sun_marar', name: 'Mărar proaspăt', quantity: 1, unit: 'legătură', category: 'Legume & Fructe', usedIn: ['Cină'] },
      ],
    },
    wednesdayBatch: {
      id: 'wednesday',
      code: 'WED',
      label: 'Lot Miercuri',
      cookDayName: 'Miercuri',
      days: ['Miercuri', 'Joi', 'Vineri', 'Sâmbătă'],
      daysRangeLabel: 'Mie–Sâm (4 zile)',
      daysCount: 4,
      cookTimeMin: 60,
      summary: 'Paste Bolognese curate (4 prânzuri), Păstrăv/somon cu piure conopidă (Mie–Joi) & Pui cremos ciuperci (Vin–Sâm).',
      meals: [
        {
          id: 's4_wed_md',
          slot: 'mic_dejun',
          slotLabel: 'Mic Dejun',
          completionKey: 'nut_mic_dejun',
          title: 'Omletă cu ciuperci tăiate mărunt, pâine maia & iaurt 2% cu in',
          portionsLabel: 'Rapid dimineața (4 zile)',
          prepStyle: 'Rapid',
          subSplit: 'all',
          macros1Pers: { kcal: 485, proteina: 37, carbohidrati: 43, grasimiTotale: 16, grasimiSaturate: 3.4, fibre: 7.2 },
          ingredients1Pers: [
            { name: 'Ou întreg', quantity: 1, unit: 'buc', shoppingItemId: 's4_wed_oua' },
            { name: 'Albuș pasteurizat (≈ 4 albușuri)', quantity: 120, unit: 'ml', shoppingItemId: 's4_wed_albus' },
            { name: 'Ciuperci champignon (tăiate mărunt, bine gătite)', quantity: 80, unit: 'g', shoppingItemId: 's4_wed_ciuperci' },
            { name: 'Pâine cu maia', quantity: 2, unit: 'felii', shoppingItemId: 's4_wed_paine' },
            { name: 'Iaurt grecesc 2%', quantity: 100, unit: 'g', shoppingItemId: 's4_wed_iaurt' },
            { name: 'Semințe de in măcinate', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ceai verde', quantity: 1, unit: 'cană', isPantry: true },
          ],
          spices: ['Cimbru', 'Piper negru'],
        },
        {
          id: 's4_wed_pranz',
          slot: 'pranz',
          slotLabel: 'Prânz',
          completionKey: 'nut_pranz',
          title: 'Paste Bolognese curate (pui/curcan + legume pasate în sos) & drojdie inactivă',
          portionsLabel: 'Lot Miercuri · 4 porții (Mie–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'all',
          macros1Pers: { kcal: 670, proteina: 51, carbohidrati: 72, grasimiTotale: 17, grasimiSaturate: 3.1, fibre: 8.6 },
          ingredients1Pers: [
            { name: 'Carne tocată slabă pui / curcan', quantity: 175, unit: 'g', shoppingItemId: 's4_wed_tocat' },
            { name: 'Morcov (pasat în sos)', quantity: 70, unit: 'g', shoppingItemId: 's4_wed_morcov' },
            { name: 'Dovlecel (pasat în sos)', quantity: 90, unit: 'g', shoppingItemId: 's4_wed_dovlecel' },
            { name: 'Passata fină de roșii', quantity: 120, unit: 'g', isPantry: true },
            { name: 'Paste (cântărite crude)', quantity: 70, unit: 'g', isPantry: true },
            { name: 'Drojdie inactivă (fulgi)', quantity: 10, unit: 'g', isPantry: true },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Busuioc', 'Oregano', 'Piper negru'],
        },
        {
          id: 's4_wed_gustare_early',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină), Skyr 0% & măr curățat',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Mie–Joi (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'early',
          macros1Pers: { kcal: 305, proteina: 44, carbohidrati: 28, grasimiTotale: 2, grasimiSaturate: 0.6, fibre: 3.8 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's4_wed_skyr' },
            { name: 'Măr curățat de coajă', quantity: 1, unit: 'buc', shoppingItemId: 's4_wed_mere' },
          ],
          spices: [],
        },
        {
          id: 's4_wed_gustare_late',
          slot: 'gustare',
          slotLabel: 'Gustare',
          completionKey: 'nut_gustare',
          title: 'Shake proteic (22g P + creatină), Skyr 0% & afine',
          subtitle: 'Vineri – Sâmbătă',
          portionsLabel: 'Vin–Sâm (2 zile)',
          prepStyle: 'Rapid',
          subSplit: 'late',
          macros1Pers: { kcal: 300, proteina: 44, carbohidrati: 26, grasimiTotale: 2.2, grasimiSaturate: 0.7, fibre: 3.4 },
          ingredients1Pers: [
            { name: 'Pudră proteică (2 cupe)', quantity: 28, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Creatină monohidrată', quantity: 2.4, unit: 'g', isPantry: true, lockedToSinglePerson: true },
            { name: 'Skyr 0%', quantity: 200, unit: 'g', shoppingItemId: 's4_wed_skyr' },
            { name: 'Afine', quantity: 70, unit: 'g', shoppingItemId: 's4_wed_afine' },
          ],
          spices: [],
        },
        {
          id: 's4_wed_cina_early',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'File păstrăv / somon cu lămâie & usturoi + piure de conopidă și cartof',
          subtitle: 'Miercuri – Joi',
          portionsLabel: 'Lot Miercuri · 2 porții (Mie–Joi)',
          prepStyle: 'Batch',
          subSplit: 'early',
          macros1Pers: { kcal: 615, proteina: 38, carbohidrati: 44, grasimiTotale: 30, grasimiSaturate: 5.1, fibre: 7.6 },
          ingredients1Pers: [
            { name: 'File păstrăv / somon', quantity: 160, unit: 'g', shoppingItemId: 's4_wed_pastrav' },
            { name: 'Lămâie', quantity: 0.5, unit: 'buc', shoppingItemId: 's4_wed_lamaie' },
            { name: 'Usturoi', quantity: 1, unit: 'cățel', shoppingItemId: 's4_wed_usturoi' },
            { name: 'Conopidă', quantity: 120, unit: 'g', shoppingItemId: 's4_wed_conopida' },
            { name: 'Cartofi albi', quantity: 160, unit: 'g', shoppingItemId: 's4_wed_cartofi' },
          ],
          spices: ['Cimbru', 'Piper alb'],
        },
        {
          id: 's4_wed_cina_late',
          slot: 'cina',
          slotLabel: 'Cină',
          completionKey: 'nut_cina',
          title: 'Tocăniță cremoasă de pui cu ciuperci, iaurt 2% & orez / cartofi natur',
          subtitle: 'Vineri – Sâmbătă',
          portionsLabel: 'Lot Miercuri · 2 porții (Vin–Sâm)',
          prepStyle: 'Batch',
          subSplit: 'late',
          macros1Pers: { kcal: 595, proteina: 49, carbohidrati: 58, grasimiTotale: 16, grasimiSaturate: 3.1, fibre: 6.8 },
          ingredients1Pers: [
            { name: 'Piept de pui', quantity: 165, unit: 'g', shoppingItemId: 's4_wed_pui' },
            { name: 'Ciuperci champignon (felii subțiri)', quantity: 100, unit: 'g', shoppingItemId: 's4_wed_ciuperci' },
            { name: 'Usturoi', quantity: 1, unit: 'cățel', shoppingItemId: 's4_wed_usturoi' },
            { name: 'Pătrunjel proaspăt', quantity: 10, unit: 'g', shoppingItemId: 's4_wed_patrunjel' },
            { name: 'Iaurt grecesc 2% (dres la final)', quantity: 60, unit: 'g', shoppingItemId: 's4_wed_iaurt' },
            { name: 'Cartofi natur (sau 65g orez)', quantity: 185, unit: 'g', shoppingItemId: 's4_wed_cartofi' },
            { name: 'Ulei de măsline extravirgin', quantity: 10, unit: 'ml', isPantry: true },
          ],
          spices: ['Pătrunjel', 'Cimbru', 'Piper negru'],
        },
      ],
      parallelSteps: [
        { id: 's4w_1', minuteMark: 'Min 0', durationMin: 12, title: 'Cuptor 200°C + paste & oale cartofi', detail: 'Fierbe pastele (280g), oala cu cartofi+conopidă pentru piure (Mie–Joi) și oala de cartofi natur (Vin–Sâm).' },
        { id: 's4w_2', minuteMark: 'Min 12', durationMin: 18, title: 'Sos Bolognese curat (4 porții)', detail: 'Înăbușă morcovul și dovlecelul, pasează-le cu passata și adaugă peste carnea tocată de pui/curcan cu busuioc și oregano (20 min).' },
        { id: 's4w_3', minuteMark: 'Min 28', durationMin: 17, title: 'Păstrăv la cuptor + Pui cu ciuperci', detail: 'Coace păstrăvul/somonul cu lămâie și usturoi (15 min la 200°C). În paralel, gătește pieptul de pui cu 200g ciuperci și usturoi, apoi drege-l stins cu 120g iaurt 2% și pătrunjel.' },
        { id: 's4w_4', minuteMark: 'Min 45', durationMin: 15, title: 'Piure + 8 caserole etichetate', detail: 'Pasează conopida + cartofii. Porționează: 4× Paste Bolognese (+ drojdie inactivă), 2× Păstrăv + piure (Mie–Joi), 2× Pui ciuperci + cartofi (Vin–Sâm).' },
      ],
      shoppingList: [
        { id: 's4_wed_tocat', name: 'Carne tocată slabă pui / curcan (<5% gr.)', quantity: 700, unit: 'g', category: 'Carne & Pește', usedIn: ['Prânz (4 porții)'] },
        { id: 's4_wed_pui', name: 'Piept de pui', quantity: 330, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Vin–Sâm'] },
        { id: 's4_wed_pastrav', name: 'File păstrăv / somon', quantity: 320, unit: 'g', category: 'Carne & Pește', usedIn: ['Cină Mie–Joi'] },
        { id: 's4_wed_oua', name: 'Ouă', quantity: 4, unit: 'buc', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's4_wed_albus', name: 'Albuș lichid pasteurizat', quantity: 500, unit: 'ml', category: 'Lactate & Ouă', usedIn: ['Mic Dejun (4 zile)'] },
        { id: 's4_wed_iaurt', name: 'Iaurt grecesc 2%', quantity: 520, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Mic Dejun', 'Cină Vin–Sâm'] },
        { id: 's4_wed_skyr', name: 'Skyr 0% grăsime', quantity: 800, unit: 'g', category: 'Lactate & Ouă', usedIn: ['Gustare (4 zile)'] },
        { id: 's4_wed_ciuperci', name: 'Ciuperci champignon', quantity: 520, unit: 'g', category: 'Legume & Fructe', usedIn: ['Mic Dejun', 'Cină Vin–Sâm'] },
        { id: 's4_wed_morcov', name: 'Morcovi', quantity: 280, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (4 porții)'] },
        { id: 's4_wed_dovlecel', name: 'Dovlecei', quantity: 360, unit: 'g', category: 'Legume & Fructe', usedIn: ['Prânz (4 porții)'] },
        { id: 's4_wed_mere', name: 'Mere', quantity: 2, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Gustare Mie–Joi'] },
        { id: 's4_wed_afine', name: 'Afine', quantity: 140, unit: 'g', category: 'Legume & Fructe', usedIn: ['Gustare Vin–Sâm'] },
        { id: 's4_wed_conopida', name: 'Conopidă', quantity: 240, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's4_wed_cartofi', name: 'Cartofi albi', quantity: 690, unit: 'g', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi', 'Cină Vin–Sâm'] },
        { id: 's4_wed_usturoi', name: 'Usturoi', quantity: 1, unit: 'căpățână', category: 'Legume & Fructe', usedIn: ['Cină Mie–Sâm'] },
        { id: 's4_wed_lamaie', name: 'Lămâie', quantity: 1, unit: 'buc', category: 'Legume & Fructe', usedIn: ['Cină Mie–Joi'] },
        { id: 's4_wed_patrunjel', name: 'Pătrunjel proaspăt', quantity: 1, unit: 'legătură', category: 'Legume & Fructe', usedIn: ['Cină Vin–Sâm'] },
        { id: 's4_wed_paine', name: 'Pâine cu maia (min. 8 felii)', quantity: 1, unit: 'buc', category: 'Pâine & Conserve', usedIn: ['Mic Dejun (4 zile)'] },
      ],
    },
  },
];

// =========================================================================
// DETERMINISTIC HELPERS (EUROPE/BUCHAREST DATE-ALIGNED)
// =========================================================================

export function getSeason2027ForDate(dateISO: string): SeasonalAdaptation2027 {
  const month = parseInt(dateISO.slice(5, 7), 10) || 1;
  return (
    SEASONAL_ADAPTATIONS_2027.find((s) => s.months.includes(month)) ||
    SEASONAL_ADAPTATIONS_2027[0]
  );
}

/**
 * Computes automatic 1..4 week rotation index starting strictly from Sunday, Jan 3, 2027.
 * Handles dates prior to Jan 3, 2027 cleanly via positive modulo.
 */
export function computeAutoWeekIndex2027(dateISO: string): NutritionWeekIndex {
  const diffDays = daysBetweenISO(NUTRITION_ANCHOR_SUNDAY_ISO, dateISO);
  const weekOffset = Math.floor(diffDays / 7);
  const idx = ((((weekOffset % 4) + 4) % 4) + 1) as NutritionWeekIndex;
  return idx;
}

export function getWeekPlan2027(weekIndex: NutritionWeekIndex): NutritionWeekPlan2027 {
  return NUTRITION_WEEKS_2027[weekIndex - 1] || NUTRITION_WEEKS_2027[0];
}

/**
 * Returns the Sunday ISO that opens the current Sun–Sat nutrition week.
 * Sunday (dow=7) -> same day; Mon (1) -> -1; ... Sat (6) -> -6.
 */
export function getNutritionWeekStartSundayISO(dateISO: string): string {
  const dow = getDayOfWeekRo(dateISO); // 1=Mon .. 7=Sun
  return dow === 7 ? dateISO : addDaysISO(dateISO, -dow);
}

/**
 * Builds persistent shopping trip key like `2027-W01-SUN` or `2027-W01-WED`
 * anchored to Sunday Jan 3, 2027 (or standard calendar week for other years).
 */
export function getShoppingTripKey2027(dateISO: string, batchId: BatchSlotId): string {
  const sundayISO = getNutritionWeekStartSundayISO(dateISO);
  const year = parseInt(sundayISO.slice(0, 4), 10) || 2027;
  const jan1 = `${year}-01-01`;
  const dayOfYear = Math.max(0, daysBetweenISO(jan1, sundayISO));
  const weekNum = Math.min(53, Math.floor(dayOfYear / 7) + 1);
  const suffix = batchId === 'sunday' ? 'SUN' : 'WED';
  return `${year}-W${String(weekNum).padStart(2, '0')}-${suffix}`;
}

export interface ResolvedActiveNutritionDay2027 {
  dateISO: string;
  dayOfWeek: number; // 1=Luni .. 7=Duminică
  dayNameRo: string;
  autoWeekIndex: NutritionWeekIndex;
  effectiveWeekIndex: NutritionWeekIndex;
  weekPlan: NutritionWeekPlan2027;
  activeBatch: NutritionBatch2027;
  activeBatchId: BatchSlotId;
  shoppingTripKey: string;
  isShoppingCookDay: boolean; // True on Duminică (7) or Miercuri (3)
  season: SeasonalAdaptation2027;
  /** Exact 4 meals for today (automatically resolving Mie–Joi vs Vin–Sâm splits!) */
  todayMeals: BatchMealSpec2027[];
  dailyTargetMacros1Pers: NutritionMacros2027;
}

const DAY_NAMES_RO_MAP = ['', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

export function resolveNutritionDay2027(
  dateISO: string,
  weekOverride?: NutritionWeekIndex | null
): ResolvedActiveNutritionDay2027 {
  const dayOfWeek = getDayOfWeekRo(dateISO);
  const autoWeekIndex = computeAutoWeekIndex2027(dateISO);
  const effectiveWeekIndex = weekOverride || autoWeekIndex;
  const weekPlan = getWeekPlan2027(effectiveWeekIndex);

  // Strict Sun–Tue (7, 1, 2) = sundayBatch | Wed–Sat (3, 4, 5, 6) = wednesdayBatch
  const activeBatchId: BatchSlotId =
    dayOfWeek === 7 || dayOfWeek === 1 || dayOfWeek === 2 ? 'sunday' : 'wednesday';
  const activeBatch =
    activeBatchId === 'sunday' ? weekPlan.sundayBatch : weekPlan.wednesdayBatch;

  const isEarlyWed = dayOfWeek === 3 || dayOfWeek === 4;
  const slotOrder: MealSlotId[] = ['mic_dejun', 'pranz', 'gustare', 'cina'];

  const todayMeals: BatchMealSpec2027[] = slotOrder
    .map((slot) => {
      const candidates = activeBatch.meals.filter((m) => m.slot === slot);
      if (candidates.length === 1) return candidates[0];
      const desiredSplit = activeBatchId === 'wednesday' ? (isEarlyWed ? 'early' : 'late') : 'all';
      return (
        candidates.find((m) => m.subSplit === desiredSplit) ||
        candidates.find((m) => m.subSplit === 'all' || !m.subSplit) ||
        candidates[0]
      );
    })
    .filter((m): m is BatchMealSpec2027 => Boolean(m));

  const dailyTargetMacros1Pers = todayMeals.reduce<NutritionMacros2027>(
    (acc, m) => ({
      kcal: acc.kcal + m.macros1Pers.kcal,
      proteina: acc.proteina + m.macros1Pers.proteina,
      carbohidrati: acc.carbohidrati + m.macros1Pers.carbohidrati,
      grasimiTotale: Math.round((acc.grasimiTotale + m.macros1Pers.grasimiTotale) * 10) / 10,
      grasimiSaturate: Math.round((acc.grasimiSaturate + m.macros1Pers.grasimiSaturate) * 10) / 10,
      fibre: Math.round((acc.fibre + m.macros1Pers.fibre) * 10) / 10,
    }),
    { kcal: 0, proteina: 0, carbohidrati: 0, grasimiTotale: 0, grasimiSaturate: 0, fibre: 0 }
  );

  return {
    dateISO,
    dayOfWeek,
    dayNameRo: DAY_NAMES_RO_MAP[dayOfWeek] || 'Luni',
    autoWeekIndex,
    effectiveWeekIndex,
    weekPlan,
    activeBatch,
    activeBatchId,
    shoppingTripKey: getShoppingTripKey2027(dateISO, activeBatchId),
    isShoppingCookDay: dayOfWeek === 7 || dayOfWeek === 3,
    season: getSeason2027ForDate(dateISO),
    todayMeals,
    dailyTargetMacros1Pers,
  };
}

/** Smart unit formatter scaling 1× / 2× cleanly (e.g. 540 g × 2 -> 1.08 kg; 500 ml × 2 -> 1 L) */
export function formatScaledQuantity2027(
  baseQty: number,
  unit: string,
  multiplier: 1 | 2,
  lockedToSinglePerson = false
): string {
  const effectiveMul = lockedToSinglePerson ? 1 : multiplier;
  const val = Math.round(baseQty * effectiveMul * 100) / 100;

  if (unit === 'g' && val >= 1000) {
    const kg = Math.round((val / 1000) * 100) / 100;
    return `${kg} kg`;
  }
  if (unit === 'ml' && val >= 1000) {
    const liters = Math.round((val / 1000) * 100) / 100;
    return `${liters} L`;
  }
  const clean = Number.isInteger(val) ? String(val) : String(val);
  return `${clean} ${unit}`;
}

/** Builds a clean 1-tap Gemini recipe prompt for any meal in the 2027 Batch Plan */
export function buildMealGeminiPrompt2027(
  meal: BatchMealSpec2027,
  multiplier: 1 | 2,
  season: SeasonalAdaptation2027
): string {
  const persText = multiplier === 2 ? '2 persoane (porții duble)' : '1 persoană';
  const ingLines = meal.ingredients1Pers
    .map((ing) => {
      const qtyStr = formatScaledQuantity2027(
        ing.quantity,
        ing.unit,
        multiplier,
        Boolean(ing.lockedToSinglePerson)
      );
      const lockNote = ing.lockedToSinglePerson && multiplier === 2 ? ' [strict 1 pers.]' : '';
      return `- ${ing.name}: ${qtyStr}${lockNote}`;
    })
    .join('\n');

  return [
    `Dă-mi rețeta clară, pas cu pas, pentru:`,
    `🍽️ ${meal.title} (${persText} · Sezon: ${season.name})`,
    ``,
    `Ingrediente (${persText}):`,
    ingLines,
    ``,
    meal.spices.length > 0 ? `Condimente: ${meal.spices.join(', ')}` : '',
    `Reguli obligatorii: digestie blândă (fără prăjeli, legume gătite moale, fără coji tari), anti-LDL (uleiul de măsline pus la final).`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Automated integrity cross-check across all 8 batches:
 * verifies every fresh meal ingredient maps to an existing ShoppingItem2027 in that exact batch,
 * every batch has 4+ parallel cook steps, and daily macros stay within anti-LDL & high-protein targets.
 */
export function validateNutritionPlan2027Integrity(): string[] {
  const issues: string[] = [];
  for (const wk of NUTRITION_WEEKS_2027) {
    for (const batch of [wk.sundayBatch, wk.wednesdayBatch]) {
      const shopIds = new Set(batch.shoppingList.map((s) => s.id));
      if (batch.parallelSteps.length < 4) {
        issues.push(`${wk.code} ${batch.code}: fewer than 4 parallel cooking steps`);
      }
      for (const meal of batch.meals) {
        for (const ing of meal.ingredients1Pers) {
          if (!ing.isPantry) {
            if (!ing.shoppingItemId || !shopIds.has(ing.shoppingItemId)) {
              issues.push(
                `${wk.code} ${batch.code} -> ${meal.title}: missing shopping item for "${ing.name}"`
              );
            }
          }
        }
      }
      // Verify daily macro totals for both early and late splits
      const splits: ('early' | 'late')[] = batch.id === 'wednesday' ? ['early', 'late'] : ['early'];
      for (const sp of splits) {
        const dayMeals = (['mic_dejun', 'pranz', 'gustare', 'cina'] as MealSlotId[]).map((slot) => {
          const cands = batch.meals.filter((m) => m.slot === slot);
          return (
            cands.find((m) => m.subSplit === sp) ||
            cands.find((m) => m.subSplit === 'all' || !m.subSplit) ||
            cands[0]
          );
        });
        const sat = dayMeals.reduce((s, m) => s + (m?.macros1Pers.grasimiSaturate || 0), 0);
        const prot = dayMeals.reduce((s, m) => s + (m?.macros1Pers.proteina || 0), 0);
        const kcal = dayMeals.reduce((s, m) => s + (m?.macros1Pers.kcal || 0), 0);
        if (sat >= 14) {
          issues.push(`${wk.code} ${batch.code} (${sp}): sat fat ${sat.toFixed(1)}g >= 14g`);
        }
        if (prot < 140) {
          issues.push(`${wk.code} ${batch.code} (${sp}): protein ${prot}g < 140g`);
        }
        if (kcal < 1900 || kcal > 2200) {
          issues.push(`${wk.code} ${batch.code} (${sp}): kcal ${kcal} out of 1900..2200 range`);
        }
      }
    }
  }
  return issues;
}
