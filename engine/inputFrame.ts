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
}

export function createInputBufferState(): InputBufferState {
  return {ambushTimer: 0, romanceTimer: 0, rollTimer: 0};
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

  const heldSneak = Boolean(actions.sneak || touch.held.sneak);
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
  const rawAmbushEdge = (actions.ambush && !s.prevAmbushKey) || ambushTapCount > 0;
  const rawRomanceEdge = (actions.romance && !s.prevRomanceKey) || romanceTapCount > 0;
  const rawRollEdge = rollRequestRef.current > 0;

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

  out.cycleGadgetTriggered = Boolean(actions.cycleGadget && !s.prevCycleKey);
  out.cycleLetterTriggered = Boolean(actions.cycleLetter && !s.prevLetterKey);
  out.cycleCameraTriggered = Boolean(actions.cycleCamera && !s.prevCamKey);
  out.flashTriggered =
    (Boolean(actions.flashbang) && !s.prevFlashKey) || flashRequestRef.current > 0;
  out.whistleTriggered = whistleRequestRef.current > 0;
  out.poseTriggered = poseRequestRef.current > 0;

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
