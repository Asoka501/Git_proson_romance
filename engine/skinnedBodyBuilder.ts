/**
 * P0 Core Overhaul — Unified Single-Piece SkinnedMesh Humanoid Body & 12-Bone Skeleton.
 *
 * Replaces segmented rigid body parts (separate pelvis, torso, neck, shoulder balls,
 * elbow balls, hip balls, knee balls) with ONE continuous, smoothly-weighted
 * `THREE.SkinnedMesh` per character driven by a 12-bone anatomical skeleton:
 *   0: pelvis  (root @ 0, 0, 0)
 *   1: torso   (child of pelvis @ 0, 0.96, 0)
 *   2: neck    (child of torso  @ 0, 0.54, 0)
 *   3: head    (child of neck   @ 0, 0.072, 0 -> bind world Y = 1.572)
 *   4: armL    (child of torso  @ -shoulderX, 0.48, 0)
 *   5: foreL   (child of armL   @ 0, -0.30, 0)
 *   6: armR    (child of torso  @ +shoulderX, 0.48, 0)
 *   7: foreR   (child of armR   @ 0, -0.30, 0)
 *   8: legL    (child of pelvis @ -hipX, 0.82, 0)
 *   9: shinL   (child of legL   @ 0, -0.37, 0)
 *  10: legR    (child of pelvis @ +hipX, 0.82, 0)
 *  11: shinR   (child of legR   @ 0, -0.37, 0)
 *
 * Geometry is cached per BodyType ('feminine' | 'athletic' | 'broad') and split
 * into 6 clean material groups:
 *   0: torso uniform (exact 0..1 V mapping for existing 512px tailored uniform textures!)
 *   1: pelvis / shorts / trousers
 *   2: sleeves / arms (seamless shoulder-to-elbow-to-wrist tube)
 *   3: thighs (seamless hip-to-knee tube)
 *   4: calves / boots (seamless knee-to-ankle tube sharing exact knee seam ring)
 *   5: neck skin (seamless collar-to-skull tube sharing exact collar seam ring)
 */
import * as THREE from 'three';
import type {BodyType} from './characterGeometries';

export const BONE_PELVIS = 0;
export const BONE_TORSO = 1;
export const BONE_NECK = 2;
export const BONE_HEAD = 3;
export const BONE_ARM_L = 4;
export const BONE_FORE_L = 5;
export const BONE_ARM_R = 6;
export const BONE_FORE_R = 7;
export const BONE_LEG_L = 8;
export const BONE_SHIN_L = 9;
export const BONE_LEG_R = 10;
export const BONE_SHIN_R = 11;

export const MAT_TORSO = 0;
export const MAT_PELVIS = 1;
export const MAT_SLEEVE = 2;
export const MAT_THIGH = 3;
export const MAT_CALF = 4;
export const MAT_SKIN = 5;

export interface BodyDimensions {
  shoulderX: number;
  hipX: number;
  armScaleR: number;
  legScaleR: number;
  isFeminine: boolean;
  isBroad: boolean;
}

export function getBodyDimensions(bodyType: BodyType): BodyDimensions {
  const isFeminine = bodyType === 'feminine';
  const isBroad = bodyType === 'broad';
  return {
    // Cycle 4: Delicate sloped feminine shoulders, dainty arms & slender long anime legs!
    shoulderX: isFeminine ? 0.186 : isBroad ? 0.305 : 0.252,
    hipX: isFeminine ? 0.11 : isBroad ? 0.155 : 0.13,
    armScaleR: isFeminine ? 0.78 : isBroad ? 1.24 : 1.06,
    legScaleR: isFeminine ? 0.88 : isBroad ? 1.18 : 1.04,
    isFeminine,
    isBroad,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

interface MeshAccumulator {
  positions: number[];
  uvs: number[];
  skinIndices: number[];
  skinWeights: number[];
  indicesByMat: number[][];
}

function createAccumulator(): MeshAccumulator {
  return {
    positions: [],
    uvs: [],
    skinIndices: [],
    skinWeights: [],
    indicesByMat: [[], [], [], [], [], []],
  };
}

function pushVertex(
  acc: MeshAccumulator,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  b0: number,
  w0: number,
  b1 = 0,
  w1 = 0,
  b2 = 0,
  w2 = 0,
): number {
  const idx = acc.positions.length / 3;
  const sum = w0 + w1 + w2 || 1;
  acc.positions.push(x, y, z);
  acc.uvs.push(u, v);
  acc.skinIndices.push(b0, b1, b2, 0);
  acc.skinWeights.push(w0 / sum, w1 / sum, w2 / sum, 0);
  return idx;
}

/**
 * Connects two consecutive rings (bottom -> top) with verified outward winding.
 * Ring angle convention matches THREE.LatheGeometry:
 *   phi = u * 2*PI -> x = -r * sin(phi), z = +r * cos(phi)
 *   u = 0.5 => phi = PI => (0, y, -r) exact -Z FRONT!
 */
function stitchRings(
  acc: MeshAccumulator,
  matIdx: number,
  rowBottom: number,
  rowTop: number,
  radialSegs: number,
): void {
  const dst = acc.indicesByMat[matIdx];
  for (let s = 0; s < radialSegs; s++) {
    const a = rowBottom + s;
    const b = rowBottom + s + 1;
    const c = rowTop + s;
    const d = rowTop + s + 1;
    // Outward normal: (c - a) x (b - a) = (+Y) x (-X) = +Z at phi=0
    dst.push(a, c, b);
    dst.push(b, c, d);
  }
}

function addBottomCap(
  acc: MeshAccumulator,
  matIdx: number,
  centerIdx: number,
  ringStart: number,
  radialSegs: number,
): void {
  const dst = acc.indicesByMat[matIdx];
  for (let s = 0; s < radialSegs; s++) {
    dst.push(centerIdx, ringStart + s, ringStart + s + 1);
  }
}

function addTopCap(
  acc: MeshAccumulator,
  matIdx: number,
  centerIdx: number,
  ringStart: number,
  radialSegs: number,
): void {
  const dst = acc.indicesByMat[matIdx];
  for (let s = 0; s < radialSegs; s++) {
    dst.push(centerIdx, ringStart + s + 1, ringStart + s);
  }
}

function sampleSplineProfile(
  ctrlPts: Array<[number, number]>,
  y: number,
): number {
  if (y <= ctrlPts[0][1]) return ctrlPts[0][0];
  const last = ctrlPts[ctrlPts.length - 1];
  if (y >= last[1]) return last[0];
  for (let i = 0; i < ctrlPts.length - 1; i++) {
    const [r0, y0] = ctrlPts[i];
    const [r1, y1] = ctrlPts[i + 1];
    if (y >= y0 && y <= y1) {
      const t = (y - y0) / Math.max(0.0001, y1 - y0);
      // Smooth hermite interpolation between anatomical control rings
      const s = t * t * (3 - 2 * t);
      return r0 + (r1 - r0) * s;
    }
  }
  return last[0];
}

/**
 * 1. Continuous Spine Loft: Pelvis (Y=0.69) -> Cinched Waist (Y=0.96) ->
 *    Sculpted Chest/Bust/Pecs (Y=1.32) -> Shoulders (Y=1.47) -> Neck (Y=1.505..1.66)
 */
function appendContinuousCoreBody(
  acc: MeshAccumulator,
  dim: BodyDimensions,
): void {
  const radialSegs = 36;
  const {isFeminine, isBroad, shoulderX} = dim;
  const s = isBroad ? 1.18 : 1.0;

  // Cycle 4: Graceful Anime Heroine Silhouette (dainty swan neck, petite waist, smooth S-curve hips!)
  const profileX: Array<[number, number]> = isFeminine
    ? [
        [0.055, 0.695], // pelvis floor
        [0.19, 0.745],
        [0.244, 0.825], // graceful contoured feminine hips
        [0.196, 0.895],
        [0.116, 0.96], // dainty cinched waist seam
        [0.098, 1.09], // delicate hourglass waist
        [0.134, 1.215], // sculpted ribcage flare
        [0.166, 1.335], // refined upper chest
        [0.174, 1.435], // delicate sloped feminine shoulders
        [0.122, 1.505], // graceful collarbone seam
        [0.052, 1.545], // slender swan neck base
        [0.045, 1.595], // dainty mid neck
        [0.052, 1.655], // seats seamlessly into petite chin/head base
      ]
    : [
        [0.075 * s, 0.695],
        [0.175 * s, 0.75],
        [0.2 * s, 0.835],
        [0.188 * s, 0.91],
        [0.178 * s, 0.96], // waist seam
        [0.186 * s, 1.11],
        [0.228 * s, 1.29],
        [0.258 * s, 1.43], // athletic / broad shoulders
        [0.205 * s, 1.505], // collar seam
        [0.074 * s, 1.548],
        [0.064 * s, 1.6],
        [0.068 * s, 1.655],
      ];

  const profileZ: Array<[number, number]> = isFeminine
    ? [
        [0.052, 0.695],
        [0.148, 0.745],
        [0.19, 0.825],
        [0.15, 0.895],
        [0.098, 0.96],
        [0.082, 1.09],
        [0.108, 1.215],
        [0.128, 1.335],
        [0.122, 1.435],
        [0.09, 1.505],
        [0.048, 1.545],
        [0.044, 1.595],
        [0.05, 1.655],
      ]
    : [
        [0.062 * s, 0.695],
        [0.138 * s, 0.75],
        [0.156 * s, 0.835],
        [0.148 * s, 0.91],
        [0.142 * s, 0.96],
        [0.146 * s, 1.11],
        [0.168 * s, 1.29],
        [0.178 * s, 1.43],
        [0.142 * s, 1.505],
        [0.068 * s, 1.548],
        [0.06, 1.6],
        [0.064 * s, 1.655],
      ];

  // Explicit rings with guaranteed exact seam rings at Y=0.96 (pelvis/torso) and Y=1.505 (torso/neck)!
  const pelvisYs = [0.695, 0.735, 0.78, 0.825, 0.87, 0.915, 0.96];
  const torsoYs = [
    0.96, 1.01, 1.06, 1.11, 1.165, 1.22, 1.275, 1.32, 1.365, 1.41, 1.45, 1.48,
    1.505,
  ];
  const neckYs = [1.505, 1.53, 1.56, 1.595, 1.63, 1.66];

  const evaluateRingPoint = (
    y: number,
    phi: number,
  ): {x: number; y: number; z: number; b0: number; w0: number; b1: number; w1: number; b2: number; w2: number} => {
    const rx = sampleSplineProfile(profileX, y);
    const rz = sampleSplineProfile(profileZ, y);
    let x = -rx * Math.sin(phi);
    let z = rz * Math.cos(phi);

    // Sculpted anatomical contours identical to our beloved high-fashion silhouettes!
    if (y < 0.98) {
      // Feminine rear hip/glute sculpting
      if (isFeminine && z > 0) {
        const rearWeight =
          Math.exp(-Math.pow((y - 0.812) / 0.082, 2)) *
          Math.min(1, z / 0.082);
        const gluteSplit = 1 - 0.24 * Math.exp(-Math.pow(x / 0.026, 2));
        z += rearWeight * gluteSplit * 0.044;
      }
    }

    if (y >= 0.94 && y <= 1.53) {
      const ty = y - 0.96; // local torso Y (0 .. 0.57)
      if (isFeminine) {
        // S-curve waist arch
        const archFactor = Math.exp(-Math.pow((ty - 0.145) / 0.115, 2));
        z -= archFactor * 0.03;
        if (z < 0) {
          // Tailored dual-lobe bust silhouette (-Z)
          const yWeight = Math.exp(-Math.pow((ty - 0.354) / 0.072, 2));
          const leftLobe = Math.exp(-Math.pow((x + 0.066) / 0.064, 2));
          const rightLobe = Math.exp(-Math.pow((x - 0.066) / 0.064, 2));
          const frontBlend = Math.min(1, Math.abs(z) / 0.07);
          const contour = (leftLobe + rightLobe) * yWeight * frontBlend;
          z -= contour * 0.104;
          x += Math.sign(x) * contour * 0.02;

          // Under-bust hourglass cinch
          const underBustY = Math.exp(-Math.pow((ty - 0.245) / 0.042, 2));
          z += underBustY * frontBlend * 0.022;

          // Cycle 78: Sculpted Bijin Collarbone Ridge + Delicate Suprasternal Hollow (鎖骨のくぼみ)!
          const clavY = Math.exp(-Math.pow((ty - 0.508) / 0.018, 2));
          const clavW = Math.exp(-Math.pow((Math.abs(x) - 0.074) / 0.048, 2));
          const supraHollow =
            Math.exp(-Math.pow(x / 0.024, 2)) *
            Math.exp(-Math.pow((ty - 0.514) / 0.02, 2));
          z -= clavY * clavW * 0.0145;
          z += supraHollow * 0.0085;
        } else {
          // Spine furrow & shoulder blades (+Z)
          const spineFurrow =
            Math.exp(-Math.pow(x / 0.03, 2)) *
            Math.exp(-Math.pow((ty - 0.28) / 0.2, 2));
          z -= spineFurrow * 0.016;
          const scapL = Math.exp(-Math.pow((x + 0.078) / 0.05, 2));
          const scapR = Math.exp(-Math.pow((x - 0.078) / 0.05, 2));
          const scapY = Math.exp(-Math.pow((ty - 0.42) / 0.082, 2));
          z += (scapL + scapR) * scapY * 0.014;
        }
      } else {
        if (z < 0) {
          const pecY = Math.exp(-Math.pow((ty - 0.405) / 0.075, 2));
          const pecL = Math.exp(-Math.pow((x + 0.082 * s) / (0.078 * s), 2));
          const pecR = Math.exp(-Math.pow((x - 0.082 * s) / (0.078 * s), 2));
          z -= (pecL + pecR) * pecY * 0.026 * s;
        } else {
          const spine =
            Math.exp(-Math.pow(x / 0.036, 2)) *
            Math.exp(-Math.pow((ty - 0.32) / 0.22, 2));
          z -= spine * 0.016;
          const latY = Math.exp(-Math.pow((ty - 0.43) / 0.1, 2));
          const latW = Math.exp(
            -Math.pow((Math.abs(x) - 0.11 * s) / 0.065, 2),
          );
          z += latY * latW * 0.016 * s;
        }
      }
    }

    // Cycle 78: Subtle Sculpted Feminine Swan-Neck V-Tendons (胸鎖乳突筋) on front neck!
    if (isFeminine && y > 1.505 && y < 1.63 && z < 0) {
      const ny = (y - 1.505) / 0.125; // 0 = base of neck, 1 = under ears
      const tendonX = 0.012 + ny * 0.028;
      const tendonL = Math.exp(-Math.pow((x + tendonX) / 0.009, 2));
      const tendonR = Math.exp(-Math.pow((x - tendonX) / 0.009, 2));
      const neckFade = Math.sin(ny * Math.PI);
      z -= (tendonL + tendonR) * neckFade * 0.0042;
    }

    // Smooth continuous skinning weights across waist, shoulders & neck!
    let b0 = BONE_PELVIS;
    let w0 = 1;
    let b1 = BONE_TORSO;
    let w1 = 0;
    let b2 = 0;
    let w2 = 0;

    if (y < 0.89) {
      b0 = BONE_PELVIS;
      w0 = 1;
    } else if (y <= 1.07) {
      // Silky waist blend between Pelvis & Torso (zero rigid crack when crawling!)
      const tWaist = smoothstep(0.89, 1.07, y);
      b0 = BONE_PELVIS;
      w0 = 1 - tWaist;
      b1 = BONE_TORSO;
      w1 = tWaist;
    } else if (y <= 1.495) {
      b0 = BONE_TORSO;
      w0 = 1;
      // Subtle deltoid shoulder pull near armpit/shoulder crest so arms blend smoothly into torso!
      const shY = Math.exp(-Math.pow((y - 1.44) / 0.065, 2));
      const shX = smoothstep(shoulderX * 0.62, shoulderX * 0.96, Math.abs(x));
      const shW = shY * shX * 0.28;
      if (shW > 0.01) {
        b1 = x < 0 ? BONE_ARM_L : BONE_ARM_R;
        w1 = shW;
        w0 = 1 - shW;
      }
    } else if (y <= 1.585) {
      // Collar-to-mid-neck blend: Torso -> Neck -> Head
      const tNeck = smoothstep(1.495, 1.565, y);
      const tHead = smoothstep(1.545, 1.625, y);
      b0 = BONE_TORSO;
      w0 = Math.max(0, 1 - tNeck);
      b1 = BONE_NECK;
      w1 = Math.max(0.05, tNeck * (1 - tHead * 0.5));
      b2 = BONE_HEAD;
      w2 = tHead * 0.5;
    } else {
      // Upper neck transitioning smoothly into skull base
      const tHead = smoothstep(1.575, 1.655, y);
      b0 = BONE_NECK;
      w0 = 1 - tHead;
      b1 = BONE_HEAD;
      w1 = tHead;
    }

    return {x, y, z, b0, w0, b1, w1, b2, w2};
  };

  const buildSubLoft = (
    ys: number[],
    matIdx: number,
    vMinY: number,
    vMaxY: number,
    capBottom: boolean,
    capTop: boolean,
  ) => {
    const ringStarts: number[] = [];
    for (let r = 0; r < ys.length; r++) {
      const y = ys[r];
      const v = THREE.MathUtils.clamp((y - vMinY) / (vMaxY - vMinY), 0, 1);
      const rowStart = acc.positions.length / 3;
      ringStarts.push(rowStart);
      for (let sIdx = 0; sIdx <= radialSegs; sIdx++) {
        const u = sIdx / radialSegs;
        const phi = u * Math.PI * 2;
        const p = evaluateRingPoint(y, phi);
        pushVertex(acc, p.x, p.y, p.z, u, v, p.b0, p.w0, p.b1, p.w1, p.b2, p.w2);
      }
    }
    for (let r = 0; r < ys.length - 1; r++) {
      stitchRings(acc, matIdx, ringStarts[r], ringStarts[r + 1], radialSegs);
    }
    if (capBottom) {
      const p0 = evaluateRingPoint(ys[0], 0);
      const cIdx = pushVertex(acc, 0, ys[0] - 0.015, 0, 0.5, 0, p0.b0, p0.w0, p0.b1, p0.w1);
      addBottomCap(acc, matIdx, cIdx, ringStarts[0], radialSegs);
    }
    if (capTop) {
      const yTop = ys[ys.length - 1];
      const pTop = evaluateRingPoint(yTop, 0);
      const cIdx = pushVertex(acc, 0, yTop + 0.01, 0, 0.5, 1, pTop.b0, pTop.w0, pTop.b1, pTop.w1);
      addTopCap(acc, matIdx, cIdx, ringStarts[ringStarts.length - 1], radialSegs);
    }
  };

  // Pelvis -> Torso -> Neck share exact mathematical seam coordinates & weights at Y=0.96 and Y=1.505!
  buildSubLoft(pelvisYs, MAT_PELVIS, 0.695, 0.96, true, false);
  buildSubLoft(torsoYs, MAT_TORSO, 0.96, 1.555, false, false);
  buildSubLoft(neckYs, MAT_SKIN, 1.505, 1.66, false, true);
}

/**
 * 2. Continuous Seamless Skinned Arm (Shoulder Deltoid -> Bicep -> Smooth-Weighted Elbow -> Forearm -> Wrist)
 *    Replaces 4 separate meshes per arm (shoulder ball + upperArm + elbow ball + forearm)!
 */
function appendContinuousArm(
  acc: MeshAccumulator,
  dim: BodyDimensions,
  side: -1 | 1,
): void {
  const radialSegs = 20;
  const rS = dim.armScaleR;
  const shX = side * dim.shoulderX;
  const shY = 1.44;
  const upperBone = side < 0 ? BONE_ARM_L : BONE_ARM_R;
  const foreBone = side < 0 ? BONE_FORE_L : BONE_FORE_R;

  // Local Y relative to shoulder joint (from -0.585 wrist UP to +0.055 deltoid cap!)
  const localYs = [
    -0.585, -0.535, -0.47, -0.405, -0.355, -0.325, -0.3, -0.275, -0.245, -0.19,
    -0.12, -0.055, -0.01, 0.025, 0.052,
  ];
  const rProfile: Array<[number, number]> = [
    [0.036 * rS, -0.585], // slender wrist
    [0.044 * rS, -0.47],
    [0.054 * rS, -0.35], // brachioradialis fullness
    [0.051 * rS, -0.3], // anatomical elbow joint
    [0.055 * rS, -0.22],
    [0.059 * rS, -0.14], // bicep/tricep belly
    [0.068 * rS, -0.045], // sculpted deltoid cap
    [0.066 * rS, 0.005],
    [0.046 * rS, 0.038],
    [0.018 * rS, 0.052],
  ];

  const ringStarts: number[] = [];
  for (let r = 0; r < localYs.length; r++) {
    const ly = localYs[r];
    const baseR = sampleSplineProfile(rProfile, ly);
    const v = THREE.MathUtils.clamp((ly + 0.585) / 0.64, 0, 1);
    const rowStart = acc.positions.length / 3;
    ringStarts.push(rowStart);

    // Smooth elbow blend across [-0.38 .. -0.22] and shoulder blend across [-0.04 .. +0.055]
    const elbowToUpper = smoothstep(-0.375, -0.225, ly);
    const upperToTorso = smoothstep(-0.025, 0.055, ly) * 0.42;

    for (let sIdx = 0; sIdx <= radialSegs; sIdx++) {
      const u = sIdx / radialSegs;
      const phi = u * Math.PI * 2;
      let lx = -baseR * 0.96 * Math.sin(phi);
      let lz = baseR * 1.04 * Math.cos(phi);

      // Bicep / tricep contour on upper arm
      if (ly > -0.28 && ly < -0.04) {
        const bicepY = Math.exp(-Math.pow((ly + 0.16) / 0.075, 2));
        if (lz < 0) lz -= bicepY * 0.008 * rS;
        else lz += Math.exp(-Math.pow((ly + 0.13) / 0.08, 2)) * 0.006 * rS;
      }
      // Subtle anatomical oval flattening toward the wrist
      if (ly < -0.4) {
        const wristT = THREE.MathUtils.clamp((-ly - 0.4) / 0.18, 0, 1);
        lx *= 1 + wristT * 0.14;
        lz *= 1 - wristT * 0.24;
      }
      // Tuck inner deltoid slightly toward torso so shoulder joins seamlessly!
      const innerTuck =
        ly > -0.06 && lx * side < 0 ? -side * smoothstep(-0.06, 0.03, ly) * 0.024 : 0;

      const wx = shX + lx + innerTuck;
      const wy = shY + ly;
      const wz = lz;

      let b0 = foreBone;
      let w0 = 1 - elbowToUpper;
      let b1 = upperBone;
      let w1 = elbowToUpper * (1 - upperToTorso);
      let b2 = BONE_TORSO;
      let w2 = elbowToUpper * upperToTorso;

      if (w0 < 0.001) {
        b0 = b1;
        w0 = w1;
        b1 = b2;
        w1 = w2;
        b2 = 0;
        w2 = 0;
      }

      pushVertex(acc, wx, wy, wz, u, v, b0, w0, b1, w1, b2, w2);
    }
  }

  for (let r = 0; r < localYs.length - 1; r++) {
    stitchRings(acc, MAT_SLEEVE, ringStarts[r], ringStarts[r + 1], radialSegs);
  }
  const botC = pushVertex(acc, shX, shY - 0.59, 0, 0.5, 0, foreBone, 1);
  addBottomCap(acc, MAT_SLEEVE, botC, ringStarts[0], radialSegs);
  const topC = pushVertex(
    acc,
    shX - side * 0.022,
    shY + 0.056,
    0,
    0.5,
    1,
    upperBone,
    0.58,
    BONE_TORSO,
    0.42,
  );
  addTopCap(acc, MAT_SLEEVE, topC, ringStarts[ringStarts.length - 1], radialSegs);
}

/**
 * 3. Continuous Seamless Skinned Leg (Hip Socket -> Thigh/Quad -> Smooth-Weighted Knee -> Calf -> Ankle)
 *    Splits cleanly into MAT_THIGH & MAT_CALF right at the exact knee ring (y = -0.37) so knee-high boots
 *    still work on feminine skirt outfits with ZERO sphere gap!
 */
function appendContinuousLeg(
  acc: MeshAccumulator,
  dim: BodyDimensions,
  side: -1 | 1,
): void {
  const radialSegs = 22;
  const rS = dim.legScaleR;
  const {isFeminine} = dim;
  const hx = side * dim.hipX;
  const hy = 0.82;
  const thighBone = side < 0 ? BONE_LEG_L : BONE_LEG_R;
  const shinBone = side < 0 ? BONE_SHIN_L : BONE_SHIN_R;

  const rProfile: Array<[number, number]> = [
    [0.038 * rS, -0.738], // slender ankle seating into shoe collar
    [0.052 * rS, -0.615],
    [0.068 * rS, -0.495], // gastrocnemius calf belly
    [0.06 * rS, -0.41],
    [0.062 * rS, -0.37], // knee seam (exact boundary between MAT_CALF & MAT_THIGH!)
    [0.068 * rS, -0.315],
    [0.082 * rS, -0.2], // mid thigh
    [0.098 * rS, -0.075], // upper thigh curve
    [0.095 * rS, 0.0], // hip socket
    [0.062 * rS, 0.045],
  ];

  // Calf rings (-0.738 .. -0.37) and Thigh rings (-0.37 .. +0.045) share the exact knee ring (-0.37)!
  const calfYs = [-0.738, -0.67, -0.6, -0.535, -0.48, -0.43, -0.395, -0.37];
  const thighYs = [-0.37, -0.34, -0.295, -0.23, -0.155, -0.08, -0.015, 0.025, 0.048];

  const buildLegSegment = (
    ys: number[],
    matIdx: number,
    vMinY: number,
    vMaxY: number,
    capBottom: boolean,
    capTop: boolean,
  ) => {
    const ringStarts: number[] = [];
    for (let r = 0; r < ys.length; r++) {
      const ly = ys[r];
      const baseR = sampleSplineProfile(rProfile, ly);
      const v = THREE.MathUtils.clamp((ly - vMinY) / (vMaxY - vMinY), 0, 1);
      const rowStart = acc.positions.length / 3;
      ringStarts.push(rowStart);

      // Smooth knee transition across [-0.455 .. -0.285] & hip transition across [-0.06 .. +0.05]
      const kneeToThigh = smoothstep(-0.455, -0.285, ly);
      const thighToPelvis = smoothstep(-0.055, 0.048, ly) * 0.55;

      for (let sIdx = 0; sIdx <= radialSegs; sIdx++) {
        const u = sIdx / radialSegs;
        const phi = u * Math.PI * 2;
        const scaleX = isFeminine ? 0.93 : 0.99;
        const lx = -baseR * scaleX * Math.sin(phi);
        let lz = baseR * 1.04 * Math.cos(phi);

        // Quadriceps & patella kneecap (-Z) / hamstring & calf belly (+Z)
        if (ly >= -0.38) {
          if (lz < 0) {
            const quadY = Math.exp(-Math.pow((ly + 0.17) / 0.11, 2));
            const patellaY = Math.exp(-Math.pow((ly + 0.345) / 0.036, 2));
            const centerW = Math.exp(-Math.pow(lx / (0.045 * rS), 2));
            lz -= (quadY * 0.012 + patellaY * centerW * 0.011) * rS;
          } else {
            const hamY = Math.exp(-Math.pow((ly + 0.16) / 0.1, 2));
            lz += hamY * 0.01 * rS;
          }
        } else {
          if (lz > 0) {
            const calfY = Math.exp(-Math.pow((ly + 0.495) / 0.075, 2));
            const achillesY = Math.exp(-Math.pow((ly + 0.67) / 0.055, 2));
            lz += calfY * 0.018 * rS - achillesY * 0.008 * rS;
          } else {
            const shinY = Math.exp(-Math.pow((ly + 0.56) / 0.12, 2));
            lz += shinY * 0.005 * rS;
          }
        }

        let b0 = shinBone;
        let w0 = 1 - kneeToThigh;
        let b1 = thighBone;
        let w1 = kneeToThigh * (1 - thighToPelvis);
        let b2 = BONE_PELVIS;
        let w2 = kneeToThigh * thighToPelvis;

        if (w0 < 0.001) {
          b0 = b1;
          w0 = w1;
          b1 = b2;
          w1 = w2;
          b2 = 0;
          w2 = 0;
        }

        pushVertex(acc, hx + lx, hy + ly, lz, u, v, b0, w0, b1, w1, b2, w2);
      }
    }

    for (let r = 0; r < ys.length - 1; r++) {
      stitchRings(acc, matIdx, ringStarts[r], ringStarts[r + 1], radialSegs);
    }
    if (capBottom) {
      const botC = pushVertex(acc, hx, hy + ys[0] - 0.01, 0, 0.5, 0, shinBone, 1);
      addBottomCap(acc, matIdx, botC, ringStarts[0], radialSegs);
    }
    if (capTop) {
      const topC = pushVertex(
        acc,
        hx,
        hy + ys[ys.length - 1] + 0.01,
        0,
        0.5,
        1,
        thighBone,
        0.45,
        BONE_PELVIS,
        0.55,
      );
      addTopCap(acc, matIdx, topC, ringStarts[ringStarts.length - 1], radialSegs);
    }
  };

  buildLegSegment(calfYs, MAT_CALF, -0.738, -0.37, true, false);
  buildLegSegment(thighYs, MAT_THIGH, -0.37, 0.048, false, true);
}

const skinnedGeoCache = new Map<BodyType, THREE.BufferGeometry>();

export function getUnifiedSkinnedBodyGeometry(
  bodyType: BodyType,
): THREE.BufferGeometry {
  const hit = skinnedGeoCache.get(bodyType);
  if (hit) return hit;

  const dim = getBodyDimensions(bodyType);
  const acc = createAccumulator();

  appendContinuousCoreBody(acc, dim);
  appendContinuousArm(acc, dim, -1);
  appendContinuousArm(acc, dim, 1);
  appendContinuousLeg(acc, dim, -1);
  appendContinuousLeg(acc, dim, 1);

  const flatIndices: number[] = [];
  const geom = new THREE.BufferGeometry();
  let offset = 0;
  for (let matIdx = 0; matIdx < acc.indicesByMat.length; matIdx++) {
    const grp = acc.indicesByMat[matIdx];
    if (grp.length > 0) {
      geom.addGroup(offset, grp.length, matIdx);
      for (let i = 0; i < grp.length; i++) flatIndices.push(grp[i]);
      offset += grp.length;
    }
  }

  geom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(acc.positions, 3),
  );
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uvs, 2));
  geom.setAttribute(
    'skinIndex',
    new THREE.Uint16BufferAttribute(acc.skinIndices, 4),
  );
  geom.setAttribute(
    'skinWeight',
    new THREE.Float32BufferAttribute(acc.skinWeights, 4),
  );
  geom.setIndex(flatIndices);
  geom.computeVertexNormals();

  skinnedGeoCache.set(bodyType, geom);
  return geom;
}

export interface HumanoidSkeletonRig {
  bones: THREE.Bone[];
  skeleton: THREE.Skeleton;
  rootBone: THREE.Bone;
}

/**
 * Instantiates a fresh 12-bone Skeleton in exact character bind pose for one character instance.
 */
export function createHumanoidSkeleton(bodyType: BodyType): HumanoidSkeletonRig {
  const {shoulderX, hipX} = getBodyDimensions(bodyType);
  const bones: THREE.Bone[] = Array.from({length: 12}, () => new THREE.Bone());

  bones[BONE_PELVIS].position.set(0, 0, 0);

  bones[BONE_TORSO].position.set(0, 0.96, 0);
  bones[BONE_PELVIS].add(bones[BONE_TORSO]);

  bones[BONE_NECK].position.set(0, 0.54, 0);
  bones[BONE_TORSO].add(bones[BONE_NECK]);

  bones[BONE_HEAD].position.set(0, 0.072, 0);
  bones[BONE_NECK].add(bones[BONE_HEAD]);

  bones[BONE_ARM_L].position.set(-shoulderX, 0.48, 0);
  bones[BONE_TORSO].add(bones[BONE_ARM_L]);
  bones[BONE_FORE_L].position.set(0, -0.3, 0);
  bones[BONE_ARM_L].add(bones[BONE_FORE_L]);

  bones[BONE_ARM_R].position.set(shoulderX, 0.48, 0);
  bones[BONE_TORSO].add(bones[BONE_ARM_R]);
  bones[BONE_FORE_R].position.set(0, -0.3, 0);
  bones[BONE_ARM_R].add(bones[BONE_FORE_R]);

  bones[BONE_LEG_L].position.set(-hipX, 0.82, 0);
  bones[BONE_PELVIS].add(bones[BONE_LEG_L]);
  bones[BONE_SHIN_L].position.set(0, -0.37, 0);
  bones[BONE_LEG_L].add(bones[BONE_SHIN_L]);

  bones[BONE_LEG_R].position.set(hipX, 0.82, 0);
  bones[BONE_PELVIS].add(bones[BONE_LEG_R]);
  bones[BONE_SHIN_R].position.set(0, -0.37, 0);
  bones[BONE_LEG_R].add(bones[BONE_SHIN_R]);

  bones[BONE_PELVIS].updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  return {
    bones,
    skeleton,
    rootBone: bones[BONE_PELVIS],
  };
}
