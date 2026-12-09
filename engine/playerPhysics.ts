/**
 * Milestone 1 / Sprint 1.1 — 1-Second Movement Feel & Tactile Locomotion Physics.
 * - Asymmetric acceleration / deceleration / 180° turnaround skid-braking curves
 * - Digital (WASD) vs Analog (Mobile Thumbstick) response tuning
 * - Hard turnaround skid dust bursts + heel-dig pitch + skid audio
 * - Corner-nudge smooth wall-slide assist (eliminates snagging on pillars/tables/doorways)
 * - Dynamic YXZ forward sprint lean & turn banking roll + stride-synced footsteps & dust
 * - Strictly passes plain object literals to Rapier WASM via toVec3().
 */
import type {RapierRigidBody} from '@react-three/rapier';
import * as THREE from 'three';
import {getConfig} from '../constants';
import {approach} from '../TouchControls';
import type {
  ChallengeModifierId,
  ComedyDisguiseId,
  DifficultyMode,
  DirectiveCardId,
  Lang,
  OmikujiLuckId,
  PlayerOutfitId,
  StageDefinition,
  UpgradeLevels,
  WallBox,
} from '../types';
import {toVec3} from '../utils';
import {gameAudio} from '../utils/helper';
import {FEEL_TUNING} from './feelTuning';
import type {NormalizedFrameInput} from './inputFrame';
import {
  isPointOnStairRamp,
  resolveDungeonArchPhysics,
  sampleDungeonFloorElevation,
  type DungeonArchRuntime,
  type StageDungeonArch,
} from './dungeonArch';
import type {RuntimeNpc, SimEventSink, SimRuntime} from './simTypes';
import {isBlockedByWalls, stepAngleTowards} from './spatialMath';

const DISGUISE_HEADLINES: Record<
  Exclude<ComedyDisguiseId, 'none'>,
  {ja: string; en: string}
> = {
  chef: {
    ja: '【👨‍🍳料理長コス変装!!】配膳ワゴン押し2倍＆移動速度+12%発動！',
    en: '[👨‍🍳 CHEF DISGUISE!] 2x Meal Cart Push Speed & +12% Move Speed!',
  },
  doctor: {
    ja: '【🩺ドクターコス変装!!】ハート回復＆警戒上昇-35%＆恋文持続UP！',
    en: '[🩺 DOCTOR DISGUISE!] Healed +1 Heart, -35% Alert & Longer Charms!',
  },
  janitor: {
    ja: '【🧹清掃員コス変装!!】変装中は床ワックス罠(🧹)が使い放題!!',
    en: '[🧹 JANITOR DISGUISE!] Unlimited Free Floor Wax Slicks while active!',
  },
  ninja: {
    ja: '【🥷忍者コス変装!!】移動速度+20%＆走っても足音ゼロの影ステルス!!',
    en: '[🥷 NINJA DISGUISE!] +20% Move Speed & 100% Silent Footsteps!!',
  },
  noble: {
    ja: '【🎩貴族マント変装!!】すべての恋愛スクープ得点が+25%アップ♡',
    en: '[🎩 NOBLE CAPE DISGUISE!] All Romance Scoops boosted +25% ♡',
  },
  astronaut: {
    ja: '【🧑‍🚀宇宙服コス変装!!】レーザー網＆氷床スリップを完全無効化!!',
    en: '[🧑‍🚀 ASTRONAUT DISGUISE!] 100% Immune to Laser Gates & Slippery Ice!!',
  },
  mascot: {
    ja: '【🐻ゆるキャラ着ぐるみ変装!!】看守の視界距離を-40%大幅カット!!',
    en: '[🐻 MASCOT SUIT DISGUISE!] Cuts Guard vision range by -40%!!',
  },
};

const WOOD_FLOOR_TYPES = new Set<string>([
  'warden',
  'museum',
  'orient_train',
  'circus_tent',
  'ninja_mansion',
  'grand_library',
  'sweets_factory',
]);

// Zero-allocation scratch results for corner-slide assist & wall-hug cover detection
const slideBiasOut = {x: 0, z: 0, active: false};
const wallHugOut = {active: false, nx: 0, nz: 1};

/**
 * Sprint 1.2: Detects whether the player is right up against a solid cover wall/pillar/locker
 * while sneaking or standing still, returning the outward surface normal so the character
 * smoothly presses their back flat against cover and peeks left/right.
 */
function detectWallHugCover(
  px: number,
  pz: number,
  walls: WallBox[],
): {active: boolean; nx: number; nz: number} {
  wallHugOut.active = false;
  wallHugOut.nx = 0;
  wallHugOut.nz = 1;
  let bestDist: number = FEEL_TUNING.wallHugDist;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind !== 'wall' && w.kind !== 'pillar' && w.kind !== 'locker') {
      continue;
    }
    const halfW = w.w * 0.5;
    const halfD = w.d * 0.5;
    const clampedX = THREE.MathUtils.clamp(px, w.x - halfW, w.x + halfW);
    const clampedZ = THREE.MathUtils.clamp(pz, w.z - halfD, w.z + halfD);
    const dx = px - clampedX;
    const dz = pz - clampedZ;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01 && dist < bestDist) {
      bestDist = dist;
      wallHugOut.active = true;
      wallHugOut.nx = dx / dist;
      wallHugOut.nz = dz / dist;
    }
  }
  return wallHugOut;
}

/**
 * Detects if the player's body footprint is currently underneath a low crawlable ceiling
 * (cafeteria table, executive desk kneehole, or recessed ventilation crawl_duct tunnel).
 * Keeps the player automatically crouched until fully clear so they never clip upward!
 */
function detectLowCrawlCover(
  px: number,
  pz: number,
  walls: WallBox[],
): 'none' | 'table' | 'desk' | 'crawl_duct' {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind !== 'table' && w.kind !== 'desk' && w.kind !== 'crawl_duct') {
      continue;
    }
    const pad = w.kind === 'crawl_duct' ? 0.36 : 0.28;
    if (
      Math.abs(px - w.x) < w.w * 0.5 + pad &&
      Math.abs(pz - w.z) < w.d * 0.5 + pad
    ) {
      return w.kind;
    }
  }
  return 'none';
}

/**
 * Corner-Nudge Wall-Slide Assist:
 * When the player pushes into the outer edge of a wall/table/pillar/locker by just a few
 * centimeters, gently biases velocity tangentially around the corner so movement never snags.
 */
function computeCornerSlideAssist(
  px: number,
  pz: number,
  dirX: number,
  dirZ: number,
  walls: WallBox[],
  isSneaking: boolean,
): {x: number; z: number; active: boolean} {
  slideBiasOut.x = 0;
  slideBiasOut.z = 0;
  slideBiasOut.active = false;
  const mag = Math.hypot(dirX, dirZ);
  if (mag < 0.25) return slideBiasOut;
  const nx = dirX / mag;
  const nz = dirZ / mag;

  const probeDist = 0.62;
  const playerR = 0.42;
  const margin = FEEL_TUNING.cornerSlideMargin;
  const strength = FEEL_TUNING.cornerSlideStrength;
  const probeX = px + nx * probeDist;
  const probeZ = pz + nz * probeDist;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (
      isSneaking &&
      (w.kind === 'table' || w.kind === 'desk' || w.kind === 'crawl_duct')
    ) {
      continue;
    }
    const halfW = w.w * 0.5 + playerR;
    const halfD = w.d * 0.5 + playerR;
    const dx = probeX - w.x;
    const dz = probeZ - w.z;
    if (Math.abs(dx) >= halfW || Math.abs(dz) >= halfD) continue;

    // Pushing primarily along Z into a horizontal face, near the left/right corner
    if (Math.abs(nz) >= Math.abs(nx)) {
      const distFromEdgeX = halfW - Math.abs(px - w.x);
      if (distFromEdgeX > 0 && distFromEdgeX < margin) {
        const signX = px >= w.x ? 1 : -1;
        const factor = 1 - distFromEdgeX / margin;
        slideBiasOut.x = signX * strength * (0.45 + 0.55 * factor);
        slideBiasOut.active = true;
        return slideBiasOut;
      }
    } else {
      // Pushing primarily along X into a vertical face, near the top/bottom corner
      const distFromEdgeZ = halfD - Math.abs(pz - w.z);
      if (distFromEdgeZ > 0 && distFromEdgeZ < margin) {
        const signZ = pz >= w.z ? 1 : -1;
        const factor = 1 - distFromEdgeZ / margin;
        slideBiasOut.z = signZ * strength * (0.45 + 0.55 * factor);
        slideBiasOut.active = true;
        return slideBiasOut;
      }
    }
  }
  return slideBiasOut;
}

export interface PlayerMoveStepResult {
  consumedAmbushForHide: boolean;
  isOnIce: boolean;
  isMakingFootstepNoise: boolean;
  inSteamHide: boolean;
  effectiveSneaking: boolean;
  inCrawlCover: boolean;
}

export function stepPlayerPhysics(params: {
  dt: number;
  s: SimRuntime;
  input: NormalizedFrameInput;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  dungeonRt?: DungeonArchRuntime;
  npcs?: RuntimeNpc[];
  onArchDirty?: () => void;
  body: RapierRigidBody;
  pVisual: THREE.Group;
  cartGroup: THREE.Group | null;
  steamNow: boolean;
  outfit: PlayerOutfitId;
  activeDirective: DirectiveCardId | null;
  omikujiLuck: OmikujiLuckId | null;
  upgrades: UpgradeLevels;
  difficulty: DifficultyMode;
  effChallenges: ChallengeModifierId[];
  lang: Lang;
  currentPlayerAnim: 'idle' | 'walk' | 'run' | 'action';
  sink: SimEventSink;
}): PlayerMoveStepResult {
  const {
    dt,
    s,
    input,
    stage,
    dungeonArch,
    dungeonRt,
    npcs = [],
    onArchDirty,
    body,
    pVisual,
    cartGroup,
    steamNow,
    outfit,
    activeDirective,
    omikujiLuck,
    upgrades,
    difficulty,
    effChallenges,
    lang,
    currentPlayerAnim,
    sink,
  } = params;
  const isEn = lang === 'en';
  const {rawX, rawZ, rawMag, isAnalogInput, ambushTriggered} = input;

  // True Tactical Stealth Ceiling Check (ONLY on ground floor s.py < 0.9m — never triggers while on 2F catwalk!)
  const lowCoverKind =
    s.isHiding || s.py > 0.9
      ? 'none'
      : detectLowCrawlCover(s.px, s.pz, stage.walls);
  const inCrawlCover = lowCoverKind !== 'none';
  const isSneaking = input.isSneaking || inCrawlCover;
  s.inCrawlCover = inCrawlCover;
  s.crawlCoverKind = lowCoverKind;

  if (s.skidTimer > 0) s.skidTimer = Math.max(0, s.skidTimer - dt);
  if (s.skidCooldown > 0) s.skidCooldown = Math.max(0, s.skidCooldown - dt);
  if (s.hitReactTimer > 0) {
    s.hitReactTimer = Math.max(0, s.hitReactTimer - dt);
    const kbDecay = Math.max(0, 1 - dt * 6.4);
    s.hitKnockbackVx *= kbDecay;
    s.hitKnockbackVz *= kbDecay;
  } else {
    s.hitKnockbackVx = 0;
    s.hitKnockbackVz = 0;
  }
  s.wallSlideActive = false;

  // 1. Locker Hiding & Comedy Disguise Exit
  let consumedAmbushForHide = false;
  if (s.isHiding) {
    s.hideTimer += dt;
    s.vx = 0;
    s.vz = 0;
    s.leanPitch = 0;
    s.bankRoll = 0;
    body.setLinvel({x: 0, y: 0, z: 0}, true);
    pVisual.visible = false;
    if (ambushTriggered || (s.hideTimer > 0.35 && rawMag > 0.65)) {
      const exitedWallId = s.hideWallId;
      s.isHiding = false;
      s.hideTimer = 0;
      s.hideWallId = null;
      consumedAmbushForHide = true;
      sink.setActiveHideVisual(null, null);
      body.setTranslation(
        toVec3({x: s.hideReturnX, y: 0.1, z: s.hideReturnZ}),
        true,
      );
      pVisual.visible = true;
      gameAudio.playCrispClick();
      sink.spawnBurst(s.hideReturnX, 1.0, s.hideReturnZ, '#38bdf8', 8);

      if (
        exitedWallId &&
        !effChallenges.includes('no_disguise') &&
        s.comedyDisguise === 'none'
      ) {
        const comPool: Array<Exclude<ComedyDisguiseId, 'none'>> = [
          'chef',
          'doctor',
          'janitor',
          'ninja',
          'noble',
          'astronaut',
          'mascot',
        ];
        const nextCom =
          comPool[
            (stage.level + Math.floor(Math.random() * comPool.length)) %
              comPool.length
          ];
        s.comedyDisguise = nextCom;
        s.comedyDisguiseTimer = 28;
        sink.setComedyDisguiseVisual(nextCom);
        gameAudio.playPowerupChime();
        sink.spawnBurst(s.hideReturnX, 1.6, s.hideReturnZ, '#fde047', 16);
        if (nextCom === 'doctor') {
          const maxH =
            difficulty === 'casual'
              ? getConfig('startingLives') + 1
              : getConfig('startingLives');
          if (!effChallenges.includes('no_damage') && s.lives < maxH) {
            s.lives += 1;
            sink.setLivesUi(s.lives);
          }
        }
        const dh = DISGUISE_HEADLINES[nextCom];
        s.lastHeadline = isEn ? dh.en : dh.ja;
        s.lastHeadlineTone = 'justice';
      }
    }
  }

  // 2. Ice Zone Check (elevation-aware: ground floor only!)
  let isOnIce = false;
  if (s.py < 0.85 && stage.iceZones && stage.iceZones.length > 0) {
    for (let i = 0; i < stage.iceZones.length; i++) {
      const iz = stage.iceZones[i];
      if (Math.abs(s.px - iz.x) <= iz.rx && Math.abs(s.pz - iz.z) <= iz.rz) {
        isOnIce = true;
        break;
      }
    }
  }

  let isMakingFootstepNoise = false;
  let inSteamHide = false;

  if (!s.isHiding) {
    const outfitSpeedBonus =
      outfit === 'rainbow_emperor'
        ? 1.2
        : outfit === 'phantom_ninja'
          ? 1.18
          : outfit === 'gold_suit'
            ? 1.16
            : outfit === 'cyber_neon_jacket'
              ? 1.12
              : 1.0;
    const dirSpeedBonus = activeDirective === 'speed_blitz' ? 1.32 : 1.0;
    const omikujiSpeed = omikujiLuck === 'chukichi' ? 1.08 : 1.0;
    const baseSpeed =
      getConfig('playerSpeed') *
      outfitSpeedBonus *
      dirSpeedBonus *
      omikujiSpeed *
      (s.comedyDisguise === 'ninja'
        ? 1.2
        : s.comedyDisguise === 'chef'
          ? 1.12
          : 1.0) *
      (isOnIce && s.comedyDisguise !== 'astronaut'
        ? FEEL_TUNING.iceSpeedMult
        : 1.0) *
      (s.speedBoostTimer > 0 ? 1.24 : 1.0);
    const sneakBonus = 1 + upgrades.sneak_shoes * 0.12;
    const onStairNow =
      dungeonArch && isPointOnStairRamp(s.px, s.pz, s.py, dungeonArch);
    const inclineMult = onStairNow ? 0.88 : 1.0;
    const maxSpeed =
      (s.inCardboardBox
        ? baseSpeed * FEEL_TUNING.cardboardSpeedRatio
        : isSneaking && !input.isSoftAnalogCreep
          ? baseSpeed * getConfig('sneakSpeedRatio') * sneakBonus
          : baseSpeed) * inclineMult;

    // 3. Asymmetric Acceleration / Deceleration / 180° Skid-Brake Curves (Sprint 1.1)
    const prevSpeed = Math.hypot(s.vx, s.vz);
    const desiredVx = rawX * maxSpeed;
    const desiredVz = rawZ * maxSpeed;

    let isHardReversal = false;
    if (
      rawMag > 0.35 &&
      prevSpeed > FEEL_TUNING.skidMinSpeed &&
      s.rollTimer <= 0 &&
      !s.inCardboardBox
    ) {
      const velDotInput =
        (s.vx * rawX + s.vz * rawZ) / Math.max(0.001, prevSpeed * rawMag);
      if (velDotInput < FEEL_TUNING.skidDotThreshold) {
        isHardReversal = true;
        if (s.skidCooldown <= 0) {
          s.skidTimer = FEEL_TUNING.skidDurationSec;
          s.skidCooldown = FEEL_TUNING.skidCooldownSec;
          gameAudio.playSkidBrake();
          sink.spawnBurst(
            s.px,
            0.18,
            s.pz,
            isOnIce ? '#bae6fd' : '#e2e8f0',
            7,
          );
        }
      }
    }

    const baseRate = isHardReversal
      ? FEEL_TUNING.turnaroundBrakeRate
      : rawMag > 0.05
        ? isAnalogInput
          ? FEEL_TUNING.accelRateAnalog
          : FEEL_TUNING.accelRateDigital
        : FEEL_TUNING.decelRate;
    const smoothRate =
      isOnIce && s.comedyDisguise !== 'astronaut'
        ? baseRate * FEEL_TUNING.iceFrictionScale
        : baseRate;

    const hurtProg =
      s.hitReactTimer > 0
        ? 1 - s.hitReactTimer / Math.max(0.05, s.hitReactDuration)
        : 0;
    if (s.hitReactTimer > 0 && hurtProg < 0.52) {
      // Peak impact knockback recoil (smoothly fades into player control after 0.32s!)
      const ctrlBlend = THREE.MathUtils.clamp((hurtProg - 0.25) / 0.27, 0, 0.55);
      s.vx = s.hitKnockbackVx * (1 - ctrlBlend) + desiredVx * ctrlBlend;
      s.vz = s.hitKnockbackVz * (1 - ctrlBlend) + desiredVz * ctrlBlend;
    } else if (s.rollTimer > 0) {
      s.rollTimer = Math.max(0, s.rollTimer - dt);
      s.vx = s.rollVx;
      s.vz = s.rollVz;
    } else {
      s.vx = approach(s.vx, desiredVx, smoothRate, dt);
      s.vz = approach(s.vz, desiredVz, smoothRate, dt);
      if (rawMag <= 0.04 && Math.hypot(s.vx, s.vz) < 0.08 && !isOnIce) {
        s.vx = 0;
        s.vz = 0;
      }
    }

    const curSpeed = Math.hypot(s.vx, s.vz);
    isMakingFootstepNoise =
      !isSneaking &&
      !s.inCardboardBox &&
      s.comedyDisguise !== 'ninja' &&
      outfit !== 'phantom_ninja' &&
      curSpeed > FEEL_TUNING.footstepNoiseSpeedThreshold;

    // 4. Sprint 1.2: Exact Stride-Phase Lock (1:1 sync between visual leg cycle, footstep SE & foot dust!)
    const loc = s.locomotion;
    const speedRatio = THREE.MathUtils.clamp(curSpeed / Math.max(1, baseSpeed), 0, 1.3);
    const grounded =
      s.springHopTimer <= 0 && s.bounceArcTimer <= 0 && s.rollTimer <= 0;
    const strideLen = isSneaking
      ? FEEL_TUNING.strideDistanceSneak
      : speedRatio > 0.72
        ? FEEL_TUNING.strideDistanceRun
        : FEEL_TUNING.strideDistanceWalk;

    if (curSpeed > 0.28 && grounded) {
      const prevPhase = loc.stridePhase;
      const nextPhase = prevPhase + (curSpeed * dt * Math.PI) / strideLen;
      const prevStep = Math.floor((prevPhase + Math.PI * 0.5) / Math.PI);
      const nextStep = Math.floor((nextPhase + Math.PI * 0.5) / Math.PI);
      loc.stridePhase = nextPhase % (Math.PI * 200);

      if (nextStep !== prevStep) {
        const footSide: -1 | 1 = nextStep % 2 === 0 ? 1 : -1;
        loc.lastFootSide = footSide;
        // Exact lateral foot world offset perpendicular to heading (-Z forward)
        const rightX = Math.cos(s.rotY);
        const rightZ = -Math.sin(s.rotY);
        const footX = s.px + rightX * footSide * FEEL_TUNING.footDustLateralOffset;
        const footZ = s.pz + rightZ * footSide * FEEL_TUNING.footDustLateralOffset;
        if (!isSneaking && !s.inCardboardBox && curSpeed > 3.2) {
          if (WOOD_FLOOR_TYPES.has(stage.floorType)) {
            gameAudio.playFootstepWood();
          } else {
            gameAudio.playFootstepStone();
          }
          sink.spawnBurst(
            footX,
            0.1,
            footZ,
            isOnIce ? '#e0f2fe' : '#cbd5e1',
            speedRatio > 0.75 ? 3 : 2,
          );
        }
      }
    } else if (curSpeed <= 0.22) {
      // Smoothly settle stride phase to neutral 0 when stopping
      const nearestZero = Math.round(loc.stridePhase / Math.PI) * Math.PI;
      loc.stridePhase = approach(loc.stridePhase, nearestZero, 10, dt);
    }

    if (s.comboCount >= 4 && curSpeed > 1.8 && Math.random() < 0.45) {
      sink.spawnBurst(s.px, 0.35, s.pz, '#fde047', 2);
    }

    // 5. Wall-Hug Cover Detection + Smooth Heading + Dynamic Lean/Bank (Sprint 1.2)
    const wallCover =
      !s.inCardboardBox &&
      !inCrawlCover &&
      s.rollTimer <= 0 &&
      s.skidTimer <= 0 &&
      (isSneaking || curSpeed < 0.6) &&
      curSpeed < FEEL_TUNING.wallHugMaxSpeed
        ? detectWallHugCover(s.px, s.pz, stage.walls)
        : wallHugOut;
    if (
      s.inCardboardBox ||
      inCrawlCover ||
      s.rollTimer > 0 ||
      s.skidTimer > 0 ||
      (!isSneaking && curSpeed >= 0.6) ||
      curSpeed >= FEEL_TUNING.wallHugMaxSpeed
    ) {
      wallCover.active = false;
    }

    let turnVel = 0;
    if (s.hitReactTimer > 0 && hurtProg < 0.58) {
      // Hold impact-facing heading during peak stagger recoil so backward flinch reads crisply!
      turnVel = 0;
    } else if (wallCover.active && curSpeed < 0.45) {
      // Press back flat against the wall (face outward along wall normal)
      const faceOutRotY = Math.atan2(wallCover.nx, wallCover.nz) + Math.PI;
      s.rotY = stepAngleTowards(s.rotY, faceOutRotY, FEEL_TUNING.playerTurnRate * dt);
    } else if (curSpeed > 0.22) {
      const targetRotY = Math.atan2(s.vx, s.vz) + Math.PI;
      const prevRotY = s.rotY;
      s.rotY = stepAngleTowards(
        s.rotY,
        targetRotY,
        FEEL_TUNING.playerTurnRate * dt,
      );
      const deltaAngle =
        THREE.MathUtils.euclideanModulo(
          s.rotY - prevRotY + Math.PI,
          Math.PI * 2,
        ) - Math.PI;
      turnVel = deltaAngle / Math.max(0.004, dt);
    }

    const targetBankRoll = wallCover.active
      ? 0
      : THREE.MathUtils.clamp(
          -turnVel * FEEL_TUNING.bankResponse * Math.min(1, speedRatio + 0.15),
          -FEEL_TUNING.maxBankRollRad,
          FEEL_TUNING.maxBankRollRad,
        );
    const targetLeanPitch =
      s.skidTimer > 0
        ? FEEL_TUNING.skidLeanRad
        : s.rollTimer > 0 || wallCover.active
          ? 0
          : isSneaking
            ? FEEL_TUNING.sneakLeanRad * 0.35 * speedRatio
            : FEEL_TUNING.maxSprintLeanRad * speedRatio;

    s.bankRoll = approach(s.bankRoll, targetBankRoll, FEEL_TUNING.bankLerpRate, dt);
    s.leanPitch = approach(s.leanPitch, targetLeanPitch, FEEL_TUNING.leanLerpRate, dt);

    // Populate zero-alloc PlayerLocomotionRig for articulated skeleton
    loc.speedNorm = speedRatio;
    loc.sneakBlend = approach(
      loc.sneakBlend,
      isSneaking && !wallCover.active ? 1 : 0,
      FEEL_TUNING.poseBlendRate,
      dt,
    );
    loc.crawlBlend = approach(
      loc.crawlBlend,
      inCrawlCover ? 1 : 0,
      FEEL_TUNING.poseBlendRate * 1.35,
      dt,
    );
    loc.wallHugBlend = approach(
      loc.wallHugBlend,
      wallCover.active ? 1 : 0,
      FEEL_TUNING.poseBlendRate,
      dt,
    );
    loc.wallNormalX = wallCover.nx;
    loc.wallNormalZ = wallCover.nz;
    loc.skidBlend = approach(
      loc.skidBlend,
      s.skidTimer > 0 ? 1 : 0,
      FEEL_TUNING.poseBlendRate * 1.5,
      dt,
    );
    loc.rollProgress =
      s.rollTimer > 0
        ? 1 - s.rollTimer / Math.max(0.01, FEEL_TUNING.dodgeDurationSec)
        : 0;
    loc.actionStyle = s.actionAnimTimer > 0 ? s.actionStyle : 'none';
    loc.actionProgress =
      s.actionAnimTimer > 0
        ? 1 - Math.min(1, s.actionAnimTimer / Math.max(0.05, s.actionAnimDuration))
        : 0;
    loc.hitReactProgress = hurtProg;
    loc.hipDropY =
      loc.sneakBlend * FEEL_TUNING.crouchHipDrop +
      loc.crawlBlend * 0.34 +
      loc.skidBlend * 0.08;
    loc.pose =
      s.hitReactTimer > 0
        ? 'hurt'
        : s.rollTimer > 0
          ? 'roll'
          : s.actionAnimTimer > 0
            ? 'action'
            : s.skidTimer > 0
              ? 'skid'
              : wallCover.active
                ? 'wall_hug'
                : isSneaking
                  ? 'sneak'
                  : speedRatio > 0.72
                    ? 'run'
                    : curSpeed > 0.32
                      ? 'walk'
                      : 'idle';

    // 6. Corner-Slide Wall Assist (Anti-Snagging)
    const slideBias =
      s.rollTimer <= 0 && rawMag > 0.2
        ? computeCornerSlideAssist(
            s.px,
            s.pz,
            rawX,
            rawZ,
            stage.walls,
            isSneaking,
          )
        : slideBiasOut;
    if (rawMag <= 0.2 || s.rollTimer > 0) {
      slideBias.x = 0;
      slideBias.z = 0;
      slideBias.active = false;
    }
    s.wallSlideActive = slideBias.active;

    // 7. Conveyors & Passive Stage Gimmick Zones (STRICTLY Elevation-Aware: ground level s.py < 1.15 only!)
    let convVx = 0;
    let convVz = 0;
    const onGroundFloor = s.py < 1.15;
    const convSign = s.conveyorsReversed ? -1 : 1;
    if (onGroundFloor && stage.conveyors && stage.conveyors.length > 0) {
      for (let i = 0; i < stage.conveyors.length; i++) {
        const cb = stage.conveyors[i];
        if (
          Math.abs(s.px - cb.x) <= cb.w * 0.5 &&
          Math.abs(s.pz - cb.z) <= cb.d * 0.5
        ) {
          convVx += cb.vx * convSign;
          convVz += cb.vz * convSign;
        }
      }
    }

    s.inStatuePose = false;
    s.inSpotlightBonus = false;
    s.onVipCarpet = false;
    const gimmicks = stage.gimmicks ?? [];
    for (let i = 0; i < gimmicks.length; i++) {
      const gm = gimmicks[i];
      const gd = Math.hypot(gm.x - s.px, gm.z - s.pz);
      if (!onGroundFloor) continue;
      if (gm.kind === 'steam_vent' && steamNow && gd < 2.2) {
        inSteamHide = true;
      } else if (gm.kind === 'statue_pose' && gd < 1.6 && curSpeed < 0.35) {
        s.inStatuePose = true;
      } else if (gm.kind === 'spotlight_zone' && gd < 3.6) {
        s.inSpotlightBonus = true;
      } else if (gm.kind === 'vip_carpet' && gd < 3.0) {
        s.onVipCarpet = true;
      } else if (
        (gm.kind === 'wind_fan' ||
          gm.kind === 'sakura_whirlwind' ||
          gm.kind === 'ice_slide') &&
        gd < 2.1
      ) {
        convVz -= 4.2;
        s.speedBoostTimer = Math.max(s.speedBoostTimer, 2.0);
      } else if (gm.kind === 'rotating_stage' && gd < 2.5) {
        convVx += -(s.pz - gm.z) * 0.65;
        convVz += (s.px - gm.x) * 0.65;
      } else if (gm.kind === 'dance_tile' && gd < 1.8) {
        s.snsBuzz = Math.min(100, s.snsBuzz + dt * 14);
      } else if (gm.kind === 'spa_heal' && gd < 2.0) {
        s.spaHealAccum += dt;
        if (s.spaHealAccum >= 3.2) {
          s.spaHealAccum = 0;
          const maxH = getConfig('startingLives');
          if (!effChallenges.includes('no_damage') && s.lives < maxH) {
            s.lives += 1;
            gameAudio.playConfirmSelect();
            sink.spawnBurst(s.px, 1.3, s.pz, '#34d399', 14);
            sink.setLivesUi(s.lives);
          }
        }
      } else if (
        gm.kind === 'hydraulic_lift' &&
        gd < 1.5 &&
        s.bounceArcTimer <= 0
      ) {
        s.bounceArcTimer = 0.58;
        s.vy = 9.2;
        gameAudio.playBouncePad();
      }
    }

    if (
      onGroundFloor &&
      stage.bouncePads &&
      stage.bouncePads.length > 0 &&
      s.bounceArcTimer <= 0
    ) {
      for (let i = 0; i < stage.bouncePads.length; i++) {
        const bp = stage.bouncePads[i];
        if (Math.hypot(s.px - bp.x, s.pz - bp.z) <= bp.radius) {
          s.bounceArcTimer = 0.68;
          s.vy = 10.6;
          s.speedBoostTimer = Math.max(s.speedBoostTimer, 3.2);
          gameAudio.playBouncePad();
          sink.spawnBurst(bp.x, 0.5, bp.z, '#38bdf8', 16);
          sink.spawnPopup(
            bp.x,
            2.2,
            bp.z,
            isEn ? '🚀 ZERO-G BOOST!' : '🚀 無重力バウンス!!',
            'text-cyan-100 bg-sky-900 border-cyan-300',
          );
          break;
        }
      }
    }

    // 8. Unified Authoritative 3D Physics Step (Real Parabolic Gravity + Solid Collisions + Zero Jitter!)
    pVisual.position.set(0, 0, 0);
    if (s.bounceArcTimer > 0) {
      s.bounceArcTimer = Math.max(0, s.bounceArcTimer - dt);
    }

    const closedWalls = dungeonRt ? dungeonRt.allArchWalls : undefined;
    let nextPx = s.px;
    let nextPz = s.pz;
    let forceBodySync = false;

    if (s.springHopTimer > 0) {
      const wasStartingHop = s.springHopTimer >= 0.46;
      s.springHopTimer = Math.max(0, s.springHopTimer - dt);
      if (wasStartingHop && s.vy < 8.5) {
        s.vy = 10.8;
      }
      const hopX = THREE.MathUtils.clamp(
        s.px + s.springHopVx * dt,
        -stage.arenaHalfSize + 0.75,
        stage.arenaHalfSize - 0.75,
      );
      const hopZ = THREE.MathUtils.clamp(
        s.pz + s.springHopVz * dt,
        -stage.arenaHalfSize + 0.75,
        stage.arenaHalfSize - 0.75,
      );
      // Vault cleanly over low tables/desks/bars, but collide solidly with tall walls, pillars, lockers, crates & closed doors/shutters!
      const hitsTallStatic = stage.walls.some(
        (w) =>
          w.kind !== 'table' &&
          w.kind !== 'desk' &&
          w.h > s.py + 0.9 &&
          Math.abs(hopX - w.x) < w.w * 0.5 + 0.4 &&
          Math.abs(hopZ - w.z) < w.d * 0.5 + 0.4,
      );
      const hitsClosedArch =
        closedWalls &&
        s.py < 2.2 &&
        closedWalls.some(
          (ew) =>
            Math.abs(hopX - ew.x) < ew.w * 0.5 + 0.4 &&
            Math.abs(hopZ - ew.z) < ew.d * 0.5 + 0.4,
        );
      if (!hitsTallStatic && !hitsClosedArch) {
        nextPx = hopX;
        nextPz = hopZ;
      } else {
        s.springHopVx *= -0.2;
        s.springHopVz *= -0.2;
      }
      body.setLinvel({x: 0, y: 0, z: 0}, true);
      forceBodySync = true;
    } else {
      body.setLinvel(
        toVec3({
          x: s.vx + convVx + slideBias.x,
          y: 0,
          z: s.vz + convVz + slideBias.z,
        }),
        true,
      );
      const tPos = body.translation();
      nextPx = THREE.MathUtils.clamp(
        tPos.x,
        -stage.arenaHalfSize + 0.55,
        stage.arenaHalfSize - 0.55,
      );
      nextPz = THREE.MathUtils.clamp(
        tPos.z,
        -stage.arenaHalfSize + 0.55,
        stage.arenaHalfSize - 0.55,
      );
    }

    // 8b. P1 Multi-Story Architectural Collision (Closed Doors/Shutters, Catwalk Columns, Stair Rails & 2F Guardrails!)
    if (dungeonArch && dungeonRt) {
      const archPush = resolveDungeonArchPhysics(
        nextPx,
        nextPz,
        s.py,
        0.42,
        dungeonArch,
        dungeonRt,
      );
      if (archPush.blocked) {
        nextPx = archPush.x;
        nextPz = archPush.z;
        forceBodySync = true;
      }
    }

    // 8c. Solid Heavy Floor Fixture Colliders (Armored Safe, Breaker Cabinet, PA Desk, Cast-Iron Postbox)
    if (s.py < 1.4) {
      const solidFixtures: Array<[number, number, number]> = [
        [stage.safePos[0], stage.safePos[1], 0.92],
        [stage.breakerPos[0], stage.breakerPos[1], 0.82],
        [stage.micPos[0], stage.micPos[1], 0.88],
      ];
      for (let fi = 0; fi < solidFixtures.length; fi++) {
        const [fx, fz, minR] = solidFixtures[fi];
        const dx = nextPx - fx;
        const dz = nextPz - fz;
        const d = Math.hypot(dx, dz);
        if (d > 0.0001 && d < minR) {
          const push = minR - d;
          nextPx += (dx / d) * push;
          nextPz += (dz / d) * push;
          forceBodySync = true;
        }
      }
    }

    // 8d. Real Parabolic Gravity & Multi-Story Surface Elevation Integration (2F Catwalks, Stairs & Jump Arcs!)
    const targetFloorY = dungeonArch
      ? sampleDungeonFloorElevation(nextPx, nextPz, s.py, dungeonArch)
      : 0;
    const prevPy = s.py;
    if (s.vy > 0 || s.py > targetFloorY + 0.14) {
      // Airborne parabolic arc (bounce pad, spring vault, or 2F catwalk drop-down!)
      s.vy -= 24.0 * dt;
      s.py += s.vy * dt;
      if (s.py <= targetFloorY) {
        const impactSpeed = Math.abs(s.vy);
        s.py = targetFloorY;
        s.vy = 0;
        if (impactSpeed > 4.2) {
          gameAudio.playJumpLandingThud();
          sink.spawnBurst(nextPx, targetFloorY + 0.1, nextPz, '#e2e8f0', 10);
        }
      }
    } else {
      // Smooth grounded stair ramp / catwalk deck follow
      s.py = approach(s.py, targetFloorY, 24, dt);
      if (targetFloorY === 0 && s.py < 0.015) s.py = 0;
      s.vy = 0;
    }

    // 8e. Auto-collect nearby 3D Dungeon Master Keycards (works on 2F catwalks & ground!)
    if (dungeonArch && dungeonRt) {
      for (let ki = 0; ki < dungeonArch.keys.length; ki++) {
        const ks = dungeonArch.keys[ki];
        if (dungeonRt.collectedKeyIds.has(ks.id)) continue;
        const dXZ = Math.hypot(ks.x - nextPx, ks.z - nextPz);
        const dY = Math.abs(ks.y - s.py);
        if (dXZ < 1.35 && dY < 1.45) {
          dungeonRt.collectedKeyIds.add(ks.id);
          s.dungeonKeysCount = dungeonRt.collectedKeyIds.size;
          onArchDirty?.();
          gameAudio.playPowerupChime();
          sink.spawnBurst(ks.x, ks.y + 0.7, ks.z, '#facc15', 22);
          sink.awardScoop(
            110,
            `【🔑鍵カード入手!!】${ks.labelJa}を回収！ロックされた保安扉を解錠できるぞ！`,
            `[🔑KEYCARD FOUND!!] Picked up ${ks.labelEn}! Unlock the Security Door!`,
            'justice',
            {
              countsCombo: false,
              popupPos: [ks.x, ks.y + 1.5, ks.z],
              popupSuffix: '🔑GET!',
            },
          );
        }
      }
    }

    // 9. Solid Pushable 3D Meal Cart Barricade Physics (Cart respects doors/shutters; Player NEVER ghosts through Cart!)
    if (s.py < 1.3) {
      const cdx = s.cartX - nextPx;
      const cdz = s.cartZ - nextPz;
      const cDist = Math.hypot(cdx, cdz);
      const cartSolidRadius = 1.12;
      if (cDist < FEEL_TUNING.cartPushRadius && cDist > 0.01 && curSpeed > 0.3) {
        const pushNx = cdx / cDist;
        const pushNz = cdz / cDist;
        const cartPushMult = s.comedyDisguise === 'chef' ? 1.7 : 0.85;
        const nextCartX = THREE.MathUtils.clamp(
          s.cartX + pushNx * curSpeed * cartPushMult * dt,
          -stage.arenaHalfSize + 1.5,
          stage.arenaHalfSize - 1.5,
        );
        const nextCartZ = THREE.MathUtils.clamp(
          s.cartZ + pushNz * curSpeed * cartPushMult * dt,
          -stage.arenaHalfSize + 1.5,
          stage.arenaHalfSize - 1.5,
        );
        if (!isBlockedByWalls(nextCartX, nextCartZ, stage.walls, 0.95, closedWalls)) {
          s.cartX = nextCartX;
          s.cartZ = nextCartZ;
        }
      }
      // Solid separation so player cannot walk through the metal meal cart when cart is pinned!
      const pdx = nextPx - s.cartX;
      const pdz = nextPz - s.cartZ;
      const pCartDist = Math.hypot(pdx, pdz);
      if (pCartDist > 0.001 && pCartDist < cartSolidRadius) {
        const push = cartSolidRadius - pCartDist;
        nextPx += (pdx / pCartDist) * push;
        nextPz += (pdz / pCartDist) * push;
        forceBodySync = true;
      }
    }
    if (cartGroup) {
      cartGroup.position.set(s.cartX, 0, s.cartZ);
    }

    // 9b. Smooth Elastic Character-to-Character Separation (Player never clips straight inside standing NPCs!)
    if (s.py < 1.15 && s.rollTimer <= 0 && !s.inCrawlCover && npcs.length > 0) {
      const minCharSep = 0.68;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.mood === 'stunned') continue;
        const dx = nextPx - n.x;
        const dz = nextPz - n.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < minCharSep) {
          const push = (minCharSep - d) * 0.72;
          const candX = nextPx + (dx / d) * push;
          const candZ = nextPz + (dz / d) * push;
          if (!isBlockedByWalls(candX, candZ, stage.walls, 0.36, closedWalls)) {
            nextPx = candX;
            nextPz = candZ;
            forceBodySync = true;
          }
        }
      }
    }

    // Commit authoritative 3D coordinates to Rapier RigidBody (precision 1cm floor contact, zero floating/sinking!)
    const desiredBodyY = s.py + 0.01;
    const curBodyY = body.translation().y;
    if (forceBodySync || Math.abs(curBodyY - desiredBodyY) > 0.008) {
      body.setTranslation(
        toVec3({x: nextPx, y: desiredBodyY, z: nextPz}),
        true,
      );
    }
    s.px = nextPx;
    s.pz = nextPz;

    // 10. Visual YXZ Orientation (Heading + Lean Pitch + Turn Bank Roll) — NO head-flattening scale squash!
    // Crouch & skid posture are now driven organically by the articulated pelvis/torso/legs skeleton.
    pVisual.rotation.order = 'YXZ';
    pVisual.rotation.set(-s.leanPitch, s.rotY, s.bankRoll);
    pVisual.scale.set(1, 1, 1);
    // Keep character solidly visible during active hit-react stagger so player sees the hurt animation!
    pVisual.visible =
      s.hitReactTimer > 0 ||
      s.invulnTimer <= 0 ||
      Math.floor(s.invulnTimer * 12) % 2 === 0;

    const desiredAnim: 'idle' | 'walk' | 'run' | 'action' =
      s.actionAnimTimer > 0
        ? 'action'
        : curSpeed > baseSpeed * 0.72 && !isSneaking
          ? 'run'
          : curSpeed > 0.35
            ? 'walk'
            : 'idle';
    if (desiredAnim !== currentPlayerAnim) {
      sink.setPlayerAnim(desiredAnim);
    }
  }

  return {
    consumedAmbushForHide,
    isOnIce,
    isMakingFootstepNoise,
    inSteamHide,
    effectiveSneaking: isSneaking,
    inCrawlCover,
  };
}
