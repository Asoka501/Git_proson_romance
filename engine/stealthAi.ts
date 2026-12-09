/**
 * Milestone 0 / Sprint 0.1 — Items #13 & #14
 * Stealth AI Engine:
 * - 360° Rotating Security Searchlight Cameras
 * - Humanoid NPCs (Patrol, Boss Specials, Rival Paparazzi, Allies, Jealousy, Rumors, Chase, Chaos Triggers)
 * - Guard Dogs (Snack Lure, Disguise-Piercing Sniff, Ghost Strict Fail, Chase)
 * - Roaming Companion Animals (Cat Mike, Chicken Kokekko Stampede, Royal Horse Prince)
 */
import * as THREE from 'three';
import {getConfig} from '../constants';
import type {
  ChallengeModifierId,
  DifficultyMode,
  DirectiveCardId,
  Lang,
  PlayMode,
  StageDefinition,
  WallBox,
  WeatherPreset,
} from '../types';
import {gameAudio} from '../utils/helper';
import {FEEL_TUNING} from './feelTuning';
import type {FlyingPropRuntime} from './flyingProps';
import type {
  FrameTelemetry,
  GadgetEntityPools,
  RuntimeCamera,
  RuntimeDog,
  RuntimeHolo,
  RuntimeLure,
  RuntimeDecoy,
  RuntimeNpc,
  SimEventSink,
  SimRuntime,
  VisualDirtyFlags,
} from './simTypes';

export function emitSoundWave(
  s: SimRuntime,
  x: number,
  z: number,
  maxR: number,
  color = '#fbbf24',
  duration = 0.72,
): void {
  if (s.soundWaves.length >= 10) s.soundWaves.shift();
  s.soundWaves.push({
    id: s.nextSoundWaveId++,
    x,
    z,
    maxR,
    age: 0,
    duration,
    color,
  });
}
import {
  sampleDungeonFloorElevation,
  type DungeonArchRuntime,
  type StageDungeonArch,
} from './dungeonArch';
import {
  findCoverInspectSpot,
  getStageNavGrid,
  stepAgentAlongNavPath,
  stepAgentMultiStory,
} from './navGrid';
import {
  evaluateNpcVisionSensorDetailed,
  hasLineOfSight,
  isBlockedByWalls,
  isFriendlyNpcRole,
  npcDisplayName,
  stepAngleTowards,
} from './spatialMath';
import {updateOccludedVisionCone} from './visionConeRaycast';

// Lightweight 30Hz staggered vision-cone update counter (cuts raycast CPU by ~50% with zero gameplay loss!)
let visionConeFrameTick = 0;

function isSearchableCoverKind(kind: StageDefinition['walls'][number]['kind']): boolean {
  return (
    kind === 'table' ||
    kind === 'desk' ||
    kind === 'crawl_duct' ||
    kind === 'locker' ||
    kind === 'crate'
  );
}

function findNearestSearchableCover(
  stage: StageDefinition,
  refX: number,
  refZ: number,
  maxDist = 4.2,
): StageDefinition['walls'][number] | null {
  let best: StageDefinition['walls'][number] | null = null;
  let bestD = maxDist;
  for (let i = 0; i < stage.walls.length; i++) {
    const w = stage.walls[i];
    if (!isSearchableCoverKind(w.kind)) continue;
    const dx = Math.max(0, Math.abs(refX - w.x) - w.w * 0.5);
    const dz = Math.max(0, Math.abs(refZ - w.z) - w.d * 0.5);
    const d = Math.hypot(dx, dz);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

export function stepRoamingAnimals(params: {
  dt: number;
  elapsedTime: number;
  s: SimRuntime;
  stage: StageDefinition;
  npcs: RuntimeNpc[];
  mascotCat: THREE.Group | null;
  chicken: THREE.Group | null;
  horse: THREE.Group | null;
  visualSfxOn: boolean;
  dirty: VisualDirtyFlags;
  sink: SimEventSink;
}): void {
  const {
    dt,
    elapsedTime,
    s,
    stage,
    npcs,
    mascotCat,
    chicken,
    horse,
    visualSfxOn,
    dirty,
    sink,
  } = params;

  // 1. Royal Horse Prince
  if (stage.hasRoyalHorse) {
    const hAng = elapsedTime * 0.32 + 0.8;
    const hRad = Math.min(7.5, stage.arenaHalfSize * 0.48);
    const nextHX = Math.cos(hAng) * hRad;
    const nextHZ = Math.sin(hAng) * hRad - 1.2;
    if (!isBlockedByWalls(nextHX, nextHZ, stage.walls, 0.7)) {
      s.horseRotY = Math.atan2(nextHX - s.horseX, nextHZ - s.horseZ) + Math.PI;
      s.horseX = nextHX;
      s.horseZ = nextHZ;
    }
    if (horse) {
      horse.position.set(s.horseX, 0, s.horseZ);
      horse.rotation.y = s.horseRotY;
    }
  }

  // 2. Stray Mascot Cat Mike
  const catAng = elapsedTime * 0.42 + stage.level;
  const catRad = Math.min(6.2, stage.arenaHalfSize * 0.42);
  const nextCatX = Math.cos(catAng) * catRad;
  const nextCatZ = Math.sin(catAng * 0.85) * catRad + 2.5;
  if (!isBlockedByWalls(nextCatX, nextCatZ, stage.walls, 0.5)) {
    s.catRotY = Math.atan2(nextCatX - s.catX, nextCatZ - s.catZ) + Math.PI;
    s.catX = nextCatX;
    s.catZ = nextCatZ;
  }
  if (mascotCat) {
    mascotCat.position.set(s.catX, 0, s.catZ);
    mascotCat.rotation.y = s.catRotY;
  }

  // 3. Stray Chicken Kokekko
  if (s.chickenPanicTimer > 0) {
    s.chickenPanicTimer = Math.max(0, s.chickenPanicTimer - dt);
    const nextCX = s.chickenX + s.chickenDirX * 8.6 * dt;
    const nextCZ = s.chickenZ + s.chickenDirZ * 8.6 * dt;
    if (
      Math.abs(nextCX) > stage.arenaHalfSize - 1.5 ||
      Math.abs(nextCZ) > stage.arenaHalfSize - 1.5 ||
      isBlockedByWalls(nextCX, nextCZ, stage.walls, 0.45)
    ) {
      const bounceAng = Math.random() * Math.PI * 2;
      s.chickenDirX = Math.cos(bounceAng);
      s.chickenDirZ = Math.sin(bounceAng);
    } else {
      s.chickenX = nextCX;
      s.chickenZ = nextCZ;
    }
    s.chickenRotY = Math.atan2(s.chickenDirX, s.chickenDirZ) + Math.PI;
    if (Math.random() < 0.35) {
      sink.spawnBurst(s.chickenX, 0.7, s.chickenZ, '#fef9c3', 2);
    }
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.mood === 'stunned' ||
        n.spec.role === 'informant' ||
        n.spec.role === 'junior_reporter'
      ) {
        continue;
      }
      if (Math.hypot(n.x - s.chickenX, n.z - s.chickenZ) < 1.55) {
        n.mood = 'stunned';
        n.moodTimer = 7.5;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        sink.bumpMvp(n.spec.id, n.spec.name, n.spec.nameEn, n.spec.role);
        gameAudio.playChickenCluck();
        sink.spawnBurst(n.x, 1.4, n.z, '#fef08a', 14);
        sink.spawnDialogue(
          n.x,
          2.7,
          n.z,
          '「うわっニワトリが突進してきたぁ🐔!!」',
          '"WHOA!! RUNAWAY CHICKEN STAMPEDE 🐔!!"',
          'bg-amber-100 text-stone-950 border-amber-500',
        );
        sink.onAchievementEvent('chicken_commander');
        sink.awardScoop(
          180,
          `【🐔コケッコ爆走パニック!!】${n.spec.name}が迷子のニワトリに体当たりされ大転倒!!`,
          `[🐔CHICKEN STAMPEDE!!] Kokekko bowled over ${n.spec.nameEn} in a cloud of feathers!!`,
          'bribe',
          {
            countsCombo: false,
            popupPos: [n.x, 2.3, n.z],
            popupSuffix: visualSfxOn ? '🐔ドタバタ!!' : '🐔💥',
          },
        );
      }
    }
  } else {
    const chAng = -elapsedTime * 0.48 + stage.level * 1.7;
    const chRad = Math.min(6.4, stage.arenaHalfSize * 0.44);
    const nextCX = Math.cos(chAng) * chRad;
    const nextCZ = Math.sin(chAng * 0.9) * chRad - 1.8;
    if (!isBlockedByWalls(nextCX, nextCZ, stage.walls, 0.5)) {
      s.chickenRotY =
        Math.atan2(nextCX - s.chickenX, nextCZ - s.chickenZ) + Math.PI;
      s.chickenX = nextCX;
      s.chickenZ = nextCZ;
    }
  }
  if (chicken) {
    const hopY =
      s.chickenPanicTimer > 0 ? Math.abs(Math.sin(elapsedTime * 18)) * 0.35 : 0;
    chicken.position.set(s.chickenX, hopY, s.chickenZ);
    chicken.rotation.y = s.chickenRotY;
  }
}

export function stepSecurityCameras(params: {
  dt: number;
  s: SimRuntime;
  stage: StageDefinition;
  extraWalls?: WallBox[];
  cameras: RuntimeCamera[];
  npcs: RuntimeNpc[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  playerStationaryInBox: boolean;
  isSneaking: boolean;
  extraAssist: boolean;
  difficulty: DifficultyMode;
  colorblindMode: boolean;
  lang: Lang;
  telemetry?: FrameTelemetry;
}): number {
  const {
    dt,
    s,
    stage,
    extraWalls,
    cameras,
    npcs,
    pools,
    dirty,
    playerStationaryInBox,
    isSneaking,
    extraAssist,
    difficulty,
    colorblindMode,
    lang,
    telemetry,
  } = params;
  const isEn = lang === 'en';
  const diffCamSpeed =
    difficulty === 'hell' ? 1.35 : difficulty === 'casual' ? 0.78 : 1.0;
  let activeAlerts = 0;

  for (let ci = 0; ci < cameras.length; ci++) {
    const cam = cameras[ci];
    if (cam.alertCooldown > 0) {
      cam.alertCooldown = Math.max(0, cam.alertCooldown - dt);
    }
    const activeHoloForCam = pools.holos.find(
      (h) => Math.hypot(h.x - cam.spec.x, h.z - cam.spec.z) < cam.spec.range + 4,
    );
    const camOnline =
      !s.controlRoomOverridden && s.blackoutTimer <= 0 && s.hackTimer <= 0;
    if (camOnline) {
      if (activeHoloForCam) {
        cam.angle =
          Math.atan2(
            activeHoloForCam.x - cam.spec.x,
            activeHoloForCam.z - cam.spec.z,
          ) + Math.PI;
      } else {
        cam.angle += cam.spec.rotSpeed * diffCamSpeed * dt;
      }
    }
    if (cam.pivotRef) cam.pivotRef.rotation.y = cam.angle;
    if (cam.coneMeshRef) {
      cam.coneMeshRef.visible = camOnline;
      if (camOnline && (visionConeFrameTick + ci) % 2 === 0) {
        updateOccludedVisionCone({
          coneMesh: cam.coneMeshRef,
          originX: cam.spec.x,
          originZ: cam.spec.z,
          rotY: cam.angle,
          maxRange: cam.spec.range,
          halfAngle: cam.spec.halfAngle,
          walls: stage.walls,
          extraWalls,
          arenaHalfSize: stage.arenaHalfSize,
          isSneaking,
          cartX: s.cartX,
          cartZ: s.cartZ,
        });
      }
    }

    let camSees = false;
    if (
      camOnline &&
      !activeHoloForCam &&
      !s.isHiding &&
      !playerStationaryInBox &&
      s.invulnTimer <= 0 &&
      s.mirrorShieldTimer <= 0 &&
      s.disguiseRank < 2
    ) {
      if (telemetry) telemetry.visionChecks += 1;
      const dx = s.px - cam.spec.x;
      const dz = s.pz - cam.spec.z;
      const dist = Math.hypot(dx, dz);
      if (dist < cam.spec.range) {
        const fwdX = -Math.sin(cam.angle);
        const fwdZ = -Math.cos(cam.angle);
        const cosA = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
        if (
          cosA > Math.cos(cam.spec.halfAngle) &&
          hasLineOfSight(
            cam.spec.x,
            cam.spec.z,
            s.px,
            s.pz,
            stage.walls,
            isSneaking,
            extraWalls,
          )
        ) {
          camSees = true;
        }
      }
    }

    if (camSees) {
      const fill =
        (isSneaking ? 0.9 : 1.6) *
        (s.disguiseTimer > 0 ? 0.45 : 1.0) *
        (extraAssist ? 0.75 : 1.0);
      cam.detectGauge = Math.min(1, cam.detectGauge + dt * fill);
      if (cam.detectGauge >= 1 && cam.alertCooldown <= 0) {
        cam.alertCooldown = 4.5;
        cam.detectGauge = 0.4;
        gameAudio.playErrorBuzz();
        let closestGuard: RuntimeNpc | null = null;
        let minD = 999;
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (
            n.spec.role === 'informant' ||
            n.mood === 'stunned' ||
            n.mood === 'charmed' ||
            n.mood === 'rendezvous' ||
            n.mood === 'triangle'
          ) {
            continue;
          }
          const d = Math.hypot(n.x - s.px, n.z - s.pz);
          if (d < minD) {
            minD = d;
            closestGuard = n;
          }
        }
        if (closestGuard) {
          closestGuard.mood = 'alert';
          closestGuard.moodTimer = 5.5;
          closestGuard.detectGauge = 1;
          dirty.moodsDirty = true;
          if (telemetry) telemetry.lastAiTransition = `${closestGuard.spec.id}->alert(cam)`;
        }
        s.lastHeadline = isEn
          ? '[CAMERA ALARM] Caught in searchlight! Flip the breaker to kill cameras!'
          : '【監視カメラ警報】サーチライトに映った！停電ブレーカーでカメラを止めろ！';
        s.lastHeadlineTone = 'alert';
      }
    } else {
      cam.detectGauge = Math.max(0, cam.detectGauge - dt * 0.8);
    }

    const camTint = activeHoloForCam
      ? '#22d3ee'
      : camSees
        ? colorblindMode
          ? '#f97316'
          : '#ef4444'
        : colorblindMode
          ? '#38bdf8'
          : '#fde047';
    if (cam.coneMatRef) {
      cam.coneMatRef.color.set(camTint);
      cam.coneMatRef.opacity = camSees ? 0.48 : colorblindMode ? 0.3 : 0.2;
    }
    if (cam.beamMeshRef) {
      cam.beamMeshRef.visible = camOnline;
    }
    if (cam.beamMatRef) {
      cam.beamMatRef.color.set(camTint);
      cam.beamMatRef.opacity = camSees ? 0.2 : activeHoloForCam ? 0.16 : 0.11;
    }
    if (camSees) activeAlerts += 1;
  }
  return activeAlerts;
}

/**
 * Returns true if the player lost the game (Game Over triggered), so the frame loop exits early.
 */
export function stepHumanoidNpcs(params: {
  dt: number;
  elapsedTime: number;
  s: SimRuntime;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  dungeonRt?: DungeonArchRuntime;
  extraWalls?: WallBox[];
  npcs: RuntimeNpc[];
  flyingProps?: FlyingPropRuntime[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  playerStationaryInBox: boolean;
  isSneaking: boolean;
  isMakingFootstepNoise: boolean;
  extraAssist: boolean;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  effChallenges: ChallengeModifierId[];
  activeDirective: DirectiveCardId | null;
  weather: WeatherPreset;
  colorblindMode: boolean;
  affinityMap: Record<string, number>;
  lang: Lang;
  sink: SimEventSink;
  telemetry?: FrameTelemetry;
}): {gameOver: boolean; activeAlerts: number} {
  const {
    dt,
    elapsedTime,
    s,
    stage,
    dungeonArch,
    dungeonRt,
    extraWalls,
    npcs,
    flyingProps = [],
    pools,
    dirty,
    playerStationaryInBox,
    isSneaking,
    isMakingFootstepNoise,
    extraAssist,
    playMode,
    difficulty,
    effChallenges,
    activeDirective,
    weather,
    colorblindMode,
    affinityMap,
    lang,
    sink,
    telemetry,
  } = params;
  const isEn = lang === 'en';
  const diffSpeed =
    difficulty === 'hell' ? 1.22 : difficulty === 'casual' ? 0.85 : 1.0;
  const diffVision =
    difficulty === 'hell' ? 1.28 : difficulty === 'casual' ? 0.78 : 1.0;
  const slowMoScale = s.slowMoTimer > 0 ? 0.45 : 1.0;
  const speedScale =
    getConfig('guardSpeedScale') *
    diffSpeed *
    slowMoScale *
    (effChallenges.includes('speed_guards') ? 1.28 : 1.0) *
    (extraAssist ? 0.85 : 1.0) *
    (1.0 + s.wantedLevel * 0.04);
  const dirVisionMult = activeDirective === 'shadow_ninja' ? 0.72 : 1.0;
  const blackoutVisionMult =
    (s.blackoutTimer > 0 ? 0.52 : 1.0) * diffVision * dirVisionMult;

  if (s.radioBackupCooldown > 0) {
    s.radioBackupCooldown = Math.max(0, s.radioBackupCooldown - dt);
  }
  if (s.boardFreshTimer > 0) {
    s.boardFreshTimer = Math.max(0, s.boardFreshTimer - dt);
  }
  visionConeFrameTick = (visionConeFrameTick + 1) & 0xffff;
  const navGrid = getStageNavGrid(stage, dungeonArch?.roomWalls);
  let activeAlerts = 0;
  let chaosNpcCount = 0;
  let romanceActiveCount = 0;
  let dancingActiveCount = 0;

  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    if (npc.alertCooldown > 0) npc.alertCooldown = Math.max(0, npc.alertCooldown - dt);
    if (npc.hitCooldown > 0) npc.hitCooldown = Math.max(0, npc.hitCooldown - dt);
    if (npc.saluteCooldown > 0) npc.saluteCooldown = Math.max(0, npc.saluteCooldown - dt);
    if (npc.specialCooldown > 0) npc.specialCooldown = Math.max(0, npc.specialCooldown - dt);
    if (npc.dashTimer > 0) npc.dashTimer = Math.max(0, npc.dashTimer - dt);
    if (npc.fxTimer > 0) npc.fxTimer = Math.max(0, npc.fxTimer - dt);
    if (npc.photoCooldown > 0) {
      npc.photoCooldown = Math.max(0, npc.photoCooldown - dt);
    }
    if (npc.investigateCooldown > 0) {
      npc.investigateCooldown = Math.max(0, npc.investigateCooldown - dt);
    }
    if (npc.searchCooldown > 0) {
      npc.searchCooldown = Math.max(0, npc.searchCooldown - dt);
    }
    if (npc.boardReactCooldown > 0) {
      npc.boardReactCooldown = Math.max(0, npc.boardReactCooldown - dt);
    }
    if (npc.climbStairCooldown > 0) {
      npc.climbStairCooldown = Math.max(0, npc.climbStairCooldown - dt);
    }
    // Cancel active cover search if NPC was incapacitated or distracted into a social/chaos mood
    if (
      npc.mood !== 'alert' &&
      npc.mood !== 'lured' &&
      (npc.searchCoverId !== null || npc.searchPeekTimer > 0)
    ) {
      npc.searchCoverId = null;
      npc.searchPeekTimer = 0;
      if (npc.reactionKind === 'peek_search') {
        npc.reactionKind = 'none';
        npc.reactionTimer = 0;
        dirty.moodsDirty = true;
      }
    }
    if (npc.reactionTimer > 0) {
      npc.reactionTimer = Math.max(0, npc.reactionTimer - dt);
      if (npc.reactionTimer <= 0) {
        npc.reactionKind = 'none';
        dirty.moodsDirty = true;
      }
    }
    if (npc.hitStaggerTimer > 0) {
      npc.hitStaggerTimer = Math.max(0, npc.hitStaggerTimer - dt);
      const nextKbX = THREE.MathUtils.clamp(
        npc.x + npc.knockbackVx * dt,
        -stage.arenaHalfSize + 1.0,
        stage.arenaHalfSize - 1.0,
      );
      const nextKbZ = THREE.MathUtils.clamp(
        npc.z + npc.knockbackVz * dt,
        -stage.arenaHalfSize + 1.0,
        stage.arenaHalfSize - 1.0,
      );
      if (!isBlockedByWalls(nextKbX, nextKbZ, stage.walls, 0.45, extraWalls)) {
        npc.x = nextKbX;
        npc.z = nextKbZ;
      } else {
        npc.knockbackVx *= -0.25;
        npc.knockbackVz *= -0.25;
      }
      npc.knockbackVx *= Math.max(0, 1 - dt * 8.5);
      npc.knockbackVz *= Math.max(0, 1 - dt * 8.5);
      if (npc.hitStaggerTimer <= 0) dirty.moodsDirty = true;
    }
    if (npc.skirtCooldown > 0) {
      npc.skirtCooldown = Math.max(0, npc.skirtCooldown - dt);
    }
    if (npc.skirtFlutterTimer > 0) {
      npc.skirtFlutterTimer = Math.max(0, npc.skirtFlutterTimer - dt);
      if (npc.skirtFlutterTimer <= 0) dirty.moodsDirty = true;
    }

    // Playful Wind-Gust Skirt Hem Trouble for skirt-wearing feminine roles near fans/ducts!
    const isSkirtNpc =
      npc.spec.role === 'director' ||
      npc.spec.role === 'warden' ||
      npc.spec.role === 'tv_anchor' ||
      npc.spec.role === 'fortune_teller';
    if (
      isSkirtNpc &&
      npc.skirtFlutterTimer <= 0 &&
      npc.skirtCooldown <= 0 &&
      npc.mood !== 'stunned' &&
      npc.mood !== 'scuffle'
    ) {
      const nearWind =
        (stage.gimmicks ?? []).some(
          (gm) =>
            (gm.kind === 'wind_fan' || gm.kind === 'sakura_whirlwind') &&
            Math.hypot(gm.x - npc.x, gm.z - npc.z) < 2.8,
        ) ||
        stage.ducts.some((dp) => Math.hypot(dp[0] - npc.x, dp[1] - npc.z) < 1.9);
      if (nearWind) {
        npc.skirtFlutterTimer = 3.2;
        npc.skirtCooldown = 12.0;
        npc.detectGauge = 0;
        dirty.moodsDirty = true;
        gameAudio.playDodgeWhoosh();
        sink.spawnBurst(npc.x, 0.9, npc.z, '#fbcfe8', 12);
        sink.spawnDialogue(
          npc.x,
          2.9,
          npc.z,
          '「キャッ！風がっ…！今見ちゃダメよっ💨」',
          '"EEK! Sudden breeze—don’t look now! 💨"',
          'bg-pink-100 text-rose-950 border-pink-400',
        );
      }
    }

    // While holding down a fluttering skirt hem, she pauses briefly & her vision is distracted!
    if (npc.skirtFlutterTimer > 0) {
      npc.detectGauge = 0;
      if (npc.groupRef) {
        npc.groupRef.position.set(npc.x, npc.y, npc.z);
        npc.groupRef.rotation.y = npc.rotY;
      }
      if (npc.coneMeshRef) npc.coneMeshRef.visible = false;
      continue;
    }

    // Director Victoria's Emergency Whistle
    if (
      npc.spec.role === 'director' &&
      (npc.mood === 'patrol' || npc.mood === 'alert') &&
      npc.specialCooldown <= 0
    ) {
      let snappedBack = 0;
      for (let j = 0; j < npcs.length; j++) {
        const other = npcs[j];
        if (other.spec.id === npc.spec.id) continue;
        if (
          (other.mood === 'charmed' || other.mood === 'rendezvous') &&
          Math.hypot(other.x - npc.x, other.z - npc.z) < 12.5
        ) {
          other.mood = 'patrol';
          other.partnerId = null;
          other.coupleAwarded = false;
          snappedBack++;
          if (snappedBack >= 2) break;
        }
      }
      if (snappedBack > 0) {
        npc.specialCooldown = 11.5;
        dirty.moodsDirty = true;
        gameAudio.playWhistleBlast();
        sink.spawnBurst(npc.x, 2.1, npc.z, '#facc15', 18);
        sink.spawnDialogue(
          npc.x,
          3.1,
          npc.z,
          '「ピピーッ📣 全員メロメロ解除!! 持ち場に戻れ!!」',
          '"*WHISTLE* 📣 SNAP OUT OF IT!! BACK TO POSTS!!"',
          'bg-amber-200 text-stone-950 border-red-500',
        );
        s.lastHeadline = isEn
          ? `[BOSS SKILL 📣] ${npc.spec.nameEn} blew the Emergency Whistle! Charmed guards snapped back!`
          : `【所長必殺📣】${npc.spec.name}が緊急号令ホイッスル！メロメロ中の看守が目を覚ました！`;
        s.lastHeadlineTone = 'alert';
      }
    }

    const prevMood = npc.mood;
    if (
      npc.mood === 'charmed' ||
      npc.mood === 'rendezvous' ||
      npc.mood === 'triangle' ||
      npc.mood === 'scuffle' ||
      npc.mood === 'lured' ||
      npc.mood === 'dancing'
    ) {
      chaosNpcCount += 1;
    }
    if (
      npc.mood === 'charmed' ||
      npc.mood === 'rendezvous' ||
      npc.mood === 'triangle'
    ) {
      romanceActiveCount += 1;
    }
    if (npc.mood === 'dancing') dancingActiveCount += 1;

    if (npc.mood === 'spectator') {
      npc.moodTimer -= dt;
      const dx = npc.lureTargetX - npc.x;
      const dz = npc.lureTargetZ - npc.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.6) {
        const nextX = npc.x + (dx / d) * 3.1 * dt;
        const nextZ = npc.z + (dz / d) * 3.1 * dt;
        if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
          npc.x = nextX;
          npc.z = nextZ;
        }
      }
      npc.rotY = Math.atan2(dx, dz) + Math.PI;
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.detectGauge = 0;
      }
    } else if (npc.mood === 'dancing') {
      npc.moodTimer -= dt;
      npc.rotY += dt * 4.6;
      if (npc.fxTimer <= 0) {
        npc.fxTimer = 0.75;
        sink.spawnBurst(npc.x, 1.85, npc.z, '#e879f9', 4);
      }
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.detectGauge = 0;
      }
    } else if (npc.mood === 'stunned') {
      npc.moodTimer -= dt;
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.liveSnapped = false;
        npc.detectGauge = 0;
        npc.koHp = npc.maxKoHp;
        // Keep hat off if the player stole it; otherwise NPC puts it back on when standing up!
        if (!npc.lootTaken) npc.hatDetached = false;
      }
    } else if (npc.mood === 'bodyguard') {
      npc.moodTimer -= dt;
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        if (s.bodyguardName === npcDisplayName(npc.spec, lang)) {
          s.bodyguardName = '';
        }
      } else {
        let guardThreat: RuntimeNpc | null = null;
        let minTD = 8.5;
        for (let j = 0; j < npcs.length; j++) {
          const g = npcs[j];
          if (g.spec.id === npc.spec.id) continue;
          if (
            (g.spec.role === 'guard' ||
              g.spec.role === 'warden' ||
              g.spec.role === 'rival_paparazzi') &&
            (g.mood === 'alert' || g.mood === 'suspicious' || g.mood === 'poach')
          ) {
            const d = Math.hypot(g.x - npc.x, g.z - npc.z);
            if (d < minTD) {
              minTD = d;
              guardThreat = g;
            }
          }
        }
        if (guardThreat) {
          if (minTD < 1.65) {
            guardThreat.mood = 'stunned';
            guardThreat.moodTimer = 10;
            guardThreat.detectGauge = 0;
            dirty.moodsDirty = true;
            gameAudio.playMeleePunch();
            sink.spawnBurst(guardThreat.x, 1.6, guardThreat.z, '#fb923c', 18);
            sink.spawnDialogue(
              npc.x,
              2.95,
              npc.z,
              '「相棒に手を出すなァッ!! 💪」',
              '"HANDS OFF MY PARTNER!! 💪"',
              'bg-orange-100 text-stone-950 border-orange-500',
            );
            sink.awardScoop(
              140,
              `【💪用心棒タックル!!】${npc.spec.name}が追ってきた${guardThreat.spec.name}を吹き飛ばした！`,
              `[💪BODYGUARD TACKLE!!] ${npc.spec.nameEn} knocked out chasing ${guardThreat.spec.nameEn}!`,
              'ambush',
              {
                countsCombo: false,
                popupPos: [guardThreat.x, 2.4, guardThreat.z],
                popupSuffix: '💪KO!',
              },
            );
          } else {
            stepAgentAlongNavPath({
              agent: npc,
              targetX: guardThreat.x,
              targetZ: guardThreat.z,
              speed: 5.0,
              turnRate: 8.5,
              dt,
              grid: navGrid,
              stage,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.45,
            });
          }
        } else {
          const fx = s.px - Math.sin(s.rotY + Math.PI) * 2.1;
          const fz = s.pz - Math.cos(s.rotY + Math.PI) * 2.1;
          const fDist = Math.hypot(fx - npc.x, fz - npc.z);
          if (fDist > 1.4) {
            stepAgentAlongNavPath({
              agent: npc,
              targetX: fx,
              targetZ: fz,
              speed: 4.8,
              turnRate: 8.0,
              dt,
              grid: navGrid,
              stage,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.42,
            });
          }
        }
      }
    } else if (npc.mood === 'ally') {
      npc.moodTimer -= dt;
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        if (s.allyName === npcDisplayName(npc.spec, lang)) s.allyName = '';
      } else {
        let distractTarget: RuntimeNpc | null = null;
        let minGD = 7.2;
        for (let j = 0; j < npcs.length; j++) {
          const g = npcs[j];
          if (g.spec.id === npc.spec.id) continue;
          if (
            (g.spec.role === 'guard' || g.spec.role === 'warden') &&
            (g.mood === 'patrol' || g.mood === 'suspicious')
          ) {
            const d = Math.hypot(g.x - npc.x, g.z - npc.z);
            if (d < minGD) {
              minGD = d;
              distractTarget = g;
            }
          }
        }
        if (distractTarget) {
          if (minGD < 1.6) {
            distractTarget.mood = 'charmed';
            distractTarget.moodTimer = 8.5;
            distractTarget.detectGauge = 0;
            dirty.moodsDirty = true;
            gameAudio.playConfirmSelect();
            sink.spawnBurst(distractTarget.x, 1.7, distractTarget.z, '#34d399', 14);
            sink.awardScoop(
              90,
              `【🤝共犯アシスト】${npc.spec.name}が${distractTarget.spec.name}を話しかけて陽動中！`,
              `[🤝ALLY ASSIST] ${npc.spec.nameEn} is distracting ${distractTarget.spec.nameEn}!`,
              'justice',
              {
                countsCombo: false,
                popupPos: [distractTarget.x, 2.3, distractTarget.z],
                popupSuffix: '🤝',
              },
            );
          } else {
            stepAgentAlongNavPath({
              agent: npc,
              targetX: distractTarget.x,
              targetZ: distractTarget.z,
              speed: 4.2,
              turnRate: 7.5,
              dt,
              grid: navGrid,
              stage,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.45,
            });
          }
        } else {
          const fx = s.px - Math.sin(s.rotY + Math.PI) * 1.9;
          const fz = s.pz - Math.cos(s.rotY + Math.PI) * 1.9;
          const fDist = Math.hypot(fx - npc.x, fz - npc.z);
          if (fDist > 1.35) {
            stepAgentAlongNavPath({
              agent: npc,
              targetX: fx,
              targetZ: fz,
              speed: 4.6,
              turnRate: 7.5,
              dt,
              grid: navGrid,
              stage,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.42,
            });
          }
        }
      }
    } else if (npc.mood === 'salute') {
      npc.moodTimer -= dt;
      npc.rotY = Math.atan2(s.px - npc.x, s.pz - npc.z) + Math.PI;
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.liveSnapped = false;
      }
    } else if (npc.mood === 'triangle') {
      npc.moodTimer -= dt;
      npc.scufflePhase += dt * 6.5;
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.partnerId = null;
        npc.coupleAwarded = false;
        npc.liveSnapped = false;
        npc.detectGauge = 0;
      } else {
        const adx = npc.triangleAnchorX - npc.x;
        const adz = npc.triangleAnchorZ - npc.z;
        const aDist = Math.hypot(adx, adz);
        if (aDist > 1.3) {
          const nextX = npc.x + (adx / aDist) * 2.8 * dt;
          const nextZ = npc.z + (adz / aDist) * 2.8 * dt;
          if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
            npc.x = nextX;
            npc.z = nextZ;
          }
        }
        npc.rotY =
          Math.atan2(adx, adz) + Math.PI + Math.sin(npc.scufflePhase) * 0.65;
        if (npc.fxTimer <= 0) {
          npc.fxTimer = 0.55;
          sink.spawnBurst(
            npc.x,
            1.85,
            npc.z,
            Math.random() > 0.5 ? '#f43f5e' : '#facc15',
            6,
          );
        }
      }
    } else if (npc.mood === 'rendezvous') {
      npc.moodTimer -= dt;
      const partner = npcs.find((o) => o.spec.id === npc.partnerId);
      if (!partner || partner.mood !== 'rendezvous' || npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.partnerId = null;
        npc.coupleAwarded = false;
        npc.liveSnapped = false;
        npc.detectGauge = 0;
      } else {
        const pdx = partner.x - npc.x;
        const pdz = partner.z - npc.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist > 1.35) {
          const nextX = npc.x + (pdx / pDist) * 2.4 * dt;
          const nextZ = npc.z + (pdz / pDist) * 2.4 * dt;
          if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
            npc.x = nextX;
            npc.z = nextZ;
          }
        } else if (npc.fxTimer <= 0) {
          npc.fxTimer = 0.85;
          sink.spawnBurst(
            (npc.x + partner.x) * 0.5,
            1.9,
            (npc.z + partner.z) * 0.5,
            '#fb7185',
            6,
          );
        }
        npc.rotY = stepAngleTowards(
          npc.rotY,
          Math.atan2(pdx, pdz) + Math.PI,
          6 * dt,
        );
      }
    } else if (npc.mood === 'scuffle') {
      npc.moodTimer -= dt;
      npc.scufflePhase += dt * 7.5;
      const rival = npcs.find((o) => o.spec.id === npc.partnerId);
      if (!rival || rival.mood !== 'scuffle' || npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.partnerId = null;
        npc.liveSnapped = false;
        npc.detectGauge = 0;
      } else {
        const rdx = rival.x - npc.x;
        const rdz = rival.z - npc.z;
        const rDist = Math.hypot(rdx, rdz);
        if (rDist > 1.45) {
          const nextX = npc.x + (rdx / rDist) * 3.0 * dt;
          const nextZ = npc.z + (rdz / rDist) * 3.0 * dt;
          if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
            npc.x = nextX;
            npc.z = nextZ;
          }
        } else {
          npc.rotY =
            Math.atan2(rdx, rdz) + Math.PI + Math.sin(npc.scufflePhase) * 0.5;
          if (npc.fxTimer <= 0) {
            npc.fxTimer = 0.65;
            sink.spawnBurst(
              (npc.x + rival.x) * 0.5,
              1.55,
              (npc.z + rival.z) * 0.5,
              '#facc15',
              7,
            );
          }
        }
      }
    } else if (npc.mood === 'bribed') {
      npc.moodTimer -= dt;
      if (!npc.rumorSpreadDone) {
        for (let j = 0; j < npcs.length; j++) {
          const nb = npcs[j];
          if (
            nb.spec.id === npc.spec.id ||
            nb.spec.role === 'informant' ||
            nb.spec.role === 'rival_paparazzi'
          ) {
            continue;
          }
          if (
            (nb.mood === 'patrol' || nb.mood === 'suspicious') &&
            Math.hypot(nb.x - npc.x, nb.z - npc.z) <
              (activeDirective === 'triple_rumor' ? 7.6 : 4.4)
          ) {
            npc.rumorSpreadDone = true;
            nb.rumorSpreadDone = activeDirective !== 'triple_rumor';
            nb.mood = 'bribed';
            nb.moodTimer = 14;
            nb.detectGauge = 0;
            dirty.moodsDirty = true;
            sink.spawnBurst(nb.x, 1.8, nb.z, '#f97316', 12);
            sink.spawnDialogue(
              nb.x,
              2.95,
              nb.z,
              '「えっ噂聞いた!? 許せん俺も行く!!」',
              '"Did you hear the rumor?! I’m joining the brawl!"',
              'bg-amber-100 text-stone-950 border-orange-500',
            );
            sink.awardScoop(
              110,
              `【🗣️噂の連鎖拡散】${npc.spec.name}が${nb.spec.name}へゴシップを伝言！連鎖カオス拡大！`,
              `[🗣️RUMOR CHAIN] ${npc.spec.nameEn} whispered gossip to ${nb.spec.nameEn}! Chaos spreads!`,
              'bribe',
              {
                countsCombo: false,
                popupPos: [nb.x, 2.4, nb.z],
                popupSuffix: '🗣️',
              },
            );
            break;
          }
        }
      }
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.rumorSpreadDone = false;
        npc.detectGauge = 0;
      } else {
        let rival: RuntimeNpc | null = null;
        let bestDist = 18;
        for (let j = 0; j < npcs.length; j++) {
          const cand = npcs[j];
          if (cand.spec.id === npc.spec.id) continue;
          if (
            cand.mood === 'stunned' ||
            cand.mood === 'scuffle' ||
            cand.spec.role === 'informant'
          ) {
            continue;
          }
          const priorityPenalty = cand.spec.role === 'boss_inmate' ? 0 : 7;
          const d = Math.hypot(cand.x - npc.x, cand.z - npc.z) + priorityPenalty;
          if (d < bestDist) {
            bestDist = d;
            rival = cand;
          }
        }
        if (rival) {
          const rdx = rival.x - npc.x;
          const rdz = rival.z - npc.z;
          const dist = Math.hypot(rdx, rdz);
          if (dist < 1.65) {
            npc.mood = 'scuffle';
            rival.mood = 'scuffle';
            npc.partnerId = rival.spec.id;
            rival.partnerId = npc.spec.id;
            npc.moodTimer = 11;
            rival.moodTimer = 11;
            s.scuffleCount += 1;
            dirty.moodsDirty = true;
            gameAudio.playMeleePunch();
            sink.spawnBurst(
              (npc.x + rival.x) * 0.5,
              1.6,
              (npc.z + rival.z) * 0.5,
              '#fb923c',
              20,
            );
            sink.onRelationEvent(
              npcDisplayName(npc.spec, lang),
              npcDisplayName(rival.spec, lang),
              'brawl',
            );
            sink.awardScoop(
              240,
              `【SR大乱闘スクープ】買収した${npc.spec.name}が${rival.spec.name}とドタバタ乱闘開始！`,
              `[SR CELLBLOCK BRAWL] Bribed ${npc.spec.nameEn} sparked a wild scuffle with ${rival.spec.nameEn}!`,
              'bribe',
              {
                alignmentDelta: -14,
                majorFlash: true,
                cardId: 'cellblock_brawl',
              },
            );
          } else {
            stepAgentAlongNavPath({
              agent: npc,
              targetX: rival.x,
              targetZ: rival.z,
              speed: npc.spec.speed * 1.15,
              turnRate: 6.5,
              dt,
              grid: navGrid,
              stage,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.45,
            });
          }
        }
      }
    } else if (npc.mood === 'charmed') {
      npc.moodTimer -= dt;
      npc.rotY += dt * 1.4;
      if (!npc.rumorSpreadDone) {
        for (let j = 0; j < npcs.length; j++) {
          const nb = npcs[j];
          if (
            nb.spec.id === npc.spec.id ||
            nb.spec.role === 'informant' ||
            nb.spec.role === 'rival_paparazzi'
          ) {
            continue;
          }
          if (
            (nb.mood === 'patrol' || nb.mood === 'suspicious') &&
            Math.hypot(nb.x - npc.x, nb.z - npc.z) <
              (activeDirective === 'triple_rumor' ? 7.8 : 4.5)
          ) {
            npc.rumorSpreadDone = true;
            nb.rumorSpreadDone = activeDirective !== 'triple_rumor';
            nb.mood = 'charmed';
            nb.moodTimer = 15;
            nb.detectGauge = 0;
            dirty.moodsDirty = true;
            sink.spawnBurst(nb.x, 1.8, nb.z, '#f472b6', 12);
            sink.spawnDialogue(
              nb.x,
              2.95,
              nb.z,
              '「恋の噂を聞いたら私もドキドキ♡」',
              '"Hearing your love story made me swoon too ♡"',
            );
            sink.awardScoop(
              110,
              `【💌恋の伝言ゲーム】${npc.spec.name}の恋話が${nb.spec.name}にも伝染♡`,
              `[💌LOVE RUMOR CHAIN] ${npc.spec.nameEn}’s romance spread to ${nb.spec.nameEn} ♡`,
              'romance',
              {
                countsCombo: false,
                popupPos: [nb.x, 2.4, nb.z],
                popupSuffix: '💌🗣️',
              },
            );
            break;
          }
        }
      }
      if (npc.fxTimer <= 0) {
        npc.fxTimer = 1.1;
        sink.spawnBurst(npc.x, 1.9, npc.z, '#f472b6', 4);
      }
      if (npc.moodTimer <= 0) {
        npc.mood = 'patrol';
        npc.coupleAwarded = false;
        npc.rumorSpreadDone = false;
        npc.detectGauge = 0;
      }
    } else if (npc.spec.role === 'rival_paparazzi') {
      let targetDrama: RuntimeNpc | null = null;
      let minDramaD = 26;
      for (let j = 0; j < npcs.length; j++) {
        const cand = npcs[j];
        if (cand.spec.id === npc.spec.id || cand.liveSnapped) continue;
        if (
          cand.mood === 'rendezvous' ||
          cand.mood === 'triangle' ||
          cand.mood === 'scuffle'
        ) {
          const d = Math.hypot(cand.x - npc.x, cand.z - npc.z);
          if (d < minDramaD) {
            minDramaD = d;
            targetDrama = cand;
          }
        }
      }
      if (targetDrama) {
        npc.mood = 'poach';
        if (minDramaD > 2.3) {
          npc.poachTimer = 0;
          stepAgentAlongNavPath({
            agent: npc,
            targetX: targetDrama.x,
            targetZ: targetDrama.z,
            speed: npc.spec.speed * 1.12,
            turnRate: 7.5,
            dt,
            grid: navGrid,
            stage,
            cartX: s.cartX,
            cartZ: s.cartZ,
            pad: 0.46,
          });
        } else {
          npc.rotY =
            Math.atan2(targetDrama.x - npc.x, targetDrama.z - npc.z) + Math.PI;
          if (
            !s.duelActive &&
            !s.isHiding &&
            Math.hypot(npc.x - s.px, npc.z - s.pz) < 6.2
          ) {
            s.duelActive = true;
            s.duelTimer = 2.6;
            s.duelRivalId = npc.spec.id;
            s.duelRivalName = npcDisplayName(npc.spec, lang);
            npc.poachTimer = 0;
            gameAudio.playWhistleBlast();
          }
          npc.poachTimer += dt;
          if (npc.poachTimer >= 2.2) {
            npc.poachTimer = 0;
            targetDrama.liveSnapped = true;
            const stolenPts = Math.min(s.stageScoop, 110);
            s.stageScoop = Math.max(0, s.stageScoop - stolenPts);
            gameAudio.playErrorBuzz();
            sink.spawnBurst(npc.x, 1.9, npc.z, '#34d399', 16);
            sink.spawnPopup(
              npc.x,
              2.5,
              npc.z,
              isEn ? '-110pt POACHED!' : '横取り -110pt!',
              'text-red-200 bg-red-950/90 border-red-400',
            );
            s.lastHeadline = isEn
              ? `[POACHED!] ${npc.spec.nameEn} snapped your scoop first! Bonk or charm them!`
              : `【スクープ横取り】${npc.spec.name}に先に激写された！不意打ちか恋文で止めろ！`;
            s.lastHeadlineTone = 'alert';
          }
        }
      } else {
        npc.mood = 'patrol';
        npc.poachTimer = 0;
        const wp = npc.spec.waypoints[npc.waypointIdx];
        const wdx = wp[0] - npc.x;
        const wdz = wp[1] - npc.z;
        const wDist = Math.hypot(wdx, wdz);
        if (wDist < 0.4) {
          npc.waitTimer += dt;
          if (npc.waitTimer > 0.7) {
            npc.waitTimer = 0;
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.spec.waypoints.length;
          }
        } else {
          stepAgentAlongNavPath({
            agent: npc,
            targetX: wp[0],
            targetZ: wp[1],
            speed: npc.spec.speed,
            turnRate: 6.5,
            dt,
            grid: navGrid,
            stage,
            extraWalls,
            cartX: s.cartX,
            cartZ: s.cartZ,
            pad: 0.44,
            repathInterval: 0.55,
          });
        }
      }
    } else if (npc.spec.role === 'junior_reporter') {
      let assistTarget: RuntimeNpc | null = null;
      let minAD = 9.5;
      if (npc.specialCooldown <= 0) {
        for (let j = 0; j < npcs.length; j++) {
          const cand = npcs[j];
          if (cand.spec.id === npc.spec.id) continue;
          if (
            cand.mood === 'triangle' ||
            cand.mood === 'rendezvous' ||
            cand.mood === 'scuffle' ||
            cand.mood === 'dancing' ||
            cand.mood === 'stunned'
          ) {
            const d = Math.hypot(cand.x - npc.x, cand.z - npc.z);
            if (d < minAD) {
              minAD = d;
              assistTarget = cand;
            }
          }
        }
      }
      if (assistTarget) {
        if (minAD < 4.5) {
          npc.specialCooldown = 8.5;
          npc.rotY =
            Math.atan2(assistTarget.x - npc.x, assistTarget.z - npc.z) + Math.PI;
          gameAudio.playCameraShutter();
          sink.onAffinityGain('junior_reporter');
          sink.spawnBurst(npc.x, 1.9, npc.z, '#fef08a', 14);
          sink.spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「先輩ナイス!! 追撃激写いただきました📸」',
            '"NICE SHOT SENPAI!! +100pt ASSIST 📸"',
            'bg-yellow-100 text-stone-950 border-amber-500',
          );
          sink.awardScoop(
            100,
            `【📸後輩ハル追撃激写!!】${npc.spec.name}が現場をサブカメラで撮影アシスト！`,
            `[📸JUNIOR ASSIST!!] ${npc.spec.nameEn} snapped a bonus follow-up angle!`,
            'justice',
            {
              countsCombo: false,
              cardId: 'junior_haru_assist',
              popupPos: [npc.x, 2.4, npc.z],
              popupSuffix: '📸+100!',
            },
          );
        } else {
          const nx = (assistTarget.x - npc.x) / minAD;
          const nz = (assistTarget.z - npc.z) / minAD;
          const nextX = npc.x + nx * npc.spec.speed * 1.15 * dt;
          const nextZ = npc.z + nz * npc.spec.speed * 1.15 * dt;
          if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
            npc.x = nextX;
            npc.z = nextZ;
          }
          npc.rotY = Math.atan2(nx, nz) + Math.PI;
        }
      } else {
        const wp = npc.spec.waypoints[npc.waypointIdx];
        const wdx = wp[0] - npc.x;
        const wdz = wp[1] - npc.z;
        const wDist = Math.hypot(wdx, wdz);
        if (wDist < 0.4) {
          npc.waitTimer += dt;
          if (npc.waitTimer > 0.9) {
            npc.waitTimer = 0;
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.spec.waypoints.length;
          }
        } else {
          stepAgentAlongNavPath({
            agent: npc,
            targetX: wp[0],
            targetZ: wp[1],
            speed: npc.spec.speed,
            turnRate: 6.0,
            dt,
            grid: navGrid,
            stage,
            extraWalls,
            cartX: s.cartX,
            cartZ: s.cartZ,
            pad: 0.44,
            repathInterval: 0.6,
          });
        }
      }
    } else if (!isFriendlyNpcRole(npc.spec.role)) {
      // Sleepyhead blackout snooze
      if (npc.trait === 'sleepyhead' && s.blackoutTimer > 0 && npc.mood === 'patrol') {
        npc.mood = 'stunned';
        npc.moodTimer = 7.0;
        npc.detectGauge = 0;
        dirty.moodsDirty = true;
        continue;
      }
      // Boss vs Warden Glare-Down Banter
      if (
        npc.spec.role === 'boss_inmate' &&
        npc.mood === 'patrol' &&
        s.standoffCooldown <= 0
      ) {
        const nearWarden = npcs.find(
          (w) =>
            w.spec.role === 'warden' &&
            w.mood === 'patrol' &&
            Math.hypot(w.x - npc.x, w.z - npc.z) < 3.2,
        );
        if (nearWarden) {
          s.standoffCooldown = 22.0;
          sink.spawnDialogue(
            (npc.x + nearWarden.x) * 0.5,
            3.0,
            (npc.z + nearWarden.z) * 0.5,
            '「なんだと看守長💢」「番長、夜更かし禁止よ⚡」',
            '"Watch it, Warden 💢" "Lights out, Boss ⚡"',
            'bg-orange-100 text-stone-950 border-red-500',
          );
          sink.awardScoop(
            120,
            '【⚡宿命の睨み合いスクープ】番長と鬼看守長が廊下でバチバチ衝突!!',
            '[⚡STANDOFF BANTER] Boss Inmate & Warden clashed eyes in the hallway!!',
            'bribe',
            {countsCombo: false, popupPos: [npc.x, 2.4, npc.z], popupSuffix: '⚡'},
          );
        }
      }
      // Cardboard Box Coffee Table Gag
      if (
        s.inCardboardBox &&
        Math.hypot(s.vx, s.vz) < 0.35 &&
        s.boxCoffeeCooldown <= 0 &&
        npc.mood === 'patrol' &&
        Math.hypot(npc.x - s.px, npc.z - s.pz) < 2.3
      ) {
        s.boxCoffeeCooldown = 16.0;
        sink.spawnDialogue(
          npc.x,
          2.9,
          npc.z,
          '「ちょうどいい台があるな☕（箱の上にコーヒーを置いた！）」',
          '"Handy cardboard table! ☕ (Sets coffee mug on your box!)"',
          'bg-amber-100 text-stone-950 border-amber-500',
        );
        sink.awardScoop(
          90,
          '【📦☕ダンボール台コント!!】看守が気づかずあなたの箱にコーヒーを置いたw',
          '[📦☕BOX TABLE GAG!!] Guard casually set their coffee on your stealth box!!',
          'justice',
          {countsCombo: false, popupPos: [s.px, 2.3, s.pz], popupSuffix: '☕📦'},
        );
      }

      if (
        playMode === 'tag_60' &&
        !s.isHiding &&
        s.cloakTimer <= 0 &&
        (npc.mood === 'patrol' || npc.mood === 'suspicious')
      ) {
        npc.mood = 'alert';
        npc.moodTimer = 10.0;
        npc.detectGauge = 1;
        dirty.moodsDirty = true;
      }

      // Jealousy & Rival Intrusion AI
      let jealousTriggered = false;
      if (
        npc.mood === 'patrol' ||
        npc.mood === 'suspicious' ||
        npc.mood === 'lured'
      ) {
        for (let j = 0; j < npcs.length; j++) {
          const c1 = npcs[j];
          if (c1.spec.id === npc.spec.id || c1.mood !== 'rendezvous') continue;
          if (Math.hypot(c1.x - npc.x, c1.z - npc.z) < 7.6) {
            const c2 = npcs.find((o) => o.spec.id === c1.partnerId);
            if (c2) {
              const cx = (npc.x + c1.x + c2.x) / 3;
              const cz = (npc.z + c1.z + c2.z) / 3;
              if (npc.spec.role === 'boss_inmate') {
                npc.mood = 'scuffle';
                c1.mood = 'scuffle';
                npc.partnerId = c1.spec.id;
                c1.partnerId = npc.spec.id;
                npc.moodTimer = 12;
                c1.moodTimer = 12;
                npc.liveSnapped = false;
                c1.liveSnapped = false;
                c2.mood = 'patrol';
                c2.partnerId = null;
                s.scuffleCount += 1;
                dirty.moodsDirty = true;
                jealousTriggered = true;
                gameAudio.playMeleePunch();
                sink.spawnBurst(cx, 1.7, cz, '#fb923c', 22);
                sink.awardScoop(
                  260,
                  `【嫉妬乱闘!!】${npc.spec.name}が密会を目撃し激昂！ドタバタ乱闘が自然発生！`,
                  `[JEALOUS BRAWL!!] ${npc.spec.nameEn} witnessed the rendezvous and started a brawl!`,
                  'bribe',
                  {majorFlash: true, cardId: 'cellblock_brawl'},
                );
              } else {
                for (const tri of [npc, c1, c2]) {
                  tri.mood = 'triangle';
                  tri.moodTimer = 18;
                  tri.coupleAwarded = true;
                  tri.liveSnapped = false;
                  tri.triangleAnchorX = cx;
                  tri.triangleAnchorZ = cz;
                }
                s.triangleCount += 1;
                if (npc.spec.role === 'director') s.directorHit = true;
                dirty.moodsDirty = true;
                jealousTriggered = true;
                s.shakeTimer = 0.28;
                gameAudio.playLevelUpStinger();
                sink.spawnBurst(cx, 1.9, cz, '#f43f5e', 26);
                sink.awardScoop(
                  380,
                  `【SSR嫉妬乱入!!】${npc.spec.name}が密会現場を目撃！自発的に禁断の三角関係が勃発♡!!`,
                  `[SSR JEALOUSY!!] ${npc.spec.nameEn} caught them red-handed and crashed into a Love Triangle ♡!!`,
                  'romance',
                  {
                    majorFlash: true,
                    cardId:
                      npc.spec.role === 'director'
                        ? 'director_scandal'
                        : 'love_triangle',
                  },
                );
                sink.checkStageMissionComplete();
              }
              break;
            }
          }
        }
      }
      if (jealousTriggered) continue;

      // Holo / Decoy / Snack Lure Attraction
      if (npc.mood !== 'alert' && s.broadcastTimer <= 0) {
        let holoHit: RuntimeHolo | null = null;
        let bestHoloD = 13.5;
        for (let hi = 0; hi < pools.holos.length; hi++) {
          const hl = pools.holos[hi];
          const d = Math.hypot(hl.x - npc.x, hl.z - npc.z);
          if (d < bestHoloD) {
            bestHoloD = d;
            holoHit = hl;
          }
        }
        let decoyHit: RuntimeDecoy | null = null;
        let bestDecoyD = 11.5;
        for (let di = 0; di < pools.decoys.length; di++) {
          const dc = pools.decoys[di];
          const d = Math.hypot(dc.x - npc.x, dc.z - npc.z);
          if (d < bestDecoyD) {
            bestDecoyD = d;
            decoyHit = dc;
          }
        }
        if (holoHit) {
          npc.mood = 'lured';
          npc.lureTargetX = holoHit.x;
          npc.lureTargetZ = holoHit.z;
        } else if (decoyHit) {
          npc.mood = 'lured';
          npc.lureTargetX = decoyHit.x;
          npc.lureTargetZ = decoyHit.z;
          if (bestDecoyD < 1.8 && npc.fxTimer <= 0) {
            npc.fxTimer = 3.5;
            sink.spawnDialogue(
              npc.x,
              2.9,
              npc.z,
              '「こら動くな！…ってマネキンかよ!?」',
              '"Freeze! ...Wait, is this a mannequin?!"',
              'bg-sky-100 text-stone-950 border-indigo-400',
            );
          }
        } else if (pools.lures.length > 0 && npc.spec.role !== 'clean_bot') {
          let bestLure: RuntimeLure | null = null;
          let bestLDist = npc.trait === 'foodie' ? 18.0 : 11.5;
          for (let li = 0; li < pools.lures.length; li++) {
            const lr = pools.lures[li];
            const d = Math.hypot(lr.x - npc.x, lr.z - npc.z);
            if (d < bestLDist) {
              bestLDist = d;
              bestLure = lr;
            }
          }
          if (bestLure) {
            npc.mood = 'lured';
            npc.lureTargetX = bestLure.x;
            npc.lureTargetZ = bestLure.z;
          } else if (npc.mood === 'lured') {
            npc.mood = 'patrol';
          }
        } else if (npc.mood === 'lured') {
          npc.mood = 'patrol';
        }
      }

      const dx = s.px - npc.x;
      const dz = s.pz - npc.z;
      const dist = Math.hypot(dx, dz);

      // === MILESTONE 4 (SPRINT 4.1): ENVIRONMENTAL ANOMALY INVESTIGATION ===
      // Patrolling guards notice fallen hats/batons, KO'd colleagues, or cracked open safes!
      if (
        npc.mood === 'patrol' &&
        npc.investigateCooldown <= 0 &&
        (npc.spec.role === 'guard' ||
          npc.spec.role === 'warden' ||
          npc.spec.role === 'director')
      ) {
        let anomalyX = 0;
        let anomalyZ = 0;
        let anomalyKind: 'none' | 'ko_peer' | 'fallen_gear' | 'open_safe' = 'none';
        let peerName = '';

        // 1. Check for KO'd colleague lying on the floor within 8.0m
        for (let k = 0; k < npcs.length; k++) {
          const peer = npcs[k];
          if (peer.spec.id === npc.spec.id || peer.mood !== 'stunned') continue;
          if (
            Math.hypot(peer.x - npc.x, peer.z - npc.z) < 8.0 &&
            hasLineOfSight(npc.x, npc.z, peer.x, peer.z, stage.walls, false)
          ) {
            anomalyKind = 'ko_peer';
            anomalyX = peer.x;
            anomalyZ = peer.z;
            peerName = npcDisplayName(peer.spec, lang);
            break;
          }
        }
        // 2. Check for fallen hat/baton/gear resting on the floor within 7.2m
        if (anomalyKind === 'none' && flyingProps.length > 0) {
          for (let fi = 0; fi < flyingProps.length; fi++) {
            const fp = flyingProps[fi];
            if (!fp.resting || fp.kind === 'memo_paper' || fp.kind === 'banquet_goblet') {
              continue;
            }
            if (Math.hypot(fp.x - npc.x, fp.z - npc.z) < 7.2) {
              anomalyKind = 'fallen_gear';
              anomalyX = fp.x;
              anomalyZ = fp.z;
              break;
            }
          }
        }
        // 3. Check for cracked open Secret Safe within 7.5m
        if (
          anomalyKind === 'none' &&
          s.safeOpened &&
          Math.hypot(stage.safePos[0] - npc.x, stage.safePos[1] - npc.z) < 7.5
        ) {
          anomalyKind = 'open_safe';
          anomalyX = stage.safePos[0];
          anomalyZ = stage.safePos[1];
        }

        // 4. P1 Live 3D Scoop Bulletin Board Reaction!! Guards passing by stare in shock at your posted [P] photos!
        if (
          anomalyKind === 'none' &&
          s.boardPhotoCount > 0 &&
          npc.boardReactCooldown <= 0 &&
          Math.hypot(s.boardPos[0] - npc.x, s.boardPos[1] + 1.4 - npc.z) <
            (s.boardFreshTimer > 0 ? 10.5 : 6.8)
        ) {
          npc.boardReactCooldown = 28.0;
          npc.mood = 'spectator';
          npc.moodTimer = 5.5;
          npc.lureTargetX = s.boardPos[0];
          npc.lureTargetZ = s.boardPos[1] + 1.4;
          npc.detectGauge = 0;
          dirty.moodsDirty = true;
          gameAudio.playConfirmSelect();
          sink.spawnBurst(s.boardPos[0], 2.2, s.boardPos[1] + 0.5, '#facc15', 12);
          const isFem =
            npc.spec.role === 'director' || npc.spec.role === 'warden';
          sink.spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            isFem
              ? '「ちょっ…これ掲示板のスクープ写真、私じゃないの!! 誰が貼ったのよっ😳📸」'
              : '「うわっ!! 掲示板に激写スクープ写真が貼られてるぞっ!! 😳📰」',
            isFem
              ? '"WAIT—is that ME on the scoop bulletin board?! Who posted this?! 😳📸"'
              : '"WHOA!! Someone pinned live scoop photos to the bulletin board!! 😳📰"',
            'bg-amber-100 text-stone-950 border-rose-500',
          );
          sink.awardScoop(
            85,
            `【📌掲示板バズ!!】${npc.spec.name}があなたの激写写真に見入って足止めされた！`,
            `[📌BOARD BUZZ!!] ${npc.spec.nameEn} stopped dead in their tracks staring at your posted scoop photo!`,
            'romance',
            {
              countsCombo: false,
              popupPos: [npc.x, 2.45, npc.z],
              popupSuffix: '📌バズ!',
            },
          );
          continue;
        }

        if (anomalyKind !== 'none') {
          npc.investigateCooldown = 14.0;
          npc.mood = 'lured';
          npc.lureTargetX = anomalyX;
          npc.lureTargetZ = anomalyZ;
          npc.detectGauge = Math.max(npc.detectGauge, anomalyKind === 'ko_peer' ? 0.65 : 0.42);
          dirty.moodsDirty = true;
          emitSoundWave(s, npc.x, npc.z, 5.2, '#f97316', 0.65);
          if (anomalyKind === 'ko_peer') {
            sink.spawnDialogue(
              npc.x,
              2.95,
              npc.z,
              `「おいっ${peerName}が倒れてるぞ!! 誰か近くにいる!! 💢」`,
              `"HEY! ${peerName} is knocked out cold!! Intruder nearby!! 💢"`,
              'bg-orange-100 text-stone-950 border-red-500',
            );
          } else if (anomalyKind === 'fallen_gear') {
            sink.spawnDialogue(
              npc.x,
              2.95,
              npc.z,
              '「ん？ 誰かの帽子と警棒が床に転がってるぞ…!? 🎩」',
              '"Wait—why is someone’s cap lying on the floor?! 🎩"',
              'bg-amber-100 text-stone-950 border-amber-500',
            );
          } else {
            sink.spawnDialogue(
              npc.x,
              2.95,
              npc.z,
              '「うわっ秘密金庫が開けられてる!! 周辺を捜索しろ!! 🔓」',
              '"THE SECRET SAFE IS CRACKED OPEN!! Search the perimeter!! 🔓"',
              'bg-amber-100 text-stone-950 border-red-500',
            );
          }
        }
      }

      // Footstep Hearing Sensor (tightened for authentic stealth tension!)
      if (
        isMakingFootstepNoise &&
        dist < FEEL_TUNING.footstepHearingRadius &&
        npc.mood === 'patrol' &&
        s.disguiseRank < 2
      ) {
        npc.mood = 'lured';
        npc.lureTargetX = s.px;
        npc.lureTargetZ = s.pz;
        npc.detectGauge = Math.max(npc.detectGauge, FEEL_TUNING.footstepDetectFloor);
        npc.rotY = Math.atan2(dx, dz) + Math.PI;
        dirty.moodsDirty = true;
      }

      // Vision Sensor + Zero-Alloc Telemetry Ray Recording
      if (telemetry) telemetry.visionChecks += 1;
      const visionStatus = evaluateNpcVisionSensorDetailed({
        npc,
        px: s.px,
        py: s.py,
        pz: s.pz,
        cartX: s.cartX,
        cartZ: s.cartZ,
        catX: s.catX,
        catZ: s.catZ,
        walls: stage.walls,
        extraWalls,
        isHiding: s.isHiding,
        playerStationaryInBox,
        isSneaking,
        isMakingFootstepNoise,
        inCardboardBox: s.inCardboardBox,
        disguiseRank: s.disguiseRank,
        comedyDisguise: s.comedyDisguise,
        invulnTimer: s.invulnTimer,
        blackoutVisionMult,
        weather,
      });
      if (telemetry && telemetry.visionRayCount < telemetry.visionRays.length) {
        const slot = telemetry.visionRays[telemetry.visionRayCount++];
        slot.npcId = npc.spec.id;
        slot.fromX = npc.x;
        slot.fromZ = npc.z;
        slot.toX = s.px;
        slot.toZ = s.pz;
        slot.status = visionStatus;
      }
      let seesPlayer = visionStatus === 'seen';

      // Director Impersonation Rank 2 Check
      if (seesPlayer && s.disguiseRank === 2) {
        if (npc.spec.role === 'director') {
          npc.mood = 'alert';
          npc.moodTimer = 6.5;
          npc.detectGauge = 1;
          dirty.moodsDirty = true;
          if (npc.alertCooldown <= 0) {
            npc.alertCooldown = 3.5;
            gameAudio.playErrorBuzz();
            sink.spawnPopup(
              npc.x,
              2.7,
              npc.z,
              isEn ? 'IMPOSTOR!!' : '偽物め!!',
              'text-red-100 bg-red-600 border-yellow-200',
            );
            s.lastHeadline = isEn
              ? `[COMEDY BUST!] Real ${npc.spec.nameEn} spotted your Director disguise!!`
              : `【コント展開】本物の${npc.spec.name}に所長なりすましが即バレした!!`;
            s.lastHeadlineTone = 'alert';
          }
        } else if (
          (npc.spec.role === 'guard' || npc.spec.role === 'warden') &&
          npc.saluteCooldown <= 0
        ) {
          npc.mood = 'salute';
          npc.moodTimer = 4.2;
          npc.saluteCooldown = 9.0;
          npc.detectGauge = 0;
          npc.liveSnapped = false;
          dirty.moodsDirty = true;
          gameAudio.playSaluteBugle();
          sink.spawnBurst(npc.x, 1.9, npc.z, '#facc15', 14);
          sink.spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「所長、お顔が違いますが…敬礼っ!!」',
            '"Looking different today, Boss... SALUTE!!"',
            'bg-sky-100 text-stone-950 border-amber-400',
          );
          sink.onRelationEvent(
            npcDisplayName(npc.spec, lang),
            isEn ? 'Fake Director' : '偽所長(あなた)',
            'salute',
          );
          const firstSalute = !s.impersonatorCardAwarded;
          s.impersonatorCardAwarded = true;
          sink.awardScoop(
            firstSalute ? 220 : 80,
            `【SSR所長なりすまし】${npc.spec.name}があなたを本物の所長と信じて敬礼っ!!`,
            `[SSR IMPOSTOR] ${npc.spec.nameEn} saluted your Director disguise!!`,
            'ambush',
            {
              majorFlash: firstSalute,
              cardId: firstSalute ? 'director_impersonator' : undefined,
              popupPos: [npc.x, 2.5, npc.z],
              popupSuffix: '🫡',
            },
          );
          continue;
        }
        seesPlayer = npc.spec.role === 'director';
      }

      if (seesPlayer && playMode !== 'paparazzi_safari') {
        if (s.mirrorShieldTimer > 0) {
          npc.mood = 'stunned';
          npc.moodTimer = 5.5;
          npc.detectGauge = 0;
          dirty.moodsDirty = true;
          gameAudio.playShieldPing();
          sink.spawnBurst(npc.x, 1.8, npc.z, '#fde047', 16);
          continue;
        }
        // Rebalanced Stealth Detection Rate (strolling openly into a vision beam now triggers alert!)
        const fillRate =
          (isSneaking ? 0.92 : 1.88) *
          (npc.trait === 'clumsy' ? 0.75 : 1.0) *
          (s.comedyDisguise === 'doctor' ? 0.68 : 1.0) *
          (s.disguiseTimer > 0 ? 0.56 : 1.0) *
          (extraAssist ? 0.78 : 1.0);
        npc.detectGauge = Math.min(1, npc.detectGauge + dt * fillRate);
        // Continuously refresh Last Known Position while visible!
        if (npc.mood === 'alert' || npc.detectGauge > 0.55) {
          s.lkpActive = true;
          s.lkpX = s.px;
          s.lkpY = s.py;
          s.lkpZ = s.pz;
          s.lkpRotY = s.rotY;
          s.lkpTimer = 6.5;
        }
        if (npc.detectGauge >= 1) {
          if (effChallenges.includes('ghost_strict')) {
            s.defeatTimer = 2.15;
            s.defeatKind = 'despair';
            s.defeatPreviewOnly = false;
            s.defeatReason = isEn
              ? `😱 [DESPAIR] Zero-Spot Ghost failed! Spotted by ${npc.spec.nameEn}!`
              : `😱 【絶望】完全無発見ゴースト失敗…${npc.spec.name}に見つかってしまった！`;
            gameAudio.playDefeatMotif();
            return {gameOver: false, activeAlerts};
          }
          if (npc.mood !== 'alert') {
            npc.mood = 'alert';
            npc.moodTimer = 6.2;
            // Dedicated NPC Reaction #1: Cartoon Surprise Shock Jump!
            npc.reactionKind = 'surprise_jump';
            npc.reactionDuration = 0.65;
            npc.reactionTimer = 0.65;
            s.cameraPunch = Math.max(s.cameraPunch, 0.24);
            s.cameraTrauma = Math.max(s.cameraTrauma, 0.36);
            s.lkpActive = true;
            s.lkpX = s.px;
            s.lkpY = s.py;
            s.lkpZ = s.pz;
            s.lkpRotY = s.rotY;
            s.lkpTimer = 6.5;
            dirty.moodsDirty = true;
            if (npc.alertCooldown <= 0) {
              gameAudio.playSpatialAlert(
                THREE.MathUtils.clamp((npc.x - s.px) / 14, -0.92, 0.92),
              );
              emitSoundWave(s, npc.x, npc.z, 9.5, '#ef4444', 0.85);
              npc.alertCooldown = 3.0;
              s.everAlerted = true;
              s.wantedLevel = Math.min(5, s.wantedLevel + 1);
              s.wantedDecayTimer = 0;

              // === MILESTONE 4 (SPRINT 4.2): RADIO BACKUP & PEER PINCER COOPERATION ===
              if (s.radioBackupCooldown <= 0) {
                let rallied = 0;
                for (let j = 0; j < npcs.length; j++) {
                  const allyG = npcs[j];
                  if (
                    allyG.spec.id === npc.spec.id ||
                    isFriendlyNpcRole(allyG.spec.role) ||
                    allyG.mood !== 'patrol'
                  ) {
                    continue;
                  }
                  if (Math.hypot(allyG.x - npc.x, allyG.z - npc.z) < 11.5) {
                    allyG.mood = 'lured';
                    allyG.lureTargetX = s.px;
                    allyG.lureTargetZ = s.pz;
                    allyG.detectGauge = 0.55;
                    rallied++;
                    if (rallied >= 2) break;
                  }
                }
                if (rallied > 0) {
                  s.radioBackupCooldown = 6.0;
                  sink.spawnDialogue(
                    npc.x,
                    2.95,
                    npc.z,
                    `「応援頼む!! 侵入者を発見した!! (${rallied}名急行📻)」`,
                    `"BACKUP NEEDED!! Intruder spotted!! (${rallied} converging 📻)"`,
                    'bg-red-100 text-red-950 border-red-500',
                  );
                }
              }

              s.lastHeadline = isEn
                ? `[WANTED ★${s.wantedLevel}] Spotted by ${npc.spec.nameEn}! Guards are converging!`
                : `【手配度★${s.wantedLevel}】${npc.spec.name}に見つかった！周囲の看守が包囲に動くぞ！`;
              s.lastHeadlineTone = 'alert';
            }
          } else {
            npc.moodTimer = 5.2;
          }
        } else if (
          (npc.mood === 'patrol' || npc.mood === 'lured') &&
          npc.detectGauge > 0.25
        ) {
          npc.mood = 'suspicious';
        }
      } else {
        const decayMult = s.isHiding ? 2.6 : 1.0;
        npc.detectGauge = Math.max(0, npc.detectGauge - dt * 0.55 * decayMult);
        if (npc.mood === 'alert') {
          npc.moodTimer -= dt * decayMult;
          if (npc.moodTimer <= 0) {
            npc.mood = 'patrol';
            npc.detectGauge = 0;
          }
        } else if (npc.mood === 'suspicious' && npc.detectGauge <= 0.05) {
          npc.mood = 'patrol';
        }
      }

      // === P0 ACTIVE COVER-PEEKING SEARCH AI (Tables / Desks / Crawl Ducts / Lockers / Crates) ===
      const canCoverPeek =
        npc.spec.role === 'guard' ||
        npc.spec.role === 'warden' ||
        npc.spec.role === 'director' ||
        npc.spec.role === 'inspector_boss';

      // If guard spotted the player openly while mid-peek, abort peek and resume hot chase!
      if (seesPlayer && (npc.searchPeekTimer > 0 || npc.searchCoverId !== null)) {
        npc.searchPeekTimer = 0;
        npc.searchCoverId = null;
        if (npc.reactionKind === 'peek_search') {
          npc.reactionKind = 'none';
          npc.reactionTimer = 0;
          dirty.moodsDirty = true;
        }
      }

      // Active crouching flashlight peek in progress
      if (npc.searchPeekTimer > 0 && npc.searchCoverId) {
        if (npc.mood === 'alert') activeAlerts += 1;
        npc.searchPeekTimer = Math.max(0, npc.searchPeekTimer - dt);
        npc.moodTimer = Math.max(npc.moodTimer, 2.2);
        const cover = stage.walls.find((w) => w.id === npc.searchCoverId) ?? null;
        if (cover) {
          npc.rotY = stepAngleTowards(
            npc.rotY,
            Math.atan2(cover.x - npc.x, cover.z - npc.z) + Math.PI,
            9.0 * dt,
          );

          // Fair 1.35s reaction window before the final 0.6s flush-out check!
          if (npc.searchPeekTimer <= 0.6 && playMode !== 'paparazzi_safari') {
            const caughtInLocker =
              (cover.kind === 'locker' || cover.kind === 'crate') &&
              s.isHiding &&
              s.hideWallId === cover.id;
            const caughtUnderCrawl =
              (cover.kind === 'table' ||
                cover.kind === 'desk' ||
                cover.kind === 'crawl_duct') &&
              s.inCrawlCover &&
              Math.abs(s.px - cover.x) < cover.w * 0.5 + 0.55 &&
              Math.abs(s.pz - cover.z) < cover.d * 0.5 + 0.55;
            const caughtInBoxNear =
              s.inCardboardBox &&
              Math.hypot(s.px - cover.x, s.pz - cover.z) < 2.2;

            if (caughtInLocker || caughtUnderCrawl || caughtInBoxNear) {
              npc.searchPeekTimer = 0;
              npc.searchCoverId = null;
              npc.searchCooldown = 9.0;
              if (caughtInLocker) {
                sink.forceFlushHideOut();
              }
              if (caughtInBoxNear) {
                s.inCardboardBox = false;
                s.boxX = s.px;
                s.boxZ = s.pz;
                sink.setInBoxVisual(false);
                sink.setBoxPosVisual([s.px, s.pz]);
              }
              npc.mood = 'alert';
              npc.moodTimer = 7.5;
              npc.detectGauge = 1;
              npc.reactionKind = 'surprise_jump';
              npc.reactionDuration = 0.65;
              npc.reactionTimer = 0.65;
              s.lkpActive = true;
              s.lkpX = s.px;
              s.lkpZ = s.pz;
              s.lkpRotY = s.rotY;
              s.lkpTimer = 7.0;
              s.everAlerted = true;
              s.wantedLevel = Math.min(5, s.wantedLevel + 1);
              s.wantedDecayTimer = 0;
              s.cameraTrauma = Math.max(s.cameraTrauma, 0.54);
              s.cameraPunch = Math.max(s.cameraPunch, 0.3);
              dirty.moodsDirty = true;
              gameAudio.playSpatialAlert(
                THREE.MathUtils.clamp((npc.x - s.px) / 14, -0.92, 0.92),
              );
              emitSoundWave(s, npc.x, npc.z, 9.5, '#ef4444', 0.85);
              sink.spawnBurst(s.px, 1.4, s.pz, '#ef4444', 20);
              sink.spawnDialogue(
                npc.x,
                3.0,
                npc.z,
                caughtInLocker
                  ? '「ロッカーの中か!! 出ろっ!! 見つけたぞ!! 💢」'
                  : '「机の下に潜んでたな!! 見つけたぞっ!! 💢」',
                caughtInLocker
                  ? '"HIDING IN THE LOCKER?! GET OUT HERE!! 💢"'
                  : '"UNDER THE DESK?! FOUND YOU RED-HANDED!! 💢"',
                'bg-red-100 text-red-950 border-red-600',
              );
              s.lastHeadline = isEn
                ? `[🔦 COVER BLOWN!!] ${npc.spec.nameEn} peeked into your hiding spot and flushed you out!!`
                : `【🔦潜伏先バレた!!】${npc.spec.name}に机下・ロッカーを覗き込まれて引きずり出された!!`;
              s.lastHeadlineTone = 'alert';
              if (telemetry) {
                telemetry.lastAiTransition = `${npc.spec.id}->flush_cover`;
              }
            }
          }
        }

        // Completed peek and nobody was inside — player slipped away!
        if (npc.searchPeekTimer <= 0 && npc.searchCoverId) {
          npc.searchCoverId = null;
          npc.searchCooldown = 9.5;
          npc.reactionKind = 'none';
          npc.reactionTimer = 0;
          npc.mood = 'patrol';
          npc.detectGauge = 0;
          dirty.moodsDirty = true;
          sink.spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「ん…気のせいか？ 誰もいないな🤔」',
            '"Hmm… empty? Guess I imagined it 🤔"',
            'bg-amber-100 text-stone-950 border-amber-400',
          );
          if (Math.hypot(s.px - npc.x, s.pz - npc.z) < 9.5) {
            sink.awardScoop(
              60,
              `【💨神回避!!】${npc.spec.name}の机下・ロッカー覗き込み捜索を寸前でかわした！`,
              `[💨 GHOST SLIP!!] Dodged ${npc.spec.nameEn}’s cover-peeking search just in time!`,
              'justice',
              {
                countsCombo: false,
                popupPos: [s.px, 2.35, s.pz],
                popupSuffix: '💨回避!',
              },
            );
          }
        }
      } else if (npc.mood === 'alert') {
        activeAlerts += 1;
        const distToP = Math.hypot(s.px - npc.x, s.pz - npc.z);

        // Boss Inmate Charge Dash
        if (
          npc.spec.role === 'boss_inmate' &&
          !s.isHiding &&
          npc.specialCooldown <= 0 &&
          npc.dashTimer <= 0 &&
          distToP > 2.6 &&
          distToP < 8.5
        ) {
          npc.specialCooldown = 6.0;
          npc.dashTimer = 1.25;
          npc.dashDirX = (s.px - npc.x) / distToP;
          npc.dashDirZ = (s.pz - npc.z) / distToP;
          gameAudio.playMeleePunch();
          sink.spawnBurst(npc.x, 1.2, npc.z, '#f97316', 14);
          sink.spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「オラァッ💨 気合いダッシュ突進だぁ!!」',
            '"RAAAGH!! 💨 POWER CHARGE DASH!!"',
            'bg-orange-200 text-stone-950 border-red-600',
          );
        }

        const isDashing = npc.dashTimer > 0;
        const chaseSpeed =
          npc.spec.speed *
          (isDashing ? 2.2 : 1.42) *
          (npc.trait === 'sprinter' ? 1.2 : 1.0) *
          speedScale;
        // Pursuit respects stealth! If you slip into a duct/table/locker, guards A* path to your LKP
        // and then actively walk up to nearby tables/ducts/lockers to crouch & peek inside!
        const playerHiddenNow = s.isHiding || playerStationaryInBox;
        let chaseTargetX = playerHiddenNow
          ? s.lkpActive
            ? s.lkpX
            : npc.x
          : s.px;
        let chaseTargetY = playerHiddenNow
          ? s.lkpActive
            ? s.lkpY
            : npc.y
          : s.py;
        let chaseTargetZ = playerHiddenNow
          ? s.lkpActive
            ? s.lkpZ
            : npc.z
          : s.pz;

        // Multi-Story Stair Pursuit Callout: alert guards loudly call out when climbing 2F stairs after you!
        if (
          dungeonArch &&
          dungeonArch.stairs.length > 0 &&
          chaseTargetY > 1.35 &&
          npc.y < 1.0 &&
          npc.climbStairCooldown <= 0
        ) {
          npc.climbStairCooldown = 12.0;
          sink.spawnDialogue(
            npc.x,
            npc.y + 2.95,
            npc.z,
            '「2階キャットウォークへ逃げたぞ!! 階段から追い詰めろ!! 🪜」',
            '"THEY CLIMBED TO THE 2F CATWALK!! UP THE STAIRS AFTER THEM!! 🪜"',
            'bg-amber-100 text-red-950 border-red-500',
          );
          if (telemetry) {
            telemetry.lastAiTransition = `${npc.spec.id}->climb_2F`;
          }
        }

        // Pick nearby cover to inspect once guard closes in on LKP while player is hidden
        if (canCoverPeek && playerHiddenNow && npc.searchCooldown <= 0) {
          const lkpRefX = s.lkpActive ? s.lkpX : npc.x;
          const lkpRefZ = s.lkpActive ? s.lkpZ : npc.z;
          if (!npc.searchCoverId && Math.hypot(lkpRefX - npc.x, lkpRefZ - npc.z) < 3.4) {
            const cov = findNearestSearchableCover(stage, lkpRefX, lkpRefZ, 4.4);
            if (cov) {
              npc.searchCoverId = cov.id;
              npc.navTimer = 0;
            }
          }
          if (npc.searchCoverId) {
            const cov = stage.walls.find((w) => w.id === npc.searchCoverId) ?? null;
            if (cov) {
              const spot = findCoverInspectSpot(
                navGrid,
                cov,
                npc.x,
                npc.z,
                s.cartX,
                s.cartZ,
              );
              chaseTargetX = spot[0];
              chaseTargetZ = spot[1];
              if (Math.hypot(spot[0] - npc.x, spot[1] - npc.z) < 1.05) {
                npc.searchPeekTimer = 1.95;
                npc.reactionKind = 'peek_search';
                npc.reactionDuration = 1.95;
                npc.reactionTimer = 1.95;
                npc.moodTimer = Math.max(npc.moodTimer, 3.0);
                dirty.moodsDirty = true;
                emitSoundWave(s, npc.x, npc.z, 4.8, '#f59e0b', 0.65);
                const isLocker = cov.kind === 'locker' || cov.kind === 'crate';
                sink.spawnDialogue(
                  npc.x,
                  2.95,
                  npc.z,
                  isLocker
                    ? '「このロッカー怪しいな…開けて覗くぞ!! 🔦」'
                    : '「ん？ 机の下・ダクトに隠れてないか…覗いてやるぞ!! 🔦」',
                  isLocker
                    ? '"This locker looks suspicious… opening it now! 🔦"'
                    : '"Hiding under the desk or duct? Let me peek under! 🔦"',
                  'bg-amber-200 text-stone-950 border-red-500',
                );
                if (telemetry) {
                  telemetry.lastAiTransition = `${npc.spec.id}->peek(${cov.kind})`;
                }
              }
            } else {
              npc.searchCoverId = null;
            }
          }
        }

        const targetDist = Math.hypot(chaseTargetX - npc.x, chaseTargetZ - npc.z);
        const targetElevDiff = Math.abs(chaseTargetY - npc.y);
        if (npc.searchPeekTimer <= 0 && (targetDist > 0.62 || targetElevDiff > 0.85)) {
          if (isDashing && npc.y < 0.5 && chaseTargetY < 1.1) {
            const nextX = npc.x + npc.dashDirX * chaseSpeed * dt;
            const nextZ = npc.z + npc.dashDirZ * chaseSpeed * dt;
            const hitsCart =
              Math.abs(nextX - s.cartX) < 1.25 && Math.abs(nextZ - s.cartZ) < 0.92;
            if (!hitsCart && !isBlockedByWalls(nextX, nextZ, stage.walls, 0.55, extraWalls)) {
              npc.x = THREE.MathUtils.clamp(
                nextX,
                -stage.arenaHalfSize + 1,
                stage.arenaHalfSize - 1,
              );
              npc.z = THREE.MathUtils.clamp(
                nextZ,
                -stage.arenaHalfSize + 1,
                stage.arenaHalfSize - 1,
              );
            }
            npc.rotY = stepAngleTowards(
              npc.rotY,
              Math.atan2(npc.dashDirX, npc.dashDirZ) + Math.PI,
              7.5 * dt,
            );
          } else {
            stepAgentMultiStory({
              agent: npc,
              targetX: chaseTargetX,
              targetY: chaseTargetY,
              targetZ: chaseTargetZ,
              speed: chaseSpeed,
              turnRate: 8.5,
              dt,
              grid: navGrid,
              stage,
              dungeonArch,
              dungeonRt,
              extraWalls,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.48,
              repathInterval: 0.35,
            });
          }
        } else if (npc.searchPeekTimer <= 0) {
          // Reached Last Known Position and lost player — look left & right confused!
          npc.rotY += Math.sin(elapsedTime * 5.2 + i) * dt * 2.6;
        }

        if (
          !s.isHiding &&
          Math.abs(s.py - npc.y) < 1.25 &&
          distToP < 1.25 &&
          s.invulnTimer <= 0 &&
          npc.hitCooldown <= 0
        ) {
          // Max Affinity ♥5 Forgiveness Shield
          if ((affinityMap[npc.spec.role] ?? 0) >= 5 && !s.forgiveUsed) {
            s.forgiveUsed = true;
            s.invulnTimer = 3.0;
            npc.hitCooldown = 5.0;
            npc.mood = 'charmed';
            npc.moodTimer = 8.0;
            npc.detectGauge = 0;
            dirty.moodsDirty = true;
            gameAudio.playConfirmSelect();
            sink.spawnBurst(npc.x, 1.9, npc.z, '#f472b6', 20);
            sink.spawnDialogue(
              npc.x,
              3.0,
              npc.z,
              '「好感度♥5特典♡ 今回だけ見逃してあげるわ！」',
              '"♥5 Max Affinity Perk ♡ I’ll look the other way just once!"',
              'bg-pink-100 text-rose-950 border-pink-400',
            );
            continue;
          }
          s.lives -= 1;
          s.invulnTimer = FEEL_TUNING.damageInvulnSec;
          s.shakeTimer = FEEL_TUNING.damageShakeSec;
          s.cameraTrauma = Math.max(s.cameraTrauma, 0.82);
          s.cameraPunch = Math.max(s.cameraPunch, 0.42);
          // Expressive Player Hit-React & Knockback Recoil away from attacker!
          const kbDx = s.px - npc.x;
          const kbDz = s.pz - npc.z;
          const kbLen = Math.hypot(kbDx, kbDz);
          const kbNx = kbLen > 0.05 ? kbDx / kbLen : Math.sin(s.rotY);
          const kbNz = kbLen > 0.05 ? kbDz / kbLen : Math.cos(s.rotY);
          s.hitReactDuration = 0.62;
          s.hitReactTimer = 0.62;
          s.hitKnockbackVx = kbNx * 7.8;
          s.hitKnockbackVz = kbNz * 7.8;
          s.rotY = Math.atan2(-kbNx, -kbNz) + Math.PI;
          s.rollTimer = 0;
          s.actionAnimTimer = 0;
          s.comboCount = 0;
          s.comboTimer = 0;
          npc.hitCooldown = 1.9;
          // Stay alert after tackling so player must genuinely break LOS via ducts/tables/lockers!
          npc.moodTimer = Math.max(npc.moodTimer, 3.6);
          gameAudio.playGeneralDamage();
          sink.onDamageFlash();
          sink.spawnBurst(s.px, 1.3, s.pz, '#ef4444', 22);
          sink.spawnBurst(s.px, 1.15, s.pz, '#f5efe0', 12);
          s.lastHeadline = isEn
            ? s.lives === 1
              ? `[CRITICAL! 1 HEART] Outfit battered by ${npc.spec.nameEn}! Hide in a duct or locker!`
              : `[BUSTED] Tackled by ${npc.spec.nameEn}! Outfit scuffed — break line of sight!`
            : s.lives === 1
              ? `【ピンチ残り♥1!!】${npc.spec.name}にボロボロにされた！ダクトや机下へ逃げ込め！`
              : `【現行犯ダメージ】${npc.spec.name}に押し倒され衣装が傷んだ！急いで死角へ逃げろ！`;
          s.lastHeadlineTone = 'alert';

          if (
            playMode === 'free_chaos' ||
            playMode === 'dojo' ||
            playMode === 'action_gym'
          ) {
            s.lives = getConfig('startingLives');
            sink.setLivesUi(s.lives);
          } else {
            sink.setLivesUi(s.lives);
            if (s.lives <= 0) {
              // Branch dramatically between Angel Ascension (high-wanted / heavy boss KO) vs. Red-Handed Arrest!
              const isAngelKo =
                s.wantedLevel >= 3 ||
                npc.spec.role === 'director' ||
                npc.spec.role === 'boss_inmate' ||
                npc.spec.role === 'inspector_boss';
              s.defeatTimer = 2.25;
              s.defeatKind = isAngelKo ? 'angel' : 'arrest';
              s.defeatPreviewOnly = false;
              s.arrestingNpcId = npc.spec.id;
              s.defeatReason = isAngelKo
                ? isEn
                  ? `😇 [ASCENDED] Knocked sky-high by ${npc.spec.nameEn}! Your soul floated away…`
                  : `😇 【天使昇天】${npc.spec.name}の強烈な一撃で魂が天へ昇ってしまった…！`
                : isEn
                  ? `🚓 [ARRESTED] Caught red-handed by ${npc.spec.nameEn}!`
                  : `🚓 【現行犯逮捕】${npc.spec.name}に現行犯確保されてしまった！`;
              gameAudio.playDefeatMotif();
              sink.spawnDialogue(
                npc.x,
                3.0,
                npc.z,
                isAngelKo
                  ? '「あっ…やりすぎて天へ昇っちゃった!? 😇」'
                  : '「確保ォ!! 明日の朝刊はお預けだな!! 🚓」',
                isAngelKo
                  ? '"Oops… hit too hard, they’re ascending to heaven?! 😇"'
                  : '"BOOKED RED-HANDED!! No front page for you tonight!! 🚓"',
                isAngelKo
                  ? 'bg-amber-100 text-stone-950 border-amber-400'
                  : 'bg-red-100 text-red-950 border-red-600',
              );
              return {gameOver: false, activeAlerts};
            }
          }
        }
      } else if (npc.mood === 'lured') {
        let lureGoalX = npc.lureTargetX;
        let lureGoalZ = npc.lureTargetZ;

        // If investigating a noise/anomaly near a table/duct/locker, walk to its edge & peek inside!
        if (
          canCoverPeek &&
          npc.searchCooldown <= 0 &&
          pools.lures.length === 0 &&
          pools.holos.length === 0 &&
          pools.decoys.length === 0
        ) {
          if (
            !npc.searchCoverId &&
            Math.hypot(npc.lureTargetX - npc.x, npc.lureTargetZ - npc.z) < 2.6
          ) {
            const cov = findNearestSearchableCover(
              stage,
              npc.lureTargetX,
              npc.lureTargetZ,
              3.8,
            );
            if (cov) {
              npc.searchCoverId = cov.id;
              npc.navTimer = 0;
            }
          }
          if (npc.searchCoverId) {
            const cov = stage.walls.find((w) => w.id === npc.searchCoverId) ?? null;
            if (cov) {
              const spot = findCoverInspectSpot(
                navGrid,
                cov,
                npc.x,
                npc.z,
                s.cartX,
                s.cartZ,
              );
              lureGoalX = spot[0];
              lureGoalZ = spot[1];
              if (Math.hypot(spot[0] - npc.x, spot[1] - npc.z) < 1.05) {
                npc.searchPeekTimer = 1.95;
                npc.reactionKind = 'peek_search';
                npc.reactionDuration = 1.95;
                npc.reactionTimer = 1.95;
                dirty.moodsDirty = true;
                emitSoundWave(s, npc.x, npc.z, 4.5, '#f59e0b', 0.62);
                const isLocker = cov.kind === 'locker' || cov.kind === 'crate';
                sink.spawnDialogue(
                  npc.x,
                  2.95,
                  npc.z,
                  isLocker
                    ? '「足音が消えたな…ロッカーの中を確認するぞ！🔦」'
                    : '「物音がしたぞ…机の下を覗き込んで確認するか！🔦」',
                  isLocker
                    ? '"Footsteps stopped here… checking inside this locker! 🔦"'
                    : '"Heard a sound… let me peek beneath this table! 🔦"',
                  'bg-amber-200 text-stone-950 border-amber-500',
                );
              }
            } else {
              npc.searchCoverId = null;
            }
          }
        }

        const lDist = Math.hypot(lureGoalX - npc.x, lureGoalZ - npc.z);
        if (npc.searchPeekTimer <= 0 && (lDist > 0.95 || npc.y > 0.35)) {
          stepAgentMultiStory({
            agent: npc,
            targetX: lureGoalX,
            targetY: 0,
            targetZ: lureGoalZ,
            speed: npc.spec.speed * 0.96 * speedScale,
            turnRate: 6.5,
            dt,
            grid: navGrid,
            stage,
            dungeonArch,
            dungeonRt,
            extraWalls,
            cartX: s.cartX,
            cartZ: s.cartZ,
            pad: 0.46,
            repathInterval: 0.45,
          });
        } else if (npc.searchPeekTimer <= 0) {
          npc.rotY += Math.sin(elapsedTime * 2.4 + i) * dt * 1.1;
        }
      } else {
        const wp = npc.spec.waypoints[npc.waypointIdx];
        const wdx = wp[0] - npc.x;
        const wdz = wp[1] - npc.z;
        const wDist = Math.hypot(wdx, wdz);
        if (wDist < 0.48 && npc.y < 0.35) {
          npc.waitTimer += dt;
          if (npc.waitTimer > 0.65) {
            npc.waitTimer = 0;
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.spec.waypoints.length;
            npc.navTimer = 0;
          }
        } else {
          const pSpeed =
            npc.spec.speed *
            speedScale *
            (npc.trait === 'hotblooded' ? 1.12 : 1.0) *
            (npc.mood === 'suspicious' ? 0.55 : 1.0);
          stepAgentMultiStory({
            agent: npc,
            targetX: wp[0],
            targetY: 0,
            targetZ: wp[1],
            speed: pSpeed,
            turnRate: 5.5,
            dt,
            grid: navGrid,
            stage,
            dungeonArch,
            dungeonRt,
            extraWalls,
            cartX: s.cartX,
            cartZ: s.cartZ,
            pad: 0.44,
            repathInterval: 0.6,
          });
        }
      }
    } else {
      // Friendly NPC normal patrol
      const wp = npc.spec.waypoints[npc.waypointIdx];
      const wdx = wp[0] - npc.x;
      const wdz = wp[1] - npc.z;
      const wDist = Math.hypot(wdx, wdz);
      if (wDist < 0.35) {
        npc.waitTimer += dt;
        if (npc.waitTimer > 1.2) {
          npc.waitTimer = 0;
          npc.waypointIdx = (npc.waypointIdx + 1) % npc.spec.waypoints.length;
        }
      } else {
        stepAgentAlongNavPath({
          agent: npc,
          targetX: wp[0],
          targetZ: wp[1],
          speed: npc.spec.speed,
          turnRate: 5.0,
          dt,
          grid: navGrid,
          stage,
          extraWalls,
          cartX: s.cartX,
          cartZ: s.cartZ,
          pad: 0.44,
          repathInterval: 0.65,
        });
      }
    }

    // Multi-Story Elevation Gravity & Stair Settling for ALL NPCs (guards knocked off 2F fall cleanly to 1F!)
    if (dungeonArch) {
      const npcFloorY = sampleDungeonFloorElevation(
        npc.x,
        npc.z,
        npc.y,
        dungeonArch,
      );
      if (npc.y > npcFloorY + 0.16) {
        npc.vy -= 24.0 * dt;
        npc.y += npc.vy * dt;
        if (npc.y <= npcFloorY) {
          npc.y = npcFloorY;
          npc.vy = 0;
        }
      } else {
        npc.y += (npcFloorY - npc.y) * Math.min(1, 20 * dt);
        if (npcFloorY === 0 && npc.y < 0.02) npc.y = 0;
        npc.vy = 0;
      }
    } else {
      npc.y = 0;
      npc.vy = 0;
    }

    // Conveyor Push on NPCs (ground floor only, respects walls & closed doors/shutters!)
    if (npc.y < 0.85 && stage.conveyors && stage.conveyors.length > 0) {
      const cSignNpc = s.conveyorsReversed ? -1 : 1;
      for (let ci = 0; ci < stage.conveyors.length; ci++) {
        const cb = stage.conveyors[ci];
        if (
          Math.abs(npc.x - cb.x) <= cb.w * 0.5 &&
          Math.abs(npc.z - cb.z) <= cb.d * 0.5
        ) {
          const nx = THREE.MathUtils.clamp(
            npc.x + cb.vx * cSignNpc * 0.85 * dt,
            -stage.arenaHalfSize + 1,
            stage.arenaHalfSize - 1,
          );
          const nz = THREE.MathUtils.clamp(
            npc.z + cb.vz * cSignNpc * 0.85 * dt,
            -stage.arenaHalfSize + 1,
            stage.arenaHalfSize - 1,
          );
          if (!isBlockedByWalls(nx, nz, stage.walls, 0.45, extraWalls)) {
            npc.x = nx;
            npc.z = nz;
          }
        }
      }
    }

    // Soft NPC-to-NPC Solid Body Separation (prevents guards & inmates from merging inside each other!)
    if (
      npc.mood !== 'stunned' &&
      npc.mood !== 'rendezvous' &&
      npc.mood !== 'triangle'
    ) {
      for (let j = i + 1; j < npcs.length; j++) {
        const other = npcs[j];
        if (other.mood === 'stunned' || Math.abs(npc.y - other.y) > 1.2) continue;
        const sdx = npc.x - other.x;
        const sdz = npc.z - other.z;
        const sDist = Math.hypot(sdx, sdz);
        if (sDist > 0.001 && sDist < 0.76) {
          const sep = (0.76 - sDist) * 0.35;
          const snx = sdx / sDist;
          const snz = sdz / sDist;
          const ax = npc.x + snx * sep;
          const az = npc.z + snz * sep;
          const bx = other.x - snx * sep;
          const bz = other.z - snz * sep;
          if (!isBlockedByWalls(ax, az, stage.walls, 0.42, extraWalls)) {
            npc.x = ax;
            npc.z = az;
          }
          if (!isBlockedByWalls(bx, bz, stage.walls, 0.42, extraWalls)) {
            other.x = bx;
            other.z = bz;
          }
        }
      }
    }

    if (npc.mood !== prevMood) {
      dirty.moodsDirty = true;
      if (telemetry) telemetry.lastAiTransition = `${npc.spec.id}:${prevMood}->${npc.mood}`;
    }

    // Direct 3D Visual Ref Mutations (60Hz zero-React-render!)
    if (npc.groupRef) {
      const bounceY =
        npc.mood === 'scuffle' || npc.mood === 'triangle'
          ? Math.abs(Math.sin(npc.scufflePhase)) * 0.38
          : npc.mood === 'dancing' || npc.mood === 'spectator'
            ? Math.abs(Math.sin(elapsedTime * 9 + i)) * 0.28
            : npc.mood === 'rendezvous'
              ? Math.abs(Math.sin(elapsedTime * 4)) * 0.12
              : 0;
      npc.groupRef.position.set(npc.x, npc.y + bounceY, npc.z);
      npc.groupRef.rotation.y = npc.rotY;
    }
    if (npc.coneMeshRef) {
      const coneVisible =
        npc.mood !== 'stunned' &&
        npc.mood !== 'scuffle' &&
        npc.mood !== 'rendezvous' &&
        npc.mood !== 'triangle' &&
        npc.mood !== 'salute' &&
        npc.mood !== 'dancing' &&
        npc.mood !== 'spectator';
      npc.coneMeshRef.visible = coneVisible;
      npc.coneMeshRef.scale.set(1, 1, 1);
      if (coneVisible && (visionConeFrameTick + i) % 2 === 0) {
        const visualRange =
          npc.spec.visionRange *
          blackoutVisionMult *
          (npc.trait === 'clumsy' ? 0.78 : npc.trait === 'eagle_eye' ? 1.25 : 1.0) *
          (npc.mood === 'lured' ? 0.65 : 1.0);
        const visualHalfAngle =
          npc.spec.visionHalfAngle *
          (npc.trait === 'eagle_eye' ? 0.75 : 1.0) *
          (weather === 'storm' ? 0.85 : 1.0);
        updateOccludedVisionCone({
          coneMesh: npc.coneMeshRef,
          originX: npc.x,
          originZ: npc.z,
          rotY: npc.rotY,
          maxRange: visualRange,
          halfAngle: visualHalfAngle,
          walls: stage.walls,
          extraWalls,
          arenaHalfSize: stage.arenaHalfSize,
          isSneaking,
          cartX: s.cartX,
          cartZ: s.cartZ,
        });
      }
    }
    if (npc.coneMatRef) {
      if (colorblindMode) {
        if (npc.mood === 'alert') {
          npc.coneMatRef.color.set('#f97316');
          npc.coneMatRef.opacity = 0.56;
        } else if (npc.mood === 'suspicious') {
          npc.coneMatRef.color.set('#facc15');
          npc.coneMatRef.opacity = 0.46;
        } else if (npc.mood === 'charmed' || npc.mood === 'rendezvous') {
          npc.coneMatRef.color.set('#ec4899');
          npc.coneMatRef.opacity = 0.44;
        } else if (npc.mood === 'bribed' || npc.mood === 'lured') {
          npc.coneMatRef.color.set('#fde047');
          npc.coneMatRef.opacity = 0.38;
        } else {
          npc.coneMatRef.color.set(
            npc.spec.role === 'director' ? '#d946ef' : '#0ea5e9',
          );
          npc.coneMatRef.opacity = 0.36;
        }
      } else if (npc.mood === 'alert') {
        npc.coneMatRef.color.set('#ef4444');
        npc.coneMatRef.opacity = 0.44;
      } else if (npc.mood === 'suspicious') {
        npc.coneMatRef.color.set('#f97316');
        npc.coneMatRef.opacity = 0.36;
      } else if (npc.mood === 'charmed' || npc.mood === 'rendezvous') {
        npc.coneMatRef.color.set('#f472b6');
        npc.coneMatRef.opacity = 0.32;
      } else if (npc.mood === 'bribed' || npc.mood === 'lured') {
        npc.coneMatRef.color.set('#facc15');
        npc.coneMatRef.opacity = 0.28;
      } else {
        npc.coneMatRef.color.set(
          s.blackoutTimer > 0
            ? '#a855f7'
            : npc.spec.role === 'director'
              ? '#f43f5e'
              : '#f59e0b',
        );
        npc.coneMatRef.opacity = npc.spec.role === 'director' ? 0.3 : 0.24;
      }
    }
  }

  // Crowd Spectator Mob & Multi-Romance UR Milestone Triggers
  const dramaCenter = npcs.find(
    (n) => n.mood === 'triangle' || n.mood === 'dancing',
  );
  if (dramaCenter) {
    let spectatorsNow = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.mood === 'spectator') {
        spectatorsNow++;
        continue;
      }
      if (
        n.spec.id !== dramaCenter.spec.id &&
        n.mood === 'patrol' &&
        n.spec.role !== 'informant' &&
        Math.hypot(n.x - dramaCenter.x, n.z - dramaCenter.z) < 14.5
      ) {
        n.mood = 'spectator';
        n.moodTimer = 10.0;
        n.lureTargetX = dramaCenter.x;
        n.lureTargetZ = dramaCenter.z;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        spectatorsNow++;
      }
    }
    if (spectatorsNow >= 2 && !s.crowdMobAwarded) {
      s.crowdMobAwarded = true;
      gameAudio.playVictoryFanfare();
      sink.awardScoop(
        460,
        '【UR満員御礼!!】ヤジ馬看守まで殺到して拍手喝采の大パニック現場に!!',
        '[UR MOB PANIC!!] Spectator guards swarmed to cheer & film the chaos!!',
        'romance',
        {
          majorFlash: true,
          cardId: 'crowd_panic_mob',
          popupPos: [dramaCenter.x, 2.7, dramaCenter.z],
          popupSuffix: '👏UR!!',
        },
      );
    }
  }

  if (romanceActiveCount + dancingActiveCount >= 5 && !s.lovePentagonAwarded) {
    s.lovePentagonAwarded = true;
    s.shakeTimer = 0.48;
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(s.px, 2.5, s.pz, '#ff4d8d', 34);
    sink.spawnBurst(s.px, 2.8, s.pz, '#38bdf8', 26);
    sink.awardScoop(
      1000,
      '【UR愛のビッグバン!!】監獄五角関係・5人同時恋＆ダンス大爆発!! +1000pt!!',
      '[UR LOVE BIG BANG!!] 5-Way Prison Love Pentagon & Dance Eruption!! +1000pt!!',
      'romance',
      {
        alignmentDelta: +30,
        majorFlash: true,
        cardId: 'love_pentagon_bigbang',
        isFoil: true,
        popupPos: [s.px, 3.0, s.pz],
        popupSuffix: '💥UR+1000!!',
      },
    );
  }
  if (romanceActiveCount >= 4 && !s.loveSquareAwarded) {
    s.loveSquareAwarded = true;
    s.shakeTimer = 0.42;
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(s.px, 2.3, s.pz, '#ff4d8d', 30);
    sink.spawnBurst(s.px, 2.6, s.pz, '#facc15', 22);
    sink.awardScoop(
      750,
      '【UR伝説・四角関係超修羅場!!】4人以上が同時に恋の嵐へ突入!! +750pt!!',
      '[UR LEGENDARY LOVE SQUARE!!] 4+ Hearts Collided in Ultimate Chaos!! +750pt!!',
      'romance',
      {
        alignmentDelta: +25,
        majorFlash: true,
        cardId: 'love_square_chaos',
        isFoil: true,
        popupPos: [s.px, 2.9, s.pz],
        popupSuffix: '💘UR+750!!',
      },
    );
  }
  if (chaosNpcCount >= 4 && !s.musicalAwarded) {
    s.musicalAwarded = true;
    s.shakeTimer = 0.4;
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(s.px, 2.2, s.pz, '#f472b6', 26);
    sink.spawnBurst(s.px, 2.5, s.pz, '#facc15', 20);
    sink.awardScoop(
      580,
      '【UR神回!!】全看守大集合・監獄ミュージカル開幕!! 空前絶後の4人同時大カオス!!',
      '[UR MYTHIC!!] MIDNIGHT PRISON MUSICAL!! 4+ Guards & Inmates in Total Chaos!!',
      'romance',
      {
        majorFlash: true,
        cardId: 'prison_musical',
        popupPos: [s.px, 2.8, s.pz],
        popupSuffix: '🎶UR!!',
      },
    );
  }

  return {gameOver: false, activeAlerts};
}

export function stepGuardDogs(params: {
  dt: number;
  elapsedTime: number;
  s: SimRuntime;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  extraWalls?: WallBox[];
  dogs: RuntimeDog[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  isSneaking: boolean;
  extraAssist: boolean;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  effChallenges: ChallengeModifierId[];
  activeDirective: DirectiveCardId | null;
  colorblindMode: boolean;
  lang: Lang;
  sink: SimEventSink;
  telemetry?: FrameTelemetry;
}): {gameOver: boolean; activeAlerts: number} {
  const {
    dt,
    elapsedTime,
    s,
    stage,
    dungeonArch,
    extraWalls,
    dogs,
    pools,
    dirty,
    isSneaking,
    extraAssist,
    playMode,
    difficulty,
    effChallenges,
    activeDirective,
    colorblindMode,
    lang,
    sink,
    telemetry,
  } = params;
  const isEn = lang === 'en';
  const diffSpeed =
    difficulty === 'hell' ? 1.22 : difficulty === 'casual' ? 0.85 : 1.0;
  const diffVision =
    difficulty === 'hell' ? 1.28 : difficulty === 'casual' ? 0.78 : 1.0;
  const slowMoScale = s.slowMoTimer > 0 ? 0.45 : 1.0;
  const speedScale =
    getConfig('guardSpeedScale') *
    diffSpeed *
    slowMoScale *
    (effChallenges.includes('speed_guards') ? 1.28 : 1.0) *
    (extraAssist ? 0.85 : 1.0) *
    (1.0 + s.wantedLevel * 0.04);
  const dirVisionMult = activeDirective === 'shadow_ninja' ? 0.72 : 1.0;
  const blackoutVisionMult =
    (s.blackoutTimer > 0 ? 0.52 : 1.0) * diffVision * dirVisionMult;

  const navGrid = getStageNavGrid(stage, dungeonArch?.roomWalls);
  let activeAlerts = 0;

  for (let i = 0; i < dogs.length; i++) {
    const dog = dogs[i];
    if (dog.hitCooldown > 0) dog.hitCooldown = Math.max(0, dog.hitCooldown - dt);
    if (dog.fxTimer > 0) dog.fxTimer = Math.max(0, dog.fxTimer - dt);
    const prevDogMood = dog.mood;

    if (dog.mood === 'tamed') {
      dog.moodTimer -= dt;
      dog.rotY += dt * 2.4;
      if (dog.fxTimer <= 0) {
        dog.fxTimer = 0.9;
        sink.spawnBurst(dog.x, 1.0, dog.z, '#f472b6', 5);
      }
      if (dog.moodTimer <= 0) {
        dog.mood = 'patrol';
        dog.liveSnapped = false;
        dog.detectGauge = 0;
      }
    } else {
      let snackLure: RuntimeLure | null = null;
      let snackDist = 13.5;
      for (let li = 0; li < pools.lures.length; li++) {
        const lr = pools.lures[li];
        const d = Math.hypot(lr.x - dog.x, lr.z - dog.z);
        if (d < snackDist) {
          snackDist = d;
          snackLure = lr;
        }
      }
      if (snackLure) {
        if (snackDist < 1.35) {
          dog.mood = 'tamed';
          dog.moodTimer = 18;
          dog.detectGauge = 0;
          s.dogTameCount += 1;
          gameAudio.playConfirmSelect();
          sink.spawnBurst(dog.x, 1.1, dog.z, '#f472b6', 18);
          sink.onAffinityGain('k9');
          sink.awardScoop(
            150,
            `【SR番犬懐柔】${dog.spec.name}が投げたお菓子でメロメロ懐きモード♡`,
            `[SR GOOD BOY] ${dog.spec.nameEn} fell head over paws for your tossed snack ♡`,
            'romance',
            {alignmentDelta: +12, majorFlash: true, cardId: 'k9_sweetheart'},
          );
          sink.checkStageMissionComplete();
        } else {
          stepAgentAlongNavPath({
            agent: dog,
            targetX: snackLure.x,
            targetZ: snackLure.z,
            speed: dog.spec.speed * 1.15,
            turnRate: 8.5,
            dt,
            grid: navGrid,
            stage,
            extraWalls,
            cartX: s.cartX,
            cartZ: s.cartZ,
            pad: 0.44,
            repathInterval: 0.4,
          });
        }
      } else {
        const dx = s.px - dog.x;
        const dz = s.pz - dog.z;
        const dist = Math.hypot(dx, dz);
        const effRange =
          dog.spec.visionRange * blackoutVisionMult * (isSneaking ? 0.72 : 1.0);
        let sniffsPlayer = false;
        if (
          playMode !== 'paparazzi_safari' &&
          !s.isHiding &&
          s.py < 1.35 &&
          s.cloakTimer <= 0 &&
          dist < effRange &&
          s.invulnTimer <= 0
        ) {
          if (telemetry) telemetry.visionChecks += 1;
          const fwdX = -Math.sin(dog.rotY);
          const fwdZ = -Math.cos(dog.rotY);
          const cosAngle = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
          if (
            dist < 3.2 ||
            (cosAngle > Math.cos(dog.spec.visionHalfAngle) &&
              hasLineOfSight(
                dog.x,
                dog.z,
                s.px,
                s.pz,
                stage.walls,
                isSneaking,
                extraWalls,
              ))
          ) {
            sniffsPlayer = true;
          }
        }

        if (sniffsPlayer) {
          dog.detectGauge = Math.min(1, dog.detectGauge + dt * 1.65);
          if (dog.detectGauge >= 1) {
            if (effChallenges.includes('ghost_strict')) {
              s.finished = true;
              gameAudio.playDefeatMotif();
              sink.setGameOver(
                isEn
                  ? `👻 Zero-Spot Ghost failed! Sniffed out by ${dog.spec.nameEn}!`
                  : `👻 完全無発見ゴースト失敗！${dog.spec.name}に嗅ぎつけられた！`,
              );
              return {gameOver: true, activeAlerts};
            }
            if (dog.mood !== 'alert') {
              dog.mood = 'alert';
              dog.moodTimer = 5.0;
              s.everAlerted = true;
              gameAudio.playErrorBuzz();
              s.lastHeadline = isEn
                ? `[K9 ALERT] ${dog.spec.nameEn} sniffed through your disguise! Toss a snack!`
                : `【番犬察知】${dog.spec.name}に変装を見破られた！お菓子を投げて懐柔せよ！`;
              s.lastHeadlineTone = 'alert';
            } else {
              dog.moodTimer = 4.0;
            }
          }
        } else {
          const decayMult = s.isHiding ? 2.5 : 1.0;
          dog.detectGauge = Math.max(0, dog.detectGauge - dt * 0.6 * decayMult);
          if (dog.mood === 'alert') {
            dog.moodTimer -= dt * decayMult;
            if (dog.moodTimer <= 0) {
              dog.mood = 'patrol';
              dog.detectGauge = 0;
            }
          }
        }

        if (dog.mood === 'alert') {
          activeAlerts += 1;
          const distToP = Math.hypot(s.px - dog.x, s.pz - dog.z);
          if (!s.isHiding && distToP > 0.5) {
            stepAgentAlongNavPath({
              agent: dog,
              targetX: s.px,
              targetZ: s.pz,
              speed: dog.spec.speed * 1.25 * speedScale,
              turnRate: 9.0,
              dt,
              grid: navGrid,
              stage,
              extraWalls,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.44,
              repathInterval: 0.32,
            });
          }
          if (
            !s.isHiding &&
            s.py < 1.35 &&
            distToP < 1.25 &&
            s.invulnTimer <= 0 &&
            dog.hitCooldown <= 0
          ) {
            s.lives -= 1;
            s.invulnTimer = FEEL_TUNING.damageInvulnSec;
            s.shakeTimer = FEEL_TUNING.damageShakeSec;
            s.cameraTrauma = Math.max(s.cameraTrauma, 0.72);
            s.cameraPunch = Math.max(s.cameraPunch, 0.36);
            const kbDx = s.px - dog.x;
            const kbDz = s.pz - dog.z;
            const kbLen = Math.hypot(kbDx, kbDz);
            const kbNx = kbLen > 0.05 ? kbDx / kbLen : Math.sin(s.rotY);
            const kbNz = kbLen > 0.05 ? kbDz / kbLen : Math.cos(s.rotY);
            s.hitReactDuration = 0.58;
            s.hitReactTimer = 0.58;
            s.hitKnockbackVx = kbNx * 7.2;
            s.hitKnockbackVz = kbNz * 7.2;
            s.rotY = Math.atan2(-kbNx, -kbNz) + Math.PI;
            s.rollTimer = 0;
            s.actionAnimTimer = 0;
            s.comboCount = 0;
            s.comboTimer = 0;
            dog.hitCooldown = 2.5;
            dog.mood = 'patrol';
            dog.detectGauge = 0;
            gameAudio.playGeneralDamage();
            sink.onDamageFlash();
            sink.spawnBurst(s.px, 1.1, s.pz, '#ef4444', 18);
            s.lastHeadline = isEn
              ? `[K9 BUST] Caught by ${dog.spec.nameEn}! Lost a heart!`
              : `【番犬タックル】${dog.spec.name}に取り押さえられた！耐久ハート減少！`;
            s.lastHeadlineTone = 'alert';
            if (
              playMode === 'free_chaos' ||
              playMode === 'dojo' ||
              playMode === 'action_gym'
            ) {
              s.lives = getConfig('startingLives');
              sink.setLivesUi(s.lives);
            } else {
              sink.setLivesUi(s.lives);
              if (s.lives <= 0) {
                const isAngelKo = s.wantedLevel >= 3;
                s.defeatTimer = 2.2;
                s.defeatKind = isAngelKo ? 'angel' : 'arrest';
                s.defeatPreviewOnly = false;
                s.arrestingNpcId = null;
                s.defeatReason = isAngelKo
                  ? isEn
                    ? `😇 [ASCENDED] Tackled into orbit by ${dog.spec.nameEn}!`
                    : `😇 【天使昇天】${dog.spec.name}の猛タックルで昇天してしまった…！`
                  : isEn
                    ? `🚓 [ARRESTED] Cornered by ${dog.spec.nameEn}!`
                    : `🚓 【現行犯逮捕】${dog.spec.name}に追い詰められて確保された！`;
                gameAudio.playDefeatMotif();
                return {gameOver: false, activeAlerts};
              }
            }
          }
        } else {
          const wp = dog.spec.waypoints[dog.waypointIdx];
          const wdx = wp[0] - dog.x;
          const wdz = wp[1] - dog.z;
          const wDist = Math.hypot(wdx, wdz);
          if (wDist < 0.35) {
            dog.waitTimer += dt;
            if (dog.waitTimer > 0.5) {
              dog.waitTimer = 0;
              dog.waypointIdx = (dog.waypointIdx + 1) % dog.spec.waypoints.length;
            }
          } else {
            stepAgentAlongNavPath({
              agent: dog,
              targetX: wp[0],
              targetZ: wp[1],
              speed: dog.spec.speed * speedScale,
              turnRate: 6.5,
              dt,
              grid: navGrid,
              stage,
              extraWalls,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.42,
              repathInterval: 0.55,
            });
          }
        }
      }
    }

    if (dog.mood !== prevDogMood) dirty.dogsDirty = true;
    if (dog.groupRef) {
      const hop =
        dog.mood === 'tamed' ? Math.abs(Math.sin(elapsedTime * 8)) * 0.22 : 0;
      dog.groupRef.position.set(dog.x, hop, dog.z);
      dog.groupRef.rotation.y = dog.rotY;
    }
    if (dog.coneMeshRef) {
      const dogConeVis = dog.mood !== 'tamed';
      dog.coneMeshRef.visible = dogConeVis;
      dog.coneMeshRef.scale.set(1, 1, 1);
      if (dogConeVis && (visionConeFrameTick + i) % 2 === 0) {
        updateOccludedVisionCone({
          coneMesh: dog.coneMeshRef,
          originX: dog.x,
          originZ: dog.z,
          rotY: dog.rotY,
          maxRange:
            dog.spec.visionRange *
            blackoutVisionMult *
            (isSneaking ? 0.72 : 1.0),
          halfAngle: dog.spec.visionHalfAngle,
          walls: stage.walls,
          extraWalls,
          arenaHalfSize: stage.arenaHalfSize,
          isSneaking,
          cartX: s.cartX,
          cartZ: s.cartZ,
        });
      }
    }
    if (dog.coneMatRef) {
      dog.coneMatRef.color.set(
        colorblindMode
          ? dog.mood === 'alert'
            ? '#f97316'
            : '#0ea5e9'
          : dog.mood === 'alert'
            ? '#ef4444'
            : '#fb923c',
      );
      dog.coneMatRef.opacity =
        dog.mood === 'alert' ? 0.52 : colorblindMode ? 0.36 : 0.25;
    }
  }

  return {gameOver: false, activeAlerts};
}
