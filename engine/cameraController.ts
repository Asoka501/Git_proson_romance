/**
 * Rebuilt AAA Third-Person Spherical Spring-Arm Camera & Optical Viewfinder Engine (`v7.23`)
 *
 * Architecture (Unreal USpringArmComponent / MGS V / Hitman / Genshin-grade):
 * - True Collinear Spherical Orbit Rig:
 *     `lookDir = (-sin(yaw)*cos(pitch), -sin(pitch), -cos(yaw)*cos(pitch))`
 *     `pos = safeShoulderPivot - lookDir * actualArmDist`
 *     `lookAt = safeShoulderPivot + lookDir * 8.5`
 *   Because `pos`, `safeShoulderPivot`, and `lookAt` are strictly collinear, pitching up/down
 *   (-18° heroic low angle to +58° tactical overview) orbits buttery-smoothly around the player
 *   keeping the protagonist rock-solid anchored in the lower-left Rule-of-Thirds!
 * - Comfortable Tactical Framing: 3.75m default arm + 15° natural elevated pitch (camera at Y≈2.48m,
 *   cleanly ABOVE the player's head) so the player occupies ~22% of the left third while leaving
 *   75%+ of the screen crystal-clear for stealth sightlines, guards, doors & 2F catwalks!
 * - Two-Stage Wall Collision + Anti-Skull-Crush Crane Lift:
 *     Stage 1 probes lateral shoulder offset (auto-switching shoulders if pinned against a wall);
 *     Stage 2 runs 3-ray frustum whisker collision along the spherical arm and smoothly lifts
 *     pitch over the player's head when backed into a tight wall!
 * - Context Modes: Locker Peephole Spy Cam, Low Crawl Tunnel Cam, Wall-Hug Corner Peek,
 *   True 1st-Person, 360° Beauty Inspect, Tactical Top-Down & Telephoto [P] Optical Viewfinder!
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
  /** Filtered lateral shoulder-pivot clearance fraction */
  pivotFrac: number;
  /** Smoothly interpolated vertical pivot elevation (buttery stair climbing!) */
  smoothPivotY: number;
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
    pivotFrac: 1.0,
    smoothPivotY: 1.48,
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
  /** v9.4 Idea #1: Selfie Camera Flip Mode inside [P] Optical Viewfinder! */
  selfieMode?: boolean;
  /** Idea #6: Control Room Hijacked CCTV Feed index (-1 = off, 0..N-1 = stage.cameras[idx]) */
  cctvCamIndex?: number;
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
    selfieMode = false,
    cctvCamIndex = -1,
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

  // Detect Preset / Viewfinder Switch for Silky Crossfade Transition
  if (rig.initialized && (preset !== rig.prevPreset || viewfinderActive !== rig.prevViewfinder)) {
    rig.transitionTimer = 0.32;
  }
  rig.prevPreset = preset;
  rig.prevViewfinder = viewfinderActive;
  if (rig.transitionTimer > 0) {
    rig.transitionTimer = Math.max(0, rig.transitionTimer - safeDt);
  }

  // Apply Velocity-Damped Orbit Flick Inertia
  if (orbitVelRef) {
    const v = orbitVelRef.current;
    if (Math.abs(v.yaw) > 0.0005 || Math.abs(v.pitch) > 0.0005) {
      orbitYawRef.current += v.yaw * safeDt;
      if (orbitPitchRef) {
        orbitPitchRef.current = THREE.MathUtils.clamp(
          orbitPitchRef.current + v.pitch * safeDt,
          -0.55,
          0.78,
        );
      }
      const dampFactor = Math.exp(-10.5 * safeDt);
      v.yaw *= dampFactor;
      v.pitch *= dampFactor;
      if (Math.abs(v.yaw) < 0.001) v.yaw = 0;
      if (Math.abs(v.pitch) < 0.001) v.pitch = 0;
    }
  }
  const activeOrbitPitch = orbitPitchRef ? orbitPitchRef.current : orbitPitch;

  // Consume Trauma, Shutter Recoil & Micro-Zoom Impact Punches
  if (s.cameraTrauma > 0) {
    rig.trauma = Math.min(1.0, Math.max(rig.trauma, s.cameraTrauma));
    s.cameraTrauma = 0;
  } else if (s.shakeTimer > 0) {
    rig.trauma = Math.max(rig.trauma, Math.min(0.65, s.shakeTimer * 1.8));
  }
  rig.trauma = Math.max(0, rig.trauma - safeDt * 2.25);
  rig.traumaPhase += safeDt * 34;

  if (s.cameraPunch > 0) {
    rig.punchVel += s.cameraPunch * 15.0;
    if (viewfinderActive) {
      rig.shutterRecoil = Math.min(0.055, rig.shutterRecoil + s.cameraPunch * 0.14);
    }
    s.cameraPunch = 0;
  }
  rig.shutterRecoil = expDamp(rig.shutterRecoil, 0, 14, safeDt);

  const punchAcc = -rig.punchVal * 125 - rig.punchVel * 17.5;
  rig.punchVel += punchAcc * safeDt;
  rig.punchVal = THREE.MathUtils.clamp(rig.punchVal + rig.punchVel * safeDt, -0.15, 0.55);

  const shakeScale =
    shakeLevel === 'off' ? 0 : shakeLevel === 'low' ? 0.45 : 1.0;
  const traumaSq = rig.trauma * rig.trauma * shakeScale;
  const shakeOffsetX = Math.sin(rig.traumaPhase * 1.13) * 0.15 * traumaSq;
  const shakeOffsetY = Math.cos(rig.traumaPhase * 1.47) * 0.11 * traumaSq;
  const shakeRoll = Math.sin(rig.traumaPhase * 0.91) * 0.032 * traumaSq;

  // Detect Manual Drag vs. Gentle Auto-Follow & Instant Recenter
  const yawDiffSinceLast = Math.abs(orbitYawRef.current - rig.lastSeenOrbitYaw);
  if (yawDiffSinceLast > 0.0015) {
    rig.manualIdleSec = 0;
    rig.recenterTimer = 0;
  } else {
    rig.manualIdleSec = Math.min(10, rig.manualIdleSec + safeDt);
  }

  if (recenterRequestRef && recenterRequestRef.current > 0) {
    recenterRequestRef.current = 0;
    rig.recenterTargetYaw = s.rotY;
    rig.recenterTimer = 0.42;
    if (orbitPitchRef) {
      orbitPitchRef.current *= 0.25;
    }
  }
  if (rig.recenterTimer > 0) {
    rig.recenterTimer = Math.max(0, rig.recenterTimer - safeDt);
    const delta = wrapAngleDelta(rig.recenterTargetYaw - orbitYawRef.current);
    orbitYawRef.current += delta * (1 - Math.exp(-14 * safeDt));
  } else if (
    preset === 'shoulder' &&
    !viewfinderActive &&
    rig.manualIdleSec > 1.45 &&
    !s.isHiding
  ) {
    // Non-fighting gentle Zelda/MGS-style movement follow only when steering laterally
    const speed = Math.hypot(s.vx, s.vz);
    if (speed > 2.4) {
      const moveHeading = Math.atan2(s.vx, s.vz) + Math.PI;
      const yawErr = wrapAngleDelta(moveHeading - orbitYawRef.current);
      if (Math.abs(yawErr) < Math.PI * 0.6 && Math.abs(yawErr) > 0.09) {
        const alignRate = 1.15 * Math.min(1, (speed - 2.2) / 4.5);
        orbitYawRef.current += yawErr * (1 - Math.exp(-alignRate * safeDt));
      }
    }
  }
  rig.lastSeenOrbitYaw = orbitYawRef.current;

  rig.shoulderSideBlend = expDamp(rig.shoulderSideBlend, shoulderSide, 11.0, safeDt);
  const speed = Math.hypot(s.vx, s.vz);
  const speedNorm = THREE.MathUtils.clamp(speed / 8.5, 0, 1.2);
  const targetLAx = viewfinderActive ? 0 : THREE.MathUtils.clamp(s.vx * 0.085, -0.55, 0.55);
  const targetLAz = viewfinderActive ? 0 : THREE.MathUtils.clamp(s.vz * 0.085, -0.55, 0.55);
  rig.lookAheadX = expDamp(rig.lookAheadX, targetLAx, 5.2, safeDt);
  rig.lookAheadZ = expDamp(rig.lookAheadZ, targetLAz, 5.2, safeDt);

  let targetFov = baseConfigFov + portraitFovBoost;
  const yaw = orbitYawRef.current;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // Soft Focal-Subject Framing Bias (alert guards / peeking guards / live romance drama ahead)
  let wantFocusX = 0;
  let wantFocusZ = 0;
  if (!viewfinderActive && preset === 'shoulder' && npcs.length > 0 && !s.isHiding) {
    let bestWeight = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const priority =
        n.reactionKind === 'peek_search'
          ? 1.4
          : n.mood === 'triangle' || n.mood === 'rendezvous'
            ? 1.25
            : n.mood === 'alert'
              ? 1.1
              : 0;
      if (priority <= 0) continue;
      const dx = n.x - s.px;
      const dz = n.z - s.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.2 || dist > 11.0) continue;
      const forwardDot = (dx * fwdX + dz * fwdZ) / dist;
      if (forwardDot < 0.3) continue;
      const w = priority * forwardDot * (1 - dist / 11.5);
      if (w > bestWeight) {
        bestWeight = w;
        wantFocusX = THREE.MathUtils.clamp(dx * 0.12, -0.72, 0.72);
        wantFocusZ = THREE.MathUtils.clamp(dz * 0.12, -0.72, 0.72);
      }
    }
  }
  rig.focusBiasX = expDamp(rig.focusBiasX, wantFocusX, 3.6, safeDt);
  rig.focusBiasZ = expDamp(rig.focusBiasZ, wantFocusZ, 3.6, safeDt);

  // Subtle turn & dodge-roll Dutch banking roll
  const lateralSpeed = s.vx * rightX + s.vz * rightZ;
  const targetBank =
    viewfinderActive || s.isHiding
      ? 0
      : THREE.MathUtils.clamp(
          -lateralSpeed * 0.0036 +
            (s.rollTimer > 0 ? -Math.sign(lateralSpeed || 1) * 0.022 : 0),
          -0.024,
          0.024,
        );
  rig.bankRoll = expDamp(rig.bankRoll, targetBank, 7.5, safeDt);

  const strideBob =
    speed > 0.8 && !s.isHiding && !viewfinderActive
      ? Math.abs(Math.sin(s.locomotion.stridePhase)) *
        (isSneaking ? 0.015 : 0.03) *
        Math.min(1, speedNorm)
      : Math.sin(elapsedTime * 1.8) * 0.008;

  const elevY = s.py || 0;
  const camWalls =
    elevY > 1.25
      ? []
      : extraWalls && extraWalls.length > 0
        ? [...stage.walls, ...extraWalls]
        : stage.walls;

  // =========================================================================
  // MODE A0: IDEA #6 — CONTROL ROOM HIJACKED LIVE 3D CCTV SURVEILLANCE FEED!
  // =========================================================================
  if (cctvCamIndex >= 0 && stage.cameras.length > 0) {
    const spec = stage.cameras[cctvCamIndex % stage.cameras.length];
    const panYaw = spec.startAngle + Math.sin(elapsedTime * 0.45) * 0.65 + yaw * 0.45;
    const tiltPitch = THREE.MathUtils.clamp(0.46 + activeOrbitPitch * 0.5, 0.2, 0.85);
    const cosP = Math.cos(tiltPitch);
    const dirX = -Math.sin(panYaw) * cosP;
    const dirY = -Math.sin(tiltPitch);
    const dirZ = -Math.cos(panYaw) * cosP;

    desiredPos.set(spec.x + dirX * 0.4, 3.45, spec.z + dirZ * 0.4);
    desiredLook.set(
      desiredPos.x + dirX * 10.5,
      Math.max(0.25, desiredPos.y + dirY * 10.5),
      desiredPos.z + dirZ * 10.5,
    );
    targetFov = 62 + portraitFovBoost;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      rig.pos.lerp(desiredPos, 1 - Math.exp(-16 * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-16 * safeDt));
    }
  } else if (viewfinderActive) {
  // =========================================================================
  // MODE A: REAL 3D OPTICAL VIEWFINDER CAMERA (DSLR Telephoto Sway & Hold-Breath!)
  // =========================================================================
    const eyeY = elevY + Math.max(1.08, 1.62 - s.locomotion.hipDropY * 0.85);
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.58, 0.65);
    const zClamped = THREE.MathUtils.clamp(viewfinderZoom, 1.0, 3.2);
    targetFov = THREE.MathUtils.clamp(54 / Math.pow(zClamped, 0.92), 17, 56);

    const breathSteady = isSneaking ? 0.25 : 1.0;
    const teleScale = (0.42 + (zClamped - 1.0) * 0.52) * breathSteady;
    const handSwayYaw = Math.sin(elapsedTime * 1.85) * 0.0042 * teleScale;
    const handSwayPitch = Math.cos(elapsedTime * 2.35) * 0.0034 * teleScale;

    // v9.0 Idea #7: Quick Wall-Corner Peek Camera (safely leans lens around cover corners!)
    let peekShiftX = 0;
    let peekShiftZ = 0;
    let cornerPeeking = false;
    const nearWallCover =
      s.locomotion.wallHugBlend > 0.22 ||
      camWalls.some(
        (w) =>
          w.kind !== 'table' &&
          w.kind !== 'desk' &&
          Math.abs(s.px - w.x) < w.w * 0.5 + 1.1 &&
          Math.abs(s.pz - w.z) < w.d * 0.5 + 1.1,
      );
    if (nearWallCover && !s.inCrawlCover) {
      const peekDist = 0.64;
      const rightFrac = raycastCameraSpringArm(
        s.px,
        s.pz,
        s.px + rightX * peekDist,
        s.pz + rightZ * peekDist,
        camWalls,
        stage.arenaHalfSize,
        0.24,
        false,
      );
      const leftFrac = raycastCameraSpringArm(
        s.px,
        s.pz,
        s.px - rightX * peekDist,
        s.pz - rightZ * peekDist,
        camWalls,
        stage.arenaHalfSize,
        0.24,
        false,
      );
      if (Math.max(rightFrac, leftFrac) > 0.75) {
        const bestSign =
          rightFrac > leftFrac + 0.08
            ? 1
            : leftFrac > rightFrac + 0.08
              ? -1
              : shoulderSide;
        const bestFrac = bestSign > 0 ? rightFrac : leftFrac;
        peekShiftX = rightX * peekDist * bestSign * bestFrac;
        peekShiftZ = rightZ * peekDist * bestSign * bestFrac;
        cornerPeeking = true;
      }
    }
    s.cornerPeekActive = cornerPeeking;

    let rawCamX = s.px + fwdX * 0.16 + peekShiftX;
    let rawCamZ = s.pz + fwdZ * 0.16 + peekShiftZ;
    let vfEyeY = eyeY;
    // v9.1 Idea #8: Locker / Crate Peephole Secret Spy Camera (position lens right at exterior slit!)
    if (s.isHiding) {
      const hideWall = stage.walls.find((w) => w.id === s.hideWallId) ?? null;
      const outDx = s.hideReturnX - (hideWall ? hideWall.x : s.px);
      const outDz = s.hideReturnZ - (hideWall ? hideWall.z : s.pz);
      const outLen = Math.hypot(outDx, outDz) || 1;
      const outNx = outDx / outLen;
      const outNz = outDz / outLen;
      const peepDist = hideWall ? Math.max(hideWall.w, hideWall.d) * 0.5 + 0.16 : 0.74;
      rawCamX = (hideWall ? hideWall.x : s.px) + outNx * peepDist;
      rawCamZ = (hideWall ? hideWall.z : s.pz) + outNz * peepDist;
      vfEyeY = 1.44;
    } else if (s.inCardboardBox) {
      vfEyeY = elevY + 0.96;
    }
    const safeBound = stage.arenaHalfSize - 0.45;
    if (selfieMode && !s.isHiding) {
      // v9.4 Idea #1: Prison Selfie Mode! Camera floats in front of player looking BACK at player + chaos behind!
      const selfieDist = 2.25;
      const rawSelfX = s.px + fwdX * selfieDist + rightX * 0.42;
      const rawSelfZ = s.pz + fwdZ * selfieDist + rightZ * 0.42;
      const selfFrac = raycastCameraSpringArm(
        s.px,
        s.pz,
        rawSelfX,
        rawSelfZ,
        camWalls,
        stage.arenaHalfSize,
        0.32,
        false,
      );
      const sx = s.px + (rawSelfX - s.px) * Math.max(0.48, selfFrac);
      const sz = s.pz + (rawSelfZ - s.pz) * Math.max(0.48, selfFrac);
      desiredPos.set(
        THREE.MathUtils.clamp(sx, -safeBound, safeBound) + shakeOffsetX * 0.25,
        vfEyeY + 0.16 + Math.sin(elapsedTime * 2.1) * 0.006,
        THREE.MathUtils.clamp(sz, -safeBound, safeBound),
      );
      desiredLook.set(
        s.px - fwdX * 6.5 - rightX * 0.18,
        Math.max(0.65, vfEyeY - 0.12 - Math.sin(pitchClamped) * 3.0),
        s.pz - fwdZ * 6.5 - rightZ * 0.18,
      );
      targetFov = THREE.MathUtils.clamp(60 / Math.pow(zClamped, 0.55), 32, 62);
    } else {
      desiredPos.set(
        THREE.MathUtils.clamp(rawCamX, -safeBound, safeBound) + shakeOffsetX * 0.3,
        vfEyeY + Math.sin(elapsedTime * 2.1) * 0.005 * breathSteady + shakeOffsetY * 0.3,
        THREE.MathUtils.clamp(rawCamZ, -safeBound, safeBound),
      );
      const lookYaw = yaw + handSwayYaw;
      const lookPitch = pitchClamped - rig.shutterRecoil + handSwayPitch;
      const cosP = Math.cos(lookPitch);
      const lfX = -Math.sin(lookYaw) * cosP;
      const lfY = -Math.sin(lookPitch);
      const lfZ = -Math.cos(lookYaw) * cosP;
      desiredLook.set(
        desiredPos.x + lfX * 12.0,
        desiredPos.y + lfY * 12.0,
        desiredPos.z + lfZ * 12.0,
      );
    }

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const vfRate = rig.transitionTimer > 0 ? 16 : 28;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-vfRate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-26 * safeDt));
    }
  } else if (s.isHiding && (preset === 'shoulder' || preset === 'first_person')) {
    // =========================================================================
    // MODE A2: LOCKER / CRATE PEEPHOLE SPY CAMERA
    // =========================================================================
    const hideWall = stage.walls.find((w) => w.id === s.hideWallId) ?? null;
    const outDx = s.hideReturnX - (hideWall ? hideWall.x : s.px);
    const outDz = s.hideReturnZ - (hideWall ? hideWall.z : s.pz);
    const outLen = Math.hypot(outDx, outDz) || 1;
    const outNx = outDx / outLen;
    const outNz = outDz / outLen;
    const baseOutYaw = Math.atan2(-outNx, -outNz);
    const peekYawOff = THREE.MathUtils.clamp(wrapAngleDelta(yaw - baseOutYaw), -0.95, 0.95);
    const effPeekYaw = baseOutYaw + peekYawOff;
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.32, 0.38);
    const cosP = Math.cos(pitchClamped);
    const peekFwdX = -Math.sin(effPeekYaw) * cosP;
    const peekFwdY = -Math.sin(pitchClamped);
    const peekFwdZ = -Math.cos(effPeekYaw) * cosP;

    const peepDist = hideWall ? Math.max(hideWall.w, hideWall.d) * 0.5 + 0.14 : 0.72;
    const camX = (hideWall ? hideWall.x : s.px) + outNx * peepDist;
    const camZ = (hideWall ? hideWall.z : s.pz) + outNz * peepDist;
    const eyeY = 1.44 + Math.sin(elapsedTime * 2.2) * 0.008;

    desiredPos.set(camX + shakeOffsetX * 0.25, eyeY + shakeOffsetY * 0.25, camZ);
    desiredLook.set(
      camX + peekFwdX * 8.5,
      eyeY + peekFwdY * 8.5,
      camZ + peekFwdZ * 8.5,
    );
    targetFov = baseConfigFov - 5 + portraitFovBoost;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      rig.pos.lerp(desiredPos, 1 - Math.exp(-13 * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-15 * safeDt));
    }
  } else if (preset === 'first_person') {
    // =========================================================================
    // MODE B: TRUE SPHERICAL FIRST-PERSON ACTION CAMERA
    // =========================================================================
    const eyeY =
      elevY +
      (s.inCrawlCover
        ? 0.72
        : Math.max(1.06, 1.66 - s.locomotion.hipDropY));
    const pitchClamped = THREE.MathUtils.clamp(activeOrbitPitch, -0.58, 0.65);
    const cosP = Math.cos(pitchClamped);
    targetFov =
      baseConfigFov +
      portraitFovBoost +
      (s.rollTimer > 0 ? 7 : speedNorm * 5.0) -
      (isSneaking ? 4 : 0) -
      rig.punchVal * 8;

    const safeBound = stage.arenaHalfSize - 0.5;
    desiredPos.set(
      THREE.MathUtils.clamp(s.px + fwdX * 0.06, -safeBound, safeBound) + shakeOffsetX * 0.35,
      eyeY + strideBob * 0.75 + shakeOffsetY * 0.35,
      THREE.MathUtils.clamp(s.pz + fwdZ * 0.06, -safeBound, safeBound),
    );
    desiredLook.set(
      desiredPos.x + fwdX * cosP * 10.0,
      desiredPos.y - Math.sin(pitchClamped) * 10.0,
      desiredPos.z + fwdZ * cosP * 10.0,
    );

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const rate = rig.transitionTimer > 0 ? 14 : 26;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-rate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-24 * safeDt));
    }
  } else if (preset === 'shoulder') {
    // =========================================================================
    // MODE C: REBUILT AAA TWO-STAGE SPHERICAL OVER-THE-SHOULDER CAMERA (`v7.23`)
    // =========================================================================
    const wallHug = s.locomotion.wallHugBlend;
    const crawlPull = s.inCrawlCover ? 0.62 : 1.0;
    const sneakPull = isSneaking ? 0.92 : 1.0;
    const punchPull = 1 - rig.punchVal * 0.16;
    // Comfortable 3.85m default arm (zoomable 1.75m..6.6m) so the player sits cleanly in the lower-left
    // Rule-of-Thirds with full tactical overview of guards, vision cones, doors & 2F catwalks!
    const idealArmDist = THREE.MathUtils.clamp(
      3.85 * zoomFactor * sneakPull * crawlPull * punchPull,
      1.75,
      6.6,
    );

    // Smooth vertical pivot elevation (buttery smooth on 2F stairs & drop-downs!)
    const targetPivotY =
      elevY +
      (s.inCrawlCover
        ? 0.66
        : 1.54 - s.locomotion.hipDropY * 0.48);
    rig.smoothPivotY = rig.initialized
      ? expDamp(rig.smoothPivotY, targetPivotY, 14.0, safeDt)
      : targetPivotY;

    // Lateral Rule-of-Thirds shoulder offset (widens gracefully when peeking around a wall corner!)
    const baseShoulderW = s.inCrawlCover
      ? 0.18
      : THREE.MathUtils.lerp(0.56, 0.86, wallHug);

    // Stage 1: Smart Auto Shoulder-Clearance Probe — glide to open shoulder if pinned against a wall!
    const primarySide = rig.shoulderSideBlend;
    const probeDist = Math.min(idealArmDist, 2.8);
    const probeCurX = s.px - fwdX * probeDist + rightX * (baseShoulderW * primarySide);
    const probeCurZ = s.pz - fwdZ * probeDist + rightZ * (baseShoulderW * primarySide);
    const curSideFrac = raycastCameraSpringArm(
      s.px,
      s.pz,
      probeCurX,
      probeCurZ,
      camWalls,
      stage.arenaHalfSize,
      s.inCrawlCover ? 0.24 : 0.42,
      s.inCrawlCover,
    );

    let targetAutoBias = 0;
    if (!s.inCrawlCover && curSideFrac < 0.65) {
      const probeAltX = s.px - fwdX * probeDist - rightX * (baseShoulderW * primarySide);
      const probeAltZ = s.pz - fwdZ * probeDist - rightZ * (baseShoulderW * primarySide);
      const altSideFrac = raycastCameraSpringArm(
        s.px,
        s.pz,
        probeAltX,
        probeAltZ,
        camWalls,
        stage.arenaHalfSize,
        0.42,
        false,
      );
      if (altSideFrac > curSideFrac + 0.16) {
        targetAutoBias = -primarySide * 1.55;
      }
    }
    rig.autoSideBias = expDamp(rig.autoSideBias, targetAutoBias, 5.8, safeDt);

    const effShoulderSign = THREE.MathUtils.clamp(primarySide + rig.autoSideBias, -1.1, 1.1);
    const rawSideOffset = baseShoulderW * effShoulderSign;

    // Stage 1b: Wall-Safe Shoulder Pivot (never lets the lateral pivot itself clip inside a wall!)
    const idealPivotX = s.px + rightX * rawSideOffset;
    const idealPivotZ = s.pz + rightZ * rawSideOffset;
    const hitPivotFrac = raycastCameraSpringArm(
      s.px,
      s.pz,
      idealPivotX,
      idealPivotZ,
      camWalls,
      stage.arenaHalfSize,
      0.34,
      s.inCrawlCover,
    );
    rig.pivotFrac = expDamp(
      rig.pivotFrac,
      hitPivotFrac,
      hitPivotFrac < rig.pivotFrac ? 26.0 : 8.0,
      safeDt,
    );
    const safePivotX = s.px + (idealPivotX - s.px) * rig.pivotFrac;
    const safePivotZ = s.pz + (idealPivotZ - s.pz) * rig.pivotFrac;

    // True Spherical Pitch Orbit: default +0.26 rad (~15° above shoulder, cleanly clearing head!)
    // Range: -0.28 rad (-16° low heroic look-up) to +0.96 rad (+55° tactical overhead view!)
    const basePitch = s.inCrawlCover ? 0.08 : 0.26;
    const rawPitch = THREE.MathUtils.clamp(
      basePitch + activeOrbitPitch,
      s.inCrawlCover ? -0.14 : -0.28,
      s.inCrawlCover ? 0.34 : 0.96,
    );

    // Stage 2: 3-Ray Frustum Whisker Spring-Arm along true spherical horizon!
    const rawHorizDist = Math.cos(rawPitch) * idealArmDist;
    const idealCamX = safePivotX - fwdX * rawHorizDist;
    const idealCamZ = safePivotZ - fwdZ * rawHorizDist;
    const hitArmFrac = raycastCameraSpringArm(
      safePivotX,
      safePivotZ,
      idealCamX,
      idealCamZ,
      camWalls,
      stage.arenaHalfSize,
      s.inCrawlCover ? 0.24 : 0.42,
      s.inCrawlCover,
    );
    // Fast snap-in when hitting a wall (zero wall clipping!), silky ease-out when clearing!
    const armRate = hitArmFrac < rig.armFrac ? 30.0 : 5.6;
    rig.armFrac = expDamp(rig.armFrac, hitArmFrac, armRate, safeDt);

    const actualArmDist = Math.max(0.75, idealArmDist * rig.armFrac);

    // Anti-Skull-Crush Crane Lift: when backed tightly against a wall (< 2.2m), smoothly
    // elevate pitch over the player's head so their skull NEVER blocks the center screen!
    const wallPinCranePitch =
      !s.inCrawlCover && actualArmDist < 2.25
        ? ((2.25 - actualArmDist) / 1.5) * 0.34
        : 0;
    const effPitch = THREE.MathUtils.clamp(rawPitch + wallPinCranePitch, -0.28, 1.05);
    const cosP = Math.cos(effPitch);
    const sinP = Math.sin(effPitch);

    // True Collinear Spherical Orbit Vector:
    // Look direction points forward along (fwdX*cosP, -sinP, fwdZ*cosP)
    const lookDirX = fwdX * cosP;
    const lookDirY = -sinP;
    const lookDirZ = fwdZ * cosP;

    // Camera sits cleanly behind safePivot along -lookDir, clamped above floor (Y >= 0.42m)!
    const camX = safePivotX - lookDirX * actualArmDist;
    const camY = Math.max(
      elevY + (s.inCrawlCover ? 0.48 : 0.62),
      rig.smoothPivotY - lookDirY * actualArmDist,
    );
    const camZ = safePivotZ - lookDirZ * actualArmDist;

    desiredPos.set(
      camX + shakeOffsetX,
      camY + strideBob * 0.45 + shakeOffsetY,
      camZ,
    );
    // Collinear Look-At far ahead along +lookDir + subtle velocity look-ahead & drama framing!
    desiredLook.set(
      safePivotX + lookDirX * 8.5 + rig.lookAheadX + rig.focusBiasX,
      rig.smoothPivotY + lookDirY * 8.5,
      safePivotZ + lookDirZ * 8.5 + rig.lookAheadZ + rig.focusBiasZ,
    );

    // Clean Dynamic FOV Breathing (wider base FOV 52° for generous peripheral stealth awareness!)
    const lowHpTunnelFov = s.lives <= 1 ? 4.5 : s.lives === 2 ? 1.5 : 0;
    targetFov =
      Math.max(baseConfigFov, 52) +
      portraitFovBoost +
      (s.rollTimer > 0 ? 6.5 : speedNorm * 4.2) -
      (isSneaking ? 3.5 : 0) -
      wallHug * 3.0 -
      (s.hitstopTimer > 0 ? 4.2 : 0) -
      lowHpTunnelFov -
      rig.punchVal * 8.0;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const posRate =
        rig.transitionTimer > 0
          ? 10.5
          : hitArmFrac < rig.armFrac + 0.03
            ? 24.0
            : 15.5;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-posRate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-18.0 * safeDt));
    }
  } else if (preset === 'inspect') {
    // =========================================================================
    // MODE D: WALL-SAFE 360° BEAUTY INSPECT CAMERA (Full-Body Showcase Framing)
    // =========================================================================
    const idealDist = THREE.MathUtils.clamp(2.85 * zoomFactor, 1.15, 6.2);
    const pitch = THREE.MathUtils.clamp(0.14 + activeOrbitPitch, -0.26, 0.85);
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
      0.36,
    );
    const armRate = hitFrac < rig.armFrac ? 26 : 6;
    rig.armFrac = expDamp(rig.armFrac, hitFrac, armRate, safeDt);

    const camY =
      elevY +
      THREE.MathUtils.clamp(
        1.22 + Math.sin(pitch) * idealDist * rig.armFrac,
        0.48,
        5.2,
      );
    desiredPos.set(
      s.px + (idealX - s.px) * rig.armFrac + shakeOffsetX * 0.35,
      camY + shakeOffsetY * 0.35,
      s.pz + (idealZ - s.pz) * rig.armFrac,
    );
    desiredLook.set(s.px, elevY + 1.18 - s.locomotion.hipDropY * 0.45, s.pz);
    targetFov = baseConfigFov - 4 + portraitFovBoost;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const rate = rig.transitionTimer > 0 ? 11 : 14.5;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-rate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-16 * safeDt));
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
          ? 0.48
          : 1.0) *
      binoMult *
      zMult;
    const presetZ =
      (preset === 'wide'
        ? FEEL_TUNING.cameraWideZ
        : preset === 'close'
          ? 0.5
          : 1.0) *
      binoMult *
      zMult;
    const sneakZoom = isSneaking || s.isHiding ? FEEL_TUNING.cameraSneakZoom : 1.0;
    const punchZoom = 1 - rig.punchVal * 0.14;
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
        shakeOffsetX * 1.4 +
        waveSwayX,
      elevY * 0.72 +
        Math.max(
          2.2,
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
      (isSneaking ? 3.0 : 0) -
      rig.punchVal * 6;

    if (!rig.initialized) {
      rig.pos.copy(desiredPos);
      rig.lookAt.copy(desiredLook);
      rig.initialized = true;
    } else {
      const rate = rig.transitionTimer > 0 ? 9.0 : FEEL_TUNING.cameraLerpRate;
      rig.pos.lerp(desiredPos, 1 - Math.exp(-rate * safeDt));
      rig.lookAt.lerp(desiredLook, 1 - Math.exp(-13 * safeDt));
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
    const clampedTargetFov = THREE.MathUtils.clamp(targetFov, 17, 78);
    rig.currentFov = expDamp(rig.currentFov, clampedTargetFov, 12, safeDt);
    if (Math.abs(camera.fov - rig.currentFov) > 0.05) {
      camera.fov = rig.currentFov;
      camera.updateProjectionMatrix();
    }
  }
}
