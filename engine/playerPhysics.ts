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
  rebuildClosedArchBlockers,
  resolveDungeonArchPhysics,
  sampleDungeonFloorElevation,
  sampleStairInclineForHeading,
  type DungeonArchRuntime,
  type StageDungeonArch,
} from './dungeonArch';
import type {RuntimeNpc, SimEventSink, SimRuntime} from './simTypes';
import {
  isBlockedByWalls,
  isFriendlyNpcRole,
  resolveSolidWorldCollisionXZ,
  stepAngleTowards,
} from './spatialMath';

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
 * v8.6 Physical Auto-Crawl Detector (100% Physics-Faithful!):
 *   1. UNDERNEATH CEILING LOCK (`pad = 0.34`): If the player is physically underneath a table,
 *      executive desk kneehole, or crawl_duct tunnel, keeps them crouched until fully clear so
 *      their head NEVER clips upward through the tabletop/lintel!
 *   2. AUTO-DUCK APPROACH (`leadIn = 0.92`): When walking toward the open crawl-clearance of a
 *      table, desk central kneehole (between solid side drawers), or crawl_duct mouth (between
 *      solid masonry side piers), automatically transitions into low 4-point crawl BEFORE head
 *      contact—while solid walls, pillars, lockers, crates, desk drawers & duct piers remain 100% solid!
 */
function detectLowCrawlCover(
  px: number,
  pz: number,
  dirX: number,
  dirZ: number,
  rawMag: number,
  walls: WallBox[],
  isVaulting: boolean,
): {kind: 'none' | 'table' | 'desk' | 'crawl_duct'; isAutoApproach: boolean} {
  if (isVaulting) return {kind: 'none', isAutoApproach: false};
  // Pass 1: Physically underneath ceiling (strict ceiling lock!)
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind !== 'table' && w.kind !== 'desk' && w.kind !== 'crawl_duct') {
      continue;
    }
    const pad = w.kind === 'crawl_duct' ? 0.36 : 0.34;
    if (
      Math.abs(px - w.x) < w.w * 0.5 + pad &&
      Math.abs(pz - w.z) < w.d * 0.5 + pad
    ) {
      if (w.kind === 'desk') {
        const deskPedW = Math.min(0.82, w.w * 0.23);
        const openHalfW = Math.max(0.35, w.w * 0.5 - deskPedW + 0.12);
        if (Math.abs(px - w.x) <= openHalfW) {
          return {kind: 'desk', isAutoApproach: false};
        }
        continue;
      }
      if (w.kind === 'crawl_duct') {
        const ductAlongZ = w.w >= w.d;
        const ductSpan = ductAlongZ ? w.w : w.d;
        const ductOpenHalf = Math.min(1.9, Math.max(1.42, ductSpan * 0.45)) * 0.5 + 0.1;
        const inMouth = ductAlongZ
          ? Math.abs(px - w.x) <= ductOpenHalf
          : Math.abs(pz - w.z) <= ductOpenHalf;
        if (inMouth) return {kind: 'crawl_duct', isAutoApproach: false};
        continue;
      }
      return {kind: 'table', isAutoApproach: false};
    }
  }

  // Pass 2: Seamless Auto-Duck when walking right into a crawlable table / desk kneehole / duct opening!
  if (rawMag > 0.18) {
    const nx = dirX / Math.max(0.001, rawMag);
    const nz = dirZ / Math.max(0.001, rawMag);
    const probeX = px + nx * 0.72;
    const probeZ = pz + nz * 0.72;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.kind !== 'table' && w.kind !== 'desk' && w.kind !== 'crawl_duct') {
        continue;
      }
      const leadPad = 0.36;
      if (
        Math.abs(probeX - w.x) < w.w * 0.5 + leadPad &&
        Math.abs(probeZ - w.z) < w.d * 0.5 + leadPad
      ) {
        if (w.kind === 'desk') {
          const deskPedW = Math.min(0.82, w.w * 0.23);
          const openHalfW = Math.max(0.35, w.w * 0.5 - deskPedW + 0.08);
          if (Math.abs(probeX - w.x) <= openHalfW) {
            return {kind: 'desk', isAutoApproach: true};
          }
          continue;
        }
        if (w.kind === 'crawl_duct') {
          const ductAlongZ = w.w >= w.d;
          const ductSpan = ductAlongZ ? w.w : w.d;
          const ductOpenHalf = Math.min(1.9, Math.max(1.42, ductSpan * 0.45)) * 0.5 + 0.08;
          const inMouth = ductAlongZ
            ? Math.abs(probeX - w.x) <= ductOpenHalf
            : Math.abs(probeZ - w.z) <= ductOpenHalf;
          if (inMouth) return {kind: 'crawl_duct', isAutoApproach: true};
          continue;
        }
        return {kind: 'table', isAutoApproach: true};
      }
    }
  }

  return {kind: 'none', isAutoApproach: false};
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
  smokeClouds?: Array<{x: number; z: number; timer: number}>;
  cameraOrbitYaw?: number;
  dirty?: import('./simTypes').VisualDirtyFlags;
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
    smokeClouds = [],
    cameraOrbitYaw,
    dirty,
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

  // v8.6 True Physical Auto-Crawl Check (ONLY on ground floor s.py < 0.9m & NOT vaulting over!)
  const crawlProbe =
    s.isHiding || s.py > 0.9 || s.inCardboardBox
      ? {kind: 'none' as const, isAutoApproach: false}
      : detectLowCrawlCover(
          s.px,
          s.pz,
          rawX,
          rawZ,
          rawMag,
          stage.walls,
          s.springHopTimer > 0,
        );
  // v8.7 Idea #6: Sprint-to-Slide ([Shift] tapped while sprinting -> low baseball slide right under tables!)
  if (s.slideCooldown > 0) s.slideCooldown = Math.max(0, s.slideCooldown - dt);
  const sneakJustPressed = input.isSneaking && !s.prevSneakPressed;
  s.prevSneakPressed = input.isSneaking;
  const curSpdPre = Math.hypot(s.vx, s.vz);
  const onStairForSlide = Boolean(
    dungeonArch && isPointOnStairRamp(s.px, s.pz, s.py, dungeonArch),
  );
  // v10.0 Idea #4: Parkour Vault -> Landing Instant Slide 2-Chain Turbo Boost (+80pt!)
  const isParkourChainSlide = s.vaultLandWindowTimer > 0;
  if (
    sneakJustPressed &&
    !s.isHiding &&
    !s.inCardboardBox &&
    (s.py < 0.85 || onStairForSlide) &&
    s.rollTimer <= 0 &&
    s.springHopTimer <= 0 &&
    s.slideTimer <= 0 &&
    s.slideCooldown <= 0 &&
    (curSpdPre > 4.6 || isParkourChainSlide)
  ) {
    const useDirX = curSpdPre > 0.4 ? s.vx / curSpdPre : -Math.sin(s.rotY);
    const useDirZ = curSpdPre > 0.4 ? s.vz / curSpdPre : -Math.cos(s.rotY);
    const baseChainSpd = Math.max(curSpdPre, isParkourChainSlide ? 7.6 : 4.6);
    const stairBoost = isParkourChainSlide ? 1.62 : onStairForSlide ? 1.56 : 1.42;
    const sSpd = Math.min(13.4, baseChainSpd * stairBoost);
    s.slideTimer = isParkourChainSlide ? 0.5 : onStairForSlide ? 0.52 : 0.38;
    s.fromCrawlSlide = false;
    s.slideCooldown = 1.05;
    s.slideVx = useDirX * sSpd;
    s.slideVz = useDirZ * sSpd;
    s.invulnTimer = Math.max(s.invulnTimer, 0.4);
    gameAudio.playSlideScreech();
    if (isParkourChainSlide) {
      s.vaultLandWindowTimer = 0;
      gameAudio.playPowerupChime();
      sink.awardScoop(
        80,
        '【⚡連続パルクール・スライド加速 +80pt!!】飛び越え着地からゼロ硬直で超速スライドへ連携!!',
        '[⚡PARKOUR CHAIN SLIDE +80pt!!] Chained vault landing directly into turbo slide!!',
        'justice',
        {countsCombo: false, popupPos: [s.px, s.py + 2.05, s.pz], popupSuffix: '⚡連続パルクール+80!'},
      );
    } else {
      sink.spawnPopup(
        s.px,
        s.py + 1.9,
        s.pz,
        onStairForSlide
          ? isEn
            ? '⚡ STAIR RAIL SLIDE!!'
            : '⚡ 階段スライディング降下!!'
          : isEn
            ? '👟 POWER SLIDE!!'
            : '👟 低空スライディング!!',
        onStairForSlide
          ? 'text-amber-100 bg-indigo-950 border-amber-300'
          : 'text-sky-100 bg-slate-900 border-sky-300',
      );
    }
    sink.onHapticPulse(isParkourChainSlide ? [18, 10, 22] : 16);
    sink.spawnBurst(
      s.px,
      s.py + 0.18,
      s.pz,
      isParkourChainSlide || onStairForSlide ? '#facc15' : '#e2e8f0',
      isParkourChainSlide || onStairForSlide ? 18 : 12,
    );
  }
  const isSliding = s.slideTimer > 0;
  if (!isSliding && s.fromCrawlSlide) {
    s.fromCrawlSlide = false;
  }
  if (isSliding) {
    s.slideTimer = Math.max(0, s.slideTimer - dt);
    // v9.3 Idea #4: High-speed Stair Ramp Descent Slide Sparks & Momentum!
    if (onStairForSlide && s.py > 0.15) {
      const curSpdSt = Math.hypot(s.slideVx, s.slideVz);
      if (curSpdSt > 1.2 && curSpdSt < 13.4) {
        const stBoost = Math.min(13.4, curSpdSt * (1 + dt * 1.9)) / curSpdSt;
        s.slideVx *= stBoost;
        s.slideVz *= stBoost;
      }
      if (Math.random() < 0.75) {
        sink.spawnBurst(s.px, s.py + 0.16, s.pz, '#fde047', 3);
      }
    }
    // v9.2 Idea #6: Hydro-Slide Splash Boost when sliding across a water puddle!
    const onPuddleSlide =
      s.py < 0.85 &&
      s.puddles.some((pd) => Math.hypot(s.px - pd.x, s.pz - pd.z) < pd.r + 0.55);
    if (onPuddleSlide) {
      const curSpdSl = Math.hypot(s.slideVx, s.slideVz);
      if (curSpdSl > 1.5 && curSpdSl < 13.0) {
        const boost = Math.min(13.2, curSpdSl * (1 + dt * 2.2)) / curSpdSl;
        s.slideVx *= boost;
        s.slideVz *= boost;
      }
      s.slideTimer = Math.max(s.slideTimer, 0.24);
      if (s.wetShoesTimer < 5.2) {
        s.wetShoesTimer = 6.5;
        gameAudio.playWaterSplash();
        sink.spawnBurst(s.px, 0.22, s.pz, '#38bdf8', 14);
        sink.spawnPopup(
          s.px,
          1.95,
          s.pz,
          isEn ? '🌊 HYDRO SUPER-SLIDE!!' : '🌊 ハイドロ超滑走!!',
          'text-cyan-100 bg-sky-900 border-cyan-300',
        );
      } else if (Math.random() < 0.75) {
        sink.spawnBurst(s.px, 0.16, s.pz, '#7dd3fc', 3);
      }
    } else if (Math.random() < 0.65) {
      sink.spawnBurst(s.px, 0.14, s.pz, '#cbd5e1', 2);
    }
    // v8.8 Idea #4: Sprint-to-Slide Low Sweep-Kick Trip Combo against guard legs!
    if (!effChallenges.includes('romance_only') && npcs.length > 0) {
      for (let si = 0; si < npcs.length; si++) {
        const g = npcs[si];
        if (
          g.hiddenInLocker ||
          g.mood === 'stunned' ||
          Math.abs(g.y - s.py) > 1.15 ||
          isFriendlyNpcRole(g.spec.role)
        ) {
          continue;
        }
        const gd = Math.hypot(g.x - s.px, g.z - s.pz);
        if (gd < 1.28) {
          g.mood = 'stunned';
          g.koHp = 0;
          g.moodTimer = 10.0;
          g.detectGauge = 0;
          g.partnerId = null;
          g.hatDetached = true;
          g.reactionKind = 'banana_wipeout';
          g.reactionDuration = 1.45;
          g.reactionTimer = 1.45;
          const kx = (g.x - s.px) / Math.max(0.1, gd);
          const kz = (g.z - s.pz) / Math.max(0.1, gd);
          g.knockbackVx = kx * 9.6;
          g.knockbackVz = kz * 9.6;
          g.hitStaggerTimer = 0.52;
          g.bowlingSpinVel = 24;
          if (dirty) dirty.moodsDirty = true;
          s.ambushCount += 1;
          s.hitstopTimer = Math.max(s.hitstopTimer, 0.068);
          s.shakeTimer = Math.max(s.shakeTimer, 0.26);
          s.cameraTrauma = Math.max(s.cameraTrauma, 0.54);
          gameAudio.playMeleePunch();
          sink.onHapticPulse([24, 14, 32]);
          sink.onSpeedlineFlash?.('ambush');
          sink.spawnBurst(g.x, 0.45, g.z, '#38bdf8', 18);
          sink.spawnBurst(g.x, 1.5, g.z, '#facc15', 14);
          sink.spawnFlyingProp({
            kind: g.spec.role === 'director' ? 'director_cap' : 'guard_cap',
            color: g.spec.clothesColor,
            x: g.x,
            y: 1.9,
            z: g.z,
            dirX: kx,
            dirZ: kz,
            power: 1.15,
          });
          sink.spawnDialogue(
            g.x,
            2.85,
            g.z,
            '「うわっ!! 低空スライディングで足元すくわれたぁ👟💥」',
            '"WHOA!! SWEPT RIGHT OFF MY FEET BY A POWER SLIDE 👟💥"',
            'bg-sky-100 text-slate-950 border-sky-500',
          );
          // v9.9 Idea #4: Under-Table Ninja Pop-Out Slide Leg Sweep Upgrade (+220pt!!)
          const isCrawlPopOut = s.fromCrawlSlide;
          if (isCrawlPopOut) {
            s.fromCrawlSlide = false;
            gameAudio.playGoldenShotFanfare();
            sink.spawnBurst(g.x, 1.0, g.z, '#fde047', 16);
          }
          sink.awardScoop(
            isCrawlPopOut ? 220 : 180,
            isCrawlPopOut
              ? `【🥷机下飛び出し足払い +220pt!!】テーブル下からの電光石火スライドで${g.spec.name}を華麗に転倒KO!!`
              : `【👟スライディング足払いKO!!】低空スライディングで${g.spec.name}の足元をすくい帽子ごと大転倒!!`,
            isCrawlPopOut
              ? `[🥷UNDER-TABLE POP-OUT SWEEP +220pt!!] Slid straight from under the table to trip ${g.spec.nameEn}!!`
              : `[👟POWER SLIDE SWEEP KO!!] Tripped ${g.spec.nameEn} off their feet & sent their cap flying!!`,
            'ambush',
            {
              alignmentDelta: -10,
              majorFlash: true,
              popupPos: [g.x, 2.4, g.z],
              popupSuffix: isCrawlPopOut ? '🥷机下足払い+220!' : '👟足払いKO!',
            },
          );
          sink.checkStageMissionComplete();
          break;
        }
      }
    }
  }

  const lowCoverKind = crawlProbe.kind;
  const inCrawlCover = lowCoverKind !== 'none' || isSliding;
  const wasInCrawl = s.inCrawlCover;
  const isSneaking = input.isSneaking || inCrawlCover;
  s.inCrawlCover = inCrawlCover;
  s.crawlCoverKind = lowCoverKind;
  if (inCrawlCover && !wasInCrawl && !isSliding) {
    // Tactile soft duck puff when smoothly dropping down to crawl under a table/duct!
    sink.spawnBurst(s.px, 0.22, s.pz, '#94a3b8', 5);
    if (lowCoverKind === 'crawl_duct') {
      gameAudio.playDuctEcho();
      s.ductEchoTimer = 0.65;
    }
  }
  // v9.8 Idea #8: Hollow metallic air-duct resonance while crawling inside a ventilation duct!
  if (lowCoverKind === 'crawl_duct' && rawMag > 0.15) {
    s.ductEchoTimer -= dt;
    if (s.ductEchoTimer <= 0) {
      s.ductEchoTimer = 0.62;
      gameAudio.playDuctEcho();
    }
  }

  if (s.skidTimer > 0) s.skidTimer = Math.max(0, s.skidTimer - dt);
  if (s.skidCooldown > 0) s.skidCooldown = Math.max(0, s.skidCooldown - dt);
  // Wave 3 #8: Auto-hoist dropped hanging sign back up after 18s so trap is reusable!
  if (s.hangingSignDropped && s.hangingSignResetTimer > 0) {
    s.hangingSignResetTimer = Math.max(0, s.hangingSignResetTimer - dt);
    if (s.hangingSignResetTimer <= 0) {
      s.hangingSignDropped = false;
    }
  }
  // Wave 3 #8: High-Speed 2F Zipline Glide Override!
  if (s.ziplineActive) {
    s.ziplineProgress = Math.min(1, s.ziplineProgress + dt / 1.12);
    const t = s.ziplineProgress;
    const smoothT = t * t * (3 - 2 * t);
    const [sx, sy, sz] = s.ziplineStart;
    const [ex, ey, ez] = s.ziplineEnd;
    const sag = Math.sin(t * Math.PI) * 0.34;
    s.px = THREE.MathUtils.lerp(sx, ex, smoothT);
    s.py = THREE.MathUtils.lerp(sy, ey, smoothT) - sag;
    s.pz = THREE.MathUtils.lerp(sz, ez, smoothT);
    s.vx = 0;
    s.vz = 0;
    s.vy = 0;
    s.rotY = Math.atan2(ex - sx, ez - sz) + Math.PI;
    s.invulnTimer = Math.max(s.invulnTimer, 0.25);
    body.setLinvel({x: 0, y: 0, z: 0}, true);
    body.setTranslation(toVec3({x: s.px, y: s.py + 0.01, z: s.pz}), true);
    pVisual.visible = true;
    pVisual.rotation.order = 'YXZ';
    pVisual.rotation.set(-0.22, s.rotY, 0);
    if (Math.random() < 0.65) {
      sink.spawnBurst(s.px, s.py + 1.85, s.pz, '#38bdf8', 2);
    }
    if (s.ziplineProgress >= 1) {
      s.ziplineActive = false;
      s.py = ey;
      gameAudio.playJumpLandingThud();
      sink.spawnBurst(s.px, s.py + 0.25, s.pz, '#7dd3fc', 12);
    }
    return {
      consumedAmbushForHide: false,
      isOnIce: false,
      isMakingFootstepNoise: false,
      inSteamHide: false,
      effectiveSneaking: false,
      inCrawlCover: false,
    };
  }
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
      gameAudio.playLockerLatch(false);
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
      (s.speedBoostTimer > 0 ? 1.24 : 1.0) *
      (s.smokeDashTimer > 0 ? 1.25 : 1.0);
    const sneakBonus = 1 + upgrades.sneak_shoes * 0.12;
    const onStairNow =
      dungeonArch && isPointOnStairRamp(s.px, s.pz, s.py, dungeonArch);
    const inclineMult = onStairNow ? 0.88 : 1.0;
    const dragMult = s.draggingNpcId ? 0.72 : 1.0;
    const maxSpeed =
      (s.inCardboardBox
        ? baseSpeed * FEEL_TUNING.cardboardSpeedRatio
        : isSneaking && !input.isSoftAnalogCreep
          ? baseSpeed * getConfig('sneakSpeedRatio') * sneakBonus
          : baseSpeed) *
      inclineMult *
      dragMult;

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
    } else if (isSliding) {
      const slideDrag = Math.max(0, 1 - dt * 1.65);
      s.slideVx *= slideDrag;
      s.slideVz *= slideDrag;
      s.vx = s.slideVx;
      s.vz = s.slideVz;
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

    // v9.7 Idea #6: CO2 / Rose Smoke-Screen Dash/Slide Speed Boost (+25% speed for 3.0s!)
    if (
      smokeClouds.length > 0 &&
      (isSliding || curSpeed > baseSpeed * 0.65) &&
      smokeClouds.some((sm) => Math.hypot(sm.x - s.px, sm.z - s.pz) < 3.4)
    ) {
      const freshSmokeDash = s.smokeDashTimer < 0.8;
      s.smokeDashTimer = 3.0;
      if (freshSmokeDash) {
        gameAudio.playDodgeWhoosh();
        sink.spawnBurst(s.px, s.py + 0.9, s.pz, '#f8fafc', 16);
        sink.spawnPopup(
          s.px,
          s.py + 2.15,
          s.pz,
          isEn ? '💨 SMOKE DASH BOOST +25%!!' : '💨 白煙ダッシュ加速 +25%!!',
          'text-cyan-100 bg-slate-900 border-cyan-300',
        );
      }
    }
    if (s.smokeDashTimer > 0 && curSpeed > 1.2 && Math.random() < 0.55) {
      sink.spawnBurst(s.px, s.py + 0.45, s.pz, '#e2e8f0', 2);
    }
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
          // v9.2 Idea #9: Surface-Specific 3D Footstep Foley (2F Metal / Water Puddle / Wood / Stone!)
          const steppingWater =
            s.py < 0.85 &&
            s.puddles.some((pd) => Math.hypot(footX - pd.x, footZ - pd.z) < pd.r);
          if (s.py > 1.25) {
            gameAudio.playFootstepMetal();
          } else if (steppingWater) {
            gameAudio.playWaterSplash();
          } else if (WOOD_FLOOR_TYPES.has(stage.floorType)) {
            gameAudio.playFootstepWood();
          } else {
            gameAudio.playFootstepStone();
          }
          sink.spawnBurst(
            footX,
            s.py + 0.1,
            footZ,
            steppingWater ? '#38bdf8' : isOnIce ? '#e0f2fe' : '#cbd5e1',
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
    // v9.7 Idea #3: Wall-Hug Cover primes the 3.5s Quick Corner-Ambush KO Window!
    if (wallCover.active) {
      s.wallCornerAmbushTimer = Math.max(s.wallCornerAmbushTimer, 3.5);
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

    // Idea #8: Stair-Step IK Incline & Smooth Upper-Body Aim Offset toward active NPC or Camera Heading!
    const rawIncline = dungeonArch
      ? sampleStairInclineForHeading(s.px, s.pz, s.py, s.rotY, dungeonArch)
      : 0;
    loc.stairIncline = approach(loc.stairIncline, rawIncline, 14, dt);

    let desiredAimYaw = 0;
    if (!wallCover.active && !inCrawlCover && s.rollTimer <= 0 && s.actionAnimTimer <= 0) {
      // Priority 1: subtly turn upper body toward nearest alert/nearby NPC in front 140° arc
      let bestFocusDist = 5.2;
      let focusAngle: number | null = null;
      for (let ni = 0; ni < npcs.length; ni++) {
        const n = npcs[ni];
        if (n.mood === 'stunned' || Math.abs(n.y - s.py) > 1.8) continue;
        const dx = n.x - s.px;
        const dz = n.z - s.pz;
        const d = Math.hypot(dx, dz);
        if (d > 0.35 && d < bestFocusDist) {
          const toNpcRotY = Math.atan2(dx, dz) + Math.PI;
          const rel =
            THREE.MathUtils.euclideanModulo(toNpcRotY - s.rotY + Math.PI, Math.PI * 2) -
            Math.PI;
          if (Math.abs(rel) < 1.25) {
            bestFocusDist = d;
            focusAngle = rel;
          }
        }
      }
      if (focusAngle !== null) {
        desiredAimYaw = THREE.MathUtils.clamp(focusAngle * 0.42, -0.44, 0.44);
      } else if (cameraOrbitYaw !== undefined && curSpeed > 0.35) {
        // Priority 2: natural subtle upper-body Aim Offset toward shoulder-cam view direction while strafing!
        const relCam =
          THREE.MathUtils.euclideanModulo(
            cameraOrbitYaw - s.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        if (Math.abs(relCam) < 1.35) {
          desiredAimYaw = THREE.MathUtils.clamp(relCam * 0.28, -0.34, 0.34);
        }
      }
    }
    loc.aimYawOffset = approach(loc.aimYawOffset, desiredAimYaw, 8.5, dt);

    loc.hipDropY =
      loc.sneakBlend * FEEL_TUNING.crouchHipDrop +
      loc.crawlBlend * 0.34 +
      loc.skidBlend * 0.08 +
      Math.max(0, -loc.stairIncline) * 0.06;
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
      if (s.springHopTimer <= 0) {
        // v10.0 Idea #4: Open 0.85s Zero-Lag Landing Window for Parkour Chain Slide!
        s.vaultLandWindowTimer = 0.85;
      }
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
      // v9.4 Idea #4: Stylish Overhead Guard Parkour Leap Bonus (+120pt + micro slow-mo!)
      if (!s.vaultLeapAwarded && s.py > 0.55 && npcs.length > 0) {
        for (let vi = 0; vi < npcs.length; vi++) {
          const gn = npcs[vi];
          if (gn.hiddenInLocker || isFriendlyNpcRole(gn.spec.role)) continue;
          if (Math.hypot(gn.x - nextPx, gn.z - nextPz) < 1.85) {
            s.vaultLeapAwarded = true;
            s.slowMoTimer = Math.max(s.slowMoTimer, 0.16);
            gameAudio.playPowerupChime();
            sink.onHapticPulse([18, 12, 24]);
            sink.spawnBurst(nextPx, s.py + 0.35, nextPz, '#34d399', 16);
            sink.spawnBurst(nextPx, s.py + 0.65, nextPz, '#fde047', 12);
            sink.awardScoop(
              120,
              `【🦅頭上リープ回避 +120pt!!】${gn.spec.name}の頭上を華麗なパルクール跳躍でかわした!!`,
              `[🦅OVERHEAD PARKOUR LEAP +120pt!!] Vaulted stylishly right over ${gn.spec.nameEn}!!`,
              'justice',
              {
                alignmentDelta: +5,
                popupPos: [nextPx, s.py + 2.2, nextPz],
                popupSuffix: '🦅頭上リープ+120!',
              },
            );
            break;
          }
        }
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

    // 8b-pre. v8.5 Idea #4: Dodge Roll [V] Door-Bash Tackle!
    // Rolling straight into a closed unlocked door slams it wide open & launches guards behind it!
    if (s.rollTimer > 0 && s.py < 1.2 && dungeonArch && dungeonRt) {
      for (let di = 0; di < dungeonArch.doors.length; di++) {
        const dr = dungeonArch.doors[di];
        if (dungeonRt.openDoorIds.has(dr.id)) continue;
        const canBash = !dr.locked || dungeonRt.unlockedDoorIds.has(dr.id);
        if (!canBash) continue;
        if (Math.hypot(dr.x - nextPx, dr.z - nextPz) < 1.55) {
          dungeonRt.openDoorIds.add(dr.id);
          rebuildClosedArchBlockers(dungeonArch, dungeonRt);
          onArchDirty?.();
          // v9.6 Idea #7: Open 4.5s Door-Bash -> Surprise Doorway Love Confession Combo Window!
          s.doorBashTimer = 4.5;
          s.shakeTimer = Math.max(s.shakeTimer, 0.28);
          s.cameraTrauma = Math.max(s.cameraTrauma, 0.6);
          gameAudio.playDoorBash();
          sink.onHapticPulse([30, 15, 35]);
          sink.onSpeedlineFlash?.('ambush');
          sink.spawnBurst(dr.x, 1.35, dr.z, '#fbbf24', 24);
          let bashedGuards = 0;
          for (let ni = 0; ni < npcs.length; ni++) {
            const g = npcs[ni];
            if (
              g.hiddenInLocker ||
              g.mood === 'stunned' ||
              g.y > 1.2 ||
              isFriendlyNpcRole(g.spec.role)
            ) {
              continue;
            }
            const gd = Math.hypot(g.x - dr.x, g.z - dr.z);
            if (gd < 3.4) {
              g.mood = 'stunned';
              g.koHp = 0;
              g.moodTimer = 10.5;
              g.detectGauge = 0;
              const nx = (g.x - s.px) / Math.max(0.1, Math.hypot(g.x - s.px, g.z - s.pz));
              const nz = (g.z - s.pz) / Math.max(0.1, Math.hypot(g.x - s.px, g.z - s.pz));
              g.knockbackVx = nx * 11.5;
              g.knockbackVz = nz * 11.5;
              g.hitStaggerTimer = 0.58;
              g.bowlingSpinVel = 22;
              if (dirty) dirty.moodsDirty = true;
              bashedGuards++;
              sink.spawnBurst(g.x, 1.5, g.z, '#facc15', 16);
              sink.spawnDialogue(
                g.x,
                2.85,
                g.z,
                '「バァン!! 扉ごと吹っ飛ばされたぁぁ🚪💥」',
                '"WHAM!! DOOR BASHED RIGHT IN MY FACE 🚪💥"',
                'bg-amber-100 text-red-950 border-red-500',
              );
            }
          }
          sink.awardScoop(
            bashedGuards > 0 ? 180 + bashedGuards * 80 : 90,
            bashedGuards > 0
              ? `【🚪ドア蹴破りタックルKO!!】回避ダイブで扉を吹き飛ばし看守${bashedGuards}人を一撃KO!!`
              : '【🚪華麗ドア蹴破り!!】回避ダイブで保安扉を一気にブチ開けた！+90pt',
            bashedGuards > 0
              ? `[🚪DOOR BASH KO!!] Slammed the door open into ${bashedGuards} guard(s)!!`
              : '[🚪DOOR BASH!!] Kicked the security door wide open mid-roll! +90pt',
            'ambush',
            {
              majorFlash: bashedGuards > 0,
              popupPos: [dr.x, 2.35, dr.z],
              popupSuffix: bashedGuards > 0 ? '🚪💥KO!' : '🚪バァン!',
            },
          );
          break;
        }
      }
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

          // Idea #4: 2F Catwalk Aerial Drop-Down Ambush Takedown ("空からの奇襲!!")
          if (
            impactSpeed > 7.4 &&
            !effChallenges.includes('romance_only') &&
            npcs.length > 0
          ) {
            let victim: RuntimeNpc | null = null;
            let bestVD = 2.45;
            for (let vi = 0; vi < npcs.length; vi++) {
              const cand = npcs[vi];
              if (
                cand.mood === 'stunned' ||
                isFriendlyNpcRole(cand.spec.role) ||
                Math.abs(cand.y - targetFloorY) > 1.2
              ) {
                continue;
              }
              const d = Math.hypot(cand.x - nextPx, cand.z - nextPz);
              if (d < bestVD) {
                bestVD = d;
                victim = cand;
              }
            }
            if (victim) {
              victim.mood = 'stunned';
              victim.koHp = 0;
              victim.moodTimer = 14.0;
              victim.detectGauge = 0;
              victim.partnerId = null;
              victim.hatDetached = true;
              victim.reactionKind = 'hat_shock';
              victim.reactionTimer = 1.4;
              if (dirty) dirty.moodsDirty = true;
              s.ambushCount += 1;
              s.hitstopTimer = Math.max(s.hitstopTimer, 0.085);
              s.shakeTimer = Math.max(s.shakeTimer, 0.34);
              s.cameraTrauma = Math.max(s.cameraTrauma, 0.78);
              s.cameraPunch = Math.max(s.cameraPunch, 0.48);
              s.actionStyle = 'roundhouse_kick';
              s.actionAnimDuration = 0.4;
              s.actionAnimTimer = 0.4;
              gameAudio.playMeleePunch();
              gameAudio.playPowerupChime();
              sink.onHapticPulse([35, 20, 45]);
              sink.spawnBurst(victim.x, targetFloorY + 1.1, victim.z, '#facc15', 26);
              sink.spawnBurst(victim.x, targetFloorY + 0.4, victim.z, '#38bdf8', 18);
              sink.spawnFlyingProp({
                kind:
                  victim.spec.role === 'director'
                    ? 'director_cap'
                    : victim.spec.role === 'rival_paparazzi'
                      ? 'press_camera'
                      : 'guard_cap',
                color: victim.spec.clothesColor,
                x: victim.x,
                y: targetFloorY + 1.9,
                z: victim.z,
                power: 1.3,
              });
              sink.spawnDialogue(
                victim.x,
                targetFloorY + 2.8,
                victim.z,
                '「ぎゃっ!! 上の2階キャットウォークから降ってきたぁ!! 🦅💥」',
                '"GAH!! DROPPED RIGHT ON ME FROM THE 2F CATWALK!! 🦅💥"',
                'bg-amber-100 text-red-950 border-red-500',
              );
              sink.awardScoop(
                320,
                `【🦅空からの奇襲KO!!】2階キャットウォークから${victim.spec.name}の頭上へダイブ一撃気絶＋320pt!!`,
                `[🦅AERIAL DROP TAKEDOWN!!] Dove from the 2F Catwalk onto ${victim.spec.nameEn} for an instant KO +320pt!!`,
                'ambush',
                {
                  alignmentDelta: -14,
                  majorFlash: true,
                  cardId: 'phantom_heist',
                  popupPos: [victim.x, targetFloorY + 2.5, victim.z],
                  popupSuffix: '🦅空中KO!!',
                },
              );
              sink.checkStageMissionComplete();
            }
          }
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

    // 9c. v8.2 Authoritative Final Zero-Penetration World Collision Pass (Walls, Lockers, Tables, Watchtowers, Piano, Closed Doors!)
    if (s.py < 1.35) {
      const solidFix = resolveSolidWorldCollisionXZ({
        x: nextPx,
        z: nextPz,
        radius: 0.42,
        stage,
        extraWalls: closedWalls,
        allowCrawlUnder: isSneaking || inCrawlCover,
      });
      if (solidFix.pushed) {
        nextPx = solidFix.x;
        nextPz = solidFix.z;
        forceBodySync = true;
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

    // Wave 1 #1: Tow dragged KO'd guard smoothly behind player (wall-safe!)
    if (s.draggingNpcId) {
      const dragged = npcs.find((n) => n.spec.id === s.draggingNpcId) ?? null;
      if (
        !dragged ||
        dragged.mood !== 'stunned' ||
        dragged.hiddenInLocker ||
        s.isHiding
      ) {
        s.draggingNpcId = null;
      } else {
        // Keep knocked-out guard from waking up while being dragged
        dragged.moodTimer = Math.max(dragged.moodTimer, 4.0);
        const backX = s.px + Math.sin(s.rotY) * 1.08;
        const backZ = s.pz + Math.cos(s.rotY) * 1.08;
        if (!isBlockedByWalls(backX, backZ, stage.walls, 0.38, closedWalls)) {
          dragged.x = approach(dragged.x, backX, 14, dt);
          dragged.z = approach(dragged.z, backZ, 14, dt);
        } else {
          dragged.x = approach(dragged.x, s.px, 10, dt);
          dragged.z = approach(dragged.z, s.pz, 10, dt);
        }
        dragged.y = s.py;
        dragged.rotY = s.rotY;
        if (dragged.groupRef) {
          dragged.groupRef.position.set(dragged.x, dragged.y, dragged.z);
          dragged.groupRef.rotation.y = dragged.rotY;
        }
      }
    }

    // Wave 1 #4: Water Puddles & Wet Shoe Footprints (bypassed by sneaking/crawling or Janitor mop disguise!)
    if (s.wetShoesTimer > 0) {
      s.wetShoesTimer = Math.max(0, s.wetShoesTimer - dt);
    }
    if (
      onGroundFloor &&
      !isSneaking &&
      !inCrawlCover &&
      s.comedyDisguise !== 'janitor' &&
      s.puddles.length > 0
    ) {
      for (let pi = 0; pi < s.puddles.length; pi++) {
        const pd = s.puddles[pi];
        if (Math.hypot(s.px - pd.x, s.pz - pd.z) < pd.r) {
          if (s.wetShoesTimer < 4.5 && curSpeed > 0.5) {
            gameAudio.playWaterSplash();
            sink.spawnBurst(s.px, 0.16, s.pz, '#38bdf8', 7);
          }
          s.wetShoesTimer = 6.5;
          break;
        }
      }
    }
    if (onGroundFloor && s.wetShoesTimer > 0 && curSpeed > 0.55) {
      s.wetFootprintDist += curSpeed * dt;
      if (s.wetFootprintDist >= 0.85) {
        s.wetFootprintDist = 0;
        const side: -1 | 1 = s.wetFootprints.length % 2 === 0 ? 1 : -1;
        const rx = Math.cos(s.rotY) * side * 0.16;
        const rz = -Math.sin(s.rotY) * side * 0.16;
        if (s.wetFootprints.length >= 16) s.wetFootprints.shift();
        s.wetFootprints.push({
          x: s.px + rx,
          z: s.pz + rz,
          rotY: s.rotY,
          age: 0,
          maxAge: 9.5,
          side,
        });
      }
    }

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
