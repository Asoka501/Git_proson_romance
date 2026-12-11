/**
 * P0 Core Overhaul — Real-Time Morphable Head + 3D Curved Eye Gaze Tracking
 * + Smooth Animated Eyelids, Eyebrows & Expressive Mouths!
 *
 * Replaces static flat painted eyes/brows/mouths with:
 * 1. MorphTarget Head Geometry (`getMorphableHeadGeometry`) with 5 real GPU blendshapes:
 *      [0] smile      — lifts cheek apples & raises mouth corners
 *      [1] openMouth  — drops sculpted jaw & parts lip contour
 *      [2] browAngry  — lowers & furrows inner brow ridge
 *      [3] browSad    — lifts inner brows & softens brow line
 *      [4] cheekPuff  — youthful blush cheek puff
 * 2. Curved Face-Conforming 3D Anime Eyes (Sclera + Orbit-Sliding Jewel Iris +
 *    Smooth Animated Eyelid/Lash Curtain) so eyes track the player or camera
 *    flush along the face curvature with ZERO floating cards & ZERO z-fighting!
 * 3. Articulated Curved 3D Eyebrows & Morphing Glossy 3D Anime Mouths!
 */
import * as THREE from 'three';
import type {
  CharacterExpression,
  CharacterStyle,
} from '../components/HumanoidCharacter';
import {getCharacterGeometryBank} from './characterGeometries';
import {LruDisposeCache} from './lruTextureCache';

export const MORPH_SMILE = 0;
export const MORPH_OPEN_MOUTH = 1;
export const MORPH_BROW_ANGRY = 2;
export const MORPH_BROW_SAD = 3;
export const MORPH_CHEEK_PUFF = 4;

export interface FacialPatchSet {
  eyeTheta: number;
  eyeY: number;
  lidTopY: number;
  browAnchorL: [number, number, number];
  browAnchorR: [number, number, number];
  mouthAnchor: [number, number, number];
  scleraL: THREE.BufferGeometry;
  scleraR: THREE.BufferGeometry;
  irisPatch: THREE.BufferGeometry;
  irisSpecPatch: THREE.BufferGeometry;
  eyelidL: THREE.BufferGeometry;
  eyelidR: THREE.BufferGeometry;
  browL: THREE.BufferGeometry;
  browR: THREE.BufferGeometry;
  mouthPatch: THREE.BufferGeometry;
}

export interface FacialGeometryBank {
  morphHead: THREE.BufferGeometry;
  morphHeadFeminine: THREE.BufferGeometry;
  feminine: FacialPatchSet;
  masculine: FacialPatchSet;
  scleraL: THREE.BufferGeometry;
  scleraR: THREE.BufferGeometry;
  irisPatch: THREE.BufferGeometry;
  irisSpecPatch: THREE.BufferGeometry;
  eyelidL: THREE.BufferGeometry;
  eyelidR: THREE.BufferGeometry;
  browL: THREE.BufferGeometry;
  browR: THREE.BufferGeometry;
  mouthPatch: THREE.BufferGeometry;
}

/**
 * Cycle 42 — Exact radial cross-section synced to the Cycle 41 Golden-Ratio Bijin Oval Head!
 */
function headRadiusAtY(y: number, isFeminine = true): number {
  const pts: Array<[number, number]> = isFeminine
    ? [
        [0.038, 0.012],
        [0.097, 0.052],
        [0.15, 0.116],
        [0.166, 0.188],
        [0.161, 0.268],
        [0.115, 0.328],
      ]
    : [
        [0.048, 0.014],
        [0.112, 0.056],
        [0.158, 0.12],
        [0.172, 0.192],
        [0.165, 0.27],
        [0.118, 0.328],
      ];
  if (y <= pts[0][1]) return pts[0][0];
  if (y >= pts[pts.length - 1][1]) return pts[pts.length - 1][0];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i];
    const [r1, y1] = pts[i + 1];
    if (y >= y0 && y <= y1) {
      const t = (y - y0) / (y1 - y0);
      const s = t * t * (3 - 2 * t);
      return r0 + (r1 - r0) * s;
    }
  }
  return isFeminine ? 0.166 : 0.172;
}

/**
 * Cycle 81 — Exact front (-Z) head surface projection for BOTH Feminine & Masculine heads!
 * Fixes the root bug where masculine eyes/brows/mouths sank inside the wider masculine skull!
 */
function projectOnHeadFront(
  theta: number,
  y: number,
  outOffset: number,
  isFeminine = true,
): [number, number, number] {
  const r = headRadiusAtY(y, isFeminine) + outOffset;
  const scaleX = isFeminine ? 0.922 : 0.96;
  let x = Math.sin(theta) * r * scaleX;
  let z = -Math.cos(theta) * r * 0.985;

  const upperLip =
    Math.exp(-Math.pow((y - 0.087) / 0.0085, 2)) *
    Math.exp(-Math.pow(x / 0.044, 2));
  const lowerLip =
    Math.exp(-Math.pow((y - 0.075) / 0.0095, 2)) *
    Math.exp(-Math.pow(x / 0.039, 2));
  const cornerTuck =
    (Math.exp(-Math.pow((x + 0.033) / 0.014, 2)) +
      Math.exp(-Math.pow((x - 0.033) / 0.014, 2))) *
    Math.exp(-Math.pow((y - 0.083) / 0.011, 2));
  z -= upperLip * 0.0086 + lowerLip * 0.0098;
  z += cornerTuck * 0.0032;

  const cheekY = Math.exp(-Math.pow((y - 0.125) / 0.036, 2));
  const cheekL = Math.exp(-Math.pow((x + 0.073) / 0.042, 2));
  const cheekR = Math.exp(-Math.pow((x - 0.073) / 0.042, 2));
  z -= (cheekL + cheekR) * cheekY * 0.0095;

  const jawT = THREE.MathUtils.clamp((0.105 - y) / 0.105, 0, 1);
  x *= 1 - jawT * jawT * (isFeminine ? 0.185 : 0.155);

  return [x, y, z];
}

function buildHeadConformingPatch(
  thetaCenter: number,
  thetaHalfSpan: number,
  yCenter: number,
  yHalfSpan: number,
  outOffset: number,
  segX = 12,
  segY = 8,
  originShift?: [number, number, number],
  isFeminine = true,
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const ox = originShift ? originShift[0] : 0;
  const oy = originShift ? originShift[1] : 0;
  const oz = originShift ? originShift[2] : 0;

  for (let i = 0; i < pos.count; i++) {
    const uPlane = pos.getX(i);
    const vPlane = pos.getY(i);
    const theta = thetaCenter - uPlane * 2 * thetaHalfSpan;
    const y = yCenter + vPlane * 2 * yHalfSpan;
    const [px, py, pz] = projectOnHeadFront(theta, y, outOffset, isFeminine);
    pos.setXYZ(i, px - ox, py - oy, pz - oz);
    uv.setXY(i, uPlane + 0.5, vPlane + 0.5);
  }
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds the 5 GPU Morph Target position attributes on a cloned sculpted head mesh!
 */
function buildMorphableHeadGeometry(isFeminine = false): THREE.BufferGeometry {
  const bank = getCharacterGeometryBank();
  const baseHead = (isFeminine ? bank.headFeminine : bank.head).clone();
  const pos = baseHead.attributes.position;
  const count = pos.count;

  const smileArr = new Float32Array(count * 3);
  const openArr = new Float32Array(count * 3);
  const angryArr = new Float32Array(count * 3);
  const sadArr = new Float32Array(count * 3);
  const puffArr = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    let sx = x;
    let sy = y;
    let sz = z;
    let ox = x;
    let oy = y;
    let oz = z;
    let ax = x;
    let ay = y;
    let az = z;
    let dx = x;
    let dy = y;
    let dz = z;
    let px = x;
    let py = y;
    let pz = z;

    if (z < 0) {
      const frontMask = THREE.MathUtils.clamp(-z / 0.08, 0, 1);

      // Cycle 64: Widened natural smile morph synced to full-width mouth corners (x ≈ ±0.033)!
      const cheekW =
        (Math.exp(-Math.pow((x + 0.073) / 0.044, 2)) +
          Math.exp(-Math.pow((x - 0.073) / 0.044, 2))) *
        Math.exp(-Math.pow((y - 0.122) / 0.034, 2)) *
        frontMask;
      const mouthCornerW =
        Math.exp(-Math.pow((Math.abs(x) - 0.033) / 0.022, 2)) *
        Math.exp(-Math.pow((y - 0.083) / 0.02, 2)) *
        frontMask;
      sy += cheekW * 0.007 + mouthCornerW * 0.0095;
      sz -= cheekW * 0.0055;
      sx += Math.sign(x) * (cheekW * 0.0045 + mouthCornerW * 0.0055);

      const lowerJawW =
        THREE.MathUtils.clamp((0.084 - y) / 0.068, 0, 1) *
        Math.exp(-Math.pow(x / 0.075, 2)) *
        frontMask;
      oy -= lowerJawW * 0.0135;
      oz += lowerJawW * 0.004;

      const innerBrowW =
        Math.exp(-Math.pow((Math.abs(x) - 0.034) / 0.032, 2)) *
        Math.exp(-Math.pow((y - 0.218) / 0.024, 2)) *
        frontMask;
      ay -= innerBrowW * 0.011;
      az -= innerBrowW * 0.0065;

      dy += innerBrowW * 0.01;
      dz += innerBrowW * 0.003;

      const puffW =
        (Math.exp(-Math.pow((x + 0.074) / 0.042, 2)) +
          Math.exp(-Math.pow((x - 0.074) / 0.042, 2))) *
        Math.exp(-Math.pow((y - 0.108) / 0.036, 2)) *
        frontMask;
      px += Math.sign(x) * puffW * 0.01;
      pz -= puffW * 0.0095;
    }

    const i3 = i * 3;
    smileArr[i3] = sx;
    smileArr[i3 + 1] = sy;
    smileArr[i3 + 2] = sz;
    openArr[i3] = ox;
    openArr[i3 + 1] = oy;
    openArr[i3 + 2] = oz;
    angryArr[i3] = ax;
    angryArr[i3 + 1] = ay;
    angryArr[i3 + 2] = az;
    sadArr[i3] = dx;
    sadArr[i3 + 1] = dy;
    sadArr[i3 + 2] = dz;
    puffArr[i3] = px;
    puffArr[i3 + 1] = py;
    puffArr[i3 + 2] = pz;
  }

  baseHead.morphAttributes.position = [
    new THREE.Float32BufferAttribute(smileArr, 3),
    new THREE.Float32BufferAttribute(openArr, 3),
    new THREE.Float32BufferAttribute(angryArr, 3),
    new THREE.Float32BufferAttribute(sadArr, 3),
    new THREE.Float32BufferAttribute(puffArr, 3),
  ];
  baseHead.morphTargetsRelative = false;

  // Cycle 32: Anime Spherical Face Normal Transfer!
  // Blends front face normals 74% toward an ideal smooth sphere centered at (0, 0.165, 0.025)
  // so lighting glides across cheeks, nose & chin with ZERO harsh polygon shadow artifacts!
  baseHead.computeVertexNormals();
  const norm = baseHead.attributes.normal;
  const spNorm = new THREE.Vector3();
  const curNorm = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z < 0.01) {
      const frontBlend = THREE.MathUtils.clamp((0.01 - z) / 0.09, 0, 1) * 0.76;
      spNorm.set(x, y - 0.165, z - 0.025).normalize();
      curNorm.set(norm.getX(i), norm.getY(i), norm.getZ(i));
      curNorm.lerp(spNorm, frontBlend).normalize();
      norm.setXYZ(i, curNorm.x, curNorm.y, curNorm.z);
    }
  }
  norm.needsUpdate = true;

  return baseHead;
}

let cachedFacialBank: FacialGeometryBank | null = null;

function buildFacialPatchSet(isFeminine: boolean): FacialPatchSet {
  const eyeTheta = isFeminine ? 0.382 : 0.395;
  const eyeY = isFeminine ? 0.156 : 0.162;
  const baseClear = isFeminine ? 0.0036 : 0.0058;
  const irisClear = isFeminine ? 0.006 : 0.0082;
  const lidClear = isFeminine ? 0.0086 : 0.0108;
  const browClear = isFeminine ? 0.0102 : 0.0126;
  const mouthClear = isFeminine ? 0.006 : 0.0084;

  const scleraL = buildHeadConformingPatch(
    -eyeTheta,
    isFeminine ? 0.262 : 0.258,
    eyeY,
    isFeminine ? 0.044 : 0.039,
    baseClear,
    14,
    10,
    undefined,
    isFeminine,
  );
  const scleraR = buildHeadConformingPatch(
    eyeTheta,
    isFeminine ? 0.262 : 0.258,
    eyeY,
    isFeminine ? 0.044 : 0.039,
    baseClear,
    14,
    10,
    undefined,
    isFeminine,
  );

  const irisPatch = buildHeadConformingPatch(
    0,
    isFeminine ? 0.152 : 0.145,
    eyeY,
    isFeminine ? 0.032 : 0.03,
    irisClear,
    12,
    10,
    [0, eyeY, 0],
    isFeminine,
  );
  const irisSpecPatch = buildHeadConformingPatch(
    0,
    isFeminine ? 0.156 : 0.148,
    eyeY,
    isFeminine ? 0.033 : 0.031,
    irisClear + 0.0014,
    10,
    8,
    [0, eyeY, 0],
    isFeminine,
  );

  const lidTopY = eyeY + (isFeminine ? 0.043 : 0.039);
  const eyelidL = buildHeadConformingPatch(
    -eyeTheta,
    0.278,
    eyeY,
    isFeminine ? 0.045 : 0.041,
    lidClear,
    14,
    10,
    [0, lidTopY, 0],
    isFeminine,
  );
  const eyelidR = buildHeadConformingPatch(
    eyeTheta,
    0.278,
    eyeY,
    isFeminine ? 0.045 : 0.041,
    lidClear,
    14,
    10,
    [0, lidTopY, 0],
    isFeminine,
  );

  const browY = isFeminine ? 0.217 : 0.22;
  const browAnchorL = projectOnHeadFront(-eyeTheta, browY, browClear, isFeminine);
  const browAnchorR = projectOnHeadFront(eyeTheta, browY, browClear, isFeminine);
  const browL = buildHeadConformingPatch(
    -eyeTheta,
    isFeminine ? 0.212 : 0.236,
    browY,
    isFeminine ? 0.019 : 0.025,
    browClear,
    10,
    4,
    browAnchorL,
    isFeminine,
  );
  const browR = buildHeadConformingPatch(
    eyeTheta,
    isFeminine ? 0.212 : 0.236,
    browY,
    isFeminine ? 0.019 : 0.025,
    browClear,
    10,
    4,
    browAnchorR,
    isFeminine,
  );

  const mouthY = isFeminine ? 0.082 : 0.084;
  const mouthAnchor = projectOnHeadFront(0, mouthY, mouthClear, isFeminine);
  const mouthPatch = buildHeadConformingPatch(
    0,
    isFeminine ? 0.348 : 0.362,
    mouthY,
    isFeminine ? 0.024 : 0.026,
    mouthClear,
    16,
    8,
    mouthAnchor,
    isFeminine,
  );

  return {
    eyeTheta,
    eyeY,
    lidTopY,
    browAnchorL,
    browAnchorR,
    mouthAnchor,
    scleraL,
    scleraR,
    irisPatch,
    irisSpecPatch,
    eyelidL,
    eyelidR,
    browL,
    browR,
    mouthPatch,
  };
}

export function getFacialGeometryBank(): FacialGeometryBank {
  if (cachedFacialBank) return cachedFacialBank;

  const morphHead = buildMorphableHeadGeometry(false);
  const morphHeadFeminine = buildMorphableHeadGeometry(true);
  const feminine = buildFacialPatchSet(true);
  const masculine = buildFacialPatchSet(false);

  cachedFacialBank = {
    morphHead,
    morphHeadFeminine,
    feminine,
    masculine,
    scleraL: feminine.scleraL,
    scleraR: feminine.scleraR,
    irisPatch: feminine.irisPatch,
    irisSpecPatch: feminine.irisSpecPatch,
    eyelidL: feminine.eyelidL,
    eyelidR: feminine.eyelidR,
    browL: feminine.browL,
    browR: feminine.browR,
    mouthPatch: feminine.mouthPatch,
  };
  return cachedFacialBank;
}

/**
 * Cycle 33 — Independent Living Star-Twinkle & Dewdrop Catchlight Overlay Texture
 * for subtle parallax shimmer & breathing sparkle independent of base iris!
 */
export function getEyeSparkleOverlayTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'irisSpecV1';
  const hit = facialTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);

    // Radiant star-burst halo upper-left
    const g1 = ctx.createRadialGradient(-32, -36, 2, -32, -36, 36);
    g1.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    g1.addColorStop(0.42, 'rgba(255, 245, 252, 0.45)');
    g1.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(-32, -36, 36, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 4-point diamond sparkle star lower-right
    ctx.save();
    ctx.translate(36, 32);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const rad = p % 2 === 0 ? 28 : 5.5;
      if (p === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Delicate rose-gold micro star upper-right
    ctx.save();
    ctx.translate(38, -28);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const rad = p % 2 === 0 ? 15 : 3.5;
      if (p === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    facialTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

// ============================================================================
// HIGH-DPI PROCEDURAL CANVAS TEXTURES FOR LIVE 3D EYES, LIDS, BROWS & MOUTHS
// ============================================================================

const facialTexCache = new LruDisposeCache<THREE.CanvasTexture>(64, (t) => t.dispose());

function adjustHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  if (factor < 1) c.multiplyScalar(factor);
  else c.lerp(new THREE.Color('#ffffff'), Math.min(1, factor - 1));
  return `#${c.getHexString()}`;
}

/**
 * Cycle 43 — Refined Bijin Almond Eye Sclera, Graceful Winged Tapered Eyeliner,
 * Crisp Parallel Double-Eyelid Fold & Delicate Separate Feather Lashes!
 */
/**
 * Cycle 77 — Upgraded Bijin Almond Sclera with Champagne Tear-Duct Shimmer,
 * Soft Smoked-Plum Outer Corner Shading & Crisp Feathered Lashes!
 */
export function getEyeScleraTexture(
  isFeminine: boolean,
  side: -1 | 1,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `scleraV5|${isFeminine ? 'f' : 'm'}|${side}`;
  const hit = facialTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.53);

    // Refined wider-than-tall bijin almond proportion (graceful elegance rather than round cartoon circles!)
    const rx = isFeminine ? 108 : 94;
    const ry = isFeminine ? 82 : 68;
    const outer = -side; // viewer-facing outer eye corner
    const inner = side; // viewer-facing inner tear-duct corner

    // 1. Subtle pearlescent "Namida-Bukuro" tear-bag highlight & warm under-eye shadow crease
    if (isFeminine) {
      const aegyoGrad = ctx.createRadialGradient(0, ry * 0.88, 6, 0, ry * 0.88, rx * 0.78);
      aegyoGrad.addColorStop(0, 'rgba(255, 245, 248, 0.76)');
      aegyoGrad.addColorStop(0.58, 'rgba(253, 164, 175, 0.28)');
      aegyoGrad.addColorStop(1, 'rgba(253, 164, 175, 0)');
      ctx.fillStyle = aegyoGrad;
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.88, rx * 0.78, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ultra-delicate under-tearbag smile-line contour whisper
      ctx.strokeStyle = 'rgba(180, 96, 114, 0.26)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.44, ry * 1.12);
      ctx.quadraticCurveTo(0, ry * 1.24, rx * 0.44, ry * 1.12);
      ctx.stroke();
    }

    // 2. Elegant sleek almond bijin sclera opening (outer corner gently lifted with alluring poise!)
    const innerY = 14;
    const outerY = isFeminine ? -2 : 6;
    const lx = inner < 0 ? -rx : rx;
    const ox = outer < 0 ? -rx : rx;

    ctx.beginPath();
    ctx.moveTo(lx, innerY);
    ctx.bezierCurveTo(
      inner * rx * 0.52,
      -ry * 1.18,
      outer * rx * 0.55,
      -ry * 1.24,
      ox,
      outerY,
    );
    ctx.bezierCurveTo(
      outer * rx * 0.62,
      ry * 0.94,
      inner * rx * 0.58,
      ry * 0.96,
      lx,
      innerY,
    );
    ctx.closePath();

    const scGrad = ctx.createLinearGradient(0, -ry, 0, ry);
    scGrad.addColorStop(0.0, '#d6dcf2');
    scGrad.addColorStop(0.24, '#fffefe');
    scGrad.addColorStop(1.0, '#ffffff');
    ctx.fillStyle = scGrad;
    ctx.fill();

    // Soft translucent periwinkle-violet upper-lid ambient shadow across upper sclera
    ctx.save();
    ctx.clip();
    const lidShadow = ctx.createLinearGradient(0, -ry, 0, -ry * 0.05);
    lidShadow.addColorStop(0, 'rgba(54, 34, 84, 0.34)');
    lidShadow.addColorStop(1, 'rgba(54, 34, 84, 0)');
    ctx.fillStyle = lidShadow;
    ctx.fillRect(-rx, -ry, rx * 2, ry);
    ctx.restore();

    // 3. Sculpted tapered calligraphy eyeliner (thin at inner tear duct, lush & cat-winged at outer corner!)
    const lashCol = isFeminine ? '#221124' : '#18141e';
    ctx.fillStyle = lashCol;
    ctx.beginPath();
    ctx.moveTo(lx - inner * 4, innerY + 2);
    // Upper silhouette of eyeliner sweeping into a graceful wing!
    ctx.bezierCurveTo(
      inner * rx * 0.48,
      -ry * 1.34,
      outer * rx * 0.58,
      -ry * 1.44,
      ox + outer * (isFeminine ? 18 : 6),
      outerY - (isFeminine ? 18 : 2),
    );
    // Taper back along lower edge of lash band
    ctx.quadraticCurveTo(
      ox + outer * 4,
      outerY + 6,
      ox - outer * 2,
      outerY + 4,
    );
    ctx.bezierCurveTo(
      outer * rx * 0.54,
      -ry * 1.04,
      inner * rx * 0.52,
      -ry * 1.04,
      lx,
      innerY + 4,
    );
    ctx.closePath();
    ctx.fill();

    if (isFeminine) {
      // Soft rose-plum colored-lineart highlight along upper eyeliner crest
      ctx.strokeStyle = 'rgba(219, 86, 138, 0.52)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(inner * rx * 0.32, -ry * 0.94);
      ctx.quadraticCurveTo(0, -ry * 1.08, outer * rx * 0.42, -ry * 0.96);
      ctx.stroke();

      // Delicate parallel double-eyelid fold line (くっきり上品な平行二重ライン!)
      ctx.strokeStyle = 'rgba(130, 66, 78, 0.56)';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(inner * rx * 0.68, -ry * 0.56);
      ctx.bezierCurveTo(
        inner * rx * 0.28,
        -ry * 1.46,
        outer * rx * 0.38,
        -ry * 1.5,
        outer * rx * 0.86,
        -ry * 0.68,
      );
      ctx.stroke();

      // 5 fine separate curling feather eyelashes (refined & never clumpy!)
      ctx.strokeStyle = lashCol;
      ctx.lineCap = 'round';
      const lashes: Array<[number, number, number, number, number]> = [
        [outer * (rx - 2), outerY + 2, outer * (rx + 22), outerY - 22, 6.2],
        [outer * (rx - 12), outerY - 18, outer * (rx + 14), outerY - 46, 5.4],
        [outer * (rx - 26), outerY - 40, outer * (rx - 2), outerY - 68, 4.6],
        [outer * (rx - 44), outerY - 58, outer * (rx - 26), outerY - 82, 3.8],
        [outer * (rx - 64), outerY - 70, outer * (rx - 52), outerY - 90, 3.2],
      ];
      for (const [x0, y0, x1, y1, lw] of lashes) {
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) * 0.5 + outer * 4, (y0 + y1) * 0.5 + 4, x1, y1);
        ctx.stroke();
      }

      // Delicate lower outer corner accent lashes
      ctx.strokeStyle = 'rgba(62, 30, 56, 0.66)';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(outer * rx * 0.56, ry * 0.72);
      ctx.lineTo(outer * rx * 0.68, ry * 0.92);
      ctx.moveTo(outer * rx * 0.74, ry * 0.52);
      ctx.lineTo(outer * rx * 0.88, ry * 0.68);
      ctx.stroke();
    }

    // Soft rose-pink inner tear-duct highlight + Cycle 77 Champagne Pearl Inner-Corner Shimmer!
    ctx.fillStyle = 'rgba(244, 114, 182, 0.44)';
    ctx.beginPath();
    ctx.ellipse(inner * rx * 0.84, innerY - 1, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isFeminine) {
      const champG = ctx.createRadialGradient(
        inner * rx * 0.88,
        innerY + 2,
        1,
        inner * rx * 0.88,
        innerY + 2,
        18,
      );
      champG.addColorStop(0, 'rgba(255, 252, 245, 0.82)');
      champG.addColorStop(0.55, 'rgba(254, 240, 210, 0.32)');
      champG.addColorStop(1, 'rgba(254, 240, 210, 0)');
      ctx.fillStyle = champG;
      ctx.beginPath();
      ctx.arc(inner * rx * 0.88, innerY + 2, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cycle 82: Sharp Ikemen / Masculine Eye Framing (bold upper crease + crisp lower lid line!)
    if (!isFeminine) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, innerY + 1);
      ctx.bezierCurveTo(
        inner * rx * 0.5,
        -ry * 1.24,
        outer * rx * 0.55,
        -ry * 1.28,
        ox,
        outerY,
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.76)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(inner * rx * 0.52, ry * 0.74);
      ctx.quadraticCurveTo(0, ry * 0.92, outer * rx * 0.7, ry * 0.66);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(72, 34, 62, 0.44)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(inner * rx * 0.52, ry * 0.76);
      ctx.quadraticCurveTo(0, ry * 0.92, outer * rx * 0.62, ry * 0.68);
      ctx.stroke();
    }

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    facialTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Cycle 44 — Noble 2-Layer Crystal Prism Bijin Iris (36 Ultra-Fine Prism Fibers,
 * Deep Velvet Limbal Gradient, Aurora Pupil Halo & Pure Luminous Dewdrop Catchlights!).
 */
export function getEyeIrisTexture(
  irisColor: string,
  mode: 'normal' | 'charmed' | 'alert' | 'stunned',
  isFeminine: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `irisV4|${irisColor}|${mode}|${isFeminine ? 'f' : 'm'}`;
  const hit = facialTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);

    if (mode === 'stunned') {
      ctx.strokeStyle = '#231326';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-62, -50);
      ctx.lineTo(62, 50);
      ctx.moveTo(62, -50);
      ctx.lineTo(-62, 50);
      ctx.stroke();
      ctx.restore();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      facialTexCache.set(key, tex);
      return tex;
    }

    const rx = mode === 'alert' ? (isFeminine ? 70 : 60) : isFeminine ? 90 : 76;
    const ry = rx * (isFeminine ? 1.12 : 1.05);
    const baseC = new THREE.Color(irisColor);
    const irisObsidian = adjustHex(irisColor, 0.16);
    const irisDeep = adjustHex(irisColor, 0.55);
    const irisGlow = adjustHex(irisColor, 1.68);
    const hsl = {h: 0, s: 0, l: 0};
    baseC.getHSL(hsl);
    const aurora = new THREE.Color()
      .setHSL((hsl.h + 0.08) % 1, Math.min(1, hsl.s * 1.08 + 0.14), Math.min(0.93, hsl.l + 0.35))
      .getStyle();
    const auroraWarm = new THREE.Color()
      .setHSL((hsl.h + 0.92) % 1, Math.min(1, hsl.s * 0.95 + 0.12), Math.min(0.9, hsl.l + 0.28))
      .getStyle();

    // 1. Deep multi-layer translucent jewel gradient
    const grad = ctx.createLinearGradient(0, -ry, 0, ry);
    grad.addColorStop(0.0, irisObsidian);
    grad.addColorStop(0.24, irisDeep);
    grad.addColorStop(0.56, irisColor);
    grad.addColorStop(0.82, irisGlow);
    grad.addColorStop(1.0, aurora);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    // 2. 36 ultra-fine crystal prism rays radiating from pupil center
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * Math.PI * 2;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 8, 28, 0.14)';
      ctx.lineWidth = k % 3 === 0 ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rx * 0.34, Math.sin(a) * ry * 0.34);
      ctx.lineTo(Math.cos(a) * rx * 0.94, Math.sin(a) * ry * 0.94);
      ctx.stroke();
    }

    // 3. Luminous lower glass-refraction crescent (clear serene beauty!)
    const cresGrad = ctx.createRadialGradient(0, ry * 0.5, 4, 0, ry * 0.5, rx * 0.78);
    cresGrad.addColorStop(0, '#ffffff');
    cresGrad.addColorStop(0.42, aurora);
    cresGrad.addColorStop(0.76, auroraWarm);
    cresGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cresGrad;
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.48, rx * 0.72, ry * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Deep velvety top-eyelid shadow creating dramatic anime depth
    const topShade = ctx.createLinearGradient(0, -ry, 0, ry * 0.08);
    topShade.addColorStop(0, 'rgba(14, 8, 28, 0.72)');
    topShade.addColorStop(0.55, 'rgba(22, 12, 42, 0.34)');
    topShade.addColorStop(1, 'rgba(22, 12, 42, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 1.1);

    // 5. Refined jewel-ringed pupil (or delicate glowing heart pupil when charmed)
    if (mode === 'charmed') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(-20, -4, 24, 0, Math.PI * 2);
      ctx.arc(20, -4, 24, 0, Math.PI * 2);
      ctx.moveTo(-43, 6);
      ctx.lineTo(0, 50);
      ctx.lineTo(43, 6);
      ctx.fill();
    } else {
      ctx.fillStyle = irisObsidian;
      ctx.beginPath();
      ctx.ellipse(0, -2, rx * 0.41, ry * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = aurora;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(0, -2, rx * 0.49, ry * 0.51, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    ctx.restore();

    // Soft rich limbal ring
    ctx.strokeStyle = irisObsidian;
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 6. Pure crystalline anime catchlights (Cycle 99: sharper high-contrast catchlight on men too!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-32, -36, isFeminine ? 26 : 29, isFeminine ? 19 : 22, -0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.arc(32, 34, isFeminine ? 13 : 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.arc(34, -26, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    facialTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

export function getEyelidCurtainTexture(
  skinColor: string,
  isFeminine: boolean,
  happyArc: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `lidV2|${skinColor}|${isFeminine ? 'f' : 'm'}|${happyArc ? 'h' : 'n'}`;
  const hit = facialTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    ctx.clearRect(0, 0, W, H);
    const skinStyle = new THREE.Color(skinColor).getStyle();

    // Warm porcelain eyelid shutter tinted with delicate rose-peach eyeshadow along lower margin!
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, skinStyle);
    grad.addColorStop(0.68, skinStyle);
    grad.addColorStop(0.92, isFeminine ? '#fbcfe8' : adjustHex(skinColor, 0.94));
    grad.addColorStop(1.0, isFeminine ? '#f9a8d4' : adjustHex(skinColor, 0.88));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(W - 12, 0);
    ctx.lineTo(W - 12, H * 0.86);
    ctx.quadraticCurveTo(W * 0.5, happyArc ? H * 0.6 : H * 0.98, 12, H * 0.86);
    ctx.closePath();
    ctx.fill();

    // Graceful warm espresso-plum lash line (curves into adorable ^ ^ smile arch when happy!)
    ctx.strokeStyle = isFeminine ? '#231326' : '#18141e';
    ctx.lineWidth = isFeminine ? 19 : 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (happyArc) {
      ctx.moveTo(26, H * 0.85);
      ctx.quadraticCurveTo(W * 0.5, H * 0.4, W - 26, H * 0.85);
    } else {
      ctx.moveTo(20, H * 0.84);
      ctx.quadraticCurveTo(W * 0.5, H * 0.96, W - 20, H * 0.84);
    }
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    facialTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Cycle 45 — Refined Bijin Soft-Gradient Tapered Parallel Arch Eyebrows!
 * (Soft translucent brow head -> crisp delicate peak -> razor-fine tapering tail!)
 */
export function getEyebrowTexture(
  hairColor: string,
  isFeminine: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `browV3|${hairColor}|${isFeminine ? 'f' : 'm'}`;
  const hit = facialTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 96;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 48;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    ctx.clearRect(0, 0, W, H);
    if (!isFeminine) {
      // Cycle 82: Bold, crisp dashing masculine anime eyebrows!
      ctx.fillStyle = adjustHex(hairColor, 0.42);
      ctx.beginPath();
      ctx.moveTo(12, H * 0.64);
      ctx.lineTo(W * 0.62, H * 0.16);
      ctx.lineTo(W - 12, H * 0.46);
      ctx.lineTo(W - 16, H * 0.64);
      ctx.lineTo(W * 0.6, H * 0.44);
      ctx.lineTo(16, H * 0.8);
      ctx.closePath();
      ctx.fill();
    } else {
      const browDark = adjustHex(hairColor, 0.66);
      const browSoft = adjustHex(hairColor, 0.9);
      const grad = ctx.createLinearGradient(16, 0, W - 16, 0);
      grad.addColorStop(0.0, 'rgba(60, 32, 42, 0.25)');
      grad.addColorStop(0.22, browSoft);
      grad.addColorStop(0.58, browDark);
      grad.addColorStop(0.88, browDark);
      grad.addColorStop(1.0, 'rgba(60, 32, 42, 0.2)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      const peakY = H * 0.34;
      const thick = 9.5;
      ctx.moveTo(14, H * 0.62);
      ctx.bezierCurveTo(W * 0.32, peakY - thick * 0.55, W * 0.68, peakY - thick * 0.72, W - 14, H * 0.58);
      ctx.bezierCurveTo(W * 0.66, peakY + thick * 0.52, W * 0.32, peakY + thick * 0.75, 14, H * 0.62);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    facialTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Cycle 62 & 63 — 512×256 Modern High-Budget Anime/JRPG Natural Wide Bijin Mouth & Expressions!
 * Completely eliminates the tiny round "ちょぼ口" dot look:
 * - Natural horizontal width (~68% of widened 7.9cm mouth patch = ~5.4cm wide, 4.2:1 elegant aspect!)
 * - Clean slender anime lip line with subtle central highlight break & gentle translucent peach-rose sheen
 * - Expressive bespoke shapes for all 6 moods (normal / happy / charmed / sneak / alert / stunned)!
 */
export type LipArchetype = 'serene' | 'sweet' | 'glam';

/**
 * Cycle 72 — 512×256 Personality-Bespoke Modern Anime Bijin Mouths (Serene / Sweet / Glam)
 * - Designed for lit 3D clearcoat lip material (zero neon sticker look!)
 * - Full natural horizontal width (`rx = 158..168`, ~5.2–5.6cm on face -> ZERO chobo-guchi!)
 * - Three bespoke feminine smile personalities:
 *     * 'glam'   : Director / Warden poised velvet-rose confident smile with sleek gloss
 *     * 'sweet'  : Sakura / Mimi / Sora / Idol airy softly-parted cute radiant smile
 *     * 'serene' : Yuki / Luna / Erina / Player graceful natural wide anime smile
 */
export function getMouthExpressionTexture(
  lipColor: string,
  expression: CharacterExpression,
  isFeminine: boolean,
  characterStyle: CharacterStyle,
  lipArchetype: LipArchetype = 'serene',
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `mouthV6|${lipColor}|${expression}|${isFeminine ? 'f' : 'm'}|${characterStyle}|${lipArchetype}`;
  const hit = facialTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 512;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);

    const lineCol = isFeminine
      ? lipArchetype === 'glam'
        ? '#6b1834'
        : '#7c2d45'
      : adjustHex(lipColor, 0.52);

    if (expression === 'alert') {
      // Dramatic natural wide anime gasp/shout mouth (never a tiny O-dot!)
      const rx = isFeminine ? 105 : 122;
      const ry = isFeminine ? 66 : 74;
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.moveTo(-rx, -18);
      ctx.bezierCurveTo(-rx * 0.55, -ry * 0.78, rx * 0.55, -ry * 0.78, rx, -18);
      ctx.bezierCurveTo(rx * 0.85, ry * 1.12, -rx * 0.85, ry * 1.12, -rx, -18);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Upper pearly teeth strip
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -ry * 0.56, rx * 0.82, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Soft coral tongue inside lower mouth
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.62, rx * 0.68, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 7.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx, -18);
      ctx.bezierCurveTo(-rx * 0.55, -ry * 0.78, rx * 0.55, -ry * 0.78, rx, -18);
      ctx.bezierCurveTo(rx * 0.85, ry * 1.12, -rx * 0.85, ry * 1.12, -rx, -18);
      ctx.closePath();
      ctx.stroke();
    } else if (expression === 'stunned') {
      // Expressive wide comedic dizzy squiggle
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-148, 8);
      ctx.bezierCurveTo(-100, -34, -52, 34, 0, 4);
      ctx.bezierCurveTo(52, -26, 100, 34, 148, 8);
      ctx.stroke();
    } else if (expression === 'happy') {
      // Cycle 63: Radiant full-width joyful anime smile with clean curved upper teeth & soft tongue!
      const rx = 158;
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.moveTo(-rx, -24);
      ctx.quadraticCurveTo(0, -6, rx, -24);
      ctx.bezierCurveTo(rx * 0.76, 84, -rx * 0.76, 84, -rx, -24);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.88, -28);
      ctx.quadraticCurveTo(0, 14, rx * 0.88, -28);
      ctx.lineTo(rx, -44);
      ctx.lineTo(-rx, -44);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(0, 46, 88, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx, -24);
      ctx.quadraticCurveTo(0, -6, rx, -24);
      ctx.bezierCurveTo(rx * 0.76, 84, -rx * 0.76, 84, -rx, -24);
      ctx.stroke();
    } else if (expression === 'charmed' && isFeminine) {
      // Cycle 63: Alluring softly-parted romantic blush smile (wide, graceful & glossy!)
      const rx = 148;
      // Wide sleek translucent rose lip wash (horizontal ribbon, never a round dot!)
      const lipG = ctx.createLinearGradient(-rx, 0, rx, 0);
      lipG.addColorStop(0.0, 'rgba(251, 113, 133, 0)');
      lipG.addColorStop(0.22, 'rgba(251, 113, 133, 0.42)');
      lipG.addColorStop(0.5, 'rgba(244, 63, 94, 0.56)');
      lipG.addColorStop(0.78, 'rgba(251, 113, 133, 0.42)');
      lipG.addColorStop(1.0, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = lipG;
      ctx.beginPath();
      ctx.moveTo(-rx, -12);
      ctx.quadraticCurveTo(0, -34, rx, -12);
      ctx.quadraticCurveTo(0, 56, -rx, -12);
      ctx.closePath();
      ctx.fill();

      // Soft parted interior rosy smile opening
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.84, -12);
      ctx.quadraticCurveTo(0, -4, rx * 0.84, -12);
      ctx.bezierCurveTo(rx * 0.52, 42, -rx * 0.52, 42, -rx * 0.84, -12);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#fff5f8';
      ctx.beginPath();
      ctx.ellipse(0, -14, 78, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(0, 26, 60, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp upper Cupid's-bow smile line
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx, -16);
      ctx.quadraticCurveTo(-rx * 0.4, 2, 0, -4);
      ctx.quadraticCurveTo(rx * 0.4, 2, rx, -16);
      ctx.stroke();

      // Sleek horizontal lower-lip gloss shimmer
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-18, 38, 32, 6, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(34, 38, 6.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (isFeminine) {
      // Cycle 72: Natural Full-Width Personality-Bespoke Bijin Smile (5.2–5.6cm natural width!)
      const isSneak = expression === 'sneak';
      const isGlam = lipArchetype === 'glam';
      const isSweet = lipArchetype === 'sweet' && !isSneak;
      const rx = isSneak ? 156 : isGlam ? 166 : 162;
      const leftCornerY = isSneak ? -3 : isGlam ? -16 : -21;
      const rightCornerY = isSneak ? -36 : isGlam ? -16 : -21;

      // 1. Sleek horizontal translucent lip sheen (richer berry-rose for glam, sheer sakura-peach for serene/sweet!)
      const lowerLipG = ctx.createLinearGradient(0, -4, 0, 46);
      lowerLipG.addColorStop(
        0.0,
        isGlam ? 'rgba(225, 29, 72, 0.56)' : 'rgba(244, 114, 152, 0.38)',
      );
      lowerLipG.addColorStop(
        0.58,
        isGlam ? 'rgba(244, 63, 94, 0.44)' : 'rgba(251, 146, 174, 0.3)',
      );
      lowerLipG.addColorStop(1.0, 'rgba(251, 146, 174, 0)');
      ctx.fillStyle = lowerLipG;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, leftCornerY + 10);
      ctx.quadraticCurveTo(0, 4, rx * 0.85, rightCornerY + 10);
      ctx.bezierCurveTo(rx * 0.58, 44, -rx * 0.58, 44, -rx * 0.85, leftCornerY + 10);
      ctx.closePath();
      ctx.fill();

      // Graceful upper Cupid's-bow peach-rose tint
      const upperLipG = ctx.createLinearGradient(0, -30, 0, 4);
      upperLipG.addColorStop(0.0, 'rgba(244, 114, 152, 0)');
      upperLipG.addColorStop(
        0.6,
        isGlam ? 'rgba(225, 29, 72, 0.42)' : 'rgba(244, 114, 152, 0.24)',
      );
      upperLipG.addColorStop(
        1.0,
        isGlam ? 'rgba(190, 18, 60, 0.54)' : 'rgba(225, 86, 128, 0.34)',
      );
      ctx.fillStyle = upperLipG;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, leftCornerY + 8);
      ctx.quadraticCurveTo(-rx * 0.28, -28, 0, -15);
      ctx.quadraticCurveTo(rx * 0.28, -28, rx * 0.85, rightCornerY + 8);
      ctx.quadraticCurveTo(0, 8, -rx * 0.85, leftCornerY + 8);
      ctx.closePath();
      ctx.fill();

      if (isSweet) {
        // Sweet heroine archetype: delicate airy slightly-parted smile with pearly upper tooth glimpse!
        ctx.fillStyle = 'rgba(225, 45, 92, 0.72)';
        ctx.beginPath();
        ctx.moveTo(-rx * 0.68, -8);
        ctx.quadraticCurveTo(0, 2, rx * 0.68, -8);
        ctx.bezierCurveTo(rx * 0.38, 25, -rx * 0.38, 25, -rx * 0.68, -8);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#fffafb';
        ctx.beginPath();
        ctx.ellipse(0, -9, 68, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Signature Sleek Japanese Anime Smile Line (delicate organic breath break near center!)
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = isGlam ? 7.6 : 6.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx, leftCornerY);
      ctx.bezierCurveTo(-rx * 0.56, 11, -28, 13, -12, 9);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(12, 9);
      ctx.bezierCurveTo(28, 13, rx * 0.56, 11, rx, rightCornerY);
      ctx.stroke();

      // Soft sheer rose bridge connecting the two halves cleanly
      ctx.strokeStyle = isGlam ? 'rgba(136, 19, 55, 0.52)' : 'rgba(159, 62, 92, 0.36)';
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(-16, 9);
      ctx.quadraticCurveTo(0, 6, 16, 9);
      ctx.stroke();

      // 3. Soft warm upturned smile-corner shadows (natural anatomical dimple grace, never dark dots!)
      for (const sgn of [-1, 1]) {
        const cx = sgn * (rx + 1);
        const cy = sgn < 0 ? leftCornerY - 1 : rightCornerY - 1;
        const cornerG = ctx.createRadialGradient(cx, cy, 1, cx, cy, 13);
        cornerG.addColorStop(0, 'rgba(124, 45, 69, 0.44)');
        cornerG.addColorStop(1, 'rgba(124, 45, 69, 0)');
        ctx.fillStyle = cornerG;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 13, 7, sgn * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Sleek narrow wet-gloss highlight bar along lower lip + soft under-lip shadow whisper
      ctx.fillStyle = isGlam ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.ellipse(-22, 27, 34, 5.2, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(32, 27, 5.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(166, 86, 98, 0.32)';
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(-54, 40);
      ctx.quadraticCurveTo(0, 48, 54, 40);
      ctx.stroke();
    } else {
      // Cycle 82: High-Contrast Dashing Masculine Smirk / Confident Grin!
      const rx = 158;
      ctx.strokeStyle = '#3b1a14';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx, expression === 'sneak' ? 12 : -2);
      ctx.quadraticCurveTo(
        0,
        expression === 'sneak' ? 14 : 28,
        rx,
        expression === 'sneak' ? -30 : -14,
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(84, 38, 28, 0.52)';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(-54, 40);
      ctx.quadraticCurveTo(0, 47, 54, 40);
      ctx.stroke();
    }

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    facialTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

export function getBrowAnchorPos(side: -1 | 1): [number, number, number] {
  return projectOnHeadFront(side * 0.382, 0.217, 0.0102);
}

export function getMouthAnchorPos(): [number, number, number] {
  return projectOnHeadFront(0, 0.082, 0.006);
}
