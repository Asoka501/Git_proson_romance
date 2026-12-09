/**
 * Lightweight Scoop Card Cover Palette Module (`v7.22`)
 * Decoupled from the 100KB+ 2D CG renderer (`scoopArtRenderer.ts`) so `App.tsx`
 * never pulls the full CG engine into the initial bundle!
 * Module-scoped constant dictionary -> ZERO allocations per lookup.
 */
import type {ScoopCardId} from '../types';

export interface PaletteTheme {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  rimA: string;
  rimB: string;
  accent: string;
  cityTint: string;
  searchlight: string;
  gradeWarm: string;
  gradeCool: string;
}

export function hashCard(cardId: string): number {
  let h = 2166136261;
  for (let i = 0; i < cardId.length; i++) {
    h ^= cardId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const PALETTE_MAP: Partial<Record<ScoopCardId, PaletteTheme>> = {
  forbidden_rendezvous: {
    skyTop: '#130728',
    skyMid: '#701a5c',
    skyLow: '#fb7185',
    rimA: '#f9a8d4',
    rimB: '#38bdf8',
    accent: '#fde047',
    cityTint: '#1a0b2e',
    searchlight: 'rgba(244, 114, 182, 0.36)',
    gradeWarm: 'rgba(251, 113, 133, 0.12)',
    gradeCool: 'rgba(30, 27, 75, 0.18)',
  },
  phantom_heist: {
    skyTop: '#050e22',
    skyMid: '#1d4172',
    skyLow: '#f59e0b',
    rimA: '#38bdf8',
    rimB: '#fde047',
    accent: '#fef08a',
    cityTint: '#09152b',
    searchlight: 'rgba(56, 189, 248, 0.32)',
    gradeWarm: 'rgba(250, 204, 21, 0.1)',
    gradeCool: 'rgba(14, 165, 233, 0.16)',
  },
  director_scandal: {
    skyTop: '#180422',
    skyMid: '#881337',
    skyLow: '#f59e0b',
    rimA: '#fef08a',
    rimB: '#fb7185',
    accent: '#ffffff',
    cityTint: '#22072b',
    searchlight: 'rgba(250, 204, 21, 0.38)',
    gradeWarm: 'rgba(245, 158, 11, 0.14)',
    gradeCool: 'rgba(88, 28, 135, 0.16)',
  },
  love_triangle: {
    skyTop: '#260418',
    skyMid: '#be123c',
    skyLow: '#fb923c',
    rimA: '#ff4d8d',
    rimB: '#fde047',
    accent: '#fecdd3',
    cityTint: '#2b061a',
    searchlight: 'rgba(255, 77, 141, 0.4)',
    gradeWarm: 'rgba(251, 146, 60, 0.15)',
    gradeCool: 'rgba(76, 5, 25, 0.16)',
  },
  blackout_kiss: {
    skyTop: '#060214',
    skyMid: '#581c87',
    skyLow: '#ec4899',
    rimA: '#f0abfc',
    rimB: '#22d3ee',
    accent: '#f5d0fe',
    cityTint: '#0e0524',
    searchlight: 'rgba(232, 121, 249, 0.42)',
    gradeWarm: 'rgba(236, 72, 153, 0.14)',
    gradeCool: 'rgba(34, 211, 238, 0.14)',
  },
  ocean_panic: {
    skyTop: '#031228',
    skyMid: '#0369a1',
    skyLow: '#fb923c',
    rimA: '#38bdf8',
    rimB: '#fde047',
    accent: '#bae6fd',
    cityTint: '#051b38',
    searchlight: 'rgba(56, 189, 248, 0.36)',
    gradeWarm: 'rgba(251, 146, 60, 0.12)',
    gradeCool: 'rgba(2, 132, 199, 0.18)',
  },
  undersea_sub_escape: {
    skyTop: '#020c1f',
    skyMid: '#075985',
    skyLow: '#22d3ee',
    rimA: '#67e8f9',
    rimB: '#fde047',
    accent: '#cffafe',
    cityTint: '#031830',
    searchlight: 'rgba(34, 211, 238, 0.4)',
    gradeWarm: 'rgba(250, 204, 21, 0.08)',
    gradeCool: 'rgba(6, 182, 212, 0.2)',
  },
  space_shuttle_escape: {
    skyTop: '#020514',
    skyMid: '#1e1b4b',
    skyLow: '#38bdf8',
    rimA: '#67e8f9',
    rimB: '#f472b6',
    accent: '#e0f2fe',
    cityTint: '#070b26',
    searchlight: 'rgba(56, 189, 248, 0.44)',
    gradeWarm: 'rgba(244, 114, 182, 0.1)',
    gradeCool: 'rgba(56, 189, 248, 0.18)',
  },
  lunar_rover_escape: {
    skyTop: '#020412',
    skyMid: '#1e1b4b',
    skyLow: '#0284c7',
    rimA: '#7dd3fc',
    rimB: '#fef08a',
    accent: '#ffffff',
    cityTint: '#080c28',
    searchlight: 'rgba(125, 211, 252, 0.44)',
    gradeWarm: 'rgba(254, 240, 138, 0.1)',
    gradeCool: 'rgba(2, 132, 199, 0.18)',
  },
  sakura_balloon_romance: {
    skyTop: '#260722',
    skyMid: '#be185d',
    skyLow: '#fbcfe8',
    rimA: '#fbcfe8',
    rimB: '#fef08a',
    accent: '#fdf2f8',
    cityTint: '#30092a',
    searchlight: 'rgba(249, 168, 212, 0.4)',
    gradeWarm: 'rgba(249, 168, 212, 0.16)',
    gradeCool: 'rgba(131, 24, 67, 0.14)',
  },
  ice_castle_escape: {
    skyTop: '#051126',
    skyMid: '#0284c7',
    skyLow: '#bae6fd',
    rimA: '#7dd3fc',
    rimB: '#fef08a',
    accent: '#e0f2fe',
    cityTint: '#091d3b',
    searchlight: 'rgba(125, 211, 252, 0.42)',
    gradeWarm: 'rgba(255, 255, 255, 0.1)',
    gradeCool: 'rgba(56, 189, 248, 0.18)',
  },
  clock_gear_escape: {
    skyTop: '#1a1007',
    skyMid: '#92400e',
    skyLow: '#facc15',
    rimA: '#fde68a',
    rimB: '#38bdf8',
    accent: '#fef3c7',
    cityTint: '#24160a',
    searchlight: 'rgba(250, 204, 21, 0.42)',
    gradeWarm: 'rgba(245, 158, 11, 0.16)',
    gradeCool: 'rgba(30, 41, 59, 0.14)',
  },
  pyramid_pharaoh_scoop: {
    skyTop: '#241405',
    skyMid: '#b45309',
    skyLow: '#fef08a',
    rimA: '#facc15',
    rimB: '#fb923c',
    accent: '#fef9c3',
    cityTint: '#331c07',
    searchlight: 'rgba(245, 158, 11, 0.44)',
    gradeWarm: 'rgba(250, 204, 21, 0.18)',
    gradeCool: 'rgba(69, 26, 3, 0.14)',
  },
  sweets_choco_heist: {
    skyTop: '#2b0a1f',
    skyMid: '#db2777',
    skyLow: '#fbcfe8',
    rimA: '#f9a8d4',
    rimB: '#fef08a',
    accent: '#ffffff',
    cityTint: '#3b0d2a',
    searchlight: 'rgba(244, 114, 182, 0.42)',
    gradeWarm: 'rgba(244, 114, 182, 0.16)',
    gradeCool: 'rgba(80, 7, 36, 0.12)',
  },
  library_secret_vault: {
    skyTop: '#180e08',
    skyMid: '#7c2d12',
    skyLow: '#fbbf24',
    rimA: '#fde68a',
    rimB: '#c084fc',
    accent: '#fef3c7',
    cityTint: '#24150c',
    searchlight: 'rgba(251, 191, 36, 0.4)',
    gradeWarm: 'rgba(245, 158, 11, 0.15)',
    gradeCool: 'rgba(59, 7, 100, 0.14)',
  },
  justice_hero: {
    skyTop: '#071838',
    skyMid: '#0284c7',
    skyLow: '#fbbf24',
    rimA: '#fef08a',
    rimB: '#38bdf8',
    accent: '#bae6fd',
    cityTint: '#0b2045',
    searchlight: 'rgba(254, 240, 138, 0.38)',
    gradeWarm: 'rgba(251, 191, 36, 0.12)',
    gradeCool: 'rgba(2, 132, 199, 0.16)',
  },
  cellblock_brawl: {
    skyTop: '#1a0810',
    skyMid: '#991b1b',
    skyLow: '#f97316',
    rimA: '#facc15',
    rimB: '#fb7185',
    accent: '#fef08a',
    cityTint: '#240b13',
    searchlight: 'rgba(249, 115, 22, 0.4)',
    gradeWarm: 'rgba(239, 68, 68, 0.16)',
    gradeCool: 'rgba(24, 24, 27, 0.16)',
  },
  rival_paparazzi_ko: {
    skyTop: '#041a15',
    skyMid: '#047857',
    skyLow: '#fbbf24',
    rimA: '#34d399',
    rimB: '#facc15',
    accent: '#a7f3d0',
    cityTint: '#05221a',
    searchlight: 'rgba(52, 211, 153, 0.36)',
    gradeWarm: 'rgba(250, 204, 21, 0.12)',
    gradeCool: 'rgba(16, 185, 129, 0.16)',
  },
  live_tv_broadcast: {
    skyTop: '#09102e',
    skyMid: '#2563eb',
    skyLow: '#f43f5e',
    rimA: '#38bdf8',
    rimB: '#fde047',
    accent: '#ffffff',
    cityTint: '#121d47',
    searchlight: 'rgba(56, 189, 248, 0.44)',
    gradeWarm: 'rgba(244, 63, 94, 0.12)',
    gradeCool: 'rgba(37, 99, 235, 0.18)',
  },
  prison_musical: {
    skyTop: '#16042c',
    skyMid: '#a21caf',
    skyLow: '#facc15',
    rimA: '#fde047',
    rimB: '#38bdf8',
    accent: '#fbcfe8',
    cityTint: '#20073b',
    searchlight: 'rgba(244, 114, 182, 0.44)',
    gradeWarm: 'rgba(250, 204, 21, 0.14)',
    gradeCool: 'rgba(162, 28, 175, 0.16)',
  },
};

const FALLBACK_PRESETS: PaletteTheme[] = [
  PALETTE_MAP.forbidden_rendezvous!,
  PALETTE_MAP.phantom_heist!,
  PALETTE_MAP.director_scandal!,
  PALETTE_MAP.blackout_kiss!,
  PALETTE_MAP.justice_hero!,
  PALETTE_MAP.prison_musical!,
  PALETTE_MAP.rival_paparazzi_ko!,
  PALETTE_MAP.ocean_panic!,
];

export function resolvePalette(cardId: ScoopCardId): PaletteTheme {
  const direct = PALETTE_MAP[cardId];
  if (direct) return direct;
  return FALLBACK_PRESETS[hashCard(cardId) % FALLBACK_PRESETS.length];
}

export function getCardCoverAccent(cardId: ScoopCardId): {
  bgA: string;
  bgB: string;
  accent: string;
} {
  const pal = resolvePalette(cardId);
  return {bgA: pal.skyTop, bgB: pal.skyMid, accent: pal.rimA};
}
