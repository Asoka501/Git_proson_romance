/**
 * v7.2 — Cycles 6–10 Commercial Anime / Persona-Grade Editorial Scoop CG Engine (`1280x680`).
 *
 * Cycle 6: Colored Weighted Lineart + Multi-Plane Anime CG Anatomy (warm coral SSS terminator
 *          band, sculpted cheek/jaw cel planes, clavicle & neck shading, articulated 5-finger
 *          expressive anime hands, multi-layer tailored cloth creases & gold embroidery).
 * Cycle 7: 3-Layer Volumetric Anime Hair (wind-swept back ribbon locks with backlight edge glow,
 *          9+ individual translucent wispy bangs showing eyebrows softly through fringe,
 *          comb-shaped dual-tone anisotropic specular highlight bands & stray flyaway hairs).
 * Cycle 8: 5 Cinematic Camera Compositions (Intimate Close-Up, Low-Angle Hero, Dutch-Angle
 *          Diagonal Split Cut-In, Wide Escape Vista, Trio Gala Pyramid) + Bespoke Illustrated
 *          Story Centerpieces (Submarine, Space Shuttle, Lunar Rover, Sakura Hot-Air Balloon,
 *          Orient Express, Golden Pharaoh Sarcophagus, Chocolate Fountain, Rotary Press).
 * Cycle 9: Deep Multi-Plane Atmospheric Scenery with Wet Specular Reflections & Dual-Depth
 *          Drifting Particles (back-layer bokeh dust/petals/rain/sparks + crisp foreground).
 * Cycle 10: Cinematic Warm-Cool Split Color-Grading Glaze, Bloom Highlight Halo, Authentic
 *          Editorial Magazine Barcode/Foil Filigree & Classified Noir Film-Reel Dossier Art.
 */
import {getScoopCardMeta} from '../scoopAlbum';
import type {Lang, ScoopCardId} from '../types';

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

type BackdropKind =
  | 'cellblock'
  | 'courtyard'
  | 'suite'
  | 'ocean_sub'
  | 'space_lunar'
  | 'sakura_ninja'
  | 'monument'
  | 'stage_neon';

type FramingKind =
  | 'intimate_closeup'
  | 'low_angle_hero'
  | 'dutch_split'
  | 'vista_escape'
  | 'trio_gala';

type CenterpieceKind =
  | 'none'
  | 'submarine'
  | 'space_shuttle'
  | 'lunar_rover'
  | 'sakura_balloon'
  | 'orient_train'
  | 'pharaoh_vault'
  | 'choco_fountain'
  | 'rotary_press'
  | 'helicopter'
  | 'ice_throne'
  | 'clock_pendulum'
  | 'spotlight_mic'
  | 'rose_letter'
  | 'flying_cap'
  | 'press_camera'
  | 'slapstick_banana';

type CastArchetype =
  | 'director_victoria'
  | 'warden_reika'
  | 'prisoner_hero'
  | 'boss_ryu'
  | 'rival_jiro'
  | 'inspector_grande'
  | 'anchor_rina';

type ExpressionKind = 'smirk' | 'blush' | 'wink' | 'shock' | 'cool' | 'joy';
type PoseKind =
  | 'lean_in'
  | 'tip_hat'
  | 'hold_rose'
  | 'snap_cam'
  | 'salute'
  | 'startled'
  | 'peace_wink';

interface CastPlacement {
  archetype: CastArchetype;
  cx: number;
  cy: number;
  scale: number;
  flip?: boolean;
  tilt?: number;
  rimColor: string;
  expr: ExpressionKind;
  pose: PoseKind;
  sunglasses?: boolean;
  tieOverride?: string;
}

interface CardSceneSpec {
  backdrop: BackdropKind;
  framing: FramingKind;
  centerpiece: CenterpieceKind;
  pal: PaletteTheme;
  cast: CastPlacement[];
  mascot?: 'k9' | 'cat' | 'panda';
  speedlines?: boolean;
  monumentVariant?: 'clock' | 'pyramid' | 'library' | 'sweets';
  particleKind: 'petals' | 'sparks' | 'rain' | 'bubbles' | 'stars' | 'confetti';
  seed: number;
}

let cachedGrainPattern: CanvasPattern | null = null;
let cachedHalftonePattern: CanvasPattern | null = null;

function ensurePatterns(ctx: CanvasRenderingContext2D): {
  grain: CanvasPattern | null;
  halftone: CanvasPattern | null;
} {
  if (!cachedGrainPattern && typeof document !== 'undefined') {
    const gc = document.createElement('canvas');
    gc.width = 128;
    gc.height = 128;
    const gctx = gc.getContext('2d');
    if (gctx) {
      const img = gctx.createImageData(128, 128);
      const d = img.data;
      let s = 4242;
      for (let i = 0; i < d.length; i += 4) {
        s = (s * 16807) % 2147483647;
        const v = s & 255;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 17;
      }
      gctx.putImageData(img, 0, 0);
      cachedGrainPattern = ctx.createPattern(gc, 'repeat');
    }
  }
  if (!cachedHalftonePattern && typeof document !== 'undefined') {
    const hc = document.createElement('canvas');
    hc.width = 10;
    hc.height = 10;
    const hctx = hc.getContext('2d');
    if (hctx) {
      hctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      hctx.beginPath();
      hctx.arc(2.5, 2.5, 1.35, 0, Math.PI * 2);
      hctx.arc(7.5, 7.5, 1.35, 0, Math.PI * 2);
      hctx.fill();
      cachedHalftonePattern = ctx.createPattern(hc, 'repeat');
    }
  }
  return {grain: cachedGrainPattern, halftone: cachedHalftonePattern};
}

function hashCard(cardId: string): number {
  let h = 2166136261;
  for (let i = 0; i < cardId.length; i++) {
    h ^= cardId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getCardCoverAccent(cardId: ScoopCardId): {
  bgA: string;
  bgB: string;
  accent: string;
} {
  const pal = resolvePalette(cardId);
  return {bgA: pal.skyTop, bgB: pal.skyMid, accent: pal.rimA};
}

function resolvePalette(cardId: ScoopCardId): PaletteTheme {
  const map: Partial<Record<ScoopCardId, PaletteTheme>> = {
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
  if (map[cardId]) return map[cardId]!;
  const h = hashCard(cardId);
  const presets: PaletteTheme[] = [
    map.forbidden_rendezvous!,
    map.phantom_heist!,
    map.director_scandal!,
    map.blackout_kiss!,
    map.justice_hero!,
    map.prison_musical!,
    map.rival_paparazzi_ko!,
    map.ocean_panic!,
  ];
  return presets[h % presets.length];
}

function buildSceneSpec(cardId: ScoopCardId): CardSceneSpec {
  const pal = resolvePalette(cardId);
  const seed = hashCard(cardId);

  let backdrop: BackdropKind = 'cellblock';
  let monumentVariant: CardSceneSpec['monumentVariant'];
  let centerpiece: CenterpieceKind = 'rose_letter';
  let particleKind: CardSceneSpec['particleKind'] = 'petals';

  // 1. Choose bespoke backdrop + centerpiece + atmospheric particles per card theme!
  if (cardId === 'undersea_sub_escape') {
    backdrop = 'ocean_sub';
    centerpiece = 'submarine';
    particleKind = 'bubbles';
  } else if (cardId === 'ocean_panic') {
    backdrop = 'ocean_sub';
    centerpiece = 'submarine';
    particleKind = 'bubbles';
  } else if (cardId === 'ice_castle_escape') {
    backdrop = 'ocean_sub';
    centerpiece = 'ice_throne';
    particleKind = 'stars';
  } else if (cardId === 'space_shuttle_escape') {
    backdrop = 'space_lunar';
    centerpiece = 'space_shuttle';
    particleKind = 'stars';
  } else if (cardId === 'lunar_rover_escape') {
    backdrop = 'space_lunar';
    centerpiece = 'lunar_rover';
    particleKind = 'stars';
  } else if (cardId === 'sakura_balloon_romance') {
    backdrop = 'sakura_ninja';
    centerpiece = 'sakura_balloon';
    particleKind = 'petals';
  } else if (
    cardId === 'ninja_kite_escape' ||
    cardId === 'sky_jungle_heist' ||
    cardId === 'panda_peace_hug'
  ) {
    backdrop = 'sakura_ninja';
    centerpiece = 'rose_letter';
    particleKind = 'petals';
  } else if (cardId === 'orient_express_heist') {
    backdrop = 'suite';
    centerpiece = 'orient_train';
    particleKind = 'sparks';
  } else if (cardId === 'clock_gear_escape') {
    backdrop = 'monument';
    monumentVariant = 'clock';
    centerpiece = 'clock_pendulum';
    particleKind = 'sparks';
  } else if (cardId === 'pyramid_pharaoh_scoop') {
    backdrop = 'monument';
    monumentVariant = 'pyramid';
    centerpiece = 'pharaoh_vault';
    particleKind = 'sparks';
  } else if (cardId === 'sweets_choco_heist') {
    backdrop = 'monument';
    monumentVariant = 'sweets';
    centerpiece = 'choco_fountain';
    particleKind = 'confetti';
  } else if (cardId === 'library_secret_vault') {
    backdrop = 'monument';
    monumentVariant = 'library';
    centerpiece = 'rotary_press';
    particleKind = 'sparks';
  } else if (
    cardId === 'director_scandal' ||
    cardId === 'director_impersonator' ||
    cardId === 'inspector_grande_scoop'
  ) {
    backdrop = 'suite';
    centerpiece =
      cardId === 'director_impersonator' ? 'flying_cap' : 'rose_letter';
    particleKind = 'petals';
  } else if (
    cardId === 'prison_musical' ||
    cardId === 'hypno_disco_chorus' ||
    cardId === 'disco_prison_fever' ||
    cardId === 'broadcast_prank' ||
    cardId === 'live_tv_broadcast' ||
    cardId === 'circus_bigtop_chaos' ||
    cardId === 'grand_cast_parade' ||
    cardId === 'midnight_credits_roll' ||
    cardId === 'comic_4panel_extra' ||
    cardId === 'grand_press_archive_60'
  ) {
    backdrop = 'stage_neon';
    centerpiece =
      cardId === 'grand_press_archive_60' || cardId === 'comic_4panel_extra'
        ? 'rotary_press'
        : 'spotlight_mic';
    particleKind = 'confetti';
  } else if (
    cardId === 'sky_parachute_escape' ||
    cardId === 'drone_supply_heist' ||
    cardId === 'justice_hero' ||
    cardId === 'k9_sweetheart' ||
    cardId === 'mascot_cat_miracle'
  ) {
    backdrop = 'courtyard';
    centerpiece =
      cardId === 'sky_parachute_escape' || cardId === 'drone_supply_heist'
        ? 'helicopter'
        : cardId === 'justice_hero'
          ? 'flying_cap'
          : 'rose_letter';
    particleKind = cardId === 'justice_hero' ? 'sparks' : 'rain';
  } else if (
    cardId === 'rival_paparazzi_ko' ||
    cardId === 'shutter_duel_win' ||
    cardId === 'junior_haru_assist' ||
    cardId === 'flashbang_escape' ||
    cardId === 'buzzer_beater_scoop'
  ) {
    backdrop = 'cellblock';
    centerpiece = 'press_camera';
    particleKind = 'sparks';
  } else if (
    cardId === 'wax_wipeout' ||
    cardId === 'firecracker_chaos' ||
    cardId === 'sweeper_bot_short' ||
    cardId === 'whoopee_embarrassment' ||
    cardId === 'cellblock_brawl' ||
    cardId === 'crowd_panic_mob' ||
    cardId === 'heart_bubble_fever'
  ) {
    backdrop = 'cellblock';
    centerpiece = 'slapstick_banana';
    particleKind = cardId === 'heart_bubble_fever' ? 'bubbles' : 'sparks';
  } else if (
    cardId === 'phantom_heist' ||
    cardId === 'invis_cloak_phantom' ||
    cardId === 'phantom_grapple_heist' ||
    cardId === 'boss_rush_champion' ||
    cardId === 'infinite_dungeon_king'
  ) {
    backdrop = 'courtyard';
    centerpiece = 'flying_cap';
    particleKind = 'rain';
  }

  let mascot: CardSceneSpec['mascot'];
  if (cardId === 'k9_sweetheart') mascot = 'k9';
  else if (cardId === 'mascot_cat_miracle') mascot = 'cat';
  else if (cardId === 'panda_peace_hug') mascot = 'panda';

  const speedlines =
    centerpiece === 'slapstick_banana' ||
    centerpiece === 'press_camera' ||
    cardId === 'boss_rush_champion' ||
    cardId === 'love_triangle' ||
    cardId === 'love_pentagon_bigbang' ||
    cardId === 'buzzer_beater_scoop';

  // Unique tie/accent hue per card so every card feels individually art-directed
  const tieAccents = ['#e11d48', '#f59e0b', '#38bdf8', '#a855f7', '#10b981', '#f43f5e'];
  const tieA = tieAccents[seed % tieAccents.length];
  const tieB = tieAccents[(seed + 3) % tieAccents.length];

  // 2. Choose one of 5 Dramatic Cinematic Camera Compositions!
  if (mascot) {
    return {
      backdrop,
      framing: 'trio_gala',
      centerpiece,
      pal,
      mascot,
      speedlines,
      monumentVariant,
      particleKind,
      seed,
      cast: [
        {
          archetype: 'prisoner_hero',
          cx: 265,
          cy: 435,
          scale: 1.18,
          tilt: 0.09,
          rimColor: pal.rimA,
          expr: 'wink',
          pose: 'peace_wink',
          tieOverride: tieA,
        },
        {
          archetype: 'warden_reika',
          cx: 1020,
          cy: 430,
          scale: 1.2,
          flip: true,
          tilt: -0.09,
          rimColor: pal.rimB,
          expr: 'blush',
          pose: 'lean_in',
          tieOverride: tieB,
        },
      ],
    };
  }

  // Framing A: Wide Cinematic Escape Vista (Heroic framing flanking painted centerpiece vehicle!)
  if (
    centerpiece === 'submarine' ||
    centerpiece === 'space_shuttle' ||
    centerpiece === 'lunar_rover' ||
    centerpiece === 'sakura_balloon' ||
    centerpiece === 'orient_train' ||
    centerpiece === 'helicopter' ||
    centerpiece === 'pharaoh_vault' ||
    centerpiece === 'choco_fountain'
  ) {
    return {
      backdrop,
      framing: 'vista_escape',
      centerpiece,
      pal,
      speedlines,
      monumentVariant,
      particleKind,
      seed,
      cast: [
        {
          archetype:
            cardId === 'sakura_balloon_romance' || cardId === 'sweets_choco_heist'
              ? 'director_victoria'
              : 'warden_reika',
          cx: 260,
          cy: 445,
          scale: 1.24,
          tilt: 0.1,
          rimColor: pal.rimA,
          expr: 'blush',
          pose: 'hold_rose',
          tieOverride: tieA,
        },
        {
          archetype: 'prisoner_hero',
          cx: 1030,
          cy: 440,
          scale: 1.26,
          flip: true,
          tilt: -0.1,
          rimColor: pal.rimB,
          expr: 'wink',
          pose: 'tip_hat',
          tieOverride: tieB,
        },
      ],
    };
  }

  // Framing B: Trio Gala / Scandal Triangle Pyramid (Center star giant in foreground!)
  if (
    cardId === 'director_scandal' ||
    cardId === 'director_impersonator' ||
    cardId === 'love_triangle' ||
    cardId === 'love_square_chaos' ||
    cardId === 'love_pentagon_bigbang' ||
    cardId === 'prison_musical' ||
    cardId === 'grand_cast_parade' ||
    cardId === 'midnight_credits_roll' ||
    cardId === 'grand_press_archive_60'
  ) {
    const centerStar: CastArchetype =
      cardId === 'director_scandal' || cardId === 'director_impersonator'
        ? 'director_victoria'
        : 'prisoner_hero';
    return {
      backdrop,
      framing: 'trio_gala',
      centerpiece,
      pal,
      speedlines: true,
      monumentVariant,
      particleKind,
      seed,
      cast: [
        {
          archetype: 'warden_reika',
          cx: 245,
          cy: 455,
          scale: 1.12,
          tilt: 0.11,
          rimColor: pal.rimB,
          expr: 'blush',
          pose: 'lean_in',
          tieOverride: tieA,
        },
        {
          archetype:
            centerStar === 'director_victoria'
              ? 'prisoner_hero'
              : 'director_victoria',
          cx: 1035,
          cy: 450,
          scale: 1.14,
          flip: true,
          tilt: -0.11,
          rimColor: pal.rimA,
          expr: 'wink',
          pose: 'hold_rose',
          tieOverride: tieB,
        },
        {
          archetype: centerStar,
          cx: 640,
          cy: 425,
          scale: 1.4,
          tilt: -0.04,
          rimColor: '#fef08a',
          expr: centerStar === 'director_victoria' ? 'blush' : 'smirk',
          pose: 'tip_hat',
        },
      ],
    };
  }

  // Framing C: Dutch-Angle Persona-Style Split Action Cut-In (Brawl / Paparazzi / Bosses!)
  if (
    centerpiece === 'press_camera' ||
    centerpiece === 'slapstick_banana' ||
    cardId === 'inspector_grande_scoop' ||
    cardId === 'boss_rush_champion' ||
    cardId === 'live_tv_broadcast' ||
    cardId === 'broadcast_prank'
  ) {
    const leftChar: CastArchetype =
      cardId === 'live_tv_broadcast' || cardId === 'junior_haru_assist'
        ? 'anchor_rina'
        : cardId === 'inspector_grande_scoop'
          ? 'inspector_grande'
          : cardId === 'cellblock_brawl' || cardId === 'boss_rush_champion'
            ? 'boss_ryu'
            : 'prisoner_hero';
    const rightChar: CastArchetype =
      leftChar === 'prisoner_hero' ? 'rival_jiro' : 'prisoner_hero';
    return {
      backdrop,
      framing: 'dutch_split',
      centerpiece,
      pal,
      speedlines: true,
      monumentVariant,
      particleKind,
      seed,
      cast: [
        {
          archetype: leftChar,
          cx: 350,
          cy: 430,
          scale: 1.32,
          tilt: 0.1,
          rimColor: pal.rimA,
          expr: leftChar === 'boss_ryu' || leftChar === 'inspector_grande' ? 'shock' : 'joy',
          pose: centerpiece === 'press_camera' ? 'snap_cam' : 'startled',
          tieOverride: tieA,
        },
        {
          archetype: rightChar,
          cx: 935,
          cy: 420,
          scale: 1.36,
          flip: true,
          tilt: -0.1,
          rimColor: pal.rimB,
          expr: rightChar === 'rival_jiro' ? 'shock' : 'smirk',
          pose: rightChar === 'prisoner_hero' ? 'tip_hat' : 'startled',
          sunglasses: rightChar === 'rival_jiro' || cardId === 'boss_rush_champion',
          tieOverride: tieB,
        },
      ],
    };
  }

  // Framing D: Low-Angle Heroic Heist Portrait
  if (centerpiece === 'flying_cap' || centerpiece === 'clock_pendulum' || centerpiece === 'rotary_press') {
    return {
      backdrop,
      framing: 'low_angle_hero',
      centerpiece,
      pal,
      speedlines,
      monumentVariant,
      particleKind,
      seed,
      cast: [
        {
          archetype: 'warden_reika',
          cx: 335,
          cy: 460,
          scale: 1.15,
          tilt: 0.08,
          rimColor: pal.rimB,
          expr: 'shock',
          pose: 'salute',
          tieOverride: tieA,
        },
        {
          archetype: 'prisoner_hero',
          cx: 855,
          cy: 410,
          scale: 1.44,
          flip: true,
          tilt: -0.09,
          rimColor: pal.rimA,
          expr: 'smirk',
          pose: 'tip_hat',
          sunglasses: cardId === 'phantom_heist' || cardId === 'invis_cloak_phantom',
          tieOverride: tieB,
        },
      ],
    };
  }

  // Framing E: Intimate Anime Visual-Novel Close-Up CG (Cheek-to-Cheek Dramatic Romance Framing!)
  return {
    backdrop,
    framing: 'intimate_closeup',
    centerpiece,
    pal,
    speedlines,
    monumentVariant,
    particleKind,
    seed,
    cast: [
      {
        archetype: seed % 3 === 0 ? 'director_victoria' : 'warden_reika',
        cx: 415,
        cy: 415,
        scale: 1.42,
        tilt: 0.09,
        rimColor: pal.rimA,
        expr: 'blush',
        pose: 'lean_in',
        tieOverride: tieA,
      },
      {
        archetype: 'prisoner_hero',
        cx: 865,
        cy: 418,
        scale: 1.38,
        flip: true,
        tilt: -0.09,
        rimColor: pal.rimB,
        expr: 'wink',
        pose: 'hold_rose',
        tieOverride: tieB,
      },
    ],
  };
}

// ============================================================================
// CYCLE 9: DEEP MULTI-PLANE ATMOSPHERIC BACKDROPS + WET REFLECTIONS (1280x680)
// ============================================================================
function drawAtmosphericBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: CardSceneSpec,
) {
  const {pal, backdrop, monumentVariant, seed} = spec;

  // 1. Multi-stop painterly twilight sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.0, pal.skyTop);
  sky.addColorStop(0.48, pal.skyMid);
  sky.addColorStop(0.86, pal.skyLow);
  sky.addColorStop(1.0, pal.cityTint);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft painterly cloud strata across mid-upper sky
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 257 + seed) % (W + 200)) - 100;
    const cy = 95 + (i % 3) * 65;
    const cg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
    cg.addColorStop(0, 'rgba(255, 248, 240, 0.16)');
    cg.addColorStop(0.5, pal.searchlight);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 260, 72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Twinkling high-altitude starfield
  for (let i = 0; i < 64; i++) {
    const sx = ((i * 197 + seed) % (W - 40)) + 20;
    const sy = ((i * 89 + 19) % Math.floor(H * 0.5)) + 12;
    const sr = i % 7 === 0 ? 2.4 : 1.1;
    ctx.fillStyle = i % 5 === 0 ? pal.accent : 'rgba(255,252,244,0.62)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous atmospheric key halo behind center focal zone
  const moonX = backdrop === 'space_lunar' ? 960 : 640;
  const moonY = backdrop === 'space_lunar' ? 200 : 230;
  const aura = ctx.createRadialGradient(moonX, moonY, 35, moonX, moonY, 440);
  aura.addColorStop(0, 'rgba(255, 250, 242, 0.62)');
  aura.addColorStop(0.35, pal.searchlight);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, H);

  if (backdrop === 'cellblock') {
    const vpX = W * 0.5;
    const vpY = H * 0.44;
    // Perspective multi-tier cellblock corridor walls & upper catwalk gallery!
    ctx.fillStyle = 'rgba(8, 12, 26, 0.68)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(vpX - 185, vpY - 125);
    ctx.lineTo(vpX - 185, vpY + 135);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W, 0);
    ctx.lineTo(vpX + 185, vpY - 125);
    ctx.lineTo(vpX + 185, vpY + 135);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Wet polished reflective prison corridor floor!
    const fl = ctx.createLinearGradient(0, vpY + 120, 0, H);
    fl.addColorStop(0, 'rgba(12, 18, 34, 0.88)');
    fl.addColorStop(0.5, 'rgba(30, 41, 68, 0.86)');
    fl.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(vpX - 185, vpY + 135);
    ctx.lineTo(vpX + 185, vpY + 135);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Specular floor puddle reflection stripe down corridor center
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const refl = ctx.createLinearGradient(vpX, vpY + 135, vpX, H);
    refl.addColorStop(0, pal.searchlight);
    refl.addColorStop(0.6, 'rgba(254, 240, 138, 0.16)');
    refl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refl;
    ctx.beginPath();
    ctx.moveTo(vpX - 42, vpY + 135);
    ctx.lineTo(vpX + 42, vpY + 135);
    ctx.lineTo(vpX + 260, H);
    ctx.lineTo(vpX - 260, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2nd-Floor Catwalk Handrails & Perspective Steel Pillars + Cell Bars
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    for (let i = 1; i <= 8; i++) {
      const t = i / 9;
      const lx = t * (vpX - 185);
      const rx = W - lx;
      const topY = t * (vpY - 125);
      const botY = H - t * (H - (vpY + 135));
      ctx.lineWidth = Math.max(2, (1 - t) * 10);
      ctx.beginPath();
      ctx.moveTo(lx, topY);
      ctx.lineTo(lx, botY);
      ctx.moveTo(rx, topY);
      ctx.lineTo(rx, botY);
      ctx.stroke();
    }
    // Warm ceiling sodium cage lamps & volumetric shafts
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const [lx, ly, sc] of [
      [W * 0.5, 58, 1.05],
      [W * 0.5, 148, 0.62],
    ]) {
      const cone = ctx.createLinearGradient(lx, ly, lx, ly + 360 * sc);
      cone.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
      cone.addColorStop(0.6, 'rgba(251, 191, 36, 0.14)');
      cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 24 * sc, ly);
      ctx.lineTo(lx + 24 * sc, ly);
      ctx.lineTo(lx + 225 * sc, ly + 360 * sc);
      ctx.lineTo(lx - 225 * sc, ly + 360 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 28 * sc, 9 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (backdrop === 'suite') {
    // Grand Luxury Suite with Gothic Arched Stained Windows, Chandelier & Crimson Velvet Drapes!
    for (const wx of [290, 640, 990]) {
      ctx.save();
      const wg = ctx.createLinearGradient(wx, 85, wx, H);
      wg.addColorStop(0, 'rgba(255, 248, 225, 0.34)');
      wg.addColorStop(0.55, pal.searchlight);
      wg.addColorStop(1, 'rgba(15, 8, 28, 0.5)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wx - 92, H);
      ctx.lineTo(wx - 92, 185);
      ctx.arc(wx, 185, 92, Math.PI, 0);
      ctx.lineTo(wx + 92, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 8, 26, 0.72)';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, 92);
      ctx.lineTo(wx, H);
      ctx.moveTo(wx - 92, 265);
      ctx.lineTo(wx + 92, 265);
      ctx.stroke();
      ctx.restore();
    }
    // Ornate Crystal Chandelier Glow Top Center
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const cx of [550, 640, 730]) {
      const chg = ctx.createRadialGradient(cx, 72, 4, cx, 72, 95);
      chg.addColorStop(0, '#fffbeb');
      chg.addColorStop(0.35, 'rgba(250, 204, 21, 0.45)');
      chg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = chg;
      ctx.beginPath();
      ctx.arc(cx, 72, 95, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Sweeping Shaded Velvet Curtains with Gold Tassels
    for (const side of [-1, 1]) {
      const dx = side < 0 ? 0 : W;
      const cg = ctx.createLinearGradient(dx, 0, dx - side * 200, 0);
      cg.addColorStop(0, '#3b0414');
      cg.addColorStop(0.55, '#881337');
      cg.addColorStop(1, '#26030e');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(dx, 0);
      ctx.lineTo(dx - side * 205, 0);
      ctx.quadraticCurveTo(dx - side * 120, 285, dx - side * 175, H);
      ctx.lineTo(dx, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(dx, 300);
      ctx.quadraticCurveTo(dx - side * 78, 332, dx - side * 155, 292);
      ctx.stroke();
    }
  } else if (backdrop === 'ocean_sub') {
    ctx.fillStyle = 'rgba(255, 250, 238, 0.88)';
    ctx.beginPath();
    ctx.arc(moonX, 185, 92, 0, Math.PI * 2);
    ctx.fill();

    const sea = ctx.createLinearGradient(0, 360, 0, H);
    sea.addColorStop(0, '#075985');
    sea.addColorStop(0.5, '#082f49');
    sea.addColorStop(1, '#020617');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 360, W, H - 360);

    // Sparkling moonlight ripples across ocean surface
    ctx.fillStyle = 'rgba(186, 230, 253, 0.48)';
    for (let r = 0; r < 16; r++) {
      const wy = 374 + r * 18;
      const ww = 235 - r * 9 + Math.sin(r * 2.2) * 38;
      ctx.beginPath();
      ctx.ellipse(moonX + Math.sin(r * 1.7) * 32, wy, Math.max(26, ww), 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.3)';
    ctx.lineWidth = 8;
    for (let r = 260; r <= 680; r += 210) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H + 70, r, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
  } else if (backdrop === 'space_lunar') {
    // Giant Curved Illuminated Blue Earth Horizon
    const eg = ctx.createRadialGradient(W * 0.5, H + 540, 580, W * 0.5, H + 540, 810);
    eg.addColorStop(0, '#0c4a6e');
    eg.addColorStop(0.75, '#0284c7');
    eg.addColorStop(0.92, '#7dd3fc');
    eg.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(W * 0.5, H + 540, 810, Math.PI * 1.12, Math.PI * 1.88);
    ctx.fill();

    // Glowing cosmic nebula ribbon
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const neb = ctx.createRadialGradient(350, 230, 12, 350, 230, 340);
    neb.addColorStop(0, 'rgba(244, 114, 182, 0.38)');
    neb.addColorStop(0.55, 'rgba(56, 189, 248, 0.2)');
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(80, H);
    ctx.moveTo(W - 190, 0);
    ctx.lineTo(W - 80, H);
    ctx.stroke();
  } else if (backdrop === 'sakura_ninja') {
    ctx.fillStyle = 'rgba(255, 246, 232, 0.9)';
    ctx.beginPath();
    ctx.arc(640, 215, 138, 0, Math.PI * 2);
    ctx.fill();

    // Multi-tier Traditional Pagoda Silhouette
    ctx.fillStyle = pal.cityTint;
    for (const [py, pw] of [
      [345, 310],
      [430, 440],
      [520, 560],
    ]) {
      ctx.beginPath();
      ctx.moveTo(640 - pw * 0.5, py);
      ctx.quadraticCurveTo(640, py - 42, 640 + pw * 0.5, py);
      ctx.lineTo(640 + pw * 0.36, py + 48);
      ctx.lineTo(640 - pw * 0.36, py + 48);
      ctx.closePath();
      ctx.fill();
    }

    // Lush Painterly Overhanging Cherry Blossom Boughs
    for (const side of [-1, 1]) {
      const bx = side < 0 ? 0 : W;
      ctx.strokeStyle = '#2b091c';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, 68);
      ctx.quadraticCurveTo(bx - side * 190, 120, bx - side * 360, 185);
      ctx.stroke();
      for (let c = 0; c < 13; c++) {
        const cx = bx - side * (42 + c * 28 + (c % 3) * 14);
        const cy = 44 + ((c * 19) % 150);
        const cr = 26 + (c % 4) * 10;
        const cg = ctx.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, cr);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.5, '#f9a8d4');
        cg.addColorStop(1, 'rgba(219, 39, 119, 0.72)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (backdrop === 'monument') {
    if (monumentVariant === 'clock') {
      const drawGear = (gx: number, gy: number, r: number, teeth: number, col: string) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.strokeStyle = col;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 11;
        for (let t = 0; t < teeth; t++) {
          const a = (t / teeth) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
          ctx.lineTo(Math.cos(a) * (r + 24), Math.sin(a) * (r + 24));
          ctx.stroke();
        }
        for (let s = 0; s < 6; s++) {
          const a = (s / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawGear(640, 290, 200, 16, 'rgba(250, 204, 21, 0.36)');
      drawGear(220, 150, 130, 12, 'rgba(217, 119, 6, 0.4)');
      drawGear(1065, 190, 155, 14, 'rgba(217, 119, 6, 0.36)');
    } else if (monumentVariant === 'pyramid') {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(640, 205, 118, 0, Math.PI * 2);
      ctx.fill();
      for (const [px, py, pw, ph] of [
        [280, H, 450, 340],
        [980, H, 480, 370],
        [640, H, 580, 420],
      ]) {
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.5, py);
        ctx.lineTo(px, py - ph);
        ctx.lineTo(px + pw * 0.5, py);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.38)';
        ctx.beginPath();
        ctx.moveTo(px - pw * 0.5, py);
        ctx.lineTo(px, py - ph);
        ctx.lineTo(px - pw * 0.06, py);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const ax = 120 + i * 210;
        ctx.fillStyle = 'rgba(15, 10, 20, 0.45)';
        ctx.fillRect(ax - 78, 70, 156, H - 70);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = 4;
        ctx.strokeRect(ax - 70, 82, 140, H - 90);
      }
    }
  } else if (backdrop === 'stage_neon') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const beams: Array<[number, number, number, string]> = [
      [130, 0, 520, 'rgba(244, 114, 182, 0.36)'],
      [410, 0, 840, 'rgba(56, 189, 248, 0.34)'],
      [870, 0, 430, 'rgba(250, 204, 21, 0.34)'],
      [1150, 0, 740, 'rgba(192, 132, 252, 0.36)'],
    ];
    for (const [ox, oy, tx, col] of beams) {
      const bg = ctx.createLinearGradient(ox, oy, tx, H);
      bg.addColorStop(0, col);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(ox - 20, oy);
      ctx.lineTo(ox + 20, oy);
      ctx.lineTo(tx + 165, H);
      ctx.lineTo(tx - 165, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Faceted Glowing Disco Mirror Ball
    ctx.save();
    ctx.translate(640, 82);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    for (let r = -44; r <= 44; r += 16) {
      ctx.beginPath();
      ctx.moveTo(-54, r);
      ctx.lineTo(54, r);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Moonlit Courtyard Skyline + Guard Watchtowers + Sweeping Searchlights!
    ctx.fillStyle = 'rgba(255, 250, 238, 0.88)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 116, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    for (const [cx, cy, cr] of [
      [-34, -26, 28],
      [30, 14, 36],
      [-14, 46, 20],
    ]) {
      ctx.beginPath();
      ctx.arc(moonX + cx, moonY + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = pal.cityTint;
    const towers = [
      [0, 350, 170, 330],
      [145, 220, 115, 460],
      [255, 390, 160, 290],
      [865, 385, 165, 295],
      [1020, 215, 120, 465],
      [1135, 345, 150, 335],
    ];
    for (const [bx, by, bw, bh] of towers) {
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
      for (let wy = by + 28; wy < H - 40; wy += 36) {
        for (let wx = bx + 18; wx < bx + bw - 20; wx += 28) {
          if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 12, 15);
        }
      }
      ctx.fillStyle = pal.cityTint;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const [ox, oy, t1, t2] of [
      [202, 235, 440, 700],
      [1080, 230, 580, 840],
    ]) {
      const sg = ctx.createLinearGradient(ox, oy, (t1 + t2) * 0.5, 0);
      sg.addColorStop(0, pal.searchlight);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(t1, 0);
      ctx.lineTo(t2, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Optional Dynamic Persona/Manga Action Speedlines!
  if (spec.speedlines) {
    ctx.save();
    ctx.translate(W * 0.5, H * 0.48);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const inner = 250 + (i % 4) * 38;
      ctx.lineWidth = i % 3 === 0 ? 4.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * 860, Math.sin(a) * 860);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Back-Layer Out-of-Focus Atmospheric Particles (depth behind cast!)
  drawAtmosphericParticles(ctx, W, H, spec, true);
}

// ============================================================================
// CYCLE 8: BESPOKE ILLUSTRATED STORY CENTERPIECES (MIDGROUND HERO OBJECTS!)
// ============================================================================
function drawMidgroundCenterpiece(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: CardSceneSpec,
) {
  const {centerpiece} = spec;
  const cx = W * 0.5;
  const cy = H * 0.5;

  if (centerpiece === 'submarine') {
    // Sleek Deep-Sea Brass & Cobalt Escape Submarine with Glowing Portholes & Periscope!
    ctx.save();
    ctx.translate(cx, cy + 35);
    // Hydro-hull body
    const hg = ctx.createLinearGradient(0, -70, 0, 75);
    hg.addColorStop(0, '#38bdf8');
    hg.addColorStop(0.45, '#0369a1');
    hg.addColorStop(1, '#082f49');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#0c1b2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 15, 220, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Conning tower & brass periscope
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath();
    ctx.roundRect(-45, -88, 92, 60, 16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.lineTo(0, -142);
    ctx.lineTo(28, -142);
    ctx.stroke();
    // 3 Warm Glowing Brass Portholes
    for (const px of [-96, 0, 96]) {
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(px, 16, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (centerpiece === 'space_shuttle') {
    // Orbital Escape Shuttle Rocket Blasting Off with Luminous Exhaust Plume!
    ctx.save();
    ctx.translate(cx, cy + 25);
    ctx.rotate(0.14);
    // Glowing Ion Launch Plume
    const pg = ctx.createLinearGradient(0, 60, 0, 260);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.35, '#38bdf8');
    pg.addColorStop(0.7, '#f472b6');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-42, 65);
    ctx.lineTo(42, 65);
    ctx.lineTo(125, 260);
    ctx.lineTo(-125, 260);
    ctx.closePath();
    ctx.fill();
    // Delta Wings
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -70);
    ctx.lineTo(-155, 72);
    ctx.lineTo(155, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ceramic White Fuselage & Cockpit Visor
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -175);
    ctx.quadraticCurveTo(54, -80, 44, 72);
    ctx.lineTo(-44, 72);
    ctx.quadraticCurveTo(-54, -80, 0, -175);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(0, -92, 24, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  } else if (centerpiece === 'lunar_rover') {
    // Sleek Gold-Foil Lunar Escape Rover with Dish Antenna & Twin Headlights!
    ctx.save();
    ctx.translate(cx, cy + 75);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-145, -36, 290, 62, 14);
    ctx.fill();
    ctx.stroke();
    // Parabolic Comms Dish
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(72, -88, 42, Math.PI * 0.25, Math.PI * 1.15);
    ctx.stroke();
    // 4 Oversized Mesh Moon Wheels
    for (const wx of [-102, -34, 34, 102]) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(wx, 34, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (centerpiece === 'sakura_balloon') {
    // Striped Rose & Gold Romantic Hot-Air Balloon floating in front of the Full Moon!
    ctx.save();
    ctx.translate(cx, cy - 35);
    const bg = ctx.createRadialGradient(-30, -60, 12, 0, -30, 155);
    bg.addColorStop(0, '#fff1f2');
    bg.addColorStop(0.55, '#f43f5e');
    bg.addColorStop(1, '#881337');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#2d0a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-42, 72);
    ctx.bezierCurveTo(-155, -20, -145, -175, 0, -182);
    ctx.bezierCurveTo(145, -175, 155, -20, 42, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Golden decorative vertical meridian ribs
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -182);
    ctx.quadraticCurveTo(-68, -60, -24, 72);
    ctx.moveTo(0, -182);
    ctx.quadraticCurveTo(68, -60, 24, 72);
    ctx.stroke();
    // Wicker passenger basket
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(-34, 105, 68, 46, 6);
    ctx.fill();
    ctx.strokeStyle = '#2d0a1a';
    ctx.stroke();
    ctx.restore();
  } else if (centerpiece === 'orient_train') {
    // Vintage Midnight Orient Express Steam Locomotive Headlight & Brass Boiler!
    ctx.save();
    ctx.translate(cx, cy + 40);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
    drawStarFlare(ctx, 0, -45, 78, '#fef08a');
    ctx.restore();
  } else if (centerpiece === 'helicopter') {
    // Press News Escape Helicopter Silhouette with Spinning Rotor Blur & Searchlight!
    ctx.save();
    ctx.translate(cx, cy - 55);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 128, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Spinning rotor motion blur
    ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, -64, 240, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (centerpiece === 'pharaoh_vault') {
    // Gleaming Golden Pharaoh Treasure Sarcophagus & Emerald Gems
    ctx.save();
    ctx.translate(cx, cy + 30);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-78, 165);
    ctx.lineTo(-105, -45);
    ctx.quadraticCurveTo(0, -155, 105, -45);
    ctx.lineTo(78, 165);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Royal Lapis Lazuli Stripes
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 10;
    for (const sy of [-60, -25, 10, 45, 80]) {
      ctx.beginPath();
      ctx.moveTo(-72, sy);
      ctx.lineTo(72, sy);
      ctx.stroke();
    }
    ctx.restore();
  } else if (centerpiece === 'choco_fountain') {
    // Flowing Tiered Chocolate & Strawberry Cream Fountain!
    ctx.save();
    ctx.translate(cx, cy + 45);
    for (const [ry, rw, col] of [
      [85, 145, '#78350f'],
      [20, 108, '#92400e'],
      [-40, 74, '#f472b6'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#2b0a1f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, ry, rw, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ============================================================================
// CYCLE 6 & 7: COLORED-LINEART MULTI-PLANE ANIME CG PORTRAIT + 3-LAYER HAIR
// ============================================================================
function drawAnimeFiveFingerHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  fill: string,
  ink: string,
  pose: 'hold' | 'peace' | 'brim',
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Sculpted palm base
  ctx.beginPath();
  ctx.roundRect(-14, -10, 28, 26, 10);
  ctx.fill();
  ctx.stroke();

  if (pose === 'peace') {
    // Expressive Anime V-Sign (2 extended slender fingers + 2 curled + thumb!)
    for (const [fx, fy, ang] of [
      [-6, -34, -0.18],
      [7, -34, 0.22],
    ]) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.roundRect(-4.5, -4, 9, 32, 4.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Curled ring/pinky knuckles & thumb
    for (const [kx, ky] of [
      [11, -2],
      [14, 5],
      [-11, 2],
    ]) {
      ctx.beginPath();
      ctx.ellipse(kx, ky, 5.5, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (pose === 'brim') {
    // Graceful 4 tapered fingers tipping hat brim / chin
    for (let i = 0; i < 4; i++) {
      const fx = -11 + i * 7.2;
      const flen = i === 1 || i === 2 ? 25 : 21;
      ctx.beginPath();
      ctx.roundRect(fx - 3.6, -flen, 7.2, flen + 2, 3.6);
      ctx.fill();
      ctx.stroke();
    }
    // Thumb angled inward
    ctx.beginPath();
    ctx.ellipse(-15, 4, 6, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Elegant curved grip around rose stem (4 curled knuckles + extended thumb)
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.roundRect(-12 + i * 6.5, -14 + (i % 2) * 2, 7.5, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(-14, -4, 5.5, 11, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEditorialCharacter(
  ctx: CanvasRenderingContext2D,
  opts: CastPlacement,
) {
  const {
    archetype,
    cx,
    cy,
    scale,
    flip = false,
    tilt = 0,
    rimColor,
    expr,
    pose,
    sunglasses = false,
    tieOverride,
  } = opts;

  const isFem =
    archetype === 'director_victoria' ||
    archetype === 'warden_reika' ||
    archetype === 'anchor_rina';

  const styles: Record<
    CastArchetype,
    {
      coat: string;
      coatMid: string;
      coatDark: string;
      lapel: string;
      shirt: string;
      tie: string;
      hair: string;
      hairDark: string;
      hairHi: string;
      iris: string;
      irisGlow: string;
      skin: string;
      skinShad: string;
      sssBand: string;
      skinInk: string;
      clothInk: string;
      lip: string;
      hat: 'none' | 'director' | 'warden' | 'fedora' | 'bandana';
    }
  > = {
    director_victoria: {
      coat: '#ffffff',
      coatMid: '#e2e8f0',
      coatDark: '#94a3b8',
      lapel: '#9f1239',
      shirt: '#1e1b4b',
      tie: '#e11d48',
      hair: '#691233',
      hairDark: '#2b0514',
      hairHi: '#fda4af',
      iris: '#e11d48',
      irisGlow: '#fda4af',
      skin: '#ffede4',
      skinShad: '#dfb09d',
      sssBand: '#f43f5e',
      skinInk: '#4a1d28',
      clothInk: '#1c1024',
      lip: '#e11d48',
      hat: 'director',
    },
    warden_reika: {
      coat: '#23429c',
      coatMid: '#1e3a8a',
      coatDark: '#0f172a',
      lapel: '#172554',
      shirt: '#f8fafc',
      tie: '#be123c',
      hair: '#221f5c',
      hairDark: '#0b0a26',
      hairHi: '#a5b4fc',
      iris: '#2563eb',
      irisGlow: '#93c5fd',
      skin: '#ffe8dc',
      skinShad: '#dca793',
      sssBand: '#fb7185',
      skinInk: '#471e2b',
      clothInk: '#0f1328',
      lip: '#f43f5e',
      hat: 'warden',
    },
    anchor_rina: {
      coat: '#c01c60',
      coatMid: '#9d174d',
      coatDark: '#500724',
      lapel: '#fdf2f8',
      shirt: '#ffffff',
      tie: '#facc15',
      hair: '#854016',
      hairDark: '#451a03',
      hairHi: '#fde68a',
      iris: '#059669',
      irisGlow: '#6ee7b7',
      skin: '#ffece0',
      skinShad: '#dfab95',
      sssBand: '#fb7185',
      skinInk: '#4d2224',
      clothInk: '#26081a',
      lip: '#fb7185',
      hat: 'none',
    },
    prisoner_hero: {
      coat: '#f97316',
      coatMid: '#ea580c',
      coatDark: '#7c2d12',
      lapel: '#18181b',
      shirt: '#f8fafc',
      tie: '#facc15',
      hair: '#1b1d38',
      hairDark: '#090a18',
      hairHi: '#7dd3fc',
      iris: '#0284c7',
      irisGlow: '#7dd3fc',
      skin: '#fce0ca',
      skinShad: '#cf9777',
      sssBand: '#f97316',
      skinInk: '#4a2318',
      clothInk: '#1c1118',
      lip: '#9a3412',
      hat: 'none',
    },
    boss_ryu: {
      coat: '#991b1b',
      coatMid: '#7f1d1d',
      coatDark: '#3f0808',
      lapel: '#18181b',
      shirt: '#fef3c7',
      tie: '#ef4444',
      hair: '#1e1b24',
      hairDark: '#09090d',
      hairHi: '#fda4af',
      iris: '#d97706',
      irisGlow: '#fde047',
      skin: '#eec4a3',
      skinShad: '#b57b52',
      sssBand: '#ea580c',
      skinInk: '#472115',
      clothInk: '#170a0d',
      lip: '#7f1d1d',
      hat: 'bandana',
    },
    rival_jiro: {
      coat: '#047857',
      coatMid: '#065f46',
      coatDark: '#022c22',
      lapel: '#0f172a',
      shirt: '#fef9c3',
      tie: '#10b981',
      hair: '#2a2b34',
      hairDark: '#0d0e14',
      hairHi: '#6ee7b7',
      iris: '#059669',
      irisGlow: '#6ee7b7',
      skin: '#f9dac2',
      skinShad: '#c88f6c',
      sssBand: '#ea580c',
      skinInk: '#4a251a',
      clothInk: '#091c18',
      lip: '#92400e',
      hat: 'fedora',
    },
    inspector_grande: {
      coat: '#28364d',
      coatMid: '#1e293b',
      coatDark: '#090d16',
      lapel: '#991b1b',
      shirt: '#f8fafc',
      tie: '#facc15',
      hair: '#526074',
      hairDark: '#1e293b',
      hairHi: '#f1f5f9',
      iris: '#b91c1c',
      irisGlow: '#fca5a5',
      skin: '#f4d4bc',
      skinShad: '#be8a6b',
      sssBand: '#e11d48',
      skinInk: '#47241e',
      clothInk: '#0c101c',
      lip: '#7f1d1d',
      hat: 'fedora',
    },
  };

  const st = styles[archetype];
  const tieColor = tieOverride ?? st.tie;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.scale(flip ? -scale : scale, scale);

  // =========================================================================
  // CYCLE 7 (LAYER 1): WIND-SWEPT VOLUMETRIC BACK HAIR WITH BACKLIGHT GLOW!
  // =========================================================================
  if (archetype === 'director_victoria') {
    const bhGrad = ctx.createLinearGradient(-115, -55, 115, 225);
    bhGrad.addColorStop(0, st.hairHi);
    bhGrad.addColorStop(0.25, st.hair);
    bhGrad.addColorStop(0.75, st.hairDark);
    bhGrad.addColorStop(1, '#1a030c');
    ctx.fillStyle = bhGrad;
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-66, -48);
    ctx.bezierCurveTo(-125, 18, -145, 115, -108, 225);
    ctx.lineTo(118, 225);
    ctx.bezierCurveTo(142, 118, 120, 14, 68, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flowing individual translucent outer ribbon curls catching rim light!
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-68, -42);
    ctx.bezierCurveTo(-122, 24, -140, 112, -104, 215);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 245, 0.35)';
    ctx.lineWidth = 2.4;
    for (const ox of [-92, -68, 72, 95]) {
      ctx.beginPath();
      ctx.moveTo(ox * 0.65, -24);
      ctx.quadraticCurveTo(ox * 1.15, 85, ox * 0.9, 195);
      ctx.stroke();
    }
  } else if (archetype === 'warden_reika') {
    // Layered Multi-Ribbon High Side Ponytail billowing dynamically!
    const pg = ctx.createLinearGradient(-175, -80, -35, 155);
    pg.addColorStop(0, st.hairHi);
    pg.addColorStop(0.32, st.hair);
    pg.addColorStop(1, st.hairDark);
    ctx.fillStyle = pg;
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-48, -68);
    ctx.bezierCurveTo(-148, -96, -186, 18, -148, 165);
    ctx.bezierCurveTo(-115, 125, -102, 54, -64, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Secondary trailing wispy ribbon lock
    ctx.beginPath();
    ctx.moveTo(-64, -52);
    ctx.bezierCurveTo(-125, -28, -140, 62, -108, 142);
    ctx.bezierCurveTo(-96, 86, -86, 28, -56, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rim highlight on outer ponytail arc
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-54, -68);
    ctx.bezierCurveTo(-146, -92, -180, 16, -146, 154);
    ctx.stroke();
    // Satin Bow Ribbon Tie
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-60, -64, 17, 10, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (archetype === 'anchor_rina') {
    const bg = ctx.createLinearGradient(-85, -45, 85, 115);
    bg.addColorStop(0, st.hair);
    bg.addColorStop(1, st.hairDark);
    ctx.fillStyle = bg;
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-60, -44);
    ctx.bezierCurveTo(-88, 18, -84, 82, -52, 98);
    ctx.lineTo(56, 98);
    ctx.bezierCurveTo(86, 78, 84, 14, 58, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // =========================================================================
  // CYCLE 6: MULTI-LAYER CEL + SOFT-SHADED TAILORED TORSO & CLOTH FOLDS!
  // =========================================================================
  const shoulderW = isFem ? 90 : archetype === 'boss_ryu' ? 118 : 104;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, 225);
  ctx.bezierCurveTo(-shoulderW * 1.06, 98, -shoulderW * 0.72, 52, -36, 42);
  ctx.lineTo(38, 40);
  ctx.bezierCurveTo(shoulderW * 0.78, 50, shoulderW * 1.08, 92, shoulderW * 0.96, 225);
  ctx.closePath();

  const coatGrad = ctx.createLinearGradient(-shoulderW, 42, shoulderW, 215);
  coatGrad.addColorStop(0.0, st.coat);
  coatGrad.addColorStop(0.55, st.coatMid);
  coatGrad.addColorStop(1.0, st.coatDark);
  ctx.fillStyle = coatGrad;
  ctx.fill();

  // Clip interior tailored cel-shading folds & cool bounce light!
  ctx.save();
  ctx.clip();
  // Deep right-side cel shadow plane
  ctx.fillStyle = 'rgba(10, 10, 26, 0.28)';
  ctx.beginPath();
  ctx.moveTo(16, 42);
  ctx.quadraticCurveTo(38, 128, 22, 225);
  ctx.lineTo(shoulderW + 20, 225);
  ctx.lineTo(shoulderW + 20, 40);
  ctx.closePath();
  ctx.fill();

  // Crisp anime diagonal tension cloth creases
  ctx.strokeStyle = 'rgba(12, 10, 28, 0.34)';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-shoulderW * 0.68, 84);
  ctx.quadraticCurveTo(-28, 134, -10, 188);
  ctx.moveTo(-shoulderW * 0.52, 124);
  ctx.quadraticCurveTo(-22, 152, -6, 172);
  ctx.moveTo(shoulderW * 0.64, 90);
  ctx.quadraticCurveTo(34, 140, 18, 192);
  ctx.stroke();

  // Backlit rim light glow along leading shoulder
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-shoulderW + 3, 220);
  ctx.bezierCurveTo(-shoulderW * 1.02, 100, -shoulderW * 0.68, 56, -34, 45);
  ctx.stroke();
  ctx.restore();

  // Weighted harmonic cloth silhouette ink (NOT heavy MS-paint black!)
  ctx.strokeStyle = st.clothInk;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, 225);
  ctx.bezierCurveTo(-shoulderW * 1.06, 98, -shoulderW * 0.72, 52, -36, 42);
  ctx.lineTo(38, 40);
  ctx.bezierCurveTo(shoulderW * 0.78, 50, shoulderW * 1.08, 92, shoulderW * 0.96, 225);
  ctx.stroke();

  // Crisp Shirt Collar, Silk Tie, Sculpted 3D-Thickness Lapels & Gold Braid Embroidery!
  ctx.fillStyle = st.shirt;
  ctx.beginPath();
  ctx.moveTo(-25, 42);
  ctx.lineTo(29, 42);
  ctx.lineTo(4, 142);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = st.clothInk;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  if (archetype === 'prisoner_hero') {
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.34)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.85, 118);
    ctx.lineTo(shoulderW * 0.85, 118);
    ctx.moveTo(-shoulderW * 0.9, 162);
    ctx.lineTo(shoulderW * 0.9, 162);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(4, 134);
    ctx.lineTo(4, 225);
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(34, 88, 44, 23);
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 88, 44, 23);
    ctx.fillStyle = st.clothInk;
    ctx.font = '900 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('#777', 56, 104);
  } else {
    // Shaded Silk Tie with knot & crease
    ctx.fillStyle = tieColor;
    ctx.beginPath();
    ctx.moveTo(-8, 52);
    ctx.lineTo(12, 52);
    ctx.lineTo(16, 138);
    ctx.lineTo(4, 158);
    ctx.lineTo(-10, 138);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tailored Lapels with subtle gold piping!
    ctx.fillStyle = st.lapel;
    ctx.beginPath();
    ctx.moveTo(-50, 44);
    ctx.lineTo(-18, 52);
    ctx.lineTo(-10, 136);
    ctx.lineTo(-66, 98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(52, 42);
    ctx.lineTo(22, 50);
    ctx.lineTo(14, 136);
    ctx.lineTo(70, 96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold ceremonial shoulder cord & epaulettes
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.72, 56);
    ctx.quadraticCurveTo(-42, 118, -12, 92);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-shoulderW * 0.85, 48, 36, 13, 4);
    ctx.roundRect(shoulderW * 0.48, 48, 36, 13, 4);
    ctx.fill();
    ctx.stroke();

    // Pocket square & gleaming officer buttons
    ctx.fillStyle = '#fdf2f8';
    ctx.beginPath();
    ctx.moveTo(42, 110);
    ctx.lineTo(54, 96);
    ctx.lineTo(66, 110);
    ctx.closePath();
    ctx.fill();
    for (const by of [148, 180]) {
      ctx.beginPath();
      ctx.arc(4, by, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.stroke();
    }
  }

  // =========================================================================
  // CYCLE 6: SCULPTED NECK, CLAVICLE & MULTI-PLANE SSS ANIME FACE!
  // =========================================================================
  const neckW = isFem ? 13.5 : 19.5;
  ctx.fillStyle = st.skin;
  ctx.beginPath();
  ctx.moveTo(-neckW, 12);
  ctx.lineTo(neckW, 12);
  ctx.lineTo(neckW + 6, 58);
  ctx.quadraticCurveTo(0, 72, -(neckW + 6), 58);
  ctx.closePath();
  ctx.fill();
  // Cast jaw shadow + warm coral SSS terminator line!
  ctx.fillStyle = st.skinShad;
  ctx.beginPath();
  ctx.moveTo(-neckW, 12);
  ctx.lineTo(neckW, 12);
  ctx.lineTo(neckW + 1, 38);
  ctx.quadraticCurveTo(2, 48, -neckW, 34);
  ctx.closePath();
  ctx.fill();
  // Delicate collarbone clavicle hints
  ctx.strokeStyle = st.skinShad;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-18, 54);
  ctx.quadraticCurveTo(-8, 58, -3, 55);
  ctx.moveTo(18, 54);
  ctx.quadraticCurveTo(8, 58, 3, 55);
  ctx.stroke();
  ctx.strokeStyle = st.skinInk;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-neckW, 16);
  ctx.lineTo(-(neckW + 4), 54);
  ctx.moveTo(neckW, 16);
  ctx.lineTo(neckW + 4, 54);
  ctx.stroke();

  // Sculpted Back Ear + Dangling Pearl/Ruby Drop Earring
  ctx.fillStyle = st.skin;
  ctx.strokeStyle = st.skinInk;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(-45, -8, 10, 15, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (isFem) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-47, 5);
    ctx.lineTo(-49, 18);
    ctx.stroke();
    ctx.fillStyle = archetype === 'director_victoria' ? '#f43f5e' : '#fff1f2';
    ctx.beginPath();
    ctx.arc(-49, 22, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // 3/4-Angle Sculpted Anime Face Silhouette
  ctx.beginPath();
  ctx.moveTo(-42, -56);
  ctx.bezierCurveTo(-48, -14, -40, 15, -18, 33);
  ctx.quadraticCurveTo(2, 45, 14, 38);
  ctx.bezierCurveTo(34, 24, 46, -4, 44, -52);
  ctx.quadraticCurveTo(2, -78, -42, -56);
  ctx.closePath();

  const faceGrad = ctx.createLinearGradient(-46, -50, 44, 38);
  faceGrad.addColorStop(0.0, st.skin);
  faceGrad.addColorStop(0.66, st.skin);
  faceGrad.addColorStop(1.0, st.skinShad);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Clip face interior to paint Cel Shadow Plane + Coral SSS Terminator + Rim Bounce!
  ctx.save();
  ctx.clip();
  // Soft warm coral subsurface scattering (SSS) terminator band along right jaw/temple!
  ctx.strokeStyle = st.sssBand;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(32, -52);
  ctx.bezierCurveTo(36, -6, 26, 22, 6, 40);
  ctx.stroke();
  // Cool right-edge ambient cel shadow
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = st.skinShad;
  ctx.beginPath();
  ctx.moveTo(34, -56);
  ctx.bezierCurveTo(38, -4, 28, 22, 8, 42);
  ctx.lineTo(54, 42);
  ctx.lineTo(54, -56);
  ctx.closePath();
  ctx.fill();
  // Crisp sunlit rim highlight along leading left cheek
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-42, -32);
  ctx.bezierCurveTo(-46, -6, -38, 14, -18, 31);
  ctx.stroke();
  ctx.restore();

  // Delicate Sepia-Plum Face Contour Ink
  ctx.strokeStyle = st.skinInk;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-42, -50);
  ctx.bezierCurveTo(-48, -14, -40, 15, -18, 33);
  ctx.quadraticCurveTo(2, 45, 14, 38);
  ctx.bezierCurveTo(34, 24, 46, -4, 44, -50);
  ctx.stroke();

  // Watercolor Cheek Blush + Glossy Anime Highlight Dots on Cheekbones!
  const blushAlpha = expr === 'blush' ? 0.56 : isFem ? 0.36 : 0.16;
  for (const [bx, by, rx] of [
    [-19, 6, 16],
    [25, 4, 14],
  ]) {
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, rx);
    bg.addColorStop(0, `rgba(244, 63, 94, ${blushAlpha})`);
    bg.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, rx * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isFem) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.beginPath();
      ctx.ellipse(bx - 3, by - 2.5, 3.6, 1.6, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- LAYERED JEWEL ANIME EYES (or Reflective Shades) ---
  if (sunglasses) {
    ctx.save();
    ctx.fillStyle = '#090910';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-34, -28, 34, 21, 7);
    ctx.roundRect(6, -28, 34, 21, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-28, -11);
    ctx.lineTo(-10, -25);
    ctx.moveTo(12, -11);
    ctx.lineTo(30, -25);
    ctx.stroke();
    ctx.restore();
  } else {
    const drawJewelEye = (ex: number, ey: number, ew: number, eh: number, isRight: boolean) => {
      ctx.save();
      ctx.translate(ex, ey);
      if (isRight && expr === 'wink') {
        ctx.strokeStyle = st.skinInk;
        ctx.lineWidth = isFem ? 5.0 : 4.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-ew, 2);
        ctx.quadraticCurveTo(0, -eh * 0.9, ew, 3);
        ctx.stroke();
        if (isFem) {
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(ew - 1, 1);
          ctx.lineTo(ew + 6, -5);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (isFem) {
        const esg = ctx.createRadialGradient(0, -eh * 0.5, 2, 0, -eh * 0.5, ew * 1.45);
        esg.addColorStop(0, 'rgba(236, 72, 153, 0.28)');
        esg.addColorStop(1, 'rgba(236, 72, 153, 0)');
        ctx.fillStyle = esg;
        ctx.beginPath();
        ctx.ellipse(0, -eh * 0.45, ew * 1.38, eh * 0.88, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.moveTo(-ew, 2);
      ctx.bezierCurveTo(-ew * 0.5, -eh * 1.25, ew * 0.5, -eh * 1.25, ew, 1);
      ctx.bezierCurveTo(ew * 0.55, eh * 1.0, -ew * 0.55, eh * 1.0, -ew, 2);
      ctx.closePath();

      const scl = ctx.createLinearGradient(0, -eh, 0, eh);
      scl.addColorStop(0, '#cbd5e1');
      scl.addColorStop(0.28, '#ffffff');
      scl.addColorStop(1, '#ffffff');
      ctx.fillStyle = scl;
      ctx.fill();

      ctx.save();
      ctx.clip();

      const ir = expr === 'shock' ? eh * 0.56 : eh * 0.92;
      const ig = ctx.createLinearGradient(0, -ir, 0, ir);
      ig.addColorStop(0, '#090914');
      ig.addColorStop(0.34, st.iris);
      ig.addColorStop(0.76, st.irisGlow);
      ig.addColorStop(1, '#ffffff');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(1.5, 0.5, ir * 0.94, ir * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#090918';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Lower luminous jewel bounce crescent
      ctx.fillStyle = st.irisGlow;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(1.5, ir * 0.48, ir * 0.65, ir * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (expr === 'blush' && isFem) {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(-1.5, -0.5, 3.0, 0, Math.PI * 2);
        ctx.arc(4.0, -0.5, 3.0, 0, Math.PI * 2);
        ctx.moveTo(-4.4, 0.8);
        ctx.lineTo(1.25, 6.2);
        ctx.lineTo(6.9, 0.8);
        ctx.fill();
      } else {
        ctx.fillStyle = '#0b0a18';
        ctx.beginPath();
        ctx.ellipse(1.5, 0, ir * 0.44, ir * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const lsh = ctx.createLinearGradient(0, -eh, 0, 0);
      lsh.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
      lsh.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = lsh;
      ctx.fillRect(-ew, -eh, ew * 2, eh);

      // Triple sparkling anime catchlights!
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-ir * 0.36, -ir * 0.42, 4.0, 3.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ir * 0.46, ir * 0.44, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(ir * 0.44, -ir * 0.36, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Thick sculpted upper lash line + outer winged lashes + delicate double eyelid!
      ctx.strokeStyle = '#180d18';
      ctx.lineWidth = isFem ? 5.0 : 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-ew - 1, 2);
      ctx.bezierCurveTo(-ew * 0.5, -eh * 1.28, ew * 0.5, -eh * 1.28, ew + 2, 1);
      ctx.stroke();

      if (isFem) {
        const dir = isRight ? 1 : -1;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(dir * (ew - 1), 0);
        ctx.lineTo(dir * (ew + 6.5), -5.5);
        ctx.moveTo(dir * (ew - 4), -4.5);
        ctx.lineTo(dir * (ew + 4), -9.5);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(130, 68, 52, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 2, ew * 0.94, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.restore();
    };

    const eh = isFem ? 12.2 : 8.8;
    drawJewelEye(-15, -14, isFem ? 14.5 : 12.5, eh, false);
    drawJewelEye(22, -14, isFem ? 13.5 : 11.5, eh, true);
  }

  // Delicate Anime Nose Shadow + Bridge Highlight
  ctx.fillStyle = st.skinShad;
  ctx.beginPath();
  ctx.moveTo(6, -8);
  ctx.lineTo(10, 4);
  ctx.lineTo(4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.arc(7, 2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  if (archetype === 'inspector_grande') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(22, -14, 15.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(37, -8);
    ctx.quadraticCurveTo(45, 18, 39, 44);
    ctx.stroke();
  }

  // Glossy Expressive Lips + Subtle Lower-Lip Chin Shadow
  if (expr === 'shock') {
    ctx.fillStyle = '#9f1239';
    ctx.strokeStyle = st.skinInk;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(5, 20, 7.5, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'joy') {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-8, 17);
    ctx.quadraticCurveTo(5, 32, 18, 16);
    ctx.quadraticCurveTo(5, 19, -8, 17);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-5, 17.5);
    ctx.quadraticCurveTo(5, 22, 15, 17);
    ctx.fill();
  } else if (isFem) {
    ctx.fillStyle = st.lip;
    ctx.beginPath();
    ctx.moveTo(-7, 19);
    ctx.quadraticCurveTo(1, 14, 5, 17);
    ctx.quadraticCurveTo(10, 14, 17, 19);
    ctx.quadraticCurveTo(5, 28, -7, 19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(5, 21.8, 4.5, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = st.skinInk;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 20);
    ctx.quadraticCurveTo(6, 25, 18, 15);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(130, 62, 52, 0.25)';
  ctx.beginPath();
  ctx.ellipse(5, 30, 5.5, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // =========================================================================
  // CYCLE 7 (LAYER 2 & 3): 9-STRAND TRANSLUCENT WISPY HAIR + COMB SHEEN!
  // =========================================================================
  // Forehead soft hair-cast shadow
  ctx.fillStyle = 'rgba(65, 24, 34, 0.2)';
  ctx.beginPath();
  ctx.moveTo(-42, -40);
  ctx.quadraticCurveTo(0, -16, 44, -36);
  ctx.lineTo(44, -56);
  ctx.lineTo(-42, -56);
  ctx.closePath();
  ctx.fill();

  const hairGrad = ctx.createLinearGradient(-50, -88, 50, 8);
  hairGrad.addColorStop(0, st.hairHi);
  hairGrad.addColorStop(0.28, st.hair);
  hairGrad.addColorStop(1, st.hairDark);

  // Crown Base Volume + Left/Right Face-Framing Side Locks
  ctx.fillStyle = hairGrad;
  ctx.strokeStyle = st.clothInk;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-55, -18);
  ctx.bezierCurveTo(-62, -70, -28, -90, 4, -88);
  ctx.bezierCurveTo(38, -88, 60, -64, 55, -16);
  ctx.quadraticCurveTo(49, 24, 41, isFem ? 64 : 16);
  ctx.quadraticCurveTo(44, -14, 34, -44);
  ctx.quadraticCurveTo(4, -54, -32, -44);
  ctx.quadraticCurveTo(-40, -10, -44, isFem ? 66 : 18);
  ctx.quadraticCurveTo(-58, 10, -55, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7 Individual Tapered Translucent Bang Locks (allows subtle brow show-through!)
  const bangLocks: Array<[number, number, number, number]> = [
    [-34, -52, -26, -12],
    [-22, -56, -15, -14],
    [-10, -58, -4, -18],
    [2, -58, 4, -11],
    [12, -58, 16, -16],
    [22, -56, 27, -14],
    [32, -52, 37, -10],
  ];
  ctx.save();
  ctx.globalAlpha = 0.92;
  for (const [rx, ry, tx, ty] of bangLocks) {
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(rx - 8, ry);
    ctx.quadraticCurveTo(rx - 4, (ry + ty) * 0.55, tx, ty);
    ctx.quadraticCurveTo(rx + 6, (ry + ty) * 0.52, rx + 8, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // Expressive Eyebrows subtly visible over wispy bangs (signature anime CG clarity!)
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = st.hairDark;
  ctx.lineWidth = isFem ? 2.4 : 3.8;
  ctx.lineCap = 'round';
  const browTilt = expr === 'shock' ? -4 : expr === 'smirk' ? 3 : -1;
  ctx.beginPath();
  ctx.moveTo(-27, -29 - browTilt);
  ctx.quadraticCurveTo(-15, -34, -3, -29 + browTilt);
  ctx.moveTo(11, -29 + browTilt);
  ctx.quadraticCurveTo(22, -34, 33, -29 - browTilt);
  ctx.stroke();
  ctx.restore();

  // Broken Comb-Shaped Dual-Tone Anisotropic Anime "Angel-Ring" Specular Highlight!
  ctx.save();
  for (const [sx, sy, sw] of [
    [-26, -58, 14],
    [-8, -62, 16],
    [12, -60, 14],
    [28, -54, 12],
  ]) {
    ctx.fillStyle = st.hairHi;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(sx, sy, sw * 0.65, 4.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 1, sw * 0.35, 2.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  // Delicate stray flyaway hair strands catching backlight rim!
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-48, -46);
  ctx.quadraticCurveTo(-66, -24, -58, 8);
  ctx.moveTo(46, -48);
  ctx.quadraticCurveTo(64, -22, 54, 14);
  ctx.stroke();
  ctx.restore();

  // --- Sculpted Headgear (Director / Warden / Fedora / Bandana) ---
  if (st.hat === 'director' || st.hat === 'warden') {
    ctx.save();
    ctx.translate(2, -54);
    ctx.rotate(-0.08);
    ctx.fillStyle = st.hat === 'director' ? '#881337' : '#0f172a';
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-54, 4);
    ctx.lineTo(-68, -32);
    ctx.quadraticCurveTo(0, -56, 68, -32);
    ctx.lineTo(54, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-53, -6, 106, 10);
    ctx.strokeRect(-53, -6, 106, 10);
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-48, 4);
    ctx.quadraticCurveTo(6, 22, 62, 2);
    ctx.lineTo(50, -4);
    ctx.quadraticCurveTo(2, 8, -46, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, -24, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (st.hat === 'fedora') {
    ctx.save();
    ctx.translate(2, -58);
    ctx.rotate(-0.1);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 76, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-46, 4);
    ctx.lineTo(-38, -36);
    ctx.quadraticCurveTo(0, -48, 38, -36);
    ctx.lineTo(46, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-44, -6, 88, 9);
    ctx.save();
    ctx.translate(24, -14);
    ctx.rotate(0.18);
    ctx.fillStyle = '#f6eedc';
    ctx.fillRect(-14, -10, 28, 18);
    ctx.strokeRect(-14, -10, 28, 18);
    ctx.restore();
    ctx.restore();
  } else if (st.hat === 'bandana') {
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-48, -56, 98, 13, 4);
    ctx.fill();
    ctx.stroke();
  }

  // --- Articulated 5-Finger Anime Hand Poses (ZERO oval mittens!) ---
  const handFill = isFem ? '#ffffff' : st.skin;
  const handInk = isFem ? st.clothInk : st.skinInk;
  if (pose === 'hold_rose') {
    ctx.save();
    ctx.translate(58, 118);
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-12, 48);
    ctx.lineTo(14, -36);
    ctx.stroke();
    for (const [rx, ry, rr, col] of [
      [14, -42, 20, '#9f1239'],
      [10, -46, 15, '#e11d48'],
      [18, -40, 13, '#f43f5e'],
      [14, -44, 8, '#fda4af'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    drawAnimeFiveFingerHand(ctx, -2, 14, -0.25, handFill, handInk, 'hold');
    ctx.restore();
  } else if (pose === 'tip_hat') {
    drawAnimeFiveFingerHand(ctx, 56, -24, -0.35, handFill, handInk, 'brim');
  } else if (pose === 'peace_wink') {
    drawAnimeFiveFingerHand(ctx, 64, 52, 0.14, handFill, handInk, 'peace');
  } else if (pose === 'snap_cam') {
    ctx.save();
    ctx.translate(46, 56);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = st.clothInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-42, -26, 84, 52, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-38, -26, 76, 12);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 4, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.stroke();
    const lg = ctx.createRadialGradient(-6, -2, 2, 0, 4, 18);
    lg.addColorStop(0, '#ffffff');
    lg.addColorStop(0.3, '#38bdf8');
    lg.addColorStop(0.8, '#1e3a8a');
    lg.addColorStop(1, '#09090b');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, 4, 17, 0, Math.PI * 2);
    ctx.fill();
    drawAnimeFiveFingerHand(ctx, 42, 16, 0.25, handFill, handInk, 'hold');
    ctx.restore();
  }

  ctx.restore();
}

function drawStorybookMascot(
  ctx: CanvasRenderingContext2D,
  kind: 'k9' | 'cat' | 'panda',
  cx: number,
  cy: number,
  rimColor: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const furMain = kind === 'k9' ? '#b45309' : kind === 'cat' ? '#fffbeb' : '#f8fafc';
  const furDark = kind === 'k9' ? '#78350f' : kind === 'cat' ? '#f97316' : '#18181b';
  const ink = '#291518';

  ctx.fillStyle = furMain;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.ellipse(0, 102, 86, 100, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (kind === 'k9') {
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(-64, 38, 128, 28, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 60, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'cat') {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.roundRect(-56, 40, 112, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 60, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const side of [-1, 1]) {
    ctx.fillStyle = furDark;
    ctx.beginPath();
    if (kind === 'panda') ctx.arc(side * 58, -64, 28, 0, Math.PI * 2);
    else if (kind === 'cat') {
      ctx.moveTo(side * 24, -60);
      ctx.lineTo(side * 72, -106);
      ctx.lineTo(side * 66, -30);
      ctx.closePath();
    } else ctx.ellipse(side * 72, -12, 26, 52, side * -0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.arc(0, -14, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, -14, 68, Math.PI * 0.85, Math.PI * 1.65);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(0, -14, 72, 0, Math.PI * 2);
  ctx.stroke();

  if (kind === 'panda') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(-28, -18, 22, 18, -0.3, 0, Math.PI * 2);
    ctx.ellipse(28, -18, 22, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'cat') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(34, -48, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      for (const dy of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(side * 46, 8 + dy);
        ctx.lineTo(side * 96, 4 + dy * 1.6);
        ctx.stroke();
      }
    }
  }

  for (const ex of [-28, 28]) {
    ctx.fillStyle = kind === 'cat' ? '#10b981' : '#09090b';
    ctx.beginPath();
    ctx.arc(ex, -18, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 4, -22, 5.0, 0, Math.PI * 2);
    ctx.arc(ex + 4, -13, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = kind === 'cat' ? '#fb7185' : '#09090b';
  ctx.beginPath();
  ctx.ellipse(0, 6, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-9, 18, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.arc(9, 18, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawAtmosphericParticles(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: CardSceneSpec,
  backLayer: boolean,
) {
  const count = backLayer ? 14 : 18;
  const {particleKind, pal, seed} = spec;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const px = ((i * 127 + seed + (backLayer ? 31 : 83)) % (W - 60)) + 30;
    const py = ((i * 79 + (backLayer ? 17 : 53)) % (H - 60)) + 30;
    const sz = backLayer ? 0.72 : 1.15;

    if (particleKind === 'petals') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(i * 0.75 + (backLayer ? 0.4 : 0));
      ctx.scale(sz, sz);
      ctx.globalAlpha = backLayer ? 0.38 : 0.85;
      const pg = ctx.createLinearGradient(-15, 0, 15, 0);
      pg.addColorStop(0, i % 3 === 0 ? '#fef08a' : '#f43f5e');
      pg.addColorStop(1, i % 3 === 0 ? '#f59e0b' : '#fbcfe8');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.quadraticCurveTo(0, -13, 15, 0);
      ctx.quadraticCurveTo(0, 11, -15, 0);
      ctx.fill();
      ctx.restore();
    } else if (particleKind === 'rain') {
      ctx.strokeStyle = backLayer
        ? 'rgba(186, 230, 253, 0.22)'
        : 'rgba(224, 242, 254, 0.46)';
      ctx.lineWidth = backLayer ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 16 * sz, py + 44 * sz);
      ctx.stroke();
    } else if (particleKind === 'bubbles') {
      const r = (backLayer ? 14 : 24) + (i % 4) * 7;
      const bg = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, 2, px, py, r);
      bg.addColorStop(0, 'rgba(255,255,255,0.75)');
      bg.addColorStop(0.58, 'rgba(56,189,248,0.16)');
      bg.addColorStop(1, 'rgba(244,114,182,0.52)');
      ctx.globalAlpha = backLayer ? 0.4 : 0.85;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (particleKind === 'confetti') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(i * 0.88);
      ctx.globalAlpha = backLayer ? 0.4 : 0.88;
      ctx.fillStyle = i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#f472b6' : '#38bdf8';
      ctx.fillRect(-10 * sz, -4 * sz, 20 * sz, 8 * sz);
      ctx.restore();
    } else {
      ctx.globalAlpha = backLayer ? 0.35 : 0.82;
      ctx.fillStyle = i % 2 === 0 ? pal.accent : pal.rimA;
      ctx.beginPath();
      ctx.arc(px, py, (2.5 + (i % 4) * 1.4) * sz, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawForegroundProps(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: CardSceneSpec,
) {
  const {centerpiece, pal} = spec;

  if (centerpiece === 'rose_letter') {
    // Sweeping Silk Ribbon + Tilted Gold-Wax-Sealed Love Letter Foreground Accent
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.52)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, 560);
    ctx.bezierCurveTo(280, 440, 520, 620, 920, 495);
    ctx.bezierCurveTo(1080, 445, 1200, 495, 1310, 410);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(170, 555);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#fff5f7';
    ctx.strokeStyle = '#3b1020';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-68, -42, 136, 84, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fce7f3';
    ctx.beginPath();
    ctx.moveTo(-66, -40);
    ctx.lineTo(0, 10);
    ctx.lineTo(66, -40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.arc(0, 10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  } else if (centerpiece === 'flying_cap') {
    ctx.save();
    ctx.translate(640, 150);
    ctx.rotate(0.28);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 15, 96, Math.PI * 0.85, Math.PI * 1.45);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#181024';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-54, 8);
    ctx.lineTo(-68, -28);
    ctx.quadraticCurveTo(0, -48, 68, -28);
    ctx.lineTo(54, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-52, 0, 104, 9);
    ctx.restore();
    drawStarFlare(ctx, 640, 122, 52, '#fef08a');
  } else if (centerpiece === 'press_camera') {
    ctx.save();
    ctx.translate(640, 610);
    ctx.rotate(-0.06);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(-680, -34, 1360, 68);
    ctx.fillStyle = '#f8fafc';
    for (let sx = -640; sx < 640; sx += 38) {
      ctx.fillRect(sx, -28, 16, 10);
      ctx.fillRect(sx, 18, 16, 10);
    }
    ctx.restore();
    drawStarFlare(ctx, 215, 130, 92, '#ffffff');
  } else if (centerpiece === 'spotlight_mic') {
    ctx.save();
    ctx.translate(185, 118);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-84, -26, 168, 52, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef2f2';
    ctx.font = '900 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('● ON AIR', 0, 9);
    ctx.restore();

    ctx.save();
    ctx.translate(640, 560);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    for (const r of [56, 86, 116]) {
      ctx.beginPath();
      ctx.arc(0, -28, r, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#181024';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-24, -68, 48, 74, 24);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    for (let gy = -52; gy <= -8; gy += 11) {
      ctx.beginPath();
      ctx.moveTo(-20, gy);
      ctx.lineTo(20, gy);
      ctx.stroke();
    }
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-6, 6, 12, 105);
    ctx.restore();
  } else {
    drawStarFlare(ctx, 640, 155, 64, pal.accent);
  }
}

function drawStarFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.18);
  ctx.quadraticCurveTo(r * 0.08, -r * 0.08, r * 1.18, 0);
  ctx.quadraticCurveTo(r * 0.08, r * 0.08, 0, r * 1.18);
  ctx.quadraticCurveTo(-r * 0.08, r * 0.08, -r * 1.18, 0);
  ctx.quadraticCurveTo(-r * 0.08, -r * 0.08, 0, -r * 1.18);
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// CYCLE 10: CINEMATIC COLOR GLAZE, BLOOM HALO, BARCODE & HOLOGRAPHIC FOIL
// ============================================================================
export function renderEditorialScoopCanvas(
  canvas: HTMLCanvasElement,
  cardId: ScoopCardId,
  lang: Lang,
  locked: boolean,
  foil: boolean,
  customStamp?: string,
): void {
  const W = 1280;
  const H = 680;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const meta = getScoopCardMeta(cardId);
  const spec = buildSceneSpec(cardId);
  const {pal} = spec;
  const {grain, halftone} = ensurePatterns(ctx);

  // --- CLASSIFIED NOIR FILM-REEL DOSSIER ART (LOCKED STATE) ---
  if (locked) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070a18');
    bg.addColorStop(0.55, '#131935');
    bg.addColorStop(1, '#080b18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const cone = ctx.createRadialGradient(W * 0.5, H * 0.48, 24, W * 0.5, H * 0.48, 450);
    cone.addColorStop(0, pal.searchlight);
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cone;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Backlit Noir Cast Silhouettes
    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 14, 0.88)';
    ctx.strokeStyle = pal.rimA;
    ctx.lineWidth = 3;
    for (const [sx, sy, sr] of [
      [425, 390, 1.15],
      [855, 390, 1.15],
    ]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sr, sr);
      ctx.beginPath();
      ctx.arc(0, -72, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-88, 280);
      ctx.quadraticCurveTo(-84, 30, 0, 18);
      ctx.quadraticCurveTo(84, 30, 88, 280);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Prison bar shadows
    ctx.fillStyle = 'rgba(2, 4, 10, 0.65)';
    for (let bx = 95; bx < W; bx += 180) ctx.fillRect(bx, 0, 18, H);

    // 35mm Film-Reel Sprocket Strips Top & Bottom
    ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
    ctx.fillRect(0, 0, W, 36);
    ctx.fillRect(0, H - 36, W, 36);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
    for (let sx = 18; sx < W; sx += 44) {
      ctx.beginPath();
      ctx.roundRect(sx, 9, 22, 18, 3);
      ctx.roundRect(sx, H - 27, 22, 18, 3);
      ctx.fill();
    }

    // Diagonal Crimson Evidence Seal Tape
    ctx.save();
    ctx.translate(W * 0.5, H * 0.52);
    ctx.rotate(-0.1);
    ctx.fillStyle = '#be123c';
    ctx.fillRect(-760, -34, 1520, 68);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.strokeRect(-760, -28, 1520, 56);
    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'en'
        ? `CLASSIFIED FILE • ${meta.rarity} SCOOP UNDISCOVERED • TOP SECRET`
        : `極秘スクープ未回収 • ${meta.rarity} ランク現場を激写せよ • CLASSIFIED`,
      0,
      10,
    );
    ctx.restore();

    // Central Embossed Gold Padlock Crest
    ctx.save();
    ctx.translate(W * 0.5, H * 0.52 - 115);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -10, 14, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(-18, -8, 36, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (grain) {
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, W, H);
    }
    return;
  }

  // --- 1. MULTI-PLANE ATMOSPHERIC BACKDROP ---
  drawAtmosphericBackdrop(ctx, W, H, spec);

  // --- 2. BESPOKE MIDGROUND STORY CENTERPIECE ---
  drawMidgroundCenterpiece(ctx, W, H, spec);

  // Dynamic Persona-Style Diagonal Split Panel Frame on Action / Dutch-Split Cards!
  if (spec.framing === 'dutch_split') {
    ctx.save();
    ctx.strokeStyle = '#090914';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(680, -20);
    ctx.lineTo(590, H + 20);
    ctx.stroke();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.strokeStyle = 'rgba(6, 6, 16, 0.48)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(410, 0);
    ctx.lineTo(340, H);
    ctx.moveTo(870, 0);
    ctx.lineTo(940, H);
    ctx.stroke();
    ctx.restore();
  }

  // --- 3. PAINTERLY 3/4 ANIME CG CAST + STORYBOOK MASCOT ---
  for (const member of spec.cast) {
    drawEditorialCharacter(ctx, member);
  }
  if (spec.mascot) {
    drawStorybookMascot(ctx, spec.mascot, W * 0.5, 395, pal.rimA);
  }

  // --- 4. FOREGROUND STORY PROPS + SHARP FOREGROUND ATMOSPHERIC PARTICLES ---
  drawForegroundProps(ctx, W, H, spec);
  drawAtmosphericParticles(ctx, W, H, spec, false);

  // --- 5. CINEMATIC COLOR-GRADING GLAZE, BLOOM HALO & OPTICS ---
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  // Foreground soft bokeh orbs
  for (const [bx, by, br, col] of [
    [115, 115, 52, pal.rimA],
    [1165, 130, 62, pal.rimB],
    [640, 82, 38, '#ffffff'],
    [220, 585, 46, pal.accent],
    [1085, 565, 50, pal.rimA],
  ] as const) {
    const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    bg.addColorStop(0, col);
    bg.addColorStop(0.68, col);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Anamorphic Cinema Horizontal Lens Flare Streak on SSR/UR/Foil
  if (meta.rarity === 'SSR' || meta.rarity === 'UR' || foil) {
    const fl = ctx.createLinearGradient(0, 165, W, 165);
    fl.addColorStop(0, 'rgba(56, 189, 248, 0)');
    fl.addColorStop(0.35, 'rgba(56, 189, 248, 0.3)');
    fl.addColorStop(0.5, 'rgba(255, 255, 255, 0.72)');
    fl.addColorStop(0.65, 'rgba(250, 204, 21, 0.3)');
    fl.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = fl;
    ctx.fillRect(0, 160, W, 10);
  }

  // Warm-vs-Cool Split Cinema Color Grading Glaze
  ctx.globalAlpha = 1;
  const grade = ctx.createLinearGradient(0, 0, W, H);
  grade.addColorStop(0, pal.gradeWarm);
  grade.addColorStop(1, pal.gradeCool);
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, W, H);

  // Paparazzi top-left flash sheen
  const flashG = ctx.createLinearGradient(0, 0, 400, 270);
  flashG.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  flashG.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = flashG;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(440, 0);
  ctx.lineTo(220, 280);
  ctx.lineTo(0, 180);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Foreground DOF edge prison-bar framing
  ctx.fillStyle = 'rgba(6, 8, 18, 0.4)';
  ctx.fillRect(0, 0, 22, H);
  ctx.fillRect(W - 22, 0, 22, H);

  // Authentic Magazine Halftone & Fine Film Grain Pass
  if (halftone) {
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = halftone;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, W, H);
  }

  // Deep Photographic Vignette
  const vig = ctx.createRadialGradient(
    W * 0.5,
    H * 0.5,
    H * 0.36,
    W * 0.5,
    H * 0.5,
    W * 0.62,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6, 4, 14, 0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Viewfinder Corner Brackets
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 3.5;
  const p = 24;
  const l = 44;
  ctx.beginPath();
  ctx.moveTo(p, p + l);
  ctx.lineTo(p, p);
  ctx.lineTo(p + l, p);
  ctx.moveTo(W - p - l, p);
  ctx.lineTo(W - p, p);
  ctx.lineTo(W - p, p + l);
  ctx.moveTo(p, H - p - l);
  ctx.lineTo(p, H - p);
  ctx.lineTo(p + l, H - p);
  ctx.moveTo(W - p - l, H - p);
  ctx.lineTo(W - p, H - p);
  ctx.lineTo(W - p, H - p - l);
  ctx.stroke();

  // Bottom-Left Editorial EXIF Telemetry + Authentic Magazine Barcode!
  ctx.fillStyle = 'rgba(9, 10, 20, 0.8)';
  ctx.beginPath();
  ctx.roundRect(36, H - 58, 430, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(meta.exif, 48, H - 36);
  // Crisp mini print barcode
  ctx.fillStyle = '#f8fafc';
  for (let bx = 398; bx < 454; bx += 5) {
    ctx.fillRect(bx, H - 52, (bx % 3) + 1.4, 20);
  }

  // Angled Editorial Exclusive Stamp (Top-Right)
  ctx.save();
  ctx.translate(W - 182, 78);
  ctx.rotate(0.1);
  ctx.fillStyle =
    meta.rarity === 'UR'
      ? '#e11d48'
      : meta.rarity === 'SSR'
        ? '#d97706'
        : meta.rarity === 'SR'
          ? '#a21caf'
          : '#0284c7';
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-144, -30, 288, 60, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px sans-serif';
  ctx.textAlign = 'center';
  const stampLabel =
    customStamp && customStamp.trim().length > 0
      ? customStamp
      : lang === 'en'
        ? `${meta.rarity} • EXCLUSIVE`
        : `${meta.rarity} ★ 独占激写`;
  ctx.fillText(stampLabel, 0, 9);
  ctx.restore();

  // Art-Deco Holographic Prism Foil Overlay
  if (foil) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const fg = ctx.createLinearGradient(0, 0, W, H);
    fg.addColorStop(0, 'rgba(254, 240, 138, 0.26)');
    fg.addColorStop(0.28, 'rgba(255, 255, 255, 0.04)');
    fg.addColorStop(0.52, 'rgba(250, 204, 21, 0.3)');
    fg.addColorStop(0.75, 'rgba(244, 114, 182, 0.2)');
    fg.addColorStop(1, 'rgba(103, 232, 249, 0.28)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(17, 17, W - 34, H - 34);

    ctx.save();
    ctx.translate(W - 158, H - 46);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-126, -20, 252, 40, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'en' ? '✨ GOLD FOIL COLLECTOR' : '✨ 箔押し特装ベストショット',
      0,
      6,
    );
    ctx.restore();
  }
}
