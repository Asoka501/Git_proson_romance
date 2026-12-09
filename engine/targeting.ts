/**
 * Milestone 0 / Sprint 0.1 — Item #9
 * Single Authoritative Proximity & Interaction Target Resolver.
 * Both gameplay actions and HUD/Touch button prompts read from this single result
 * so button labels can NEVER diverge from what pressing the button actually does.
 */
import * as THREE from 'three';
import {getConfig} from '../constants';
import {getText} from '../i18n';
import type {
  DirectiveCardId,
  Lang,
  PlayMode,
  PlayerOutfitId,
  ScoopCardId,
  StageAnimalSpec,
  StageDefinition,
  StageGimmickSpec,
  UpgradeLevels,
  WallBox,
} from '../types';
import type {
  ControlRoomTerminalSpec,
  DungeonDoorSpec,
  SecurityShutterSpec,
  StageDungeonArch,
} from './dungeonArch';
import {FEEL_TUNING} from './feelTuning';
import type {
  GadgetEntityPools,
  RuntimeDog,
  RuntimeNpc,
  SimRuntime,
} from './simTypes';
import {
  distToWallSurface,
  dogDisplayName,
  npcDisplayName,
} from './spatialMath';

const PASSIVE_GIMMICK_KINDS = new Set<string>([
  'steam_vent',
  'puddle_creak',
  'spotlight_zone',
  'vip_carpet',
  'dance_tile',
  'spa_heal',
  'statue_pose',
  'rotating_stage',
  'wind_fan',
  'sakura_whirlwind',
  'ice_slide',
  'sensor_light',
  'mirror_wall',
  'cushion_wall',
  'trapdoor',
  'revolving_door',
  'hydraulic_lift',
  'bell_clock',
]);

export interface ProximityContext {
  playerInSmoke: boolean;
  nearestNpc: RuntimeNpc | null;
  nearestNpcDist: number;
  nearestDog: RuntimeDog | null;
  isNearBreaker: boolean;
  isNearMic: boolean;
  isNearSafe: boolean;
  nearGimmick: StageGimmickSpec | null;
  isNearGraffiti: boolean;
  nearAnimal: StageAnimalSpec | null;
  isNearBox: boolean;
  isNearTunnel: boolean;
  isNearEavesdrop: boolean;
  nearDuctIdx: number;
  isNearPiano: boolean;
  isNearCat: boolean;
  isNearHorse: boolean;
  isNearChicken: boolean;
  nearestHideWall: WallBox | null;
  nearDoor: DungeonDoorSpec | null;
  nearShutter: SecurityShutterSpec | null;
  nearControlTerminal: ControlRoomTerminalSpec | null;
  liveSnapTargetNpc: RuntimeNpc | null;
  liveSnapTargetDog: RuntimeDog | null;
  liveSnapCardId: ScoopCardId | null;
  liveSnapQuality: number;
  liveSnapLabel: string;
}

export function resolveProximityContext(params: {
  s: SimRuntime;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  hideableWalls: WallBox[];
  npcs: RuntimeNpc[];
  dogs: RuntimeDog[];
  pools: GadgetEntityPools;
  outfit: PlayerOutfitId;
  activeDirective: DirectiveCardId | null;
  upgrades: UpgradeLevels;
  extraAssist: boolean;
  usingTouch: boolean;
  lang: Lang;
}): ProximityContext {
  const {
    s,
    stage,
    dungeonArch,
    hideableWalls,
    npcs,
    dogs,
    pools,
    outfit,
    activeDirective,
    upgrades,
    extraAssist,
    usingTouch,
    lang,
  } = params;

  let playerInSmoke = false;
  for (let si = 0; si < pools.smokeClouds.length; si++) {
    const sc = pools.smokeClouds[si];
    if (Math.hypot(sc.x - s.px, sc.z - s.pz) < 3.4) {
      playerInSmoke = true;
      break;
    }
  }

  const outfitRangeBonus =
    outfit === 'legend_paparazzi' || outfit === 'rainbow_emperor'
      ? 1.25
      : outfit === 'detective_coat'
        ? 1.15
        : outfit === 'cyber_neon_jacket'
          ? 1.1
          : 1.0;

  const effectiveRange =
    getConfig('actionRange') *
    outfitRangeBonus *
    (activeDirective === 'clairvoyance_eye' ? 1.3 : 1.0) *
    (s.poetBuffTimer > 0 ? 1.3 : 1.0) *
    (playerInSmoke ? 1.35 : 1.0) *
    (extraAssist ? 1.25 : 1.0) *
    (usingTouch ? 1.12 : 1.0);

  let nearestNpc: RuntimeNpc | null = null;
  let nearestNpcDist = effectiveRange;
  if (!s.isHiding) {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.mood === 'stunned') continue;
      if (Math.abs(npc.y - s.py) > 1.45) continue;
      const dist = Math.hypot(npc.x - s.px, npc.z - s.pz);
      if (dist < nearestNpcDist) {
        nearestNpcDist = dist;
        nearestNpc = npc;
      }
    }
  }

  let nearestDog: RuntimeDog | null = null;
  let nearestDogDist = effectiveRange + 0.4;
  if (!s.isHiding) {
    for (let i = 0; i < dogs.length; i++) {
      const dog = dogs[i];
      if (dog.mood === 'tamed') continue;
      const d = Math.hypot(dog.x - s.px, dog.z - s.pz);
      if (d < nearestDogDist) {
        nearestDogDist = d;
        nearestDog = dog;
      }
    }
  }

  const isNearBreaker =
    !s.isHiding &&
    s.breakerCooldown <= 0 &&
    Math.hypot(stage.breakerPos[0] - s.px, stage.breakerPos[1] - s.pz) <
      FEEL_TUNING.breakerRange;

  const isNearMic =
    !s.isHiding &&
    s.micCooldown <= 0 &&
    Math.hypot(stage.micPos[0] - s.px, stage.micPos[1] - s.pz) <
      FEEL_TUNING.micRange;

  const isNearSafe =
    !s.isHiding &&
    !s.safeOpened &&
    s.safeClues >= s.safeCluesNeeded &&
    Math.hypot(stage.safePos[0] - s.px, stage.safePos[1] - s.pz) <
      FEEL_TUNING.safeRange;

  let nearGimmick: StageGimmickSpec | null = null;
  if (!s.isHiding && s.gimmickCooldown <= 0) {
    const gimmicks = stage.gimmicks ?? [];
    for (let i = 0; i < gimmicks.length; i++) {
      const gm = gimmicks[i];
      if (s.usedGimmickIds.includes(gm.id)) continue;
      if (PASSIVE_GIMMICK_KINDS.has(gm.kind)) continue;
      if (Math.hypot(gm.x - s.px, gm.z - s.pz) < FEEL_TUNING.gimmickRange) {
        nearGimmick = gm;
        break;
      }
    }
  }

  const isNearGraffiti =
    !s.isHiding &&
    !s.graffitiCollected &&
    Boolean(stage.graffitiPos) &&
    Math.hypot(
      (stage.graffitiPos?.[0] ?? 999) - s.px,
      (stage.graffitiPos?.[1] ?? 999) - s.pz,
    ) < FEEL_TUNING.graffitiRange;

  let nearAnimal: StageAnimalSpec | null = null;
  if (!s.isHiding) {
    const animals = stage.animals ?? [];
    for (let i = 0; i < animals.length; i++) {
      const an = animals[i];
      if (s.usedAnimalIds.includes(an.id)) continue;
      if (Math.hypot(an.x - s.px, an.z - s.pz) < FEEL_TUNING.animalRange) {
        nearAnimal = an;
        break;
      }
    }
  }

  const isNearBox =
    !s.isHiding &&
    !s.inCardboardBox &&
    Math.hypot(s.boxX - s.px, s.boxZ - s.pz) < FEEL_TUNING.boxRange;

  const isNearTunnel =
    !s.isHiding &&
    s.tunnelCooldown <= 0 &&
    Math.hypot(stage.tunnelPos[0] - s.px, stage.tunnelPos[1] - s.pz) <
      FEEL_TUNING.tunnelRange;

  const isNearEavesdrop =
    s.coffeeTimer > 0 &&
    !s.coffeeEavesdropped &&
    Math.hypot(stage.breakSpotPos[0] - s.px, stage.breakSpotPos[1] - s.pz) <
      FEEL_TUNING.eavesdropRange;

  let nearDuctIdx = -1;
  if (!s.isHiding && s.ductCooldown <= 0) {
    for (let di = 0; di < stage.ducts.length; di++) {
      const dp = stage.ducts[di];
      if (Math.hypot(dp[0] - s.px, dp[1] - s.pz) < FEEL_TUNING.ductRange) {
        nearDuctIdx = di;
        break;
      }
    }
  }

  const isNearPiano =
    !s.isHiding &&
    Boolean(stage.pianoPos) &&
    s.pianoCooldown <= 0 &&
    Math.hypot(
      (stage.pianoPos?.[0] ?? 999) - s.px,
      (stage.pianoPos?.[1] ?? 999) - s.pz,
    ) < FEEL_TUNING.pianoRange;

  const isNearCat =
    !s.isHiding &&
    s.catPetCooldown <= 0 &&
    Math.hypot(s.catX - s.px, s.catZ - s.pz) < FEEL_TUNING.catPetRange;

  const isNearHorse =
    Boolean(stage.hasRoyalHorse) &&
    !s.isHiding &&
    s.horsePetCooldown <= 0 &&
    Math.hypot(s.horseX - s.px, s.horseZ - s.pz) < FEEL_TUNING.horsePetRange;

  const isNearChicken =
    !s.isHiding &&
    s.chickenPanicTimer <= 0 &&
    Math.hypot(s.chickenX - s.px, s.chickenZ - s.pz) <
      FEEL_TUNING.chickenStartleRange;

  let nearestHideWall: WallBox | null = null;
  let nearestHideDist: number = FEEL_TUNING.hideWallRange;
  if (!s.isHiding && s.py < 1.2) {
    for (let i = 0; i < hideableWalls.length; i++) {
      const hw = hideableWalls[i];
      const d = distToWallSurface(s.px, s.pz, hw);
      if (d < nearestHideDist) {
        nearestHideDist = d;
        nearestHideWall = hw;
      }
    }
  }

  let nearDoor: DungeonDoorSpec | null = null;
  let nearShutter: SecurityShutterSpec | null = null;
  let nearControlTerminal: ControlRoomTerminalSpec | null = null;
  if (!s.isHiding && s.py < 1.2 && dungeonArch) {
    if (
      dungeonArch.controlTerminal &&
      !s.controlRoomOverridden &&
      Math.abs(dungeonArch.controlTerminal.x - s.px) < 1.85 &&
      s.pz >= dungeonArch.controlTerminal.z - 0.1 &&
      s.pz <= dungeonArch.controlTerminal.z + 2.35 &&
      Math.hypot(
        dungeonArch.controlTerminal.x - s.px,
        dungeonArch.controlTerminal.z - s.pz,
      ) < 2.25
    ) {
      nearControlTerminal = dungeonArch.controlTerminal;
    }
    let bestDoorD = 2.45;
    for (let i = 0; i < dungeonArch.doors.length; i++) {
      const dr = dungeonArch.doors[i];
      const d = Math.hypot(dr.x - s.px, dr.z - s.pz);
      if (d < bestDoorD) {
        bestDoorD = d;
        nearDoor = dr;
      }
    }
    let bestShD = 2.2;
    for (let i = 0; i < dungeonArch.shutters.length; i++) {
      const sh = dungeonArch.shutters[i];
      const d = Math.hypot(sh.switchX - s.px, sh.switchZ - s.pz);
      if (d < bestShD) {
        bestShD = d;
        nearShutter = sh;
      }
    }
  }

  // Live Paparazzi Best-Shot Framing Check
  const snapRange = (8.6 + upgrades.pro_camera * 1.4) * outfitRangeBonus;
  let liveSnapTargetNpc: RuntimeNpc | null = null;
  let liveSnapTargetDog: RuntimeDog | null = null;
  let liveSnapCardId: ScoopCardId | null = null;
  let liveSnapQuality = 0;
  let liveSnapLabel = '';

  if (!s.isHiding) {
    const pFwdX = -Math.sin(s.rotY);
    const pFwdZ = -Math.cos(s.rotY);
    let bestSnapScore = -1;

    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.liveSnapped) continue;
      let candCard: ScoopCardId | null = null;
      if (n.mood === 'triangle') candCard = 'love_triangle';
      else if (n.mood === 'rendezvous') candCard = 'forbidden_rendezvous';
      else if (n.mood === 'scuffle') candCard = 'cellblock_brawl';
      else if (n.mood === 'salute') candCard = 'director_impersonator';
      else if (
        n.spec.role === 'director' &&
        (n.mood === 'charmed' || n.mood === 'bribed' || n.mood === 'stunned')
      ) {
        candCard = 'director_scandal';
      }
      if (!candCard) continue;
      const dx = n.x - s.px;
      const dz = n.z - s.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < snapRange && dist > 0.3) {
        const aimDot = (dx * pFwdX + dz * pFwdZ) / dist;
        const quality = THREE.MathUtils.clamp(
          0.55 + Math.max(0, aimDot) * 0.45,
          0.55,
          1.0,
        );
        if (quality > bestSnapScore) {
          bestSnapScore = quality;
          liveSnapTargetNpc = n;
          liveSnapTargetDog = null;
          liveSnapCardId = candCard;
          liveSnapQuality = quality;
          liveSnapLabel = npcDisplayName(n.spec, lang);
        }
      }
    }

    for (let i = 0; i < dogs.length; i++) {
      const d = dogs[i];
      if (d.liveSnapped || d.mood !== 'tamed') continue;
      const dx = d.x - s.px;
      const dz = d.z - s.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < snapRange && dist > 0.3) {
        const aimDot = (dx * pFwdX + dz * pFwdZ) / dist;
        const quality = THREE.MathUtils.clamp(
          0.55 + Math.max(0, aimDot) * 0.45,
          0.55,
          1.0,
        );
        if (quality > bestSnapScore) {
          bestSnapScore = quality;
          liveSnapTargetNpc = null;
          liveSnapTargetDog = d;
          liveSnapCardId = 'k9_sweetheart';
          liveSnapQuality = quality;
          liveSnapLabel = dogDisplayName(d.spec, lang);
        }
      }
    }
  }

  return {
    playerInSmoke,
    nearestNpc,
    nearestNpcDist,
    nearestDog,
    isNearBreaker,
    isNearMic,
    isNearSafe,
    nearGimmick,
    isNearGraffiti,
    nearAnimal,
    isNearBox,
    isNearTunnel,
    isNearEavesdrop,
    nearDuctIdx,
    isNearPiano,
    isNearCat,
    isNearHorse,
    isNearChicken,
    nearestHideWall,
    nearDoor,
    nearShutter,
    nearControlTerminal,
    liveSnapTargetNpc,
    liveSnapTargetDog,
    liveSnapCardId,
    liveSnapQuality,
    liveSnapLabel,
  };
}

export function buildNearbyPromptText(
  s: SimRuntime,
  prox: ProximityContext,
  lang: Lang,
): string {
  const isEn = lang === 'en';
  if (s.isHiding) {
    return isEn
      ? '📦 Hiding in Locker! (Space / Move to exit)'
      : '📦 ロッカー潜伏中！（Space/移動で出る）';
  }
  if (prox.liveSnapCardId) return getText(lang).liveSnapHud;
  if (prox.nearestDog && s.snacks > 0) {
    return isEn
      ? `🐕 ${dogDisplayName(prox.nearestDog.spec, lang)}: E/K to Tame with Snack!`
      : `🐕 ${dogDisplayName(prox.nearestDog.spec, lang)}: E/Kでお菓子懐柔♡`;
  }
  if (prox.nearestNpc) {
    const nm = npcDisplayName(prox.nearestNpc.spec, lang);
    if (prox.nearestNpc.spec.role === 'informant') {
      return isEn
        ? `${nm}: ♡ E/K for Intel & Snacks`
        : `${nm}: ♡恋文でネタ＆お菓子獲得`;
    }
    return isEn
      ? `${nm}: ★Bonk / ♡Love${s.snacks > 0 ? '・Bribe' : ''}`
      : `${nm}: ★不意打ち / ♡恋文${s.snacks > 0 ? '・買収' : ''}`;
  }
  if (s.inCardboardBox) {
    return isEn
      ? '📦 In Stealth Box! Stand still = 100% invisible (Space/J to drop)'
      : '📦 ダンボール潜伏中！止まれば完全無敵（Space/Jで脱ぐ）';
  }
  if (prox.isNearEavesdrop) {
    return isEn
      ? '☕ E/K: Eavesdrop on Guard Coffee Gossip!'
      : '☕ E/Kで休憩中の看守の恋バナを盗み聞き！';
  }
  if (prox.isNearTunnel) {
    return isEn
      ? s.tunnelDigs >= 3
        ? '🕳️ Space/J: Take Secret Escape Tunnel!'
        : `🥄 Space/J: Dig Escape Tunnel (${s.tunnelDigs}/3)`
      : s.tunnelDigs >= 3
        ? '🕳️ Space/Jで脱獄トンネルショートカット！'
        : `🥄 Space/Jで脱獄トンネルを掘る (${s.tunnelDigs}/3)`;
  }
  if (prox.isNearBox) {
    return isEn
      ? '📦 Space/J: Put on Cardboard Stealth Box!'
      : '📦 Space/Jでダンボール箱を被って移動隠密！';
  }
  if (prox.isNearSafe) {
    return isEn
      ? '🔐 Space/J: Crack Warden’s Secret Safe (MEGA SCOOP!)'
      : '🔐 Space/Jで所長の秘密金庫を開錠（特大スクープ!!）';
  }
  if (prox.isNearBreaker) {
    return isEn
      ? '⚡ Space/J: Flip Power Breaker (Kills Cameras +35%)'
      : '⚡ Space/Jで停電ブレーカー作動（カメラ停止＆+35%！）';
  }
  if (prox.isNearMic) {
    return isEn
      ? '🎙️ Space/J: Fake PA Announcement (Rally All Guards!)'
      : '🎙️ Space/Jで偽放送アナウンス（全看守を中央へ誘導！）';
  }
  if (prox.nearDuctIdx >= 0) {
    return isEn
      ? '🌀 Space/J: Dive into Air Vent Warp!'
      : '🌀 Space/Jで通気口ダクトへ瞬間ワープ！';
  }
  if (prox.nearControlTerminal) {
    return isEn
      ? '🖥️ Space/J: HACK SECURITY CONTROL ROOM (Kill ALL Cameras & Lasers +350pt!!)'
      : '🖥️ Space/Jで監視室マスター端末を制圧（全カメラ＆レーザー永久停止＋350pt!!）';
  }
  if (prox.nearShutter) {
    return isEn
      ? '🚧 Space/J: Toggle Electric Security Shutter!'
      : '🚧 Space/Jで電動セキュリティシャッター開閉！';
  }
  if (prox.nearDoor) {
    return isEn
      ? `🚪 Space/J: ${prox.nearDoor.locked ? 'Unlock / Toggle' : 'Open / Close'} ${prox.nearDoor.labelEn}`
      : `🚪 Space/Jで${prox.nearDoor.labelJa}を開閉！`;
  }
  if (prox.nearestHideWall) {
    return isEn ? '📦 Space/J: Hide in Locker!' : '📦 Space/Jでロッカー潜伏！';
  }
  if (s.mailboxUnlocked) {
    return isEn
      ? '📮 Follow the green arrow to the Postbox!'
      : '📮 緑の矢印を辿って光る投函ポストへ！';
  }
  if (s.snacks > 0) {
    return isEn
      ? '🍪 E/K: Toss a Snack to lure guards & K9s'
      : '🍪 E/Kでお菓子を投げて看守＆番犬をおびき寄せ';
  }
  return '';
}

export function computeOffscreenArrow(
  s: SimRuntime,
  stage: StageDefinition,
  npcs: RuntimeNpc[],
  playMode: PlayMode,
  isEn: boolean,
): {angle: number | null; label: string} {
  let targetTx: number | null = null;
  let targetTz: number | null = null;
  let label = '';
  if (s.mailboxUnlocked && playMode !== 'sprint_60' && playMode !== 'tag_60') {
    targetTx = stage.mailboxPos[0];
    targetTz = stage.mailboxPos[1];
    label = isEn ? '📮GOAL' : '📮ゴール';
  } else if (s.droneDrop.active && s.droneDrop.phase === 'landed') {
    targetTx = s.droneDrop.crateX;
    targetTz = s.droneDrop.crateZ;
    label = isEn ? '🎁DRONE' : '🎁補給箱';
  } else {
    const dirNpc = npcs.find((n) => n.spec.role === 'director');
    if (dirNpc) {
      targetTx = dirNpc.x;
      targetTz = dirNpc.z;
      label = isEn ? '👑BOSS' : '👑所長';
    }
  }
  if (targetTx !== null && targetTz !== null) {
    const adx = targetTx - s.px;
    const adz = targetTz - s.pz;
    if (Math.hypot(adx, adz) > 8.5) {
      return {angle: Math.atan2(adz, adx), label};
    }
  }
  return {angle: null, label: ''};
}
