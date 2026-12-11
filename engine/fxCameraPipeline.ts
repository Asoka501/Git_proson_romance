/**
 * Milestone 0 / Sprint 0.1 — Items #16, #17 & #19
 * - Zero-allocation Instanced Burst Particle Pool updater
 * - Camera Controller (Normal/Wide/Close/Binocular, Portrait Auto-Pull, Shake, Celebration Orbit)
 * - 3D Guide Beams (Auto-target beam, Postbox arrow, Sound ripple, Stealth ring, Magnet/Megaphone FX)
 * - Radar Blips & Throttled PrisonStats HUD Snapshot Bridge
 */
import * as THREE from 'three';
import {getConfig} from '../constants';
import type {
  CameraPreset,
  GadgetMode,
  Lang,
  LetterType,
  PlayMode,
  PrisonStats,
  RadarBlip,
  ShakeLevel,
  StageDefinition,
} from '../types';
import {FEEL_TUNING} from './feelTuning';
import {computeComboMultiplier} from './scoreRules';
import type {
  BurstParticle,
  DestinedPairInfo,
  RuntimeDog,
  RuntimeNpc,
  SimRuntime,
} from './simTypes';
import {isFriendlyNpcRole} from './spatialMath';
import {
  buildNearbyPromptText,
  computeOffscreenArrow,
  type ProximityContext,
} from './targeting';

// Pre-allocated zero-GC scratch objects
const camDesired = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const particleDummy = new THREE.Object3D();
const particleColor = new THREE.Color();

export function createParticlePool(count = FEEL_TUNING.particlePoolSize): BurstParticle[] {
  return Array.from({length: count}, () => ({
    active: false,
    x: 0,
    y: -20,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    color: '#f472b6',
    size: 0.14,
  }));
}

export function spawnBurstInPool(
  pool: BurstParticle[],
  x: number,
  y: number,
  z: number,
  color: string,
  count = 14,
): void {
  let spawned = 0;
  for (let i = 0; i < pool.length && spawned < count; i++) {
    if (!pool[i].active) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 3.2;
      pool[i].active = true;
      pool[i].x = x;
      pool[i].y = y;
      pool[i].z = z;
      pool[i].vx = Math.cos(angle) * speed;
      pool[i].vy = 2.6 + Math.random() * 3.0;
      pool[i].vz = Math.sin(angle) * speed;
      pool[i].life = 0;
      pool[i].maxLife = 0.55 + Math.random() * 0.45;
      pool[i].color = color;
      pool[i].size = 0.11 + Math.random() * 0.1;
      spawned++;
    }
  }
}

export function stepInstancedParticles(
  mesh: THREE.InstancedMesh | null,
  pool: BurstParticle[],
  dt: number,
  gravity = 7.5,
  spinRate = 6,
): void {
  if (!mesh) return;
  let anyUpdated = false;
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) {
      particleDummy.position.set(0, -30, 0);
      particleDummy.scale.setScalar(0.001);
      particleDummy.updateMatrix();
      mesh.setMatrixAt(i, particleDummy.matrix);
      continue;
    }
    anyUpdated = true;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      particleDummy.position.set(0, -30, 0);
      particleDummy.scale.setScalar(0.001);
      particleDummy.updateMatrix();
      mesh.setMatrixAt(i, particleDummy.matrix);
      continue;
    }
    p.vy -= gravity * dt;
    p.x += p.vx * dt;
    p.y = Math.max(0.1, p.y + p.vy * dt);
    p.z += p.vz * dt;
    const shrink = 1 - p.life / p.maxLife;
    particleDummy.position.set(p.x, p.y, p.z);
    particleDummy.rotation.set(p.life * spinRate, p.life * (spinRate - 2), 0);
    particleDummy.scale.setScalar(p.size * shrink);
    particleDummy.updateMatrix();
    mesh.setMatrixAt(i, particleDummy.matrix);
    particleColor.set(p.color);
    mesh.setColorAt(i, particleColor);
  }
  if (anyUpdated) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }
}

export function stepLaunchCamera(
  camera: THREE.Camera,
  px: number,
  pz: number,
  width: number,
  height: number,
  dt: number,
): void {
  const aspect = width / Math.max(1, height);
  const pull =
    aspect < 1 ? Math.min(1.45, 1 / Math.sqrt(Math.max(aspect, 0.45))) : 1;
  camDesired.set(
    px + getConfig('cameraX'),
    getConfig('cameraY') * pull,
    pz + getConfig('cameraZ') * pull,
  );
  camera.position.lerp(camDesired, Math.min(1, FEEL_TUNING.cameraLerpRate * dt));
  camLookAt.set(px, FEEL_TUNING.playerEyeHeight, pz);
  camera.lookAt(camLookAt);
}

export function stepCelebrationCamera(
  camera: THREE.Camera,
  s: SimRuntime,
  stage: StageDefinition,
  elapsedTime: number,
  realDt: number,
): void {
  const isFinalParade = s.pendingNextStatus === 'VICTORY';
  const targetX = isFinalParade ? stage.mailboxPos[0] : s.px;
  const targetZ = isFinalParade ? stage.mailboxPos[1] : s.pz;
  const orbRadius = isFinalParade ? 10.5 : 5.4;
  camDesired.set(
    targetX + Math.sin(elapsedTime * 1.4) * orbRadius,
    isFinalParade ? 9.5 : 4.2,
    targetZ + Math.cos(elapsedTime * 1.4) * orbRadius,
  );
  camera.position.lerp(camDesired, Math.min(1, realDt * 4.5));
  camLookAt.set(targetX, isFinalParade ? 3.0 : 1.5, targetZ);
  camera.lookAt(camLookAt);
}

export function stepGameplayCamera(params: {
  camera: THREE.Camera;
  s: SimRuntime;
  stage: StageDefinition;
  width: number;
  height: number;
  preset: CameraPreset;
  zoomFactor?: number;
  orbitYaw?: number;
  orbitPitch?: number;
  isSneaking: boolean;
  shakeLevel: ShakeLevel;
  elapsedTime: number;
  dt: number;
}): void {
  const {
    camera,
    s,
    stage,
    width,
    height,
    preset,
    zoomFactor = 1.0,
    orbitYaw = 0,
    orbitPitch = 0,
    isSneaking,
    shakeLevel,
    elapsedTime,
    dt,
  } = params;

  const shakeMag =
    shakeLevel === 'off'
      ? 0
      : shakeLevel === 'low'
        ? FEEL_TUNING.shakeMagLow
        : FEEL_TUNING.shakeMagNormal;
  const shakeX = s.shakeTimer > 0 ? (Math.random() - 0.5) * shakeMag : 0;
  const shakeZ = s.shakeTimer > 0 ? (Math.random() - 0.5) * shakeMag : 0;

  // 1. TRUE FIRST-PERSON ACTION VIEW (FPS): Eye-level with visible arms, punches & equipped item!
  if (preset === 'first_person') {
    const yaw = orbitYaw;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const eyeY = Math.max(1.12, 1.66 - s.locomotion.hipDropY);
    const pitchClamped = THREE.MathUtils.clamp(orbitPitch, -0.45, 0.55);
    camDesired.set(
      s.px + fwdX * 0.04 + shakeX * 0.18,
      eyeY,
      s.pz + fwdZ * 0.04 + shakeZ * 0.18,
    );
    camera.position.lerp(camDesired, Math.min(1, 22 * dt));
    camLookAt.set(
      camDesired.x + fwdX * 6.0,
      eyeY - Math.sin(pitchClamped) * 3.6 - 0.32,
      camDesired.z + fwdZ * 6.0,
    );
    camera.lookAt(camLookAt);
    return;
  }

  // 2. PRIMARY OVER-THE-SHOULDER / HEAD-CLEAR ACTION CAMERA (頭越し・肩越し主軸カメラ!)
  // Sits cleanly just behind & slightly over the right shoulder so:
  // - Cute NPC faces are seen right at eye level up close!
  // - Player's arms, held items (letters/gadgets/baton) & punch/kick combos stay crisp in frame!
  if (preset === 'shoulder') {
    const yaw = orbitYaw;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const sneakPull = isSneaking ? 0.88 : 1.0;
    const dist = THREE.MathUtils.clamp(2.35 * zoomFactor * sneakPull, 1.25, 5.4);
    const heightY = THREE.MathUtils.clamp(
      1.88 - s.locomotion.hipDropY * 0.45 + Math.sin(orbitPitch) * 1.45,
      1.05,
      3.5,
    );
    camDesired.set(
      s.px - fwdX * dist + rightX * 0.46 + shakeX * 0.28,
      heightY,
      s.pz - fwdZ * dist + rightZ * 0.46 + shakeZ * 0.28,
    );
    camera.position.lerp(camDesired, Math.min(1, 11.5 * dt));
    camLookAt.set(
      s.px + fwdX * 3.6 + rightX * 0.22,
      1.44 - s.locomotion.hipDropY * 0.45 - Math.sin(orbitPitch) * 1.2,
      s.pz + fwdZ * 3.6 + rightZ * 0.22,
    );
    camera.lookAt(camLookAt);
    return;
  }

  // 3. 360° CLOSE-UP MODEL INSPECT CAMERA (zoom right into faces, hair & anatomy!)
  if (preset === 'inspect') {
    const yaw = orbitYaw;
    const dist = THREE.MathUtils.clamp(2.55 * zoomFactor, 1.05, 6.0);
    const pitch = THREE.MathUtils.clamp(0.18 + orbitPitch, -0.25, 0.85);
    const horiz = Math.cos(pitch) * dist;
    const camY = THREE.MathUtils.clamp(1.25 + Math.sin(pitch) * dist, 0.55, 4.8);
    camDesired.set(
      s.px + Math.sin(yaw) * horiz + shakeX * 0.2,
      camY,
      s.pz + Math.cos(yaw) * horiz + shakeZ * 0.2,
    );
    camera.position.lerp(camDesired, Math.min(1, 11 * dt));
    camLookAt.set(s.px, 1.22 - s.locomotion.hipDropY * 0.5, s.pz);
    camera.lookAt(camLookAt);
    return;
  }

  // 4. TOP-DOWN / STEALTH PRESETS (Normal / Wide / Close) + Smooth Zoom Multiplier
  const aspect = width / Math.max(1, height);
  const pull =
    aspect < 1 ? Math.min(1.48, 1 / Math.sqrt(Math.max(aspect, 0.45))) : 1;
  const binoMult = s.binoWideTimer > 0 ? FEEL_TUNING.cameraBinoMult : 1.0;
  const zMult = THREE.MathUtils.clamp(zoomFactor, 0.32, 1.85);
  const presetY =
    (preset === 'wide'
      ? FEEL_TUNING.cameraWideY
      : preset === 'close'
        ? 0.44
        : 1.0) *
    binoMult *
    zMult;
  const presetZ =
    (preset === 'wide'
      ? FEEL_TUNING.cameraWideZ
      : preset === 'close'
        ? 0.48
        : 1.0) *
    binoMult *
    zMult;
  const sneakZoom = isSneaking || s.isHiding ? FEEL_TUNING.cameraSneakZoom : 1.0;
  const hitstopZoom = s.hitstopTimer > 0 ? FEEL_TUNING.cameraHitstopZoom : 1.0;
  const waveSwayX =
    stage.floorType === 'ferry'
      ? Math.sin(elapsedTime * FEEL_TUNING.ferrySwayFreq) *
        FEEL_TUNING.ferrySwayAmp
      : 0;

  const baseDistZ = getConfig('cameraZ') * pull * sneakZoom * presetZ * hitstopZoom;
  const yaw = orbitYaw;
  camDesired.set(
    s.px + Math.sin(yaw) * baseDistZ + getConfig('cameraX') + shakeX + waveSwayX,
    Math.max(1.8, getConfig('cameraY') * pull * sneakZoom * presetY * hitstopZoom),
    s.pz + Math.cos(yaw) * baseDistZ + shakeZ,
  );
  camera.position.lerp(camDesired, Math.min(1, FEEL_TUNING.cameraLerpRate * dt));
  camLookAt.set(s.px, FEEL_TUNING.playerEyeHeight, s.pz);
  camera.lookAt(camLookAt);
}

export function stepVisualGuideBeams(params: {
  s: SimRuntime;
  stage: StageDefinition;
  prox: ProximityContext;
  targetGuideEnabled: boolean;
  isMakingFootstepNoise: boolean;
  elapsedTime: number;
  dt: number;
  stealthRing: THREE.Mesh | null;
  soundRipple: THREE.Mesh | null;
  soundRippleMat: THREE.MeshBasicMaterial | null;
  postArrow: THREE.Group | null;
  guideLine: THREE.Mesh | null;
  guideLineMat: THREE.MeshBasicMaterial | null;
  magnetBeam: THREE.Mesh | null;
  megaphoneCone: THREE.Mesh | null;
}): void {
  const {
    s,
    stage,
    prox,
    targetGuideEnabled,
    isMakingFootstepNoise,
    elapsedTime,
    dt,
    stealthRing,
    soundRipple,
    soundRippleMat,
    postArrow,
    guideLine,
    guideLineMat,
    magnetBeam,
    megaphoneCone,
  } = params;

  if (stealthRing) {
    const pulse = 1 + Math.sin(elapsedTime * 4) * 0.06;
    stealthRing.scale.set(pulse, pulse, 1);
  }

  if (soundRipple && soundRippleMat) {
    if (isMakingFootstepNoise) {
      s.ripplePhase = (s.ripplePhase + dt * 2.1) % 1.0;
      const rScale = 0.75 + s.ripplePhase * 3.8;
      soundRipple.visible = true;
      soundRipple.position.set(s.px, 0.05, s.pz);
      soundRipple.scale.set(rScale, rScale, 1);
      soundRippleMat.opacity = (1 - s.ripplePhase) * 0.55;
    } else {
      soundRipple.visible = false;
    }
  }

  if (postArrow) {
    postArrow.visible = s.mailboxUnlocked && !s.isHiding;
    if (s.mailboxUnlocked && !s.isHiding) {
      const mdx = stage.mailboxPos[0] - s.px;
      const mdz = stage.mailboxPos[1] - s.pz;
      const arrowAngle = Math.atan2(mdx, mdz) + Math.PI;
      const bob = Math.sin(elapsedTime * 6) * 0.08;
      postArrow.position.set(s.px, s.py + 0.28 + bob, s.pz);
      postArrow.rotation.y = arrowAngle;
    }
  }

  if (s.megaphoneWaveTimer > 0) {
    s.megaphoneWaveTimer = Math.max(0, s.megaphoneWaveTimer - dt);
    if (megaphoneCone) {
      const prog = 1 - s.megaphoneWaveTimer / 0.55;
      megaphoneCone.visible = true;
      megaphoneCone.position.set(s.px, 0.35, s.pz);
      megaphoneCone.rotation.set(0, s.rotY, 0);
      const sc = 0.7 + prog * 1.4;
      megaphoneCone.scale.set(sc, 1, sc);
    }
  } else if (megaphoneCone && megaphoneCone.visible) {
    megaphoneCone.visible = false;
  }

  if (s.magnetBeamTimer > 0) {
    s.magnetBeamTimer = Math.max(0, s.magnetBeamTimer - dt);
    if (magnetBeam) {
      const mdx = s.magnetTargetX - s.px;
      const mdz = s.magnetTargetZ - s.pz;
      const mLen = Math.max(0.2, Math.hypot(mdx, mdz));
      magnetBeam.visible = true;
      magnetBeam.position.set(
        (s.px + s.magnetTargetX) * 0.5,
        1.25,
        (s.pz + s.magnetTargetZ) * 0.5,
      );
      magnetBeam.rotation.set(0, Math.atan2(mdx, mdz), 0);
      magnetBeam.scale.set(1, 1, mLen);
    }
  } else if (magnetBeam && magnetBeam.visible) {
    magnetBeam.visible = false;
  }

  if (guideLine && guideLineMat) {
    let gx = 0;
    let gz = 0;
    let hasGuide = false;
    let guideCol = '#f472b6';
    if (targetGuideEnabled && !s.isHiding) {
      if (prox.liveSnapTargetNpc) {
        gx = prox.liveSnapTargetNpc.x;
        gz = prox.liveSnapTargetNpc.z;
        hasGuide = true;
        guideCol = '#facc15';
      } else if (prox.nearestNpc) {
        gx = prox.nearestNpc.x;
        gz = prox.nearestNpc.z;
        hasGuide = true;
        guideCol = '#f472b6';
      } else if (prox.nearestDog && s.snacks > 0) {
        gx = prox.nearestDog.x;
        gz = prox.nearestDog.z;
        hasGuide = true;
        guideCol = '#fde047';
      } else if (prox.isNearSafe) {
        gx = stage.safePos[0];
        gz = stage.safePos[1];
        hasGuide = true;
        guideCol = '#facc15';
      } else if (prox.isNearBreaker) {
        gx = stage.breakerPos[0];
        gz = stage.breakerPos[1];
        hasGuide = true;
        guideCol = '#c084fc';
      } else if (prox.isNearMic) {
        gx = stage.micPos[0];
        gz = stage.micPos[1];
        hasGuide = true;
        guideCol = '#22d3ee';
      } else if (prox.nearestHideWall) {
        gx = prox.nearestHideWall.x;
        gz = prox.nearestHideWall.z;
        hasGuide = true;
        guideCol = '#38bdf8';
      }
    }
    guideLine.visible = hasGuide;
    if (hasGuide) {
      const dx = gx - s.px;
      const dz = gz - s.pz;
      const len = Math.max(0.2, Math.hypot(dx, dz));
      guideLine.position.set((s.px + gx) * 0.5, 0.055, (s.pz + gz) * 0.5);
      guideLine.rotation.set(0, Math.atan2(dx, dz), 0);
      guideLine.scale.set(1, 1, len);
      guideLineMat.color.set(guideCol);
      guideLineMat.opacity = 0.24 + Math.sin(elapsedTime * 6) * 0.1;
    }
  }
}

export function buildRadarBlips(
  s: SimRuntime,
  stage: StageDefinition,
  npcs: RuntimeNpc[],
  dogs: RuntimeDog[],
): RadarBlip[] {
  const invHalf = 1 / Math.max(1, stage.arenaHalfSize);
  const blips: RadarBlip[] = [
    {
      x: THREE.MathUtils.clamp(s.px * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(s.pz * invHalf, -1, 1),
      kind: 'player',
    },
    {
      x: THREE.MathUtils.clamp(stage.breakerPos[0] * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(stage.breakerPos[1] * invHalf, -1, 1),
      kind: 'breaker',
    },
    {
      x: THREE.MathUtils.clamp(stage.micPos[0] * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(stage.micPos[1] * invHalf, -1, 1),
      kind: 'mic',
    },
  ];
  if (!s.safeOpened) {
    blips.push({
      x: THREE.MathUtils.clamp(stage.safePos[0] * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(stage.safePos[1] * invHalf, -1, 1),
      kind: 'safe',
    });
  }
  if (s.droneDrop.active && s.droneDrop.phase === 'landed') {
    blips.push({
      x: THREE.MathUtils.clamp(s.droneDrop.crateX * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(s.droneDrop.crateZ * invHalf, -1, 1),
      kind: 'drone',
    });
  }
  blips.push(
    {
      x: THREE.MathUtils.clamp(s.secretSwitchPos[0] * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(s.secretSwitchPos[1] * invHalf, -1, 1),
      kind: 'switch',
    },
    {
      x: THREE.MathUtils.clamp(stage.mailboxPos[0] * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(stage.mailboxPos[1] * invHalf, -1, 1),
      kind: 'postbox',
    },
  );
  for (let i = 0; i < stage.ducts.length; i++) {
    const dp = stage.ducts[i];
    blips.push({
      x: THREE.MathUtils.clamp(dp[0] * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(dp[1] * invHalf, -1, 1),
      kind: 'duct',
    });
  }
  // v9.4 Idea #6: Interactive Environmental Traps & Golden Film Roll on Minimap Radar!
  for (let i = 0; i < s.extinguishers.length; i++) {
    const ex = s.extinguishers[i];
    if (ex.popped) continue;
    blips.push({
      x: THREE.MathUtils.clamp(ex.x * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(ex.z * invHalf, -1, 1),
      kind: 'extinguisher',
    });
  }
  for (let i = 0; i < s.alarmBells.length; i++) {
    const bl = s.alarmBells[i];
    blips.push({
      x: THREE.MathUtils.clamp(bl.x * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(bl.z * invHalf, -1, 1),
      kind: 'bell',
    });
  }
  if (s.goldenFilmRoll && !s.goldenFilmRoll.collected) {
    blips.push({
      x: THREE.MathUtils.clamp(s.goldenFilmRoll.x * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(s.goldenFilmRoll.z * invHalf, -1, 1),
      kind: 'golden_film',
    });
  }
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.hiddenInLocker) continue;
    const kind: RadarBlip['kind'] =
      n.mood === 'rendezvous' || n.mood === 'triangle' || n.mood === 'scuffle'
        ? 'drama'
        : n.spec.role === 'director' || n.spec.role === 'inspector_boss'
          ? 'director'
          : n.spec.role === 'rival_paparazzi'
            ? 'rival'
            : isFriendlyNpcRole(n.spec.role)
              ? 'ally'
              : 'guard';
    blips.push({
      x: THREE.MathUtils.clamp(n.x * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(n.z * invHalf, -1, 1),
      kind,
    });
  }
  for (let i = 0; i < dogs.length; i++) {
    const d = dogs[i];
    blips.push({
      x: THREE.MathUtils.clamp(d.x * invHalf, -1, 1),
      z: THREE.MathUtils.clamp(d.z * invHalf, -1, 1),
      kind: 'dog',
    });
  }
  return blips;
}

export function buildPrisonStatsSnapshot(params: {
  s: SimRuntime;
  stage: StageDefinition;
  prox: ProximityContext;
  npcs: RuntimeNpc[];
  dogs: RuntimeDog[];
  destinedPair: DestinedPairInfo;
  playMode: PlayMode;
  infiniteFloor: number;
  selectedPartner: string;
  activeGadget: GadgetMode;
  activeLetter: LetterType;
  isOnIce: boolean;
  lang: Lang;
}): PrisonStats {
  const {
    s,
    stage,
    prox,
    npcs,
    dogs,
    destinedPair,
    playMode,
    infiniteFloor,
    selectedPartner,
    activeGadget,
    activeLetter,
    isOnIce,
    lang,
  } = params;
  const isEn = lang === 'en';
  const comboMult = computeComboMultiplier(s.comboCount);
  const arrow = computeOffscreenArrow(s, stage, npcs, playMode, isEn);

  if (playMode === 'dojo') {
    s.dojoStep = s.mailboxUnlocked
      ? 3
      : s.romanceCount + s.ambushCount > 0
        ? 2
        : 1;
  }

  return {
    stageScoop: s.stageScoop,
    targetScoop: stage.targetScoop,
    snacks: s.snacks,
    roses: s.roses,
    bananas: s.bananas,
    waxes: s.waxes,
    smokes: s.smokes,
    firecrackers: s.firecrackers,
    paperPlanes: s.paperPlanes,
    holos: s.holos,
    magnets: s.magnets,
    megaphones: s.megaphones,
    springBoots: s.springBoots,
    cloaks: s.cloaks,
    peppers: s.peppers,
    rubberChickens: s.rubberChickens,
    bubbleMachines: s.bubbleMachines,
    whoopees: s.whoopees,
    confettis: s.confettis,
    discoBalls: s.discoBalls,
    grapples: s.grapples,
    mirrorShields: s.mirrorShields,
    cloakTimer: Math.ceil(s.cloakTimer),
    mirrorShieldTimer: Math.ceil(s.mirrorShieldTimer),
    hackTimer: Math.ceil(s.hackTimer),
    rollCooldown: Math.ceil(s.rollCooldown),
    whistleCooldown: Math.ceil(s.whistleCooldown),
    poseCooldown: Math.ceil(s.poseCooldown),
    offscreenArrowAngle: arrow.angle,
    offscreenArrowLabel: arrow.label,
    nearPiano: prox.isNearPiano,
    nearGimmick: Boolean(prox.nearGimmick),
    nearAnimal: Boolean(prox.nearAnimal) || prox.isNearCat || prox.isNearHorse,
    nearChicken: prox.isNearChicken,
    nearGraffiti: prox.isNearGraffiti,
    slowMoTimer: Math.ceil(s.slowMoTimer),
    nearGimmickLabel: prox.nearAnimal
      ? isEn
        ? `🐾 E/K: ${prox.nearAnimal.nameEn}`
        : `🐾 E/K: ${prox.nearAnimal.nameJa}`
      : prox.nearGimmick
        ? isEn
          ? prox.nearGimmick.labelEn
          : prox.nearGimmick.labelJa
        : prox.isNearGraffiti
          ? isEn
            ? '🎨 E/K: Collect Graffiti Art!'
            : '🎨 E/Kで隠し落書きアート激写!'
          : '',
    graffitiCollectedThisStage: s.graffitiCollected,
    infiniteFloor,
    tvLiveTimer: Math.ceil(s.tvLiveTimer),
    poetBuffTimer: Math.ceil(s.poetBuffTimer),
    partnerCheerUsed: Boolean(selectedPartner),
    fanClubActive: s.fanClubActive,
    rumorChainCount: s.rumorChainCount,
    chaosHeat: Math.round(s.chaosHeat),
    chaosCarnivalTimer: Math.ceil(s.chaosCarnivalTimer),
    decoys: s.decoys,
    luckyCatTimer: Math.ceil(s.luckyCatTimer),
    goldenTimeTimer: Math.ceil(s.goldenTimeTimer),
    isMoving: Math.hypot(s.vx, s.vz) > 0.65,
    secretGateOpen: s.secretGateTimer > 0,
    readerLove: s.readerLove,
    directorRage: s.directorRage,
    snsBuzz: s.snsBuzz,
    comedyDisguise: s.comedyDisguise,
    comedyDisguiseTimer: Math.ceil(s.comedyDisguiseTimer),
    djHypeTimer: Math.ceil(s.djHypeTimer),
    hasGoldenSpoon: s.hasGoldenSpoon,
    platinumLetterBuff: s.platinumLetterBuff,
    onIceZone: isOnIce,
    inSmokeCloud: prox.playerInSmoke,
    flashReady: s.flashCooldown <= 0,
    flashCooldown: Math.ceil(s.flashCooldown),
    duelActive: s.duelActive,
    duelTimer: Number(s.duelTimer.toFixed(1)),
    duelRivalName: s.duelRivalName,
    inCardboardBox: s.inCardboardBox,
    nearCardboardBox: prox.isNearBox,
    tunnelDigs: s.tunnelDigs,
    nearTunnel: prox.isNearTunnel,
    nearEavesdrop: prox.isNearEavesdrop,
    coffeeBreakActive: s.coffeeTimer > 0,
    celebrationActive: s.celebrating,
    dojoStep: s.dojoStep,
    elapsedSec: Math.floor(s.elapsedSec),
    safeClues: s.safeClues,
    safeCluesNeeded: s.safeCluesNeeded,
    safeOpened: s.safeOpened,
    nearSafe: prox.isNearSafe,
    wantedLevel: s.wantedLevel,
    destinedPairLabel: isEn ? destinedPair.labelEn : destinedPair.labelJa,
    destinedPairDone: s.destinedPairDone,
    romanceCount: s.romanceCount,
    ambushCount: s.ambushCount,
    bribeCount: s.bribeCount,
    coupleCount: s.coupleCount,
    triangleCount: s.triangleCount,
    scuffleCount: s.scuffleCount,
    lureCount: s.lureCount,
    dogTameCount: s.dogTameCount,
    bestShotCount: s.bestShotCount,
    directorHit: s.directorHit,
    missionCompleted: s.missionCompleted,
    missionLabel: isEn ? stage.mission.titleEn : stage.mission.titleJa,
    alignment: s.alignment,
    fameBonusActive: Math.abs(s.alignment) >= 40,
    comboCount: s.comboCount,
    comboMult,
    comboRemainRatio:
      s.comboCount > 0
        ? THREE.MathUtils.clamp(s.comboTimer / FEEL_TUNING.comboWindowSec, 0, 1)
        : 0,
    feverActive: s.feverActive,
    allyName: s.allyName,
    bodyguardName: s.bodyguardName,
    activeHappening: s.activeHappening,
    activeGadget,
    activeLetter,
    blackoutTimer: Math.ceil(s.blackoutTimer),
    breakerReady: s.breakerCooldown <= 0,
    nearBreaker: prox.isNearBreaker,
    nearMic: prox.isNearMic,
    micReady: s.micCooldown <= 0,
    broadcastTimer: Math.ceil(s.broadcastTimer),
    nearDuct: prox.nearDuctIdx >= 0,
    ductReady: s.ductCooldown <= 0,
    isHiding: s.isHiding,
    nearHideSpot: Boolean(prox.nearestHideWall),
    nearNpc: Boolean(prox.nearestNpc) || Boolean(prox.nearestDog && s.snacks > 0),
    liveSnapReady: Boolean(prox.liveSnapCardId),
    liveSnapQuality: prox.liveSnapQuality,
    liveSnapTargetLabel: prox.liveSnapLabel,
    disguiseRank: s.disguiseRank,
    hasGuardCap: s.disguiseTimer > 0,
    hasBaton: s.batonTimer > 0,
    mailboxUnlocked: s.mailboxUnlocked,
    disguiseTimer: Math.ceil(s.disguiseTimer),
    saluteCheckActive: s.saluteCheckActive,
    saluteCheckTimer: Number(s.saluteCheckTimer.toFixed(1)),
    saluteCheckNpcName: s.saluteCheckNpcName,
    controlRoomOverridden: s.controlRoomOverridden,
    fakeAlarmCooldown: Math.ceil(s.fakeAlarmCooldown),
    draggingNpcName: s.draggingNpcId
      ? (() => {
          const dn = npcs.find((n) => n.spec.id === s.draggingNpcId);
          return dn ? (isEn ? dn.spec.nameEn : dn.spec.name) : '';
        })()
      : '',
    canBluffNpcName: prox.bluffTargetNpc
      ? isEn
        ? prox.bluffTargetNpc.spec.nameEn
        : prox.bluffTargetNpc.spec.name
      : '',
    shiftChangeActive: s.shiftBannerTimer > 0,
    wetShoesActive: s.wetShoesTimer > 0,
    urgentOrderText: s.urgentOrderKind
      ? isEn
        ? s.urgentOrderLabelEn
        : s.urgentOrderLabelJa
      : '',
    urgentOrderTimer: Math.ceil(s.urgentOrderTimer),
    rivalRaceText: s.rivalRaceText,
    rivalRaceProgress: s.rivalRaceProgress,
    bossPhaseActive: s.bossPhase === 2,
    bossPhaseBanner: s.bossPhaseBannerTimer > 0,
    bossPhaseName: s.bossPhaseName,
    bodiesHiddenCount: s.bodiesHiddenCount,
    urgentOrdersDone: s.urgentOrdersDone,
    dangerArcAngle: s.dangerArcAngle,
    dangerArcIntensity: s.dangerArcIntensity,
    closeCallActive: s.closeCallBannerTimer > 0,
    closeCallCount: s.closeCallCount,
    usingGamepad: s.usingGamepad,
    viralLikes: s.viralLikes,
    viralTrendTag: s.viralTrendTag,
    viralFeverTimer: s.viralFeverTimer,
    shurabaChainCount: s.shurabaChainCount,
    cupidChainCount: s.cupidChainCount,
    // v8.6 Idea #1: Live Golden Frame Shutter-Chance Alert (syncs [P] SNAP button glow!)
    ...(() => {
      let hotLabel = '';
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.hiddenInLocker) continue;
        if (Math.hypot(n.x - s.px, n.z - s.pz) > 14.5) continue;
        if (n.mood === 'triangle') {
          hotLabel = isEn ? '💔 TRIANGLE!' : '💔 修羅場激写!';
          break;
        }
        if (n.mood === 'rendezvous') {
          hotLabel = isEn ? '💘 COUPLE!' : '💘 密会激写!';
          break;
        }
        if (
          n.reactionTimer > 0 &&
          (n.reactionKind === 'banana_wipeout' || n.reactionKind === 'hat_shock')
        ) {
          hotLabel = isEn ? '🍌 WIPEOUT!' : '🍌 衝撃瞬間!';
          break;
        }
        if (n.skirtFlutterTimer > 0 || n.mood === 'dancing' || n.mood === 'scuffle') {
          hotLabel = isEn ? '✨ GOLDEN SHOT!' : '✨ 神シャッター!';
        }
      }
      return {
        goldenFrameActive: Boolean(hotLabel),
        goldenFrameLabel: hotLabel,
      };
    })(),
    // v8.6 Idea #3: Tonight's 3-Line Photo Scoop Bingo
    photoMissions: s.photoMissions.map((m) => ({...m})),
    lastHeadline: s.lastHeadline,
    lastHeadlineTone: s.lastHeadlineTone,
    alertCount: s.alertCount,
    nearbyPrompt: buildNearbyPromptText(s, prox, lang),
    radarBlips: buildRadarBlips(s, stage, npcs, dogs),
  };
}
