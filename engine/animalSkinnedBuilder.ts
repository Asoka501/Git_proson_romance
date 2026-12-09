/**
 * Cycle 88 — Unified Single-Piece 10-Bone `THREE.SkinnedMesh` Quadruped Body Engine!
 *
 * Permanently eliminates floating / detached stick-legs on ALL 4-legged pets & animals
 * (Guard Dog K9, Mascot Cat Mike, Royal Horse Prince, Onsen Capybara Yuzu):
 *
 * 10-Bone Anatomical Quadruped Skeleton:
 *   0: torso   (root @ 0, torsoY, 0)
 *   1: neck    (child of torso @ 0, neckOffY, neckOffZ)
 *   2: flUpper (front-left shoulder  @ -legX, shoulderOffY, frontZ)
 *   3: flLower (front-left elbow     @ 0, -upperLen, 0)
 *   4: frUpper (front-right shoulder @ +legX, shoulderOffY, frontZ)
 *   5: frLower (front-right elbow    @ 0, -upperLen, 0)
 *   6: blUpper (back-left hip        @ -legX, hipOffY, backZ)
 *   7: blLower (back-left hock/knee  @ 0, -upperLen, 0)
 *   8: brUpper (back-right hip       @ +legX, hipOffY, backZ)
 *   9: brLower (back-right hock/knee @ 0, -upperLen, 0)
 *
 * Features:
 * - Sculpted barrel chest, tucked waist, muscular flared shoulders & curved hind haunches
 *   smoothly weighted into the torso bone so ZERO joint cracks ever appear during walk/run!
 * - True anatomical canine/feline/equine hind-leg hock/ankle bend (`hockSweepZ`)!
 * - Sculpted rounded paws / hooves seated strictly at world `Y = 0.00`!
 * - 3 Material Groups:
 *     0: Main Coat (torso + upper legs + neck)
 *     1: Lower Legs / Socks (knee/hock down to ankles)
 *     2: Paws / Hooves
 */
import * as THREE from 'three';

export type QuadSpecies = 'dog' | 'cat' | 'horse' | 'capybara';

export const QBONE_TORSO = 0;
export const QBONE_NECK = 1;
export const QBONE_FL_UPPER = 2;
export const QBONE_FL_LOWER = 3;
export const QBONE_FR_UPPER = 4;
export const QBONE_FR_LOWER = 5;
export const QBONE_BL_UPPER = 6;
export const QBONE_BL_LOWER = 7;
export const QBONE_BR_UPPER = 8;
export const QBONE_BR_LOWER = 9;

export const QMAT_COAT = 0;
export const QMAT_SOCK = 1;
export const QMAT_PAW = 2;

export interface QuadSpecMetrics {
  torsoY: number;
  torsoHalfLen: number;
  chestRX: number;
  chestRY: number;
  waistRX: number;
  waistRY: number;
  rumpRX: number;
  rumpRY: number;
  legX: number;
  frontZ: number;
  backZ: number;
  shoulderY: number;
  hipY: number;
  upperLegR: number;
  lowerLegR: number;
  pawR: number;
  hockBendZ: number;
  neckBaseY: number;
  neckBaseZ: number;
  neckTopY: number;
  neckTopZ: number;
  neckR0: number;
  neckR1: number;
}

export const QUAD_METRICS: Record<QuadSpecies, QuadSpecMetrics> = {
  dog: {
    torsoY: 0.49,
    torsoHalfLen: 0.43,
    chestRX: 0.195,
    chestRY: 0.195,
    waistRX: 0.145,
    waistRY: 0.14,
    rumpRX: 0.175,
    rumpRY: 0.168,
    legX: 0.125,
    frontZ: -0.25,
    backZ: 0.25,
    shoulderY: 0.44,
    hipY: 0.45,
    upperLegR: 0.068,
    lowerLegR: 0.044,
    pawR: 0.052,
    hockBendZ: 0.055,
    neckBaseY: 0.52,
    neckBaseZ: -0.32,
    neckTopY: 0.68,
    neckTopZ: -0.45,
    neckR0: 0.135,
    neckR1: 0.1,
  },
  cat: {
    torsoY: 0.36,
    torsoHalfLen: 0.34,
    chestRX: 0.132,
    chestRY: 0.128,
    waistRX: 0.114,
    waistRY: 0.112,
    rumpRX: 0.136,
    rumpRY: 0.132,
    legX: 0.088,
    frontZ: -0.19,
    backZ: 0.195,
    shoulderY: 0.33,
    hipY: 0.34,
    upperLegR: 0.048,
    lowerLegR: 0.032,
    pawR: 0.038,
    hockBendZ: 0.042,
    neckBaseY: 0.39,
    neckBaseZ: -0.25,
    neckTopY: 0.51,
    neckTopZ: -0.33,
    neckR0: 0.095,
    neckR1: 0.078,
  },
  horse: {
    torsoY: 0.98,
    torsoHalfLen: 0.64,
    chestRX: 0.295,
    chestRY: 0.29,
    waistRX: 0.26,
    waistRY: 0.25,
    rumpRX: 0.295,
    rumpRY: 0.285,
    legX: 0.195,
    frontZ: -0.41,
    backZ: 0.4,
    shoulderY: 0.89,
    hipY: 0.91,
    upperLegR: 0.105,
    lowerLegR: 0.058,
    pawR: 0.068,
    hockBendZ: 0.095,
    neckBaseY: 1.06,
    neckBaseZ: -0.44,
    neckTopY: 1.54,
    neckTopZ: -0.68,
    neckR0: 0.185,
    neckR1: 0.112,
  },
  capybara: {
    torsoY: 0.39,
    torsoHalfLen: 0.46,
    chestRX: 0.27,
    chestRY: 0.25,
    waistRX: 0.305,
    waistRY: 0.275,
    rumpRX: 0.29,
    rumpRY: 0.26,
    legX: 0.185,
    frontZ: -0.23,
    backZ: 0.26,
    shoulderY: 0.3,
    hipY: 0.31,
    upperLegR: 0.088,
    lowerLegR: 0.06,
    pawR: 0.066,
    hockBendZ: 0.038,
    neckBaseY: 0.45,
    neckBaseZ: -0.34,
    neckTopY: 0.55,
    neckTopZ: -0.44,
    neckR0: 0.19,
    neckR1: 0.16,
  },
};

function smoothstep(e0: number, e1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

interface Acc {
  pos: number[];
  uv: number[];
  si: number[];
  sw: number[];
  idxByMat: number[][];
}

function pushV(
  acc: Acc,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  b0: number,
  w0: number,
  b1 = 0,
  w1 = 0,
): number {
  const id = acc.pos.length / 3;
  const s = w0 + w1 || 1;
  acc.pos.push(x, y, z);
  acc.uv.push(u, v);
  acc.si.push(b0, b1, 0, 0);
  acc.sw.push(w0 / s, w1 / s, 0, 0);
  return id;
}

function stitchQuadRings(
  acc: Acc,
  mat: number,
  r0: number,
  r1: number,
  segs: number,
  flip = false,
): void {
  const dst = acc.idxByMat[mat];
  for (let s = 0; s < segs; s++) {
    const a = r0 + s;
    const b = r0 + s + 1;
    const c = r1 + s;
    const d = r1 + s + 1;
    if (flip) {
      dst.push(a, b, c, b, d, c);
    } else {
      dst.push(a, c, b, b, c, d);
    }
  }
}

function appendQuadTorso(acc: Acc, m: QuadSpecMetrics): void {
  const radialSegs = 28;
  const lenSegs = 22;
  const ringStarts: number[] = [];

  for (let iz = 0; iz <= lenSegs; iz++) {
    const t = iz / lenSegs; // 0 = front chest (-Z), 1 = rear rump (+Z)
    const z = THREE.MathUtils.lerp(-m.torsoHalfLen, m.torsoHalfLen, t);
    // Smooth organic barrel chest -> tucked rib/belly -> muscular rump profile!
    const endCap = Math.pow(Math.sin(t * Math.PI), 0.42);
    const chestW = Math.exp(-Math.pow((t - 0.24) / 0.22, 2));
    const waistW = Math.exp(-Math.pow((t - 0.54) / 0.2, 2));
    const rumpW = Math.exp(-Math.pow((t - 0.8) / 0.2, 2));
    const wSum = chestW + waistW + rumpW + 0.001;
    const rx =
      ((m.chestRX * chestW + m.waistRX * waistW + m.rumpRX * rumpW) / wSum) *
      endCap;
    const ry =
      ((m.chestRY * chestW + m.waistRY * waistW + m.rumpRY * rumpW) / wSum) *
      endCap;
    // Slight natural spine lift at withers & rump, tucked athletic belly!
    const yOff = chestW * 0.018 * m.chestRY - waistW * 0.012 * m.waistRY;

    const rowStart = acc.pos.length / 3;
    ringStarts.push(rowStart);
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const phi = u * Math.PI * 2;
      let lx = Math.sin(phi) * rx;
      let ly = Math.cos(phi) * ry + yOff;

      // Subtle belly tuck underneath waist & subtle muscular flank blend near shoulder/hip sockets!
      if (ly < 0) {
        ly += waistW * Math.abs(ly) * 0.18;
      }
      // Slight soft shoulder/hip pull weight so torso skin breathes smoothly with all 4 legs!
      let b1 = QBONE_TORSO;
      let w1 = 0;
      if (ly < m.chestRY * 0.25 && Math.abs(lx) > m.legX * 0.45) {
        const flW =
          Math.exp(-Math.pow((z - m.frontZ) / (m.torsoHalfLen * 0.36), 2)) *
          smoothstep(0.25 * m.chestRY, -0.5 * m.chestRY, ly);
        const blW =
          Math.exp(-Math.pow((z - m.backZ) / (m.torsoHalfLen * 0.36), 2)) *
          smoothstep(0.25 * m.rumpRY, -0.5 * m.rumpRY, ly);
        if (flW > blW && flW > 0.08) {
          b1 = lx < 0 ? QBONE_FL_UPPER : QBONE_FR_UPPER;
          w1 = flW * 0.28;
        } else if (blW > 0.08) {
          b1 = lx < 0 ? QBONE_BL_UPPER : QBONE_BR_UPPER;
          w1 = blW * 0.28;
        }
      }

      pushV(acc, lx, m.torsoY + ly, z, u, t, QBONE_TORSO, 1 - w1, b1, w1);
    }
  }

  for (let iz = 0; iz < lenSegs; iz++) {
    stitchQuadRings(acc, QMAT_COAT, ringStarts[iz], ringStarts[iz + 1], radialSegs, false);
  }
}

function appendQuadNeck(acc: Acc, m: QuadSpecMetrics): void {
  const radialSegs = 20;
  const segs = 10;
  const ringStarts: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = seated deep inside chest, 1 = seated inside head base
    const cy = THREE.MathUtils.lerp(m.neckBaseY - 0.03, m.neckTopY + 0.02, t);
    const cz = THREE.MathUtils.lerp(m.neckBaseZ + 0.04, m.neckTopZ, t);
    const r = THREE.MathUtils.lerp(m.neckR0 * 1.12, m.neckR1, Math.pow(t, 0.85));
    const neckW = smoothstep(0.12, 0.72, t);
    const rowStart = acc.pos.length / 3;
    ringStarts.push(rowStart);

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const phi = u * Math.PI * 2;
      const x = -Math.sin(phi) * r * 0.92;
      const y = cy + Math.cos(phi) * r * 0.38;
      const z = cz + Math.cos(phi) * r * 0.96;
      pushV(acc, x, y, z, u, t, QBONE_TORSO, 1 - neckW, QBONE_NECK, neckW);
    }
  }
  for (let i = 0; i < segs; i++) {
    stitchQuadRings(acc, QMAT_COAT, ringStarts[i], ringStarts[i + 1], radialSegs, false);
  }
}

/**
 * Seamless Organic Quadruped Limb:
 * Starts tucked INSIDE the muscular shoulder/haunch (blended 65% to Torso!) ->
 * flares cleanly out of the body -> bends through an anatomical knee/hock ->
 * tapers into wrist/fetlock -> swells into a sculpted grounded paw/hoof strictly at Y = 0.00!
 */
/**
 * Cycle 91 — High-Definition 20-Seg Seamless Organic Quadruped Limb:
 * - Closed rounded muscular shoulder/haunch dome tucked deep into torso flank
 *   weighted 100% -> 0% torso across t = 0..0.28 so ZERO gaps ever appear even at full gallop!
 * - Anatomical canine/feline/equine thigh/hock bend + sculpted 3-toe paw cushions strictly at Y = 0.00!
 */
function appendQuadLimb(
  acc: Acc,
  m: QuadSpecMetrics,
  side: -1 | 1,
  isFront: boolean,
  isHooved: boolean,
): void {
  const radialSegs = 20;
  const hipX = side * m.legX;
  const hipY = isFront ? m.shoulderY : m.hipY;
  const hipZ = isFront ? m.frontZ : m.backZ;
  const upperBone = isFront
    ? side < 0
      ? QBONE_FL_UPPER
      : QBONE_FR_UPPER
    : side < 0
      ? QBONE_BL_UPPER
      : QBONE_BR_UPPER;
  const lowerBone = isFront
    ? side < 0
      ? QBONE_FL_LOWER
      : QBONE_FR_LOWER
    : side < 0
      ? QBONE_BL_LOWER
      : QBONE_BR_LOWER;

  // Split smoothly at exact knee/hock t = 0.52 (COAT -> SOCK) and ankle t = 0.87 (SOCK -> PAW)!
  const upperTs = [0.0, 0.05, 0.12, 0.22, 0.34, 0.44, 0.52];
  const lowerTs = [0.52, 0.62, 0.72, 0.81, 0.87];
  const pawTs = [0.87, 0.91, 0.955, 0.99, 1.0];

  const evalLimbRing = (t: number) => {
    // Top of shoulder/haunch domes deeply into the torso flank for 100% watertight fusion!
    const wy = THREE.MathUtils.lerp(hipY + m.upperLegR * 1.12, 0.0, t);
    const topMergeIn = (1 - smoothstep(0.0, 0.28, t)) * (-side * m.upperLegR * 0.72);
    const cx = hipX + topMergeIn;

    let czOff = 0;
    if (isFront) {
      czOff =
        Math.sin(t * Math.PI) * 0.018 -
        smoothstep(0.83, 1.0, t) * m.pawR * (isHooved ? 0.34 : 0.62);
    } else {
      const thighFwd = Math.sin(Math.min(1, t / 0.48) * Math.PI) * (-m.hockBendZ * 0.48);
      const hockBack = Math.exp(-Math.pow((t - 0.6) / 0.19, 2)) * m.hockBendZ * 1.06;
      const pawFwd = -smoothstep(0.83, 1.0, t) * m.pawR * (isHooved ? 0.34 : 0.62);
      czOff = thighFwd + hockBack + pawFwd;
    }

    let rx: number;
    let rz: number;
    if (t < 0.05) {
      // Smoothly tapered top shoulder dome seated cleanly inside torso
      const dome = t / 0.05;
      rx = m.upperLegR * (0.72 + dome * 0.62);
      rz = m.upperLegR * (isFront ? 0.8 + dome * 0.66 : 0.95 + dome * 0.78);
    } else if (t < 0.18) {
      const k = 1 - (t - 0.05) / 0.13;
      rx = m.upperLegR * (1.26 + k * 0.2);
      rz = m.upperLegR * (isFront ? 1.36 + k * 0.24 : 1.66 + k * 0.28);
    } else if (t < 0.52) {
      const k = (t - 0.18) / 0.34;
      rx = THREE.MathUtils.lerp(m.upperLegR * 1.24, m.lowerLegR * 1.15, k);
      rz = THREE.MathUtils.lerp(
        m.upperLegR * (isFront ? 1.32 : 1.6),
        m.lowerLegR * 1.22,
        k,
      );
    } else if (t < 0.87) {
      const k = (t - 0.52) / 0.35;
      rx = THREE.MathUtils.lerp(m.lowerLegR * 1.14, m.lowerLegR * 0.84, k);
      rz = THREE.MathUtils.lerp(m.lowerLegR * 1.2, m.lowerLegR * 0.9, k);
    } else {
      const k = (t - 0.87) / 0.13;
      const bulge = isHooved ? Math.pow(k, 0.55) : Math.sin(k * Math.PI * 0.88);
      rx = THREE.MathUtils.lerp(m.lowerLegR * 0.88, m.pawR * (isHooved ? 1.12 : 1.08), bulge);
      rz = THREE.MathUtils.lerp(m.lowerLegR * 0.92, m.pawR * (isHooved ? 1.18 : 1.38), bulge);
      if (!isHooved && t >= 0.996) {
        rx *= 0.68;
        rz *= 0.74;
      }
    }

    let b0: number;
    let w0: number;
    let b1: number;
    let w1: number;
    if (t < 0.34) {
      const wLeg = smoothstep(0.04, 0.3, t);
      b0 = QBONE_TORSO;
      w0 = 1 - wLeg;
      b1 = upperBone;
      w1 = wLeg;
    } else {
      const wLow = smoothstep(0.4, 0.62, t);
      b0 = upperBone;
      w0 = 1 - wLow;
      b1 = lowerBone;
      w1 = wLow;
    }

    return {cx, wy, cz: hipZ + czOff, rx, rz, b0, w0, b1, w1};
  };

  const buildSeg = (
    ts: number[],
    mat: number,
    capTop: boolean,
    capBottom: boolean,
  ) => {
    const starts: number[] = [];
    for (let r = 0; r < ts.length; r++) {
      const t = ts[r];
      const p = evalLimbRing(t);
      const rowStart = acc.pos.length / 3;
      starts.push(rowStart);
      for (let s = 0; s <= radialSegs; s++) {
        const u = s / radialSegs;
        const phi = u * Math.PI * 2;
        // Subtle 3-toe sculpted paw ripples along front (-Z) of paws (dog/cat/capybara)!
        const toeScallop =
          !isHooved && t > 0.9 && Math.cos(phi) < -0.15
            ? 1 + Math.cos(phi * 6.0) * 0.08 * Math.sin(((t - 0.9) / 0.1) * Math.PI)
            : 1.0;
        const x = p.cx - Math.sin(phi) * p.rx * toeScallop;
        const z = p.cz + Math.cos(phi) * p.rz * toeScallop;
        pushV(acc, x, p.wy, z, u, 1 - t, p.b0, p.w0, p.b1, p.w1);
      }
    }
    for (let r = 0; r < ts.length - 1; r++) {
      stitchQuadRings(acc, mat, starts[r], starts[r + 1], radialSegs, true);
    }
    if (capTop) {
      const pTop = evalLimbRing(0.0);
      const cTop = pushV(acc, pTop.cx, pTop.wy + 0.01, pTop.cz, 0.5, 1, QBONE_TORSO, 1);
      const firstRing = starts[0];
      const dst = acc.idxByMat[mat];
      for (let s = 0; s < radialSegs; s++) {
        dst.push(cTop, firstRing + s + 1, firstRing + s);
      }
    }
    if (capBottom) {
      const pEnd = evalLimbRing(1.0);
      const cId = pushV(acc, pEnd.cx, 0.0, pEnd.cz, 0.5, 0, lowerBone, 1);
      const lastRing = starts[starts.length - 1];
      const dst = acc.idxByMat[mat];
      for (let s = 0; s < radialSegs; s++) {
        dst.push(cId, lastRing + s, lastRing + s + 1);
      }
    }
  };

  buildSeg(upperTs, QMAT_COAT, true, false);
  buildSeg(lowerTs, QMAT_SOCK, false, false);
  buildSeg(pawTs, QMAT_PAW, false, true);
}

const quadGeoCache = new Map<QuadSpecies, THREE.BufferGeometry>();

export function getUnifiedQuadrupedGeometry(
  species: QuadSpecies,
): THREE.BufferGeometry {
  const hit = quadGeoCache.get(species);
  if (hit) return hit;

  const m = QUAD_METRICS[species];
  const acc: Acc = {
    pos: [],
    uv: [],
    si: [],
    sw: [],
    idxByMat: [[], [], []],
  };

  const isHooved = species === 'horse';
  appendQuadTorso(acc, m);
  appendQuadNeck(acc, m);
  appendQuadLimb(acc, m, -1, true, isHooved);
  appendQuadLimb(acc, m, 1, true, isHooved);
  appendQuadLimb(acc, m, -1, false, isHooved);
  appendQuadLimb(acc, m, 1, false, isHooved);

  const flatIndices: number[] = [];
  const geom = new THREE.BufferGeometry();
  let off = 0;
  for (let mat = 0; mat < acc.idxByMat.length; mat++) {
    const g = acc.idxByMat[mat];
    if (g.length > 0) {
      geom.addGroup(off, g.length, mat);
      for (let i = 0; i < g.length; i++) flatIndices.push(g[i]);
      off += g.length;
    }
  }

  geom.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(acc.si, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(acc.sw, 4));
  geom.setIndex(flatIndices);
  geom.computeVertexNormals();

  quadGeoCache.set(species, geom);
  return geom;
}

export interface QuadrupedSkeletonRig {
  bones: THREE.Bone[];
  skeleton: THREE.Skeleton;
  rootBone: THREE.Bone;
  metrics: QuadSpecMetrics;
}

export function createQuadrupedSkeleton(
  species: QuadSpecies,
): QuadrupedSkeletonRig {
  const m = QUAD_METRICS[species];
  const bones = Array.from({length: 10}, () => new THREE.Bone());

  bones[QBONE_TORSO].position.set(0, m.torsoY, 0);

  bones[QBONE_NECK].position.set(
    0,
    m.neckBaseY - m.torsoY,
    m.neckBaseZ,
  );
  bones[QBONE_TORSO].add(bones[QBONE_NECK]);

  const frontHalf = m.shoulderY * 0.52;
  const backHalf = m.hipY * 0.52;

  bones[QBONE_FL_UPPER].position.set(-m.legX, m.shoulderY - m.torsoY, m.frontZ);
  bones[QBONE_TORSO].add(bones[QBONE_FL_UPPER]);
  bones[QBONE_FL_LOWER].position.set(0, -frontHalf, 0);
  bones[QBONE_FL_UPPER].add(bones[QBONE_FL_LOWER]);

  bones[QBONE_FR_UPPER].position.set(m.legX, m.shoulderY - m.torsoY, m.frontZ);
  bones[QBONE_TORSO].add(bones[QBONE_FR_UPPER]);
  bones[QBONE_FR_LOWER].position.set(0, -frontHalf, 0);
  bones[QBONE_FR_UPPER].add(bones[QBONE_FR_LOWER]);

  bones[QBONE_BL_UPPER].position.set(-m.legX, m.hipY - m.torsoY, m.backZ);
  bones[QBONE_TORSO].add(bones[QBONE_BL_UPPER]);
  bones[QBONE_BL_LOWER].position.set(0, -backHalf, m.hockBendZ * 0.55);
  bones[QBONE_BL_UPPER].add(bones[QBONE_BL_LOWER]);

  bones[QBONE_BR_UPPER].position.set(m.legX, m.hipY - m.torsoY, m.backZ);
  bones[QBONE_TORSO].add(bones[QBONE_BR_UPPER]);
  bones[QBONE_BR_LOWER].position.set(0, -backHalf, m.hockBendZ * 0.55);
  bones[QBONE_BR_UPPER].add(bones[QBONE_BR_LOWER]);

  bones[QBONE_TORSO].updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  return {bones, skeleton, rootBone: bones[QBONE_TORSO], metrics: m};
}

// ============================================================================
// Cycle 93 — Sculpted Continuous Anatomical Animal Heads & Curved Cupped Ears!
// (Replaces primitive sphere + cylinder snouts and geometric cone ears!)
// ============================================================================

const animalHeadGeoCache = new Map<QuadSpecies, THREE.BufferGeometry>();
const animalEarGeoCache = new Map<QuadSpecies | 'bunny', THREE.BufferGeometry>();

export function getSculptedAnimalHeadGeometry(
  species: QuadSpecies,
): THREE.BufferGeometry {
  const hit = animalHeadGeoCache.get(species);
  if (hit) return hit;

  const baseR =
    species === 'cat'
      ? 0.145
      : species === 'horse'
        ? 0.145
        : species === 'capybara'
          ? 0.195
          : 0.155;
  const geom = new THREE.SphereGeometry(baseR, 28, 22);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / baseR;
    const ny = y / baseR;
    const nz = z / baseR;

    if (species === 'dog') {
      x *= 0.98;
      y *= 0.96;
      if (nz < -0.25) {
        const snoutT = THREE.MathUtils.clamp((-nz - 0.25) / 0.75, 0, 1);
        const lowMask = THREE.MathUtils.clamp((0.28 - ny) / 0.85, 0, 1);
        const muzzlePull = snoutT * lowMask;
        z -= muzzlePull * 0.135;
        y -= muzzlePull * 0.036;
        x *= 1 - muzzlePull * 0.42;
      }
      const cheekW =
        Math.exp(-Math.pow((ny + 0.18) / 0.35, 2)) *
        Math.exp(-Math.pow((Math.abs(nx) - 0.78) / 0.32, 2));
      x += Math.sign(x) * cheekW * 0.022;
    } else if (species === 'cat') {
      x *= 1.12;
      y *= 0.92;
      z *= 0.94;
      const cheekW =
        Math.exp(-Math.pow((ny + 0.22) / 0.36, 2)) *
        Math.exp(-Math.pow((Math.abs(nx) - 0.82) / 0.3, 2));
      x += Math.sign(x) * cheekW * 0.024;
      if (nz < -0.45 && ny < 0.15) {
        const mPull = THREE.MathUtils.clamp((-nz - 0.45) / 0.55, 0, 1);
        z -= mPull * 0.036;
        y -= mPull * 0.015;
      }
    } else if (species === 'horse') {
      x *= 0.84;
      y *= 0.96;
      if (nz < -0.1) {
        const mT = THREE.MathUtils.clamp((-nz - 0.1) / 0.9, 0, 1);
        const lowM = THREE.MathUtils.clamp((0.35 - ny) / 1.0, 0, 1);
        z -= mT * lowM * 0.245;
        y -= mT * lowM * 0.055;
        x *= 1 - mT * lowM * 0.34;
        if (mT > 0.72) {
          const flare = Math.sin(((mT - 0.72) / 0.28) * Math.PI);
          x *= 1 + flare * 0.16;
        }
      }
      const jawW =
        Math.exp(-Math.pow((ny + 0.25) / 0.36, 2)) *
        Math.exp(-Math.pow((nz - 0.12) / 0.42, 2));
      x *= 1 + jawW * 0.18;
    } else {
      x *= 0.88;
      y *= 0.84;
      z *= 1.24;
      if (nz < -0.25) {
        const mT = THREE.MathUtils.clamp((-nz - 0.25) / 0.75, 0, 1);
        z -= mT * 0.095;
        x *= 1 - mT * 0.14;
        y *= 1 - mT * 0.12;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  animalHeadGeoCache.set(species, geom);
  return geom;
}

export function getSculptedAnimalEarGeometry(
  species: QuadSpecies | 'bunny',
): THREE.BufferGeometry {
  const hit = animalEarGeoCache.get(species);
  if (hit) return hit;

  const w =
    species === 'bunny'
      ? 0.072
      : species === 'cat'
        ? 0.088
        : species === 'horse'
          ? 0.058
          : species === 'capybara'
            ? 0.058
            : 0.092;
  const h =
    species === 'bunny'
      ? 0.29
      : species === 'cat'
        ? 0.125
        : species === 'horse'
          ? 0.135
          : species === 'capybara'
            ? 0.068
            : 0.158;

  const geom = new THREE.PlaneGeometry(1, 1, 10, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) * 2;
    const v = pos.getY(i) + 0.5;
    const tipCurve =
      species === 'bunny' || species === 'capybara'
        ? Math.sin(Math.pow(v, 0.72) * Math.PI)
        : Math.pow(Math.max(0.06, 1 - Math.pow(v, 1.35)), 0.72) *
          (0.68 + Math.sin(v * Math.PI * 0.75) * 0.36);
    const x = ux * w * 0.5 * tipCurve;
    const y = v * h;
    const cupZ =
      Math.pow(ux, 2) * w * 0.28 * Math.sin(v * Math.PI * 0.85 + 0.1) +
      Math.pow(v, 2.2) * h * (species === 'bunny' ? 0.18 : 0.08);
    pos.setXYZ(i, x, y, cupZ);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  animalEarGeoCache.set(species, geom);
  return geom;
}
