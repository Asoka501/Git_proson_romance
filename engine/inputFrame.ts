/**
 * Milestone 1 / Sprint 1.1 — Unified Per-Frame Input Normalization + Active 120ms Input Buffer.
 * - Distinct keyboard (digital) vs touch thumbstick (analog) input signals
 * - Light touch thumbstick tilt (<= 42%) softly activates quiet creeping without holding Sneak
 * - 120ms action buffer for Ambush, Romance, and Dodge Roll so early taps execute cleanly
 */
import type {MutableRefObject} from 'react';
import {getConfig} from '../constants';
import type {InputSnapshot} from '../input';
import {shapeStick, type TouchState} from '../TouchControls';
import {FEEL_TUNING} from './feelTuning';
import type {FrameTelemetry, SimRuntime} from './simTypes';

export interface InputBufferState {
  ambushTimer: number;
  romanceTimer: number;
  rollTimer: number;
  gpPrev: number[];
}

export function createInputBufferState(): InputBufferState {
  return {
    ambushTimer: 0,
    romanceTimer: 0,
    rollTimer: 0,
    gpPrev: Array.from({length: 16}, () => 0),
  };
}

export interface NormalizedFrameInput {
  rawX: number;
  rawZ: number;
  rawMag: number;
  isAnalogInput: boolean;
  isSneaking: boolean;
  isSoftAnalogCreep: boolean;
  usingTouch: boolean;
  ambushTriggered: boolean;
  ambushBuffered: boolean;
  romanceTriggered: boolean;
  romanceBuffered: boolean;
  cycleGadgetTriggered: boolean;
  cycleLetterTriggered: boolean;
  cycleCameraTriggered: boolean;
  flashTriggered: boolean;
  rollTriggered: boolean;
  rollBuffered: boolean;
  whistleTriggered: boolean;
  poseTriggered: boolean;
  duelTapWin: boolean;
  /** Commercial Polish #6: Native PC Gamepad (Xbox / DualSense / Switch Pro) telemetry */
  gamepadCameraYawDelta: number;
  gamepadCameraPitchDelta: number;
  gamepadViewfinderTriggered: boolean;
  gamepadMapTriggered: boolean;
  gamepadPauseTriggered: boolean;
}

export function createNormalizedFrameInput(): NormalizedFrameInput {
  return {
    rawX: 0,
    rawZ: 0,
    rawMag: 0,
    isAnalogInput: false,
    isSneaking: false,
    isSoftAnalogCreep: false,
    usingTouch: false,
    ambushTriggered: false,
    ambushBuffered: false,
    romanceTriggered: false,
    romanceBuffered: false,
    cycleGadgetTriggered: false,
    cycleLetterTriggered: false,
    cycleCameraTriggered: false,
    flashTriggered: false,
    rollTriggered: false,
    rollBuffered: false,
    whistleTriggered: false,
    poseTriggered: false,
    duelTapWin: false,
    gamepadCameraYawDelta: 0,
    gamepadCameraPitchDelta: 0,
    gamepadViewfinderTriggered: false,
    gamepadMapTriggered: false,
    gamepadPauseTriggered: false,
  };
}

export function sampleFrameInput(params: {
  out: NormalizedFrameInput;
  buffer: InputBufferState;
  dt: number;
  s: SimRuntime;
  input: InputSnapshot;
  touch: TouchState;
  cameraYaw?: number;
  flashRequestRef: MutableRefObject<number>;
  duelWinRequestRef: MutableRefObject<number>;
  rollRequestRef: MutableRefObject<number>;
  whistleRequestRef: MutableRefObject<number>;
  poseRequestRef: MutableRefObject<number>;
  telemetry?: FrameTelemetry;
}): NormalizedFrameInput {
  const {
    out,
    buffer,
    dt,
    s,
    input,
    touch,
    cameraYaw = 0,
    flashRequestRef,
    duelWinRequestRef,
    rollRequestRef,
    whistleRequestRef,
    poseRequestRef,
    telemetry,
  } = params;
  const actions = input.actions;

  // 1. Directional vector (Keyboard Digital vs Touch Analog)
  let rawX = 0;
  let rawZ = 0;
  let hasDigital = false;
  if (actions.left) {
    rawX -= 1;
    hasDigital = true;
  }
  if (actions.right) {
    rawX += 1;
    hasDigital = true;
  }
  if (actions.up) {
    rawZ -= 1;
    hasDigital = true;
  }
  if (actions.down) {
    rawZ += 1;
    hasDigital = true;
  }

  let hasAnalog = false;
  if (touch.stickActive) {
    const shaped = shapeStick(
      touch.stickX,
      touch.stickY,
      getConfig('touchDeadZone'),
      getConfig('touchSteerExpo'),
    );
    if (Math.hypot(shaped.x, shaped.y) > 0.001) {
      rawX += shaped.x;
      rawZ += shaped.y;
      hasAnalog = true;
    }
  }

  // Commercial Polish #6: Native Web Gamepad API Polling (Xbox / DualSense / Switch Pro)
  let gpAnyActivity = false;
  let gpAmbush = false;
  let gpRomance = false;
  let gpRoll = false;
  let gpPose = false;
  let gpCycleGadget = false;
  let gpCycleLetter = false;
  let gpSneakHeld = false;
  let gpViewfinder = false;
  let gpMap = false;
  let gpPause = false;
  let gpWhistle = false;
  let gpCycleCam = false;
  let gpCamYawDelta = 0;
  let gpCamPitchDelta = 0;

  if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
    const pads = navigator.getGamepads();
    let activePad: Gamepad | null = null;
    for (let pi = 0; pi < pads.length; pi++) {
      if (pads[pi] && pads[pi]!.connected) {
        activePad = pads[pi];
        break;
      }
    }
    if (activePad) {
      const lx = activePad.axes[0] ?? 0;
      const ly = activePad.axes[1] ?? 0;
      const lShaped = shapeStick(lx, ly, 0.16, 1.4);
      if (Math.hypot(lShaped.x, lShaped.y) > 0.001) {
        rawX += lShaped.x;
        rawZ += lShaped.y;
        hasAnalog = true;
        gpAnyActivity = true;
      }
      // D-Pad digital fallback (buttons 12=Up, 13=Down, 14=Left, 15=Right)
      const btnDown = (idx: number) =>
        Boolean(activePad!.buttons[idx]?.pressed || (activePad!.buttons[idx]?.value ?? 0) > 0.45);
      if (btnDown(14)) {
        rawX -= 1;
        hasDigital = true;
        gpAnyActivity = true;
      }
      if (btnDown(15)) {
        rawX += 1;
        hasDigital = true;
        gpAnyActivity = true;
      }
      if (btnDown(12)) {
        rawZ -= 1;
        hasDigital = true;
        gpAnyActivity = true;
      }
      if (btnDown(13)) {
        rawZ += 1;
        hasDigital = true;
        gpAnyActivity = true;
      }

      // Right Stick 360° Camera Orbit (axes 2=RX, 3=RY)
      const rx = activePad.axes[2] ?? 0;
      const ry = activePad.axes[3] ?? 0;
      if (Math.abs(rx) > 0.18) {
        gpCamYawDelta = -rx * 2.5 * dt;
        gpAnyActivity = true;
      }
      if (Math.abs(ry) > 0.18) {
        gpCamPitchDelta = ry * 1.45 * dt;
        gpAnyActivity = true;
      }

      const edge = (idx: number): boolean => {
        const cur = btnDown(idx) ? 1 : 0;
        const prev = buffer.gpPrev[idx] ?? 0;
        buffer.gpPrev[idx] = cur;
        return cur === 1 && prev === 0;
      };
      gpAmbush = edge(0); // A / Cross
      gpRomance = edge(1); // B / Circle
      gpRoll = edge(2); // X / Square
      gpPose = edge(3); // Y / Triangle
      gpCycleGadget = edge(4); // LB / L1
      gpCycleLetter = edge(5); // RB / R1
      gpSneakHeld = btnDown(6); // LT / L2
      buffer.gpPrev[6] = gpSneakHeld ? 1 : 0;
      gpViewfinder = edge(7); // RT / R2
      gpMap = edge(8); // Back / Select
      gpPause = edge(9); // Start / Options
      gpWhistle = edge(10); // L3
      gpCycleCam = edge(11); // R3
      if (
        gpAmbush ||
        gpRomance ||
        gpRoll ||
        gpPose ||
        gpCycleGadget ||
        gpCycleLetter ||
        gpSneakHeld ||
        gpViewfinder ||
        gpMap ||
        gpPause ||
        gpWhistle ||
        gpCycleCam
      ) {
        gpAnyActivity = true;
      }
    }
  }
  const kbAnyActivity = Boolean(
    actions.left ||
      actions.right ||
      actions.up ||
      actions.down ||
      actions.sneak ||
      actions.ambush ||
      actions.romance ||
      actions.cycleGadget ||
      actions.cycleLetter ||
      actions.cycleCamera ||
      actions.flashbang,
  );
  if (gpAnyActivity) {
    s.usingGamepad = true;
  } else if (kbAnyActivity || touch.usingTouch) {
    s.usingGamepad = false;
  }

  const rawMag = Math.hypot(rawX, rawZ);
  if (rawMag > 1) {
    rawX /= rawMag;
    rawZ /= rawMag;
  }
  const clampedMag = Math.min(1, rawMag);

  // Rotate directional input into camera-relative world XZ space so W/Up ALWAYS moves forward
  // into the screen across Over-the-Shoulder, 1st-Person, and 360°-orbited cameras!
  if (Math.abs(cameraYaw) > 0.0005 && clampedMag > 0.001) {
    const cosY = Math.cos(cameraYaw);
    const sinY = Math.sin(cameraYaw);
    out.rawX = rawX * cosY + rawZ * sinY;
    out.rawZ = -rawX * sinY + rawZ * cosY;
  } else {
    out.rawX = rawX;
    out.rawZ = rawZ;
  }
  out.rawMag = clampedMag;
  out.isAnalogInput = hasAnalog && !hasDigital;
  out.usingTouch = touch.usingTouch;

  const heldSneak = Boolean(actions.sneak || touch.held.sneak || gpSneakHeld);
  const softAnalogCreep =
    out.isAnalogInput &&
    clampedMag > 0.04 &&
    clampedMag <= FEEL_TUNING.analogSoftSneakMag;
  out.isSoftAnalogCreep = softAnalogCreep;
  out.isSneaking = heldSneak || softAnalogCreep;

  // 2. Tick active 120ms input buffers
  if (buffer.ambushTimer > 0) buffer.ambushTimer = Math.max(0, buffer.ambushTimer - dt);
  if (buffer.romanceTimer > 0) buffer.romanceTimer = Math.max(0, buffer.romanceTimer - dt);
  if (buffer.rollTimer > 0) buffer.rollTimer = Math.max(0, buffer.rollTimer - dt);

  const ambushTapCount = touch.taps.ambush ?? 0;
  const romanceTapCount = touch.taps.romance ?? 0;
  const rawAmbushEdge =
    (actions.ambush && !s.prevAmbushKey) || ambushTapCount > 0 || gpAmbush;
  const rawRomanceEdge =
    (actions.romance && !s.prevRomanceKey) || romanceTapCount > 0 || gpRomance;
  const rawRollEdge = rollRequestRef.current > 0 || gpRoll;

  if (rawAmbushEdge) {
    buffer.ambushTimer = FEEL_TUNING.actionBufferSec;
    if (telemetry) telemetry.lastBufferedAction = 'ambush';
  }
  if (rawRomanceEdge) {
    buffer.romanceTimer = FEEL_TUNING.actionBufferSec;
    if (telemetry) telemetry.lastBufferedAction = 'romance';
  }
  if (rawRollEdge) {
    buffer.rollTimer = FEEL_TUNING.actionBufferSec;
    if (telemetry) telemetry.lastBufferedAction = 'roll';
  }

  out.duelTapWin =
    duelWinRequestRef.current > 0 || rawAmbushEdge || rawRomanceEdge;

  out.ambushTriggered = rawAmbushEdge;
  out.ambushBuffered = !rawAmbushEdge && buffer.ambushTimer > 0;
  out.romanceTriggered = rawRomanceEdge;
  out.romanceBuffered = !rawRomanceEdge && buffer.romanceTimer > 0;
  out.rollTriggered = rawRollEdge;
  out.rollBuffered = !rawRollEdge && buffer.rollTimer > 0;

  out.cycleGadgetTriggered =
    Boolean(actions.cycleGadget && !s.prevCycleKey) || gpCycleGadget;
  out.cycleLetterTriggered =
    Boolean(actions.cycleLetter && !s.prevLetterKey) || gpCycleLetter;
  out.cycleCameraTriggered =
    Boolean(actions.cycleCamera && !s.prevCamKey) || gpCycleCam;
  out.flashTriggered =
    (Boolean(actions.flashbang) && !s.prevFlashKey) || flashRequestRef.current > 0;
  out.whistleTriggered = whistleRequestRef.current > 0 || gpWhistle;
  out.poseTriggered = poseRequestRef.current > 0 || gpPose;
  out.gamepadCameraYawDelta = gpCamYawDelta;
  out.gamepadCameraPitchDelta = gpCamPitchDelta;
  out.gamepadViewfinderTriggered = gpViewfinder;
  out.gamepadMapTriggered = gpMap;
  out.gamepadPauseTriggered = gpPause;

  // Store edge history & clear one-shot tap counters
  s.prevAmbushKey = actions.ambush;
  s.prevRomanceKey = actions.romance;
  s.prevCycleKey = Boolean(actions.cycleGadget);
  s.prevLetterKey = Boolean(actions.cycleLetter);
  s.prevCamKey = Boolean(actions.cycleCamera);
  s.prevFlashKey = Boolean(actions.flashbang);

  if (ambushTapCount > 0) touch.taps.ambush = 0;
  if (romanceTapCount > 0) touch.taps.romance = 0;
  if (duelWinRequestRef.current > 0) duelWinRequestRef.current = 0;
  if (flashRequestRef.current > 0) flashRequestRef.current = 0;
  if (rollRequestRef.current > 0) rollRequestRef.current = 0;
  if (whistleRequestRef.current > 0) whistleRequestRef.current = 0;
  if (poseRequestRef.current > 0) poseRequestRef.current = 0;

  return out;
}
