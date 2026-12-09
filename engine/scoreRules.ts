/**
 * Milestone 0 / Sprint 0.1 — Item #12
 * Score Multipliers (6.0x Soft Cap), Combo, Public Opinion Barometer,
 * Stage Missions & All 11 Play-Mode Win/Loss Rules.
 */
import {TOTAL_LEVELS} from '../constants';
import type {
  DifficultyMode,
  DirectiveCardId,
  Lang,
  OmikujiLuckId,
  PlayMode,
  PlayerOutfitId,
  ScoopCardId,
  ScoopTone,
  StageDefinition,
} from '../types';
import {FEEL_TUNING} from './feelTuning';
import type {SimRuntime} from './simTypes';

export function computeComboMultiplier(comboCount: number): number {
  if (comboCount >= 4) return 2.0;
  if (comboCount === 3) return 1.5;
  if (comboCount === 2) return 1.25;
  return 1.0;
}

export function computeScoopPoints(params: {
  basePoints: number;
  tone: ScoopTone;
  s: SimRuntime;
  difficulty: DifficultyMode;
  activeDirective: DirectiveCardId | null;
  sponsorBoostActive: boolean;
  nightmareMode: boolean;
  omikujiLuck: OmikujiLuckId | null;
  playMode: PlayMode;
  outfit: PlayerOutfitId;
  selectedPartner: string;
}): {points: number; comboMult: number; fameActive: boolean} {
  const {
    basePoints,
    tone,
    s,
    difficulty,
    activeDirective,
    sponsorBoostActive,
    nightmareMode,
    omikujiLuck,
    playMode,
    outfit,
    selectedPartner,
  } = params;

  const comboMult = computeComboMultiplier(s.comboCount);
  const fameActive = Math.abs(s.alignment) >= 40;
  const fameMult = fameActive ? 1.25 : 1.0;
  const blackoutMult = s.blackoutTimer > 0 ? 1.35 : 1.0;
  const wantedMult = 1.0 + s.wantedLevel * 0.12;
  const feverMult = s.feverActive ? 2.0 : 1.0;
  const vipMult = s.vipBonusActive ? 1.25 : 1.0;
  const diffMult =
    difficulty === 'hell' ? 2.0 : difficulty === 'casual' ? 0.85 : 1.0;
  const directiveMult =
    activeDirective === 'romance_surge' && tone === 'romance'
      ? 1.45
      : activeDirective === 'shadow_ninja' &&
          (tone === 'ambush' || tone === 'justice')
        ? 1.35
        : 1.0;
  const sponsorMult = sponsorBoostActive ? 1.3 : 1.0;
  const luckyCatMult = s.luckyCatTimer > 0 ? 1.25 : 1.0;
  const nightmareMult = nightmareMode ? 1.5 : 1.0;
  const omikujiMult = omikujiLuck === 'daikichi' ? 1.15 : 1.0;
  const spotlightMult = s.inSpotlightBonus ? 1.5 : 1.0;
  const vipCarpetMult = s.onVipCarpet ? 1.1 : 1.0;
  const tvLiveMult = s.tvLiveTimer > 0 ? 1.5 : 1.0;
  const poetMult = s.poetBuffTimer > 0 && tone === 'romance' ? 1.35 : 1.0;
  const nobleMult =
    s.comedyDisguise === 'noble' && tone === 'romance' ? 1.25 : 1.0;
  const fanClubMult = s.fanClubActive && tone === 'romance' ? 1.25 : 1.0;
  const eventRomMult =
    s.eventRomanceBonus && tone === 'romance' ? 2.0 : 1.0;
  const carnivalMult =
    s.chaosCarnivalTimer > 0 ? FEEL_TUNING.chaosCarnivalMult : 1.0;
  const gauntletMult = playMode === 'boss_gauntlet' ? 2.0 : 1.0;
  const outfitPtsMult =
    outfit === 'rainbow_emperor'
      ? 1.18
      : outfit === 'disco_star'
        ? 1.15
        : outfit === 'royal_tuxedo'
          ? 1.12
          : outfit === 'sakura_kimono' && tone === 'romance'
            ? 1.15
            : 1.0;
  const partnerMult = selectedPartner ? 1.1 : 1.0;

  const rawMult =
    comboMult *
    fameMult *
    blackoutMult *
    wantedMult *
    feverMult *
    vipMult *
    diffMult *
    directiveMult *
    sponsorMult *
    luckyCatMult *
    nightmareMult *
    omikujiMult *
    spotlightMult *
    vipCarpetMult *
    tvLiveMult *
    poetMult *
    nobleMult *
    fanClubMult *
    eventRomMult *
    carnivalMult *
    gauntletMult *
    outfitPtsMult *
    partnerMult;

  const points = Math.round(
    basePoints * Math.min(FEEL_TUNING.maxScoreMultiplierCap, rawMult),
  );
  return {points, comboMult, fameActive};
}

export function pickLiveViewerComment(tone: ScoopTone, isEn: boolean): string {
  const poolJa =
    tone === 'romance'
      ? [
          '看守同士はヤバいw♡♡',
          'てぇてぇ…これが獄中ロマンスか',
          '明日の朝刊10冊買います！！',
          '修羅場キターーーー！！w',
        ]
      : tone === 'ambush' || tone === 'bribe'
        ? [
            '草wwww 華麗すぎる強奪',
            '警備ガバガバでわろたw',
            '所長逃げてーー！！',
            'もうこれ映画化決定だろw',
          ]
        : [
            '神回すぎ！！トレンド1位確定',
            '正義のヒーローかっけぇ！',
            'パパラッチの才能ありすぎw',
          ];
  const poolEn =
    tone === 'romance'
      ? [
          'OMG GUARD ROMANCE!! ♡♡',
          'NO WAY THEY CAUGHT THIS IN 4K!',
          'BUYING 10 PAPERS TOMORROW!!',
          'LOVE TRIANGLE DRAMA LMAO!',
        ]
      : tone === 'ambush' || tone === 'bribe'
        ? [
            'LMAO SMOOTHEST HEIST EVER!!',
            'SECURITY IN SHAMBLES LOL',
            'RUN DIRECTOR RUN!!',
            'DROP THE MOVIE TRAILER NOW!',
          ]
        : [
            '#1 TRENDING WORLDWIDE!!',
            'WHAT A LEGENDARY SCOOP!',
            'BEST PAPARAZZI ALIVE!!',
          ];
  const pool = isEn ? poolEn : poolJa;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function isTimedPlayMode(playMode: PlayMode): boolean {
  return (
    playMode === 'story' ||
    playMode === 'weekly_seed' ||
    playMode === 'boss_rush' ||
    playMode === 'boss_gauntlet' ||
    playMode === 'sprint_60' ||
    playMode === 'tag_60' ||
    playMode === 'puzzle_stealth' ||
    playMode === 'paparazzi_safari' ||
    playMode === 'infinite_dungeon'
  );
}

export function isSurvivalScoreMode(playMode: PlayMode): boolean {
  return (
    playMode === 'sprint_60' ||
    playMode === 'tag_60' ||
    playMode === 'paparazzi_safari'
  );
}

export function getGoalCaptureRadius(floorType: StageDefinition['floorType']): number {
  return floorType === 'cellblock' ||
    floorType === 'courtyard' ||
    floorType === 'warden' ||
    floorType === 'museum'
    ? 2.15
    : 2.7;
}

export function isFinalWinCondition(playMode: PlayMode, stageLevel: number): boolean {
  return (
    playMode === 'boss_rush' ||
    playMode === 'boss_gauntlet' ||
    playMode === 'puzzle_stealth' ||
    (playMode !== 'infinite_dungeon' && stageLevel >= TOTAL_LEVELS)
  );
}

export function checkStageMissionSatisfied(
  stage: StageDefinition,
  s: SimRuntime,
): boolean {
  if (s.missionCompleted) return false;
  const kind = stage.mission.kind;
  return (
    (kind === 'rendezvous' && s.coupleCount >= 1) ||
    (kind === 'tame_dog' && s.dogTameCount >= 1) ||
    (kind === 'director_hit' && s.directorHit) ||
    (kind === 'helipad_chaos' && (s.broadcastUsed || s.directorHit))
  );
}

export interface StageEscapeScoop {
  headlineJa: string;
  headlineEn: string;
  points: number;
  cardId: ScoopCardId;
  isFoil: boolean;
}

const FLOOR_ESCAPE_SCOOPS: Partial<
  Record<StageDefinition['floorType'], StageEscapeScoop>
> = {
  airship: {
    headlineJa: '【SR天空パラシュート脱出!!】雲海へ飛び降りて大スクープ送信！',
    headlineEn: '[SR SKY ESCAPE!!] Parachuted off the Airship with the front page!',
    points: 200,
    cardId: 'sky_parachute_escape',
    isFoil: false,
  },
  ice_castle: {
    headlineJa: '【SR氷城雪上車脱出!!】アルプス監獄から特ダネ雪上車で華麗に大脱出！',
    headlineEn: '[SR ALPINE ESCAPE!!] Drifted out of Ice Castle in the Press Snowcat!',
    points: 220,
    cardId: 'ice_castle_escape',
    isFoil: false,
  },
  sakura_spa: {
    headlineJa: '【SSR夜桜熱気球脱出♡】湯けむりと桜吹雪の空へ一面スクープを届けた！',
    headlineEn: '[SSR SAKURA ESCAPE ♡] Drifted over petals in the Press Hot-Air Balloon!',
    points: 280,
    cardId: 'sakura_balloon_romance',
    isFoil: false,
  },
  space_station: {
    headlineJa: '【UR銀河一面シャトル発射!!】スターライト軌道監獄を完全制覇!!',
    headlineEn: '[UR ORBITAL LIFTOFF!!] Blasted off in the Press Space Shuttle!!',
    points: 450,
    cardId: 'space_shuttle_escape',
    isFoil: true,
  },
  undersea_dome: {
    headlineJa: '【UR深海潜水艇脱出!!】海底ガラスドームから特大スクープ浮上!!',
    headlineEn: '[UR ABYSSAL ESCAPE!!] Surfaced in the Press Submarine!!',
    points: 480,
    cardId: 'undersea_sub_escape',
    isFoil: true,
  },
  orient_train: {
    headlineJa: '【SSRオリエント特急制覇!!】疾走する豪華列車で世紀の特ダネ!!',
    headlineEn: '[SSR EXPRESS HEIST!!] Owned the Orient Prison Express!!',
    points: 420,
    cardId: 'orient_express_heist',
    isFoil: false,
  },
  circus_tent: {
    headlineJa: '【SSRサーカス大砲脱出!!】真夜中の大テントから朝刊の空へ!!',
    headlineEn: '[SSR BIG-TOP FINALE!!] Launched out of the Midnight Circus Cannon!!',
    points: 460,
    cardId: 'circus_bigtop_chaos',
    isFoil: true,
  },
  ninja_mansion: {
    headlineJa: '【SSR大凧グライダー脱出!!】からくり忍者屋敷から満月の夜空へ!!',
    headlineEn: '[SSR NINJA KITE ESCAPE!!] Soared over the moonlit Ninja Mansion!!',
    points: 460,
    cardId: 'ninja_kite_escape',
    isFoil: true,
  },
  sky_jungle: {
    headlineJa: '【SSR空中植物園制覇!!】ジャングルツタ昇降機で特大スクープ脱出!!',
    headlineEn: '[SSR SKY JUNGLE HEIST!!] Swung to front-page glory on the Vine Lift!!',
    points: 480,
    cardId: 'sky_jungle_heist',
    isFoil: true,
  },
  clock_tower: {
    headlineJa: '【SSR大時計塔制覇!!】大鐘と歯車監獄を制し熱気球で大脱出!!',
    headlineEn: '[SSR CLOCKTOWER ESCAPE!!] Out-timed the Grand Bell & spinning gears!!',
    points: 500,
    cardId: 'clock_gear_escape',
    isFoil: true,
  },
  gold_pyramid: {
    headlineJa: '【SSR黄金ピラミッド制覇!!】ファラオ級特ダネをパラシュート送信!!',
    headlineEn: '[SSR PHARAOH SCOOP!!] Raided the Golden Pyramid Ruins in style!!',
    points: 520,
    cardId: 'pyramid_pharaoh_scoop',
    isFoil: true,
  },
  sweets_factory: {
    headlineJa: '【SSRスイーツ工場制覇!!】甘すぎる特大スクープを大砲発射!!',
    headlineEn: '[SSR SWEETS HEIST!!] Flipped pudding belts & blasted off!!',
    points: 540,
    cardId: 'sweets_choco_heist',
    isFoil: true,
  },
  grand_library: {
    headlineJa: '【SSR図書館ラビリンス制覇!!】禁書庫の極秘文書を一面公開!!',
    headlineEn: '[SSR LIBRARY ARCHIVE!!] Uncovered the Secret Fireplace dossier!!',
    points: 560,
    cardId: 'library_secret_vault',
    isFoil: true,
  },
  lunar_base: {
    headlineJa: '【UR第20夜完走!!】月面ルナベースから地球へ宇宙一の特ダネ送信!!',
    headlineEn: '[UR NIGHT 20 FINALE!!] Escaped the Moon Base via Lunar Rover!!',
    points: 800,
    cardId: 'lunar_rover_escape',
    isFoil: true,
  },
};

export function getFloorEscapeScoop(
  floorType: StageDefinition['floorType'],
): StageEscapeScoop | null {
  return FLOOR_ESCAPE_SCOOPS[floorType] ?? null;
}

export function getStageEscapeHeadline(
  floorType: StageDefinition['floorType'],
  lang: Lang,
): string {
  const isEn = lang === 'en';
  if (floorType === 'helipad') {
    return isEn
      ? '[HELI READY] Target met! Rush to the News Press Helicopter!'
      : '【報道ヘリ待機中】目標達成！緑の矢印を辿って屋上ヘリへ飛び込め！';
  }
  return isEn
    ? '[SCOOP READY] Target met! Follow the green arrow to the Postbox!'
    : '【速報】目標スクープ達成！緑の矢印を辿って投函ポストへ急げ！';
}
