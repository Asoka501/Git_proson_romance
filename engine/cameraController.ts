/**
 * 5-Cycle AAA Camera Deep Polish (`v7.15`) — Studio-Grade Stealth-Action Camera Rig & Optical Viewfinder.
 *
 * - Camera Cycle 1: 3-Ray Frustum Whisker Spring-Arm + Auto Shoulder-Clearance Shift
 *   (when current shoulder hits a close wall while the opposite side is open, automatically glides
 *    clear of the wall without popping!) + smooth low-furniture lift.
 * - Camera Cycle 2: Velocity-Damped Orbit Flick Inertia (buttery console-grade pointer/touch pan
 *   glide) + non-fighting movement-assisted auto-follow + instant [Z] recenter.
 * - Camera Cycle 3: Context-Aware Stealth Framing:
 *     * Locker/Crate Peephole Spy Camera (when hiding inside a locker, smoothly peers out through
 *       the front locker vent slats so you can watch approaching/peeking guards!)
 *     * Wall-Hug Corner Peek (automatically widens shoulder offset & tightens lens to peek corners!)
 *     * Soft Drama / Alert Threat Framing (gently weights lookAt up to 15% toward nearby alert
 *       guards or live romance/triangle drama ahead + dynamic sprint/dodge Dutch banking roll!)
 * - Camera Cycle 4: Silky 0.34s Crossfade Transition when switching Camera Presets or toggling [P] Viewfinder.
 * - Camera Cycle 5: Authentic Optical Viewfinder Handheld Telephoto Micro-Sway (scales with 1.0x–3.2x zoom,
 *   stabilizes 72% when holding Sneak/Shift "Hold Breath", plus crisp shutter recoil kick!).
 */
import * as THREE from 'three';
import {getConfig} from '../constants';
import type {CameraPreset, ShakeLevel, StageDefinition, WallBox} from '../types';
import {FEEL_TUNING} from './feelTuning';
import type {RuntimeNpc, SimRuntime} from './simTypes';
import {raycastCameraSpringArm} from './spatialMath';

export interface CameraRigState {
  initialized: boolean;
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
  /** Filtered spring-arm hit fraction in [0.16..1.0] */
  armFrac: number;
  /** Smoothly interpolated shoulder side: +1 = Right Shoulder, -1 = Left Shoulder */
  shoulderSideBlend: number;
  /** Auto-clearance shoulder bias when pinned on one side near a wall */
  autoSideBias: number;
  /** Smooth velocity look-ahead in world XZ */
  lookAheadX: number;
  lookAheadZ: number;
  /** Soft focal-subject bias in world XZ (alert guard or live romance drama!) */
  focusBiasX: number;
  focusBiasZ: number;
  /** Dynamic banking Dutch roll during sharp turns & dodge rolls */
  bankRoll: number;
  /** Smoothed dynamic PerspectiveCamera FOV */
  currentFov: number;
  /** Spring-damped micro-zoom punch (0..1) on big impacts/scoops */
  punchVal: number;
  punchVel: number;
  /** Optical viewfinder shutter recoil pitch kick */
  shutterRecoil: number;
  /** Filtered rotational/positional camera trauma (0..1) */
  trauma: number;
  traumaPhase: number;
  /** Seconds since user last manually dragged the camera */
  manualIdleSec: number;
  /** Last manual yaw seen (to detect manual drag automatically) */
  lastSeenOrbitYaw: number;
  /** Recenter smooth blend timer */
  recenterTimer: number;
  recenterTargetYaw: number;
  /** Smooth preset / viewfinder crossfade timer */
  prevPreset: CameraPreset;
  prevViewfinder: boolean;
  transitionTimer: number;
}

export function createCameraRigState(): CameraRigState {
  return {
    initialized: false,
    pos: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
    armFrac: 1.0,
    shoulderSideBlend: 1.0,
    autoSideBias: 0,
    lookAheadX: 0,
    lookAheadZ: 0,
    focusBiasX: 0,
    focusBiasZ: 0,
    bankRoll: 0,
    currentFov: getConfig('fov'),
    punchVal: 0,
    punchVel: 0,
    shutterRecoil: 0,
    trauma: 0,
    traumaPhase: 0,
    manualIdleSec: 5,
    lastSeenOrbitYaw: 0,
    recenterTimer: 0,
    recenterTargetYaw: 0,
    prevPreset: 'shoulder',
    prevViewfinder: false,
    transitionTimer: 0,
  };
}

// Pre-allocated zero-GC scratch vectors
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();
const upAxis = new THREE.Vector3(0, 1, 0);

function expDamp(cur: number, target: number, rate: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-rate * dt));
}

function wrapAngleDelta(delta: number): number {
  let d = (delta + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

export interface StepAaaCameraParams {
  rig: CameraRigState;
  camera: THREE.Camera;
  s: SimRuntime;
  stage: StageDefinition;
  extraWalls?: WallBox[];
  npcs?: RuntimeNpc[];
  width: number;
  height: number;
  preset: CameraPreset;
  zoomFactor: number;
  orbitYawRef: {current: number};
  orbitPitchRef?: {current: number};
  orbitPitch: number;
  orbitVelRef?: {current: {yaw: number; pitch: number}};
  shoulderSide: 1 | -1;
  viewfinderActive: boolean;
  viewfinderZoom: number;
  recenterRequestRef?: {current: number};
  isSneaking: boolean;
  shakeLevel: ShakeLevel;
  elapsedTime: number;
  dt: number;
}

export function stepAaaGameplayCamera(params: StepAaaCameraParams): void {
  const {
    rig,
    camera,
    s,
    stage,
    extraWalls,
    npcs = [],
    width,
    height,
    preset,
    zoomFactor,
    orbitYawRef,
    orbitPitchRef,
    orbitPitch,
    orbitVelRef,
    shoulderSide,
    viewfinderActive,
    viewfinderZoom,
    recenterRequestRef,
    isSneaking,
    shakeLevel,
    elapsedTime,
    dt,
  } = params;

  const safeDt = Math.min(dt, 0.05);
  const aspect = width / Math.max(1, height);
  const baseConfigFov = getConfig('fov');
  const portraitFovBoost =
    aspect < 1
      ? Math.min(18, (1 / Math.pow(Math.max(aspect, 0.45), 0.38) - 1) * baseConfigFov)
      : 0;

  // --- Camera Cycle 4: Detect Preset / Viewfinder Switch for Silky 0.34s Crossfade ---
  if (rig.initialized && (preset !== rig.prevPreset || viewfinderActive !== rig.prevViewfinder)) {
    rig.transitionTimer = 0.34;
  }
  rig.prevPreset = preset;
  rig.prevViewfinder = viewfinderActive;
  if (rig.transitionTimer > 0) {
    rig.transitionTimer = Math.max(0, rig.transitionTimer - safeDt);
  }

  // --- Camera Cycle 2: Apply Velocity-Damped Orbit Flick Inertia ---
  if (orbitVelRef) {
    const v = orbitVelRef.current;
    if (Math.abs(v.yaw) > 0.0005 || Math.abs(v.pitch) > 0.0005) {
      orbitYawRef.current += v.yaw * safeDt;
      if (orbitPitchRef) {
        orbitPitchRef.current = THREE.MathUtils.clamp(
          orbitPitchRef.current + v.pitch * safeDt,
          -0.48,
          0.75,
        );
      }
      const dampFactor = Math.exp(-9.5 * safeDt);
      v.yaw *= dampFactor;
      v.pitch *= dampFactor;
      if (Math.abs(v.yaw) < 0.001) v.yaw = 0;
      if (Math.abs(v.pitch) < 0.001) v.pitch = 0;
    }
  }
  const activeOrbitPitch = orbitPitchRef ? orbitPitchRef.current : orbitPitch;

  // --- 1. Consume Trauma, Shutter Recoil & Micro-Zoom Impact Punches from Simulation ---
  if (s.cameraTrauma > 0) {
    rig.trauma = Math.min(1.0, Math.max(rig.trauma, s.cameraTrauma));
    s.cameraTrauma = 0;
  } else if (s.shakeTimer > 0) {
    rig.trauma = Math.max(rig.trauma, Math.min(0.65, s.shakeTimer * 1.8));
  }
  rig.trauma = Math.max(0, rig.trauma - safeDt * 2.15);
  rig.traumaPhase += safeDt * 34;

  if (s.cameraPunch > 0) {
    rig.punchVel += s.cameraPunch * 16.5;
    if (viewfinderActive) {
      rig.shutterRecoil = Math.min(0.055, rig.shutterRecoil + s.cameraPunch * 0.14);
    }
    s.cameraPunch = 0;
  }
  rig.shutterRecoil = expDamp(rig.shutterRecoil, 0, 14, safeDt);

  // Critically-damped spring for micro-zoom impact punch
  const punchAcc = -rig.punchVal * 120 - rig.punchVel * 16.5;
  rig.punchVel += punchAcc * safeDt;
  rig.punchVal = THREE.MathUtils.clamp(rig.punchVal + rig.punchVel * safeDt, -0.15, 0.65);

  const shakeScale =
    shakeLevel === 'off' ? 0 : shakeLevel === 'low' ? 0.45 : 1.0;
  const traumaSq = rig.trauma * rig.trauma * shakeScale;
  const shakeOffsetX = Math.sin(rig.traumaPhase * 1.13) * 0.16 * traumaSq;
  const shakeOffsetY = Math.cos(rig.traumaPhase * 1.47) * 0.12 * traumaSq;
  const shakeRoll = Math.sin(rig.traumaPhase * 0.91) * 0.036 * traumaSq;

  // --- 2. Detect Manual Drag vs. Gentle Auto-Follow & Instant Recenter ---
  const yawDiffSinceLast = Math.abs(orbitYawRef.current - rig.lastSeenOrbitYaw);
  if (yawDiffSinceLast > 0.0015) {
    rig.manualIdleSec = 0;
    rig.recenterTimer = 0;
  } else {
    rig.manualIdleSec = Math.min(10, rig.manualIdleSec + safeDt);
  }

  // Handle explicit Instant Recenter Behind Player ([Z] / Recenter button / Double-Click)
  if (recenterRequestRef && recenterRequestRef.current > 0) {
    recenterRequestRef.current = 0;
    rig.recenterTargetYaw = s.rotY;
    rig.recenterTimer = 0.45;
  }
  if (rig.recenterTimer > 0) {
    rig.recenterTimer = Math.max(0, rig.recenterTimer - safeDt);
    const delta = wrapAngleDelta(rig.recenterTargetYaw - orbitYawRef.current);
    orbitYawRef.current += delta * (1 - Math.exp(-13 * safeDt));
  } else if (
    preset === 'shoulder' &&
    !viewfinderActive &&
    rig.manualIdleSec > 1.15 &&
    !s.isHiding
  ) {
    // Soft Zelda/MGS-style movement-assisted auto-follow when running around corners
    const speed = Math.hypot(s.vx, s.vz);
    if (speed > 2.2) {
      const moveHeading = Math.atan2(s.vx, s.vz) + Math.PI;
      const yawErr = wrapAngleDelta(moveHeading - orbitYawRef.current);
      // Only follow lateral turns smoothly — never whip 180° when backing toward camera!
      if (Math.abs(yawErr) < Math.PI * 0.66 && Math.abs(yawErr) > 0.06) {
        const alignRate = 1.45 * Math.min(1, (speed - 2.0) / 4.5);
        orbitYawRef.current += yawErr * (1 - Math.exp(-alignRate * safeDt));
      }
    }
  }
  rig.lastSeenOrbitYaw = orbitYawRef.current;

  // Smooth Left/Right Shoulder Swap Glide & Velocity Look-Ahead
  rig.shoulderSideBlend = expDamp(rig.shoulderSideBlend, shoulderSide, 11.5, safeDt);
  const speed = Math.hypot(s.vx, s.vz);
  const speedNorm = THREE.MathUtils.clamp(speed / 8.5, 0, 1.2);
  const targetLAx = viewfinderActive ? 0 : THREE.MathUtils.clamp(s.vx * 0.1, -0.68, 0.68);
  const targetLAz = viewfinderActive ? 0 : THREE.MathUtils.clamp(s.vz * 0.1, -0.68, 0.68);
  rig.lookAheadX = expDamp(rig.lookAheadX, targetLAx, 5.5, safeDt);
  rig.lookAheadZ = expDamp(rig.lookAheadZ, targetLAz, 5.5, safeDt);

  let targetFov = baseConfigFov + portraitFovBoost;
  const yaw = orbitYawRef.current;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // --- Camera Cycle 3: Soft Focal-Subject Framing (Alert Guards / Peeking Guards / Romance Drama!) ---
  let wantFocusX = 0;
  let wantFocusZ = 0;
  if (!viewfinderActive && preset === 'shoulder' && npcs.length > 0 && !s.isHiding) {
    let bestWeight = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const priority =
        n.reactionKind === 'peek_search'
          ? 1.45
          : n.mood === 'triangle' || n.mood === 'rendezvous'
            ? 1.3
            : n.mood === 'alert'
              ? 1.15
              : n.mood === 'scuffle' || n.mood === 'dancing'
                ? 0.9
                : 0;
      if (priority <= 0) continue;
      const dx = n.x - s.px;
      const dz = n.z - s.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.0 || dist > 10.5) continue;
      const forwardDot = (dx * fwdX + dz * fwdZ) / dist;
      if (forwardDot < 0.25) continue;
      const w = priority * forwardDot * (1 - dist / 11.0);
      if (w > bestWeight) {
        bestWeight = w;
        // Subtle 15% framing bias — enriches sightlines without ever hijacking player look!
        wantFocusX = THREE.MathUtils.clamp(dx * 0.16, -0.95, 0.95);
        wantFocusZ = THREE.MathUtils.clamp(dz * 0.16, -0.95, 0.95);
      }
    }
  }
  rig.focusBiasX = expDamp(rig.focusBiasX, wantFocusX, 3.8, safeDt);
  rig.focusBiasZ = expDamp(rig.focusBiasZ, wantFocusZ, 3.8, safeDt);

  // Subtle turn & dodge-roll Dutch banking roll (feels athletic & cinematic!)
  const lateralSpeed = s.vx * rightX + s.vz * rightZ;
  const targetBank =
    viewfinderActive || s.isHiding
      ? 0
      : THREE.MathUtils.clamp(
          -lateralSpeed * 0.0042 + (s.rollTimer > 0 ? -Math.sign(lateralSpeed || 1) * 0.025 : 0),
          -0.028,
          0.028,
        );
  rig.bankRoll = expDamp(rig.bankRoll, targetBank, 7.5, safeDt);

  // Subtle stride breathing bob for immersive physical presence
  const strideBob =
    speed > 0.8 && !s.isHiding && !viewfinderActive
      ? Math.abs(Math.sin(s.locomotion.stridePhase)) *
        (isSneaking ? 0.02 : 0.04) *
        Math.min(1, speedNorm)
      : Math.sin(elapsedTime * 1.9) * 0.011;

  const elevY = s.py || 0;
  // When elevated on a 2nd-floor catwalk, ignore ground-level walls; on 1F include closed doors & shutters!
  const camWalls =
    elevY > 1.25
      ? []
      : extraWalls && extraWalls.length > 0
        ? [...stage.walls, ...extraWalls]
        : stage.walls;

  // =========================================================================
  // MODE A: REAL 3D OPTICAL VIEWFINDER CAMERA (Cycle 5 Telephoto Sway & Hold-Breath!)
  // =========================================================================
  if (viewfinderActive) {
    const eyeY = elevY + Math.max(1.08, 1.62 - s.locomotion.hipDropY * 0.85);
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.52, 0.62);
    const zClamped = THREE.MathUtils.clamp(viewfinderZoom, 1.0, 3.2);
    targetFov = THREE.MathUtils.clamp(56 / Math.pow(zClamped, 0.92), 18, 58);

    // Authentic handheld telephoto micro-sway — holding Shift/Sneak steadies breath by 72%!
    const breathSteady = isSneaking ? 0.28 : 1.0;
    const teleScale = (0.45 + (zClamped - 1.0) * 0.55) * breathSteady;
    const handSwayYaw = Math.sin(elapsedTime * 1.85) * 0.0048 * teleScale;
    const handSwayPitch = Math.cos(elapsedTime * 2.35) * 0.0038 * teleScale;

    const rawCamX = s.px + fwdX * 0.16;
    const rawCamZ = s.pz + fwdZ * 0.16;
    const safeBound = stage.arenaHalfSize - 0.45;
    desiredPos.set(
      THREE.MathUtils.clamp(rawCamX, -safeBound, safeBound) + shakeOffsetX * 0.35,
      eyeY + Math.sin(elapsedTime * 2.1) * 0.006 * breathSteady + shakeOffsetY * 0.35,
      THREE.MathUtils.clamp(rawCamZ, -safeBound, safeBound),
    );
    const lookYaw = yaw + handSwayYaw;
    const lfX = -Math.sin(lookYaw);
    const lfZ = -Math.cos(lookYaw);
    desiredLook.set(
      desiredPos.x + lfX * 10.0,
      eyeY - Math.sin(pitchClamped - rig.shutterRecoil + handSwayPitch) * 7.2,
      desiredPos.z + lfZ * 10.0,
    );

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const vfRate = rig.transitionTimer > 0 ? 15 : 26;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-vfRate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-24 * safeDt));
    }
  } else if (s.isHiding && (preset === 'shoulder' || preset === 'first_person')) {
    // =========================================================================
    // MODE A2 (Camera Cycle 3): LOCKER / CRATE PEEPHOLE SPY CAMERA!!
    // Lets you actually peer OUT through the locker vent slats to watch guards!
    // =========================================================================
    const hideWall = stage.walls.find((w) => w.id === s.hideWallId) ?? null;
    const outDx = s.hideReturnX - (hideWall ? hideWall.x : s.px);
    const outDz = s.hideReturnZ - (hideWall ? hideWall.z : s.pz);
    const outLen = Math.hypot(outDx, outDz) || 1;
    const outNx = outDx / outLen;
    const outNz = outDz / outLen;
    const baseOutYaw = Math.atan2(-outNx, -outNz);
    // Allow player to gently pan ±52° left/right through the locker slats!
    const peekYawOff = THREE.MathUtils.clamp(wrapAngleDelta(yaw - baseOutYaw), -0.92, 0.92);
    const effPeekYaw = baseOutYaw + peekYawOff;
    const peekFwdX = -Math.sin(effPeekYaw);
    const peekFwdZ = -Math.cos(effPeekYaw);
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.32, 0.36);

    const peepDist = hideWall ? Math.max(hideWall.w, hideWall.d) * 0.5 + 0.14 : 0.72;
    const camX = (hideWall ? hideWall.x : s.px) + outNx * peepDist;
    const camZ = (hideWall ? hideWall.z : s.pz) + outNz * peepDist;
    const eyeY = 1.42 + Math.sin(elapsedTime * 2.2) * 0.01;

    desiredPos.set(camX + shakeOffsetX * 0.3, eyeY + shakeOffsetY * 0.3, camZ);
    desiredLook.set(
      camX + peekFwdX * 7.5,
      eyeY - Math.sin(pitchClamped) * 3.8 - 0.15,
      camZ + peekFwdZ * 7.5,
    );
    targetFov = baseConfigFov - 6 + portraitFovBoost;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      rig.pos.lerp(desiredPos, 1 - Math.exp(-12 * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-14 * safeDt));
    }
  } else if (preset === 'first_person') {
    // =========================================================================
    // MODE B: TRUE FIRST-PERSON ACTION CAMERA (with visible arms & low duct crawl eye!)
    // =========================================================================
    const eyeY =
      elevY +
      (s.inCrawlCover
        ? 0.72
        : Math.max(1.06, 1.66 - s.locomotion.hipDropY));
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.45, 0.55);
    targetFov =
      baseConfigFov +
      portraitFovBoost +
      (s.rollTimer > 0 ? 7 : speedNorm * 5.5) -
      (isSneaking ? 5 : 0) -
      rig.punchVal * 9;

    const safeBound = stage.arenaHalfSize - 0.5;
    desiredPos.set(
      THREE.MathUtils.clamp(s.px + fwdX * 0.05, -safeBound, safeBound) + shakeOffsetX * 0.4,
      eyeY + strideBob * 0.85 + shakeOffsetY * 0.4,
      THREE.MathUtils.clamp(s.pz + fwdZ * 0.05, -safeBound, safeBound),
    );
    desiredLook.set(
      desiredPos.x + fwdX * 6.5,
      eyeY - Math.sin(pitchClamped) * 4.2 - 0.28,
      desiredPos.z + fwdZ * 6.5,
    );

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const rate = rig.transitionTimer > 0 ? 12 : 24;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-rate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-22 * safeDt));
    }
  } else if (preset === 'shoulder') {
    // =========================================================================
    // MODE C: AAA OVER-THE-SHOULDER SPRING-ARM CAMERA (Cycles 1–4 Upgraded!)
    // =========================================================================
    const wallHug = s.locomotion.wallHugBlend;
    const crawlPull = s.inCrawlCover ? 0.68 : 1.0;
    const sneakPull = isSneaking ? 0.86 : 1.0;
    const punchPull = 1 - rig.punchVal * 0.24;
    const idealDist = THREE.MathUtils.clamp(
      2.46 * zoomFactor * sneakPull * crawlPull * punchPull,
      1.12,
      5.4,
    );
    // Wall-Hug Corner Peek automatically widens lateral shoulder offset so you can peer past corners!
    const baseShoulderW = s.inCrawlCover
      ? 0.16
      : THREE.MathUtils.lerp(0.46, 0.78, wallHug);

    // Cycle 1: Smart Auto Shoulder-Clearance Probe — if current side clips a tight wall while
    // the opposite shoulder is open, smoothly bias toward the open corridor!
    const pivotX = s.px;
    const pivotZ = s.pz;
    const primarySide = rig.shoulderSideBlend;
    const probeCurX = pivotX - fwdX * idealDist + rightX * (baseShoulderW * primarySide);
    const probeCurZ = pivotZ - fwdZ * idealDist + rightZ * (baseShoulderW * primarySide);
    const curFrac = raycastCameraSpringArm(
      pivotX,
      pivotZ,
      probeCurX,
      probeCurZ,
      camWalls,
      stage.arenaHalfSize,
      s.inCrawlCover ? 0.24 : 0.38,
      s.inCrawlCover,
    );

    let targetAutoBias = 0;
    if (!s.inCrawlCover && curFrac < 0.62) {
      const probeAltX = pivotX - fwdX * idealDist - rightX * (baseShoulderW * primarySide);
      const probeAltZ = pivotZ - fwdZ * idealDist - rightZ * (baseShoulderW * primarySide);
      const altFrac = raycastCameraSpringArm(
        pivotX,
        pivotZ,
        probeAltX,
        probeAltZ,
        camWalls,
        stage.arenaHalfSize,
        0.38,
        false,
      );
      if (altFrac > curFrac + 0.18) {
        targetAutoBias = -primarySide * 1.45;
      }
    }
    rig.autoSideBias = expDamp(rig.autoSideBias, targetAutoBias, 5.2, safeDt);

    const effShoulderSign = THREE.MathUtils.clamp(primarySide + rig.autoSideBias, -1.1, 1.1);
    const sideOffset = baseShoulderW * effShoulderSign;
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.36, 0.62);

    const idealCamX = pivotX - fwdX * idealDist + rightX * sideOffset;
    const idealCamZ = pivotZ - fwdZ * idealDist + rightZ * sideOffset;

    // 3-Ray Frustum Whisker Spring-Arm Wall Collision Check (fast snap-in, silky ease-out!)
    const hitFrac = raycastCameraSpringArm(
      pivotX,
      pivotZ,
      idealCamX,
      idealCamZ,
      camWalls,
      stage.arenaHalfSize,
      s.inCrawlCover ? 0.24 : 0.38,
      s.inCrawlCover,
    );
    const armRate = hitFrac < rig.armFrac ? 28.0 : 5.2;
    rig.armFrac = expDamp(rig.armFrac, hitFrac, armRate, safeDt);

    const actualCamX = pivotX + (idealCamX - pivotX) * rig.armFrac;
    const actualCamZ = pivotZ + (idealCamZ - pivotZ) * rig.armFrac;

    // When spring-arm compresses tight against a wall, gently elevate over the player's shoulder
    // so the player's own torso NEVER blocks the center screen!
    const wallPinLift =
      !s.inCrawlCover && rig.armFrac < 0.56 ? (0.56 - rig.armFrac) * 0.98 : 0;
    const baseHeight = s.inCrawlCover
      ? 0.8 + Math.sin(pitchClamped) * 0.32
      : 1.88 +
        wallPinLift -
        s.locomotion.hipDropY * 0.46 +
        Math.sin(pitchClamped) * 1.48 * rig.armFrac;
    const heightY = THREE.MathUtils.clamp(
      baseHeight,
      s.inCrawlCover ? 0.62 : 1.08,
      3.65,
    );

    desiredPos.set(
      actualCamX + shakeOffsetX,
      elevY + heightY + strideBob * 0.55 + shakeOffsetY,
      actualCamZ,
    );
    desiredLook.set(
      s.px +
        fwdX * 3.8 +
        rightX * (0.24 * effShoulderSign) +
        rig.lookAheadX +
        rig.focusBiasX,
      elevY +
        (s.inCrawlCover
          ? 0.64 - Math.sin(pitchClamped) * 0.65
          : 1.44 - s.locomotion.hipDropY * 0.42 - Math.sin(pitchClamped) * 1.25),
      s.pz +
        fwdZ * 3.8 +
        rightZ * (0.24 * effShoulderSign) +
        rig.lookAheadZ +
        rig.focusBiasZ,
    );

    // Dynamic FOV Breathing: Sprint/Roll widen, Sneak/Wall-Hug/Punch/Low-HP tighten!
    const lowHpTunnelFov = s.lives <= 1 ? 5.2 : s.lives === 2 ? 1.8 : 0;
    targetFov =
      baseConfigFov +
      portraitFovBoost +
      (s.rollTimer > 0 ? 7.2 : speedNorm * 4.8) -
      (isSneaking ? 5.5 : 0) -
      wallHug * 3.8 -
      (s.hitstopTimer > 0 ? 5.0 : 0) -
      lowHpTunnelFov -
      rig.punchVal * 10.0;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const posRate =
        rig.transitionTimer > 0
          ? 9.5
          : hitFrac < rig.armFrac + 0.03
            ? 22
            : 13.5;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-posRate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-15.5 * safeDt));
    }
  } else if (preset === 'inspect') {
    // =========================================================================
    // MODE D: WALL-SAFE 360° BEAUTY INSPECT CAMERA
    // =========================================================================
    const idealDist = THREE.MathUtils.clamp(2.45 * zoomFactor, 0.95, 5.8);
    const pitch = THREE.MathUtils.clamp(0.16 + activeOrbitPitch, -0.26, 0.82);
    const horiz = Math.cos(pitch) * idealDist;
    const idealX = s.px + Math.sin(yaw) * horiz;
    const idealZ = s.pz + Math.cos(yaw) * horiz;
    const hitFrac = raycastCameraSpringArm(
      s.px,
      s.pz,
      idealX,
      idealZ,
      camWalls,
      stage.arenaHalfSize,
      0.34,
    );
    const armRate = hitFrac < rig.armFrac ? 26 : 6;
    rig.armFrac = expDamp(rig.armFrac, hitFrac, armRate, safeDt);

    const camY =
      elevY +
      THREE.MathUtils.clamp(
        1.26 + Math.sin(pitch) * idealDist * rig.armFrac,
        0.52,
        4.8,
      );
    desiredPos.set(
      s.px + (idealX - s.px) * rig.armFrac + shakeOffsetX * 0.4,
      camY + shakeOffsetY * 0.4,
      s.pz + (idealZ - s.pz) * rig.armFrac,
    );
    desiredLook.set(s.px, elevY + 1.24 - s.locomotion.hipDropY * 0.45, s.pz);
    targetFov = baseConfigFov - 4 + portraitFovBoost;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const rate = rig.transitionTimer > 0 ? 10 : 13.5;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-rate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-15 * safeDt));
    }
  } else {
    // =========================================================================
    // MODE E: TOP-DOWN TACTICAL STEALTH CAMERAS (Normal / Close / Wide)
    // =========================================================================
    const pull =
      aspect < 1 ? Math.min(1.48, 1 / Math.sqrt(Math.max(aspect, 0.45))) : 1;
    const binoMult = s.binoWideTimer > 0 ? FEEL_TUNING.cameraBinoMult : 1.0;
    const zMult = THREE.MathUtils.clamp(zoomFactor, 0.34, 1.85);
    const presetY =
      (preset === 'wide'
        ? FEEL_TUNING.cameraWideY
        : preset === 'close'
          ? 0.46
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
    const punchZoom = 1 - rig.punchVal * 0.16;
    const waveSwayX =
      stage.floorType === 'ferry'
        ? Math.sin(elapsedTime * FEEL_TUNING.ferrySwayFreq) *
          FEEL_TUNING.ferrySwayAmp
        : 0;

    const baseDistZ =
      getConfig('cameraZ') * pull * sneakZoom * presetZ * punchZoom;
    desiredPos.set(
      s.px +
        Math.sin(yaw) * baseDistZ +
        getConfig('cameraX') +
        rig.lookAheadX * 1.4 +
        shakeOffsetX * 1.5 +
        waveSwayX,
      elevY * 0.72 +
        Math.max(
          1.9,
          getConfig('cameraY') * pull * sneakZoom * presetY * punchZoom,
        ) +
        shakeOffsetY,
      s.pz + Math.cos(yaw) * baseDistZ + rig.lookAheadZ * 1.4,
    );
    desiredLook.set(
      s.px + rig.lookAheadX * 1.1,
      elevY + FEEL_TUNING.playerEyeHeight,
      s.pz + rig.lookAheadZ * 1.1,
    );
    targetFov =
      baseConfigFov +
      portraitFovBoost +
      speedNorm * 3.0 -
      (isSneaking ? 3.5 : 0) -
      rig.punchVal * 7;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const rate = rig.transitionTimer > 0 ? 8.5 : FEEL_TUNING.cameraLerpRate;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-rate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-12 * safeDt));
    }
  }

  // Apply Final Transform + Dynamic FOV + Subtle Trauma & Banking Dutch Roll
  camera.position.copy(rig.pos);
  camera.up.copy(upAxis);
  camera.lookAt(rig.lookAt);
  const totalRoll = shakeRoll + rig.bankRoll;
  if (Math.abs(totalRoll) > 0.0005) {
    camera.rotateZ(totalRoll);
  }

  if (camera instanceof THREE.PerspectiveCamera) {
    const clampedTargetFov = THREE.MathUtils.clamp(targetFov, 18, 78);
    rig.currentFov = expDamp(rig.currentFov, clampedTargetFov, 11, safeDt);
    if (Math.abs(camera.fov - rig.currentFov) > 0.06) {
      camera.fov = rig.currentFov;
      camera.updateProjectionMatrix();
    }
  }
}
