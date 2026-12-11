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
  hasLineOfSight,
  isFriendlyNpcRole,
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
  /** v8.1 Mid-Range Love Letter Snipe target (up to 7.4m clear LOS, 10.0m from 2F High Ground, OR v8.7 Wall-Bounce!) */
  snipeNpc: RuntimeNpc | null;
  snipeNpcDist: number;
  snipeViaWallBounce: boolean;
  snipeBouncePos: [number, number] | null;
  /** v9.4 Idea #7: 2F Catwalk High-Ground Sniper Perk (+35% Love-Letter Snipe Range & +90pt!) */
  snipeFromHighGround: boolean;
  nearestStunnedNpc: RuntimeNpc | null;
  bluffTargetNpc: RuntimeNpc | null;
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
  nearSignLatch: boolean;
  nearZiplineEnd: 'a' | 'b' | null;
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
  const onHighGround = s.py > 1.25;
  const maxSnipeRange = onHighGround ? 10.0 : 7.4;
  let snipeNpc: RuntimeNpc | null = null;
  let snipeNpcDist = maxSnipeRange;
  let snipeBestScore = -1;
  let snipeViaWallBounce = false;
  let snipeBouncePos: [number, number] | null = null;
  let snipeFromHighGround = false;
  let nearestStunnedNpc: RuntimeNpc | null = null;
  let nearestStunnedDist = 2.45;
  let bluffTargetNpc: RuntimeNpc | null = null;
  let bluffTargetDist = 3.95;
  const isDisguisedNow =
    (s.disguiseRank >= 1 && s.disguiseTimer > 0) ||
    s.comedyDisguise !== 'none';
  const pFwdX = -Math.sin(s.rotY);
  const pFwdZ = -Math.cos(s.rotY);

  if (!s.isHiding) {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.hiddenInLocker) continue;
      const elevDiff = Math.abs(npc.y - s.py);
      const dist = Math.hypot(npc.x - s.px, npc.z - s.pz);
      // v9.4 Idea #7: Allow 2F Catwalk Sniper to toss Love Letters down onto 1F targets up to 10.0m!
      if (elevDiff > 1.45) {
        if (
          onHighGround &&
          npc.mood !== 'stunned' &&
          dist >= 1.8 &&
          dist < maxSnipeRange &&
          !isFriendlyNpcRole(npc.spec.role) &&
          npc.spec.role !== 'clean_bot'
        ) {
          const dx = npc.x - s.px;
          const dz = npc.z - s.pz;
          const aimDot = (dx * pFwdX + dz * pFwdZ) / Math.max(0.01, dist);
          if (aimDot > 0.3) {
            const score = aimDot * 2.1 - dist * 0.09;
            if (score > snipeBestScore) {
              snipeBestScore = score;
              snipeNpc = npc;
              snipeNpcDist = dist;
              snipeViaWallBounce = false;
              snipeBouncePos = null;
              snipeFromHighGround = true;
            }
          }
        }
        continue;
      }
      if (npc.mood === 'stunned') {
        if (!s.draggingNpcId && dist < nearestStunnedDist) {
          nearestStunnedDist = dist;
          nearestStunnedNpc = npc;
        }
        continue;
      }
      if (dist < nearestNpcDist) {
        nearestNpcDist = dist;
        nearestNpc = npc;
      } else if (
        dist < maxSnipeRange &&
        !isFriendlyNpcRole(npc.spec.role) &&
        npc.spec.role !== 'clean_bot'
      ) {
        const dx = npc.x - s.px;
        const dz = npc.z - s.pz;
        const aimDot = (dx * pFwdX + dz * pFwdZ) / Math.max(0.01, dist);
        if (
          aimDot > 0.35 &&
          (onHighGround || hasLineOfSight(s.px, s.pz, npc.x, npc.z, stage.walls, false))
        ) {
          const score = aimDot * 2.0 - dist * 0.12;
          if (score > snipeBestScore) {
            snipeBestScore = score;
            snipeNpc = npc;
            snipeNpcDist = dist;
            snipeViaWallBounce = false;
            snipeBouncePos = null;
            snipeFromHighGround = onHighGround;
          }
        }
      }
      // v8.7 Idea #1: Wall-Bounce Trick-Shot Love Letter (Billiards ricochet off nearby wall/pillar into blind-spot guard!)
      if (
        !snipeNpc &&
        dist >= effectiveRange &&
        dist < 8.4 &&
        !isFriendlyNpcRole(npc.spec.role) &&
        npc.spec.role !== 'clean_bot'
      ) {
        const dx = npc.x - s.px;
        const dz = npc.z - s.pz;
        const aimDot = (dx * pFwdX + dz * pFwdZ) / Math.max(0.01, dist);
        if (aimDot > 0.12 && !hasLineOfSight(s.px, s.pz, npc.x, npc.z, stage.walls, false)) {
          for (let wi = 0; wi < stage.walls.length; wi++) {
            const w = stage.walls[wi];
            if (w.kind === 'table' || w.kind === 'desk') continue;
            if (Math.hypot(w.x - s.px, w.z - s.pz) > 5.6) continue;
            // Test 4 exterior offset bounce faces of this wall/pillar
            const cands: Array<[number, number]> = [
              [w.x - w.w * 0.5 - 0.38, w.z],
              [w.x + w.w * 0.5 + 0.38, w.z],
              [w.x, w.z - w.d * 0.5 - 0.38],
              [w.x, w.z + w.d * 0.5 + 0.38],
            ];
            for (let ci = 0; ci < cands.length; ci++) {
              const [bx, bz] = cands[ci];
              const d1 = Math.hypot(bx - s.px, bz - s.pz);
              const d2 = Math.hypot(npc.x - bx, npc.z - bz);
              if (d1 < 1.1 || d1 > 5.4 || d2 < 1.1 || d2 > 6.2) continue;
              const bDot = ((bx - s.px) * pFwdX + (bz - s.pz) * pFwdZ) / d1;
              if (bDot < 0.25) continue;
              if (
                hasLineOfSight(s.px, s.pz, bx, bz, stage.walls, false) &&
                hasLineOfSight(bx, bz, npc.x, npc.z, stage.walls, false)
              ) {
                const score = bDot * 1.4 - (d1 + d2) * 0.1;
                if (score > snipeBestScore) {
                  snipeBestScore = score;
                  snipeNpc = npc;
                  snipeNpcDist = d1 + d2;
                  snipeViaWallBounce = true;
                  snipeBouncePos = [bx, bz];
                }
              }
            }
          }
        }
      }
      if (
        isDisguisedNow &&
        !s.saluteCheckActive &&
        !s.draggingNpcId &&
        npc.bluffCooldown <= 0 &&
        (npc.spec.role === 'guard' ||
          npc.spec.role === 'warden' ||
          npc.spec.role === 'sleepy_guard') &&
        (npc.mood === 'patrol' || npc.mood === 'suspicious') &&
        dist < bluffTargetDist
      ) {
        bluffTargetDist = dist;
        bluffTargetNpc = npc;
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
  let nearSignLatch = false;
  let nearZiplineEnd: 'a' | 'b' | null = null;
  if (!s.isHiding && !s.ziplineActive && s.py > 1.75 && dungeonArch) {
    if (
      dungeonArch.hangingSign &&
      !s.hangingSignDropped &&
      Math.hypot(
        dungeonArch.hangingSign.latchX - s.px,
        dungeonArch.hangingSign.latchZ - s.pz,
      ) < 2.15
    ) {
      nearSignLatch = true;
    }
    if (dungeonArch.zipline) {
      const dA = Math.hypot(
        dungeonArch.zipline.ax - s.px,
        dungeonArch.zipline.az - s.pz,
      );
      const dB = Math.hypot(
        dungeonArch.zipline.bx - s.px,
        dungeonArch.zipline.bz - s.pz,
      );
      if (dA < 2.2) nearZiplineEnd = 'a';
      else if (dB < 2.2) nearZiplineEnd = 'b';
    }
  }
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
    snipeNpc,
    snipeNpcDist,
    snipeViaWallBounce,
    snipeBouncePos,
    snipeFromHighGround,
    nearestStunnedNpc,
    bluffTargetNpc,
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
    nearSignLatch,
    nearZiplineEnd,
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
  if (s.draggingNpcId) {
    return prox.nearestHideWall
      ? isEn
        ? '📦 Space/J: STASH KO GUARD IN LOCKER! (+180pt Clean Stealth!)'
        : '📦 Space/Jで気絶看守をロッカーに隠す！（+180pt完全犯罪!!）'
      : isEn
        ? '🤚 Dragging KO Guard… Carry to a Locker or press Space/J to drop'
        : '🤚 気絶看守を引きずり中… ロッカーへ運ぶか Space/J で降ろす';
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
    const bluffHint = prox.bluffTargetNpc
      ? isEn
        ? ' / [G]🗣️Fake Order'
        : ' / [G]🗣️ウソ指示'
      : '';
    return isEn
      ? `${nm}: ★Bonk / ♡Love${s.snacks > 0 ? '・Bribe' : ''}${bluffHint}`
      : `${nm}: ★不意打ち / ♡恋文${s.snacks > 0 ? '・買収' : ''}${bluffHint}`;
  }
  if (prox.nearestStunnedNpc) {
    const nm = npcDisplayName(prox.nearestStunnedNpc.spec, lang);
    return isEn
      ? `🤚 Space/J: Drag KO’d ${nm} to a Locker to hide!`
      : `🤚 Space/Jで気絶中の${nm}を引きずってロッカーへ隠す！`;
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
  if (prox.nearSignLatch) {
    return isEn
      ? '🏗️ Space/J: DROP HANGING SIGN TRAP onto 1F Guards (+290pt!!)'
      : '🏗️ Space/Jで2F吊り看板を落として1Fの看守を一網打尽 (+290pt!!)';
  }
  if (prox.nearZiplineEnd) {
    return isEn
      ? '🚡 Space/J: RIDE 2F ZIPLINE across the hall (+120pt!)'
      : '🚡 Space/Jで2Fジップラインを滑走して対岸へ一気に移動 (+120pt!)';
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
  if (prox.snipeNpc) {
    const nm = npcDisplayName(prox.snipeNpc.spec, lang);
    if (prox.snipeViaWallBounce) {
      return isEn
        ? `🎱 E/K: WALL-BOUNCE LOVE SHOT → ${nm} (+120pt TRICK!)`
        : `🎱 E/Kで壁反射バウンド恋文 → ${nm} (+120ptトリック!!)`;
    }
    if (prox.snipeFromHighGround) {
      return isEn
        ? `🦅 E/K: 2F HIGH-GROUND LOVE SNIPE → ${nm} (${prox.snipeNpcDist.toFixed(1)}m +90pt!)`
        : `🦅 E/Kで2F高所ラブレター狙撃 → ${nm} (${prox.snipeNpcDist.toFixed(1)}m +90pt!)`;
    }
    return isEn
      ? `💌 E/K: LOVE LETTER SNIPE → ${nm} (${prox.snipeNpcDist.toFixed(1)}m +40pt!)`
      : `💌 E/Kで遠距離恋文スナイプ → ${nm} (${prox.snipeNpcDist.toFixed(1)}m +40pt!)`;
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

/**
 * Commercial Polish #2 — 3D Space Primary Action Lock-On Target Synchronizer (`v7.34`).
 * Mirrors the exact `[Space]/[A]` interaction resolution order 1:1 and writes directly
 * to `SimRuntime` (zero allocations, zero React re-renders) so a crisp 3D reticle marks
 * the exact world object/character that pressing `[Space]` or `[A]` will trigger!
 */
export function syncPrimaryLockOn(
  s: SimRuntime,
  prox: ProximityContext,
  stage: StageDefinition,
  dungeonArch?: StageDungeonArch,
): void {
  // v8.4 Sync 3D Parabolic Love-Letter Snipe Aim Arc target (+ v8.7 Wall-Bounce Ricochet Apex!)
  if (!s.isHiding && !s.ziplineActive && !prox.nearestNpc && prox.snipeNpc) {
    s.snipeArcActive = true;
    s.snipeTargetX = prox.snipeNpc.x;
    s.snipeTargetY = prox.snipeNpc.y + 1.25;
    s.snipeTargetZ = prox.snipeNpc.z;
    if (prox.snipeViaWallBounce && prox.snipeBouncePos) {
      s.snipeBounceActive = true;
      s.snipeBounceX = prox.snipeBouncePos[0];
      s.snipeBounceZ = prox.snipeBouncePos[1];
    } else {
      s.snipeBounceActive = false;
    }
  } else {
    s.snipeArcActive = false;
    s.snipeBounceActive = false;
  }

  if (s.isHiding || s.ziplineActive) {
    s.lockOnActive = false;
    return;
  }
  if (prox.nearSignLatch && dungeonArch?.hangingSign) {
    s.lockOnActive = true;
    s.lockOnX = dungeonArch.hangingSign.latchX;
    s.lockOnY = dungeonArch.hangingSign.latchY + 0.05;
    s.lockOnZ = dungeonArch.hangingSign.latchZ;
    s.lockOnColor = '#facc15';
    return;
  }
  if (prox.nearZiplineEnd && dungeonArch?.zipline) {
    const zp = dungeonArch.zipline;
    s.lockOnActive = true;
    s.lockOnX = prox.nearZiplineEnd === 'a' ? zp.ax : zp.bx;
    s.lockOnY = (prox.nearZiplineEnd === 'a' ? zp.ay : zp.by) + 0.05;
    s.lockOnZ = prox.nearZiplineEnd === 'a' ? zp.az : zp.bz;
    s.lockOnColor = '#38bdf8';
    return;
  }
  if (s.draggingNpcId && prox.nearestHideWall) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearestHideWall.x;
    s.lockOnY = 0.06;
    s.lockOnZ = prox.nearestHideWall.z;
    s.lockOnColor = '#34d399';
    return;
  }
  if (!prox.nearestNpc && prox.nearestStunnedNpc) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearestStunnedNpc.x;
    s.lockOnY = prox.nearestStunnedNpc.y + 0.05;
    s.lockOnZ = prox.nearestStunnedNpc.z;
    s.lockOnColor = '#34d399';
    return;
  }
  if (prox.nearestNpc) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearestNpc.x;
    s.lockOnY = prox.nearestNpc.y + 0.05;
    s.lockOnZ = prox.nearestNpc.z;
    s.lockOnColor =
      prox.nearestNpc.spec.role === 'informant'
        ? '#f472b6'
        : prox.nearestNpc.spec.role === 'director'
          ? '#facc15'
          : '#fb7185';
    return;
  }
  if (prox.nearControlTerminal) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearControlTerminal.x;
    s.lockOnY = 0.06;
    s.lockOnZ = prox.nearControlTerminal.z;
    s.lockOnColor = '#22d3ee';
    return;
  }
  if (prox.nearDoor) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearDoor.x;
    s.lockOnY = 0.06;
    s.lockOnZ = prox.nearDoor.z;
    s.lockOnColor = prox.nearDoor.locked ? '#f59e0b' : '#38bdf8';
    return;
  }
  if (prox.nearShutter) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearShutter.switchX;
    s.lockOnY = 0.06;
    s.lockOnZ = prox.nearShutter.switchZ;
    s.lockOnColor = '#38bdf8';
    return;
  }
  if (prox.isNearSafe) {
    s.lockOnActive = true;
    s.lockOnX = stage.safePos[0];
    s.lockOnY = 0.06;
    s.lockOnZ = stage.safePos[1];
    s.lockOnColor = '#facc15';
    return;
  }
  if (prox.isNearBreaker) {
    s.lockOnActive = true;
    s.lockOnX = stage.breakerPos[0];
    s.lockOnY = 0.06;
    s.lockOnZ = stage.breakerPos[1];
    s.lockOnColor = '#fde047';
    return;
  }
  if (prox.isNearMic) {
    s.lockOnActive = true;
    s.lockOnX = stage.micPos[0];
    s.lockOnY = 0.06;
    s.lockOnZ = stage.micPos[1];
    s.lockOnColor = '#38bdf8';
    return;
  }
  if (prox.nearDuctIdx >= 0 && stage.ducts[prox.nearDuctIdx]) {
    s.lockOnActive = true;
    s.lockOnX = stage.ducts[prox.nearDuctIdx][0];
    s.lockOnY = 0.06;
    s.lockOnZ = stage.ducts[prox.nearDuctIdx][1];
    s.lockOnColor = '#2dd4bf';
    return;
  }
  if (prox.isNearTunnel) {
    s.lockOnActive = true;
    s.lockOnX = stage.tunnelPos[0];
    s.lockOnY = 0.06;
    s.lockOnZ = stage.tunnelPos[1];
    s.lockOnColor = '#f59e0b';
    return;
  }
  if (prox.isNearBox) {
    s.lockOnActive = true;
    s.lockOnX = s.boxX;
    s.lockOnY = 0.06;
    s.lockOnZ = s.boxZ;
    s.lockOnColor = '#fbbf24';
    return;
  }
  if (prox.nearestHideWall) {
    s.lockOnActive = true;
    s.lockOnX = prox.nearestHideWall.x;
    s.lockOnY = 0.06;
    s.lockOnZ = prox.nearestHideWall.z;
    s.lockOnColor = '#34d399';
    return;
  }
  // v8.1 Mid-Range Love Letter Snipe 3D Pink Lock-On!
  if (prox.snipeNpc) {
    s.lockOnActive = true;
    s.lockOnX = prox.snipeNpc.x;
    s.lockOnY = prox.snipeNpc.y + 0.06;
    s.lockOnZ = prox.snipeNpc.z;
    s.lockOnColor = '#f472b6';
    return;
  }
  s.lockOnActive = false;
}
