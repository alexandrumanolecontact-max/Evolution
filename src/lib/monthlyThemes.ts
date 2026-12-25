import { useCallback, useEffect, useState } from 'react';

export type MonthlyWeatherEffect =
  | 'snow'
  | 'frost'
  | 'spring_rain'
  | 'cherry_blossoms'
  | 'spring_bloom'
  | 'fireflies'
  | 'summer_sun'
  | 'perseids'
  | 'golden_leaves'
  | 'autumn_maple'
  | 'autumn_rain'
  | 'winter_snow_glow';

export interface MonthlyPaletteTokens {
  canvasBg: string;
  mesh1: string;
  mesh2: string;
  mesh3: string;
  mesh4: string;
  mesh5: string;
  cardBg: string;
  cardBorder: string;
  glassBarTop: string;
  glassBarBottom: string;
  tabPillBg: string;
  heroFrom: string;
  heroVia: string;
  heroTo: string;
  heroBorder: string;
  accentHex: string;
  accentSoft: string;
  metaThemeColor: string;
}

export interface MonthlyWeatherTheme {
  month: number; // 1..12
  nameRo: string;
  shortRo: string;
  seasonRo: 'Iarnă' | 'Primăvară' | 'Vară' | 'Toamnă';
  weatherTitle: string;
  weatherSubtitle: string;
  emoji: string;
  effect: MonthlyWeatherEffect;
  previewGradient: [string, string, string];
  swatchHex: string;
  dark: MonthlyPaletteTokens;
  light: MonthlyPaletteTokens;
}

export const MONTHLY_WEATHER_THEMES: MonthlyWeatherTheme[] = [
  {
    month: 1,
    nameRo: 'Ianuarie',
    shortRo: 'Ian',
    seasonRo: 'Iarnă',
    weatherTitle: 'Ger & Zăpadă Cristalină',
    weatherSubtitle: 'Aer limpede de iarnă, cer glaciar și ninsoare fină',
    emoji: '❄️',
    effect: 'snow',
    previewGradient: ['#081529', '#133152', '#4DC8F0'],
    swatchHex: '#59CCF0',
    dark: {
      canvasBg: '#07121E',
      mesh1: 'rgba(72, 198, 240, 0.36)',
      mesh2: 'rgba(120, 152, 245, 0.30)',
      mesh3: 'rgba(66, 212, 218, 0.22)',
      mesh4: 'rgba(164, 218, 252, 0.18)',
      mesh5: 'rgba(84, 146, 224, 0.20)',
      cardBg: 'rgba(13, 27, 41, 0.84)',
      cardBorder: 'rgba(128, 216, 248, 0.19)',
      glassBarTop: 'rgba(9, 22, 36, 0.88)',
      glassBarBottom: 'rgba(8, 18, 30, 0.90)',
      tabPillBg: 'rgba(11, 25, 40, 0.92)',
      heroFrom: 'rgba(14, 42, 66, 0.94)',
      heroVia: 'rgba(15, 34, 54, 0.92)',
      heroTo: 'rgba(22, 31, 62, 0.92)',
      heroBorder: 'rgba(108, 212, 248, 0.30)',
      accentHex: '#59CCF0',
      accentSoft: 'rgba(89, 204, 240, 0.18)',
      metaThemeColor: '#07121E',
    },
    light: {
      canvasBg: '#E3ECF2',
      mesh1: 'rgba(78, 176, 224, 0.26)',
      mesh2: 'rgba(138, 168, 232, 0.22)',
      mesh3: 'rgba(104, 196, 216, 0.18)',
      mesh4: 'rgba(168, 198, 234, 0.20)',
      mesh5: 'rgba(72, 154, 192, 0.14)',
      cardBg: 'rgba(246, 250, 253, 0.86)',
      cardBorder: 'rgba(176, 212, 232, 0.65)',
      glassBarTop: 'rgba(226, 237, 245, 0.84)',
      glassBarBottom: 'rgba(220, 232, 242, 0.80)',
      tabPillBg: 'rgba(244, 249, 253, 0.90)',
      heroFrom: '#DFF0FA',
      heroVia: '#EDF4F9',
      heroTo: '#E6ECFA',
      heroBorder: 'rgba(47, 149, 184, 0.26)',
      accentHex: '#2484AD',
      accentSoft: 'rgba(36, 132, 173, 0.14)',
      metaThemeColor: '#E3ECF2',
    },
  },
  {
    month: 2,
    nameRo: 'Februarie',
    shortRo: 'Feb',
    seasonRo: 'Iarnă',
    weatherTitle: 'Brumă & Amurg de Ametist',
    weatherSubtitle: 'Crepuscul violet-albăstrui, ger blând și cristale de brumă',
    emoji: '🌨️',
    effect: 'frost',
    previewGradient: ['#100F26', '#26214E', '#A89BF5'],
    swatchHex: '#A89BF5',
    dark: {
      canvasBg: '#0C0E1E',
      mesh1: 'rgba(156, 142, 248, 0.36)',
      mesh2: 'rgba(94, 188, 226, 0.28)',
      mesh3: 'rgba(192, 146, 242, 0.22)',
      mesh4: 'rgba(84, 206, 196, 0.20)',
      mesh5: 'rgba(126, 112, 228, 0.22)',
      cardBg: 'rgba(20, 22, 42, 0.84)',
      cardBorder: 'rgba(176, 166, 248, 0.19)',
      glassBarTop: 'rgba(15, 17, 35, 0.88)',
      glassBarBottom: 'rgba(12, 14, 30, 0.90)',
      tabPillBg: 'rgba(18, 20, 40, 0.92)',
      heroFrom: 'rgba(34, 28, 70, 0.94)',
      heroVia: 'rgba(22, 28, 54, 0.92)',
      heroTo: 'rgba(18, 38, 52, 0.92)',
      heroBorder: 'rgba(168, 155, 245, 0.30)',
      accentHex: '#A89BF5',
      accentSoft: 'rgba(168, 155, 245, 0.18)',
      metaThemeColor: '#0C0E1E',
    },
    light: {
      canvasBg: '#E9E6F2',
      mesh1: 'rgba(148, 134, 232, 0.24)',
      mesh2: 'rgba(112, 178, 218, 0.20)',
      mesh3: 'rgba(184, 146, 224, 0.18)',
      mesh4: 'rgba(98, 186, 182, 0.16)',
      mesh5: 'rgba(136, 122, 210, 0.14)',
      cardBg: 'rgba(249, 247, 253, 0.86)',
      cardBorder: 'rgba(196, 188, 232, 0.65)',
      glassBarTop: 'rgba(232, 228, 244, 0.84)',
      glassBarBottom: 'rgba(226, 222, 240, 0.80)',
      tabPillBg: 'rgba(247, 245, 253, 0.90)',
      heroFrom: '#EAE6FA',
      heroVia: '#F2EFF9',
      heroTo: '#E5F2F8',
      heroBorder: 'rgba(114, 105, 196, 0.25)',
      accentHex: '#6E63CB',
      accentSoft: 'rgba(110, 99, 203, 0.14)',
      metaThemeColor: '#E9E6F2',
    },
  },
  {
    month: 3,
    nameRo: 'Martie',
    shortRo: 'Mar',
    seasonRo: 'Primăvară',
    weatherTitle: 'Dezgheț & Ploaie de Primăvară',
    weatherSubtitle: 'Aer proaspăt după ploaie, muguri verzi și lumină de mărțișor',
    emoji: '🌦️',
    effect: 'spring_rain',
    previewGradient: ['#0B1B26', '#193B48', '#5AD6B4'],
    swatchHex: '#52D1AA',
    dark: {
      canvasBg: '#09161E',
      mesh1: 'rgba(72, 208, 174, 0.34)',
      mesh2: 'rgba(104, 186, 224, 0.28)',
      mesh3: 'rgba(238, 152, 128, 0.20)',
      mesh4: 'rgba(82, 212, 156, 0.22)',
      mesh5: 'rgba(120, 168, 206, 0.18)',
      cardBg: 'rgba(15, 31, 39, 0.84)',
      cardBorder: 'rgba(118, 220, 194, 0.18)',
      glassBarTop: 'rgba(11, 25, 33, 0.88)',
      glassBarBottom: 'rgba(9, 21, 29, 0.90)',
      tabPillBg: 'rgba(13, 29, 38, 0.92)',
      heroFrom: 'rgba(16, 48, 52, 0.94)',
      heroVia: 'rgba(17, 36, 48, 0.92)',
      heroTo: 'rgba(38, 30, 44, 0.92)',
      heroBorder: 'rgba(90, 214, 180, 0.28)',
      accentHex: '#52D1AA',
      accentSoft: 'rgba(82, 209, 170, 0.18)',
      metaThemeColor: '#09161E',
    },
    light: {
      canvasBg: '#E3ECEA',
      mesh1: 'rgba(62, 184, 152, 0.24)',
      mesh2: 'rgba(96, 174, 212, 0.20)',
      mesh3: 'rgba(232, 146, 122, 0.16)',
      mesh4: 'rgba(78, 192, 140, 0.18)',
      mesh5: 'rgba(116, 168, 196, 0.14)',
      cardBg: 'rgba(246, 251, 249, 0.86)',
      cardBorder: 'rgba(178, 218, 208, 0.65)',
      glassBarTop: 'rgba(225, 238, 235, 0.84)',
      glassBarBottom: 'rgba(219, 233, 230, 0.80)',
      tabPillBg: 'rgba(244, 250, 248, 0.90)',
      heroFrom: '#E0F4EE',
      heroVia: '#EDF5F4',
      heroTo: '#F9EEE9',
      heroBorder: 'rgba(46, 133, 110, 0.25)',
      accentHex: '#2A8A72',
      accentSoft: 'rgba(42, 138, 114, 0.14)',
      metaThemeColor: '#E3ECEA',
    },
  },
  {
    month: 4,
    nameRo: 'Aprilie',
    shortRo: 'Apr',
    seasonRo: 'Primăvară',
    weatherTitle: 'Ploaie de Cireși',
    weatherSubtitle: 'Petale roz purtate de vânt și verde proaspăt de primăvară',
    emoji: '🌸',
    effect: 'cherry_blossoms',
    previewGradient: ['#161324', '#38223D', '#F5A3BE'],
    swatchHex: '#F49AB8',
    dark: {
      canvasBg: '#12111D',
      mesh1: 'rgba(244, 146, 182, 0.34)',
      mesh2: 'rgba(84, 210, 154, 0.28)',
      mesh3: 'rgba(186, 142, 236, 0.22)',
      mesh4: 'rgba(248, 178, 196, 0.20)',
      mesh5: 'rgba(72, 190, 164, 0.20)',
      cardBg: 'rgba(25, 23, 38, 0.84)',
      cardBorder: 'rgba(244, 166, 196, 0.20)',
      glassBarTop: 'rgba(20, 18, 32, 0.88)',
      glassBarBottom: 'rgba(17, 15, 28, 0.90)',
      tabPillBg: 'rgba(24, 21, 38, 0.92)',
      heroFrom: 'rgba(54, 26, 48, 0.94)',
      heroVia: 'rgba(27, 26, 44, 0.92)',
      heroTo: 'rgba(18, 44, 40, 0.92)',
      heroBorder: 'rgba(244, 154, 184, 0.30)',
      accentHex: '#F49AB8',
      accentSoft: 'rgba(244, 154, 184, 0.18)',
      metaThemeColor: '#12111D',
    },
    light: {
      canvasBg: '#F1E8EC',
      mesh1: 'rgba(234, 134, 170, 0.24)',
      mesh2: 'rgba(76, 186, 138, 0.20)',
      mesh3: 'rgba(196, 148, 224, 0.16)',
      mesh4: 'rgba(242, 166, 186, 0.18)',
      mesh5: 'rgba(92, 178, 152, 0.14)',
      cardBg: 'rgba(253, 248, 250, 0.86)',
      cardBorder: 'rgba(236, 198, 214, 0.65)',
      glassBarTop: 'rgba(242, 232, 237, 0.84)',
      glassBarBottom: 'rgba(237, 226, 232, 0.80)',
      tabPillBg: 'rgba(252, 246, 249, 0.90)',
      heroFrom: '#FBE8F0',
      heroVia: '#F7F1F3',
      heroTo: '#E7F5EE',
      heroBorder: 'rgba(210, 108, 146, 0.24)',
      accentHex: '#C85E84',
      accentSoft: 'rgba(200, 94, 132, 0.14)',
      metaThemeColor: '#F1E8EC',
    },
  },
  {
    month: 5,
    nameRo: 'Mai',
    shortRo: 'Mai',
    seasonRo: 'Primăvară',
    weatherTitle: 'Grădină în Floare',
    weatherSubtitle: 'Verde smarald viu, raze calde și aer de livadă înflorită',
    emoji: '🌿',
    effect: 'spring_bloom',
    previewGradient: ['#0B1F19', '#194534', '#63E29B'],
    swatchHex: '#5EE09A',
    dark: {
      canvasBg: '#091713',
      mesh1: 'rgba(72, 218, 142, 0.36)',
      mesh2: 'rgba(244, 198, 92, 0.26)',
      mesh3: 'rgba(66, 206, 182, 0.22)',
      mesh4: 'rgba(132, 224, 118, 0.20)',
      mesh5: 'rgba(242, 156, 98, 0.16)',
      cardBg: 'rgba(15, 34, 28, 0.84)',
      cardBorder: 'rgba(116, 232, 168, 0.19)',
      glassBarTop: 'rgba(11, 27, 22, 0.88)',
      glassBarBottom: 'rgba(9, 23, 19, 0.90)',
      tabPillBg: 'rgba(13, 31, 25, 0.92)',
      heroFrom: 'rgba(16, 56, 40, 0.94)',
      heroVia: 'rgba(17, 42, 36, 0.92)',
      heroTo: 'rgba(38, 44, 24, 0.92)',
      heroBorder: 'rgba(94, 224, 154, 0.30)',
      accentHex: '#5EE09A',
      accentSoft: 'rgba(94, 224, 154, 0.18)',
      metaThemeColor: '#091713',
    },
    light: {
      canvasBg: '#E6EEE6',
      mesh1: 'rgba(68, 188, 122, 0.25)',
      mesh2: 'rgba(234, 182, 72, 0.22)',
      mesh3: 'rgba(74, 192, 164, 0.18)',
      mesh4: 'rgba(128, 196, 108, 0.18)',
      mesh5: 'rgba(226, 148, 86, 0.12)',
      cardBg: 'rgba(248, 252, 247, 0.86)',
      cardBorder: 'rgba(182, 222, 194, 0.65)',
      glassBarTop: 'rgba(228, 240, 229, 0.84)',
      glassBarBottom: 'rgba(222, 235, 223, 0.80)',
      tabPillBg: 'rgba(246, 251, 246, 0.90)',
      heroFrom: '#E2F6EA',
      heroVia: '#F1F6EC',
      heroTo: '#FBF3DF',
      heroBorder: 'rgba(56, 161, 105, 0.25)',
      accentHex: '#288C5B',
      accentSoft: 'rgba(40, 140, 91, 0.14)',
      metaThemeColor: '#E6EEE6',
    },
  },
  {
    month: 6,
    nameRo: 'Iunie',
    shortRo: 'Iun',
    seasonRo: 'Vară',
    weatherTitle: 'Solstițiu & Licurici',
    weatherSubtitle: 'Seri lungi de vară, lagună turcoaz și licurici aurii',
    emoji: '✨',
    effect: 'fireflies',
    previewGradient: ['#08192A', '#13425E', '#5BD9D0'],
    swatchHex: '#5BD9D0',
    dark: {
      canvasBg: '#081520',
      mesh1: 'rgba(66, 214, 210, 0.36)',
      mesh2: 'rgba(248, 208, 96, 0.28)',
      mesh3: 'rgba(74, 174, 242, 0.26)',
      mesh4: 'rgba(84, 224, 164, 0.22)',
      mesh5: 'rgba(244, 176, 86, 0.18)',
      cardBg: 'rgba(14, 31, 43, 0.84)',
      cardBorder: 'rgba(108, 224, 220, 0.20)',
      glassBarTop: 'rgba(10, 25, 36, 0.88)',
      glassBarBottom: 'rgba(8, 21, 31, 0.90)',
      tabPillBg: 'rgba(12, 29, 41, 0.92)',
      heroFrom: 'rgba(13, 52, 68, 0.94)',
      heroVia: 'rgba(15, 39, 58, 0.92)',
      heroTo: 'rgba(30, 44, 34, 0.92)',
      heroBorder: 'rgba(91, 217, 208, 0.30)',
      accentHex: '#5BD9D0',
      accentSoft: 'rgba(91, 217, 208, 0.18)',
      metaThemeColor: '#081520',
    },
    light: {
      canvasBg: '#E4EFF0',
      mesh1: 'rgba(56, 188, 186, 0.25)',
      mesh2: 'rgba(238, 190, 74, 0.22)',
      mesh3: 'rgba(68, 162, 222, 0.18)',
      mesh4: 'rgba(78, 198, 152, 0.16)',
      mesh5: 'rgba(234, 168, 76, 0.14)',
      cardBg: 'rgba(247, 252, 252, 0.86)',
      cardBorder: 'rgba(176, 220, 220, 0.65)',
      glassBarTop: 'rgba(225, 240, 242, 0.84)',
      glassBarBottom: 'rgba(219, 235, 238, 0.80)',
      tabPillBg: 'rgba(245, 251, 251, 0.90)',
      heroFrom: '#DFF4F4',
      heroVia: '#EEF6F6',
      heroTo: '#FCF5E1',
      heroBorder: 'rgba(42, 152, 150, 0.25)',
      accentHex: '#218B87',
      accentSoft: 'rgba(33, 139, 135, 0.14)',
      metaThemeColor: '#E4EFF0',
    },
  },
  {
    month: 7,
    nameRo: 'Iulie',
    shortRo: 'Iul',
    seasonRo: 'Vară',
    weatherTitle: 'Apus de Vară & Căldură',
    weatherSubtitle: 'Lumină caldă de chihlimbar, teracotă Firewatch și nopți senine',
    emoji: '☀️',
    effect: 'summer_sun',
    previewGradient: ['#1B1222', '#522934', '#FF9F5A'],
    swatchHex: '#FFA45B',
    dark: {
      canvasBg: '#17111C',
      mesh1: 'rgba(252, 156, 84, 0.36)',
      mesh2: 'rgba(238, 108, 92, 0.30)',
      mesh3: 'rgba(250, 202, 98, 0.24)',
      mesh4: 'rgba(148, 108, 212, 0.22)',
      mesh5: 'rgba(234, 132, 76, 0.20)',
      cardBg: 'rgba(32, 23, 35, 0.84)',
      cardBorder: 'rgba(252, 178, 118, 0.20)',
      glassBarTop: 'rgba(26, 18, 29, 0.88)',
      glassBarBottom: 'rgba(22, 15, 25, 0.90)',
      tabPillBg: 'rgba(30, 21, 34, 0.92)',
      heroFrom: 'rgba(72, 34, 38, 0.94)',
      heroVia: 'rgba(44, 26, 40, 0.92)',
      heroTo: 'rgba(34, 24, 52, 0.92)',
      heroBorder: 'rgba(255, 164, 91, 0.30)',
      accentHex: '#FFA45B',
      accentSoft: 'rgba(255, 164, 91, 0.18)',
      metaThemeColor: '#17111C',
    },
    light: {
      canvasBg: '#F2EAE2',
      mesh1: 'rgba(242, 146, 72, 0.26)',
      mesh2: 'rgba(228, 104, 86, 0.20)',
      mesh3: 'rgba(244, 192, 82, 0.22)',
      mesh4: 'rgba(164, 126, 212, 0.14)',
      mesh5: 'rgba(226, 128, 72, 0.16)',
      cardBg: 'rgba(253, 249, 244, 0.86)',
      cardBorder: 'rgba(238, 206, 178, 0.68)',
      glassBarTop: 'rgba(243, 234, 224, 0.84)',
      glassBarBottom: 'rgba(238, 228, 218, 0.80)',
      tabPillBg: 'rgba(252, 247, 241, 0.90)',
      heroFrom: '#FDEEE0',
      heroVia: '#F9F1EA',
      heroTo: '#F5EAF6',
      heroBorder: 'rgba(224, 122, 58, 0.25)',
      accentHex: '#CC6A28',
      accentSoft: 'rgba(204, 106, 40, 0.14)',
      metaThemeColor: '#F2EAE2',
    },
  },
  {
    month: 8,
    nameRo: 'August',
    shortRo: 'Aug',
    seasonRo: 'Vară',
    weatherTitle: 'Nopți Calde & Perseide',
    weatherSubtitle: 'Cer marin adânc de august, aur de miere și stele căzătoare',
    emoji: '🌠',
    effect: 'perseids',
    previewGradient: ['#0B1426', '#21314F', '#F7C968'],
    swatchHex: '#F7C968',
    dark: {
      canvasBg: '#0A1220',
      mesh1: 'rgba(247, 198, 92, 0.34)',
      mesh2: 'rgba(84, 168, 238, 0.32)',
      mesh3: 'rgba(154, 128, 236, 0.24)',
      mesh4: 'rgba(242, 148, 86, 0.22)',
      mesh5: 'rgba(72, 198, 196, 0.18)',
      cardBg: 'rgba(16, 27, 44, 0.84)',
      cardBorder: 'rgba(247, 204, 118, 0.19)',
      glassBarTop: 'rgba(12, 21, 36, 0.88)',
      glassBarBottom: 'rgba(10, 18, 31, 0.90)',
      tabPillBg: 'rgba(15, 25, 42, 0.92)',
      heroFrom: 'rgba(20, 38, 66, 0.94)',
      heroVia: 'rgba(22, 32, 54, 0.92)',
      heroTo: 'rgba(54, 38, 28, 0.92)',
      heroBorder: 'rgba(247, 201, 104, 0.30)',
      accentHex: '#F7C968',
      accentSoft: 'rgba(247, 201, 104, 0.18)',
      metaThemeColor: '#0A1220',
    },
    light: {
      canvasBg: '#ECEBE4',
      mesh1: 'rgba(234, 182, 72, 0.26)',
      mesh2: 'rgba(78, 152, 216, 0.20)',
      mesh3: 'rgba(148, 126, 214, 0.16)',
      mesh4: 'rgba(232, 142, 78, 0.18)',
      mesh5: 'rgba(72, 178, 174, 0.14)',
      cardBg: 'rgba(251, 249, 243, 0.86)',
      cardBorder: 'rgba(226, 214, 180, 0.68)',
      glassBarTop: 'rgba(236, 234, 224, 0.84)',
      glassBarBottom: 'rgba(230, 228, 218, 0.80)',
      tabPillBg: 'rgba(250, 248, 240, 0.90)',
      heroFrom: '#FBF3DD',
      heroVia: '#F2F2EC',
      heroTo: '#E5EEF8',
      heroBorder: 'rgba(198, 148, 44, 0.25)',
      accentHex: '#B8841E',
      accentSoft: 'rgba(184, 132, 30, 0.14)',
      metaThemeColor: '#ECEBE4',
    },
  },
  {
    month: 9,
    nameRo: 'Septembrie',
    shortRo: 'Sep',
    seasonRo: 'Toamnă',
    weatherTitle: 'Toamnă Aurie',
    weatherSubtitle: 'Lumină blândă de chihlimbar, păduri aurii și dimineți clare',
    emoji: '🍂',
    effect: 'golden_leaves',
    previewGradient: ['#16181A', '#3B3424', '#EAB052'],
    swatchHex: '#EAB052',
    dark: {
      canvasBg: '#121518',
      mesh1: 'rgba(238, 176, 74, 0.34)',
      mesh2: 'rgba(82, 188, 146, 0.26)',
      mesh3: 'rgba(218, 132, 74, 0.24)',
      mesh4: 'rgba(176, 152, 88, 0.20)',
      mesh5: 'rgba(86, 148, 168, 0.18)',
      cardBg: 'rgba(24, 29, 31, 0.84)',
      cardBorder: 'rgba(236, 188, 108, 0.19)',
      glassBarTop: 'rgba(19, 23, 25, 0.88)',
      glassBarBottom: 'rgba(16, 20, 22, 0.90)',
      tabPillBg: 'rgba(22, 27, 29, 0.92)',
      heroFrom: 'rgba(54, 42, 24, 0.94)',
      heroVia: 'rgba(28, 34, 34, 0.92)',
      heroTo: 'rgba(20, 44, 38, 0.92)',
      heroBorder: 'rgba(234, 176, 82, 0.30)',
      accentHex: '#EAB052',
      accentSoft: 'rgba(234, 176, 82, 0.18)',
      metaThemeColor: '#121518',
    },
    light: {
      canvasBg: '#EFEAE0',
      mesh1: 'rgba(226, 164, 64, 0.26)',
      mesh2: 'rgba(78, 168, 130, 0.20)',
      mesh3: 'rgba(208, 124, 68, 0.18)',
      mesh4: 'rgba(168, 144, 82, 0.16)',
      mesh5: 'rgba(82, 142, 160, 0.12)',
      cardBg: 'rgba(252, 249, 242, 0.86)',
      cardBorder: 'rgba(226, 210, 180, 0.68)',
      glassBarTop: 'rgba(239, 233, 222, 0.84)',
      glassBarBottom: 'rgba(234, 228, 216, 0.80)',
      tabPillBg: 'rgba(250, 246, 238, 0.90)',
      heroFrom: '#F9F0DC',
      heroVia: '#F4F1E8',
      heroTo: '#E8F2EC',
      heroBorder: 'rgba(194, 136, 46, 0.25)',
      accentHex: '#B57B22',
      accentSoft: 'rgba(181, 123, 34, 0.14)',
      metaThemeColor: '#EFEAE0',
    },
  },
  {
    month: 10,
    nameRo: 'Octombrie',
    shortRo: 'Oct',
    seasonRo: 'Toamnă',
    weatherTitle: 'Frunze Arămii & Amurg',
    weatherSubtitle: 'Amurg de prună și cupru, frunze de arțar și seri cozy',
    emoji: '🍁',
    effect: 'autumn_maple',
    previewGradient: ['#19101D', '#4A2434', '#E8835C'],
    swatchHex: '#EE8B68',
    dark: {
      canvasBg: '#150F19',
      mesh1: 'rgba(236, 126, 86, 0.36)',
      mesh2: 'rgba(172, 92, 148, 0.30)',
      mesh3: 'rgba(240, 168, 86, 0.24)',
      mesh4: 'rgba(136, 98, 188, 0.22)',
      mesh5: 'rgba(218, 96, 86, 0.20)',
      cardBg: 'rgba(30, 21, 33, 0.84)',
      cardBorder: 'rgba(242, 152, 118, 0.20)',
      glassBarTop: 'rgba(24, 16, 27, 0.88)',
      glassBarBottom: 'rgba(20, 14, 23, 0.90)',
      tabPillBg: 'rgba(28, 19, 32, 0.92)',
      heroFrom: 'rgba(66, 28, 36, 0.94)',
      heroVia: 'rgba(42, 24, 42, 0.92)',
      heroTo: 'rgba(54, 34, 24, 0.92)',
      heroBorder: 'rgba(238, 139, 104, 0.30)',
      accentHex: '#EE8B68',
      accentSoft: 'rgba(238, 139, 104, 0.18)',
      metaThemeColor: '#150F19',
    },
    light: {
      canvasBg: '#F0E7E2',
      mesh1: 'rgba(224, 116, 78, 0.25)',
      mesh2: 'rgba(164, 92, 142, 0.18)',
      mesh3: 'rgba(232, 158, 78, 0.20)',
      mesh4: 'rgba(138, 104, 178, 0.14)',
      mesh5: 'rgba(208, 92, 82, 0.16)',
      cardBg: 'rgba(252, 247, 244, 0.86)',
      cardBorder: 'rgba(232, 198, 186, 0.68)',
      glassBarTop: 'rgba(241, 231, 226, 0.84)',
      glassBarBottom: 'rgba(236, 225, 220, 0.80)',
      tabPillBg: 'rgba(251, 245, 242, 0.90)',
      heroFrom: '#FAEBE4',
      heroVia: '#F6EEEB',
      heroTo: '#F4EAF2',
      heroBorder: 'rgba(204, 98, 66, 0.25)',
      accentHex: '#C25B3A',
      accentSoft: 'rgba(194, 91, 58, 0.14)',
      metaThemeColor: '#F0E7E2',
    },
  },
  {
    month: 11,
    nameRo: 'Noiembrie',
    shortRo: 'Nov',
    seasonRo: 'Toamnă',
    weatherTitle: 'Ceață & Ploaie Liniștită',
    weatherSubtitle: 'Atmosferă introspectivă, ploaie lentă și lumină argintie-petrol',
    emoji: '🌧️',
    effect: 'autumn_rain',
    previewGradient: ['#0D141C', '#223242', '#7CB5C4'],
    swatchHex: '#7CC0CF',
    dark: {
      canvasBg: '#0B1218',
      mesh1: 'rgba(116, 184, 202, 0.32)',
      mesh2: 'rgba(136, 146, 198, 0.28)',
      mesh3: 'rgba(84, 168, 166, 0.22)',
      mesh4: 'rgba(182, 156, 118, 0.18)',
      mesh5: 'rgba(98, 138, 176, 0.22)',
      cardBg: 'rgba(18, 27, 35, 0.85)',
      cardBorder: 'rgba(148, 202, 216, 0.18)',
      glassBarTop: 'rgba(14, 22, 29, 0.88)',
      glassBarBottom: 'rgba(11, 18, 25, 0.90)',
      tabPillBg: 'rgba(16, 25, 33, 0.92)',
      heroFrom: 'rgba(22, 39, 52, 0.94)',
      heroVia: 'rgba(22, 32, 44, 0.92)',
      heroTo: 'rgba(30, 32, 48, 0.92)',
      heroBorder: 'rgba(124, 192, 207, 0.28)',
      accentHex: '#7CC0CF',
      accentSoft: 'rgba(124, 192, 207, 0.18)',
      metaThemeColor: '#0B1218',
    },
    light: {
      canvasBg: '#E6EAEB',
      mesh1: 'rgba(104, 162, 178, 0.22)',
      mesh2: 'rgba(130, 140, 184, 0.18)',
      mesh3: 'rgba(84, 154, 152, 0.16)',
      mesh4: 'rgba(176, 152, 116, 0.15)',
      mesh5: 'rgba(96, 132, 164, 0.14)',
      cardBg: 'rgba(247, 249, 250, 0.86)',
      cardBorder: 'rgba(194, 208, 214, 0.68)',
      glassBarTop: 'rgba(230, 235, 237, 0.84)',
      glassBarBottom: 'rgba(224, 230, 232, 0.80)',
      tabPillBg: 'rgba(245, 248, 249, 0.90)',
      heroFrom: '#E4EEF1',
      heroVia: '#EEF1F2',
      heroTo: '#ECEBF3',
      heroBorder: 'rgba(82, 132, 146, 0.25)',
      accentHex: '#3D7888',
      accentSoft: 'rgba(61, 120, 136, 0.14)',
      metaThemeColor: '#E6EAEB',
    },
  },
  {
    month: 12,
    nameRo: 'Decembrie',
    shortRo: 'Dec',
    seasonRo: 'Iarnă',
    weatherTitle: 'Ninsori & Lumină Caldă',
    weatherSubtitle: 'Brad profund, ninsoare blândă și strălucire caldă de decembrie',
    emoji: '🎄',
    effect: 'winter_snow_glow',
    previewGradient: ['#081A1A', '#123A36', '#F4C15D'],
    swatchHex: '#52D1AA',
    dark: {
      canvasBg: '#09161A',
      mesh1: 'rgba(46, 206, 160, 0.34)',
      mesh2: 'rgba(245, 192, 86, 0.28)',
      mesh3: 'rgba(84, 178, 224, 0.24)',
      mesh4: 'rgba(136, 122, 238, 0.24)',
      mesh5: 'rgba(236, 134, 96, 0.20)',
      cardBg: 'rgba(16, 33, 39, 0.84)',
      cardBorder: 'rgba(138, 224, 198, 0.18)',
      glassBarTop: 'rgba(12, 26, 32, 0.88)',
      glassBarBottom: 'rgba(10, 22, 28, 0.90)',
      tabPillBg: 'rgba(14, 30, 36, 0.92)',
      heroFrom: 'rgba(15, 52, 46, 0.94)',
      heroVia: 'rgba(18, 38, 50, 0.92)',
      heroTo: 'rgba(48, 36, 26, 0.92)',
      heroBorder: 'rgba(106, 222, 186, 0.28)',
      accentHex: '#52D1AA',
      accentSoft: 'rgba(82, 209, 170, 0.18)',
      metaThemeColor: '#09161A',
    },
    light: {
      canvasBg: '#E8EAE3',
      mesh1: 'rgba(46, 168, 134, 0.24)',
      mesh2: 'rgba(235, 176, 66, 0.24)',
      mesh3: 'rgba(68, 162, 204, 0.16)',
      mesh4: 'rgba(126, 118, 212, 0.16)',
      mesh5: 'rgba(224, 124, 86, 0.14)',
      cardBg: 'rgba(250, 248, 242, 0.86)',
      cardBorder: 'rgba(202, 218, 206, 0.68)',
      glassBarTop: 'rgba(235, 237, 228, 0.84)',
      glassBarBottom: 'rgba(230, 232, 223, 0.80)',
      tabPillBg: 'rgba(249, 247, 240, 0.90)',
      heroFrom: '#E5F4EC',
      heroVia: '#F6F3EA',
      heroTo: '#FBF1DF',
      heroBorder: 'rgba(46, 133, 110, 0.24)',
      accentHex: '#278871',
      accentSoft: 'rgba(39, 136, 113, 0.14)',
      metaThemeColor: '#E8EAE3',
    },
  },
];

const OVERRIDE_KEY = 'cronica_monthly_theme_override_v1';
const EFFECTS_KEY = 'cronica_monthly_weather_effects_v1';
const SYNC_EVENT = 'cronica-monthly-theme-sync';

export function getMonthlyTheme(monthNumber: number): MonthlyWeatherTheme {
  const idx = Math.max(1, Math.min(12, Math.round(monthNumber || 1))) - 1;
  return MONTHLY_WEATHER_THEMES[idx] || MONTHLY_WEATHER_THEMES[0];
}

export function loadMonthlyThemeOverride(): number | null {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw || raw === 'auto') return null;
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 1 && n <= 12) return n;
  } catch {
    // ignore
  }
  return null;
}

export function saveMonthlyThemeOverride(month: number | null) {
  try {
    if (month === null) localStorage.removeItem(OVERRIDE_KEY);
    else localStorage.setItem(OVERRIDE_KEY, String(month));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function loadWeatherEffectsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(EFFECTS_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}

export function saveWeatherEffectsEnabled(enabled: boolean) {
  try {
    localStorage.setItem(EFFECTS_KEY, enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function applyMonthlyThemeToDom(theme: MonthlyWeatherTheme, isDark: boolean) {
  if (typeof document === 'undefined') return;
  const tokens = isDark ? theme.dark : theme.light;
  const root = document.documentElement;
  root.setAttribute('data-month-theme', String(theme.month));
  root.style.setProperty('--month-canvas-bg', tokens.canvasBg);
  root.style.setProperty('--month-mesh-1', tokens.mesh1);
  root.style.setProperty('--month-mesh-2', tokens.mesh2);
  root.style.setProperty('--month-mesh-3', tokens.mesh3);
  root.style.setProperty('--month-mesh-4', tokens.mesh4);
  root.style.setProperty('--month-mesh-5', tokens.mesh5);
  root.style.setProperty('--month-card-bg', tokens.cardBg);
  root.style.setProperty('--month-card-border', tokens.cardBorder);
  root.style.setProperty('--month-glass-bar-top', tokens.glassBarTop);
  root.style.setProperty('--month-glass-bar-bottom', tokens.glassBarBottom);
  root.style.setProperty('--month-tab-pill-bg', tokens.tabPillBg);
  root.style.setProperty('--month-hero-from', tokens.heroFrom);
  root.style.setProperty('--month-hero-via', tokens.heroVia);
  root.style.setProperty('--month-hero-to', tokens.heroTo);
  root.style.setProperty('--month-hero-border', tokens.heroBorder);
  root.style.setProperty('--month-accent', tokens.accentHex);
  root.style.setProperty('--month-accent-soft', tokens.accentSoft);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', tokens.metaThemeColor);
  }
}

/**
 * Resolves and applies the live Monthly Weather Theme based on `activeDateISO`
 * (or user's manual preview override 1..12) and synchronizes across all components.
 */
export function useMonthlyWeatherTheme(activeDateISO: string, isDark: boolean) {
  const [overrideMonth, setOverrideState] = useState<number | null>(() => loadMonthlyThemeOverride());
  const [effectsEnabled, setEffectsState] = useState<boolean>(() => loadWeatherEffectsEnabled());

  useEffect(() => {
    const onSync = () => {
      setOverrideState(loadMonthlyThemeOverride());
      setEffectsState(loadWeatherEffectsEnabled());
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const calendarMonth = Math.max(1, Math.min(12, Number(activeDateISO.slice(5, 7)) || 1));
  const resolvedMonth = overrideMonth ?? calendarMonth;
  const theme = getMonthlyTheme(resolvedMonth);

  useEffect(() => {
    applyMonthlyThemeToDom(theme, isDark);
  }, [theme, isDark]);

  const setOverrideMonth = useCallback((m: number | null) => {
    saveMonthlyThemeOverride(m);
    setOverrideState(m);
  }, []);

  const setEffectsEnabled = useCallback((enabled: boolean) => {
    saveWeatherEffectsEnabled(enabled);
    setEffectsState(enabled);
  }, []);

  return {
    theme,
    calendarMonth,
    overrideMonth,
    isAuto: overrideMonth === null,
    effectsEnabled,
    setOverrideMonth,
    setEffectsEnabled,
  };
}
