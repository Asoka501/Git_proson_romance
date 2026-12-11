/**
 * Milestone 1 / Sprint 1.3d — Next-Gen Procedural 512px PBR Character UV Textures & Tangent Normal Maps.
 *
 * 1. Hand-painted 512x512 Stylized Face UV Map (`getFaceTexture`) mapped directly onto the
 *    vertex-sculpted head (replacing floating N64 eye-spheres, box lashes, and box mouths!).
 * 2. Real Sobel Tangent-Space RGB Normal Map generator (`getTorsoNormalMap`, `getSkirtNormalMap`,
 *    `getLimbNormalMap`, `getFaceNormalMap`) for authentic fabric folds, seam grooves, pleats,
 *    and soft facial contours.
 * 3. Upgraded 512x512 Tailored Uniform / Outfit Albedo (`getTorsoTexture`) with painted AO shadows.
 */
import * as THREE from 'three';
import type {
  CharacterExpression,
  CharacterStyle,
} from '../components/HumanoidCharacter';
import {LruDisposeCache} from './lruTextureCache';

const disposeTex = (t: THREE.CanvasTexture) => t.dispose();
const torsoTexCache = new LruDisposeCache<THREE.CanvasTexture>(48, disposeTex);
const faceTexCache = new LruDisposeCache<THREE.CanvasTexture>(48, disposeTex);
const skirtTexCache = new LruDisposeCache<THREE.CanvasTexture>(24, disposeTex);
const hairTexCache = new LruDisposeCache<THREE.CanvasTexture>(32, disposeTex);
const legTexCache = new LruDisposeCache<THREE.CanvasTexture>(24, disposeTex);
const normalMapCache = new LruDisposeCache<THREE.CanvasTexture>(16, disposeTex);
let fabricRoughnessTex: THREE.CanvasTexture | null = null;

function adjustHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  if (factor < 1) {
    c.multiplyScalar(factor);
  } else {
    c.lerp(new THREE.Color('#ffffff'), Math.min(1, factor - 1));
  }
  return `#${c.getHexString()}`;
}

function blendHex(hexA: string, hexB: string, t: number): string {
  const a = new THREE.Color(hexA);
  const b = new THREE.Color(hexB);
  a.lerp(b, THREE.MathUtils.clamp(t, 0, 1));
  return `#${a.getHexString()}`;
}

/**
 * Converts a grayscale heightfield canvas into a true RGB Tangent-Space Normal Map
 * using a 3x3 Sobel gradient operator so lighting catches cloth folds, seams & pleats!
 */
function heightCanvasToNormalTexture(
  srcCanvas: HTMLCanvasElement,
  strength: number,
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.ClampToEdgeWrapping,
): THREE.CanvasTexture | null {
  try {
    const W = srcCanvas.width;
    const H = srcCanvas.height;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) return null;
    const srcData = srcCtx.getImageData(0, 0, W, H).data;

    const dstCanvas = document.createElement('canvas');
    dstCanvas.width = W;
    dstCanvas.height = H;
    const dstCtx = dstCanvas.getContext('2d');
    if (!dstCtx) return null;
    const out = dstCtx.createImageData(W, H);
    const dst = out.data;

    const sample = (x: number, y: number): number => {
      const wx =
        wrapS === THREE.RepeatWrapping
          ? ((x % W) + W) % W
          : Math.max(0, Math.min(W - 1, x));
      const wy =
        wrapT === THREE.RepeatWrapping
          ? ((y % H) + H) % H
          : Math.max(0, Math.min(H - 1, y));
      return srcData[(wy * W + wx) * 4] / 255;
    };

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const tl = sample(x - 1, y - 1);
        const t = sample(x, y - 1);
        const tr = sample(x + 1, y - 1);
        const l = sample(x - 1, y);
        const r = sample(x + 1, y);
        const bl = sample(x - 1, y + 1);
        const b = sample(x, y + 1);
        const br = sample(x + 1, y + 1);

        const dX = tr + 2 * r + br - (tl + 2 * l + bl);
        const dY = bl + 2 * b + br - (tl + 2 * t + tr);

        let nx = -dX * strength;
        let ny = dY * strength;
        let nz = 1.0;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        const idx = (y * W + x) * 4;
        dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }

    dstCtx.putImageData(out, 0, 0);
    const tex = new THREE.CanvasTexture(dstCanvas);
    tex.wrapS = wrapS;
    tex.wrapT = wrapT;
    tex.needsUpdate = true;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a woven matte fabric roughness map (values in 0.72..0.92 range so cloth looks
 * genuinely soft, matte & tactile — never like glossy solid plastic!).
 */
export function getFabricRoughnessMap(): THREE.CanvasTexture | null {
  if (fabricRoughnessTex) return fabricRoughnessTex;
  if (typeof document === 'undefined') return null;
  try {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const twill = ((x + y) >> 1) % 4;
        const v =
          twill === 0 ? 236 : twill === 1 ? 214 : twill === 2 ? 190 : 206;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    fabricRoughnessTex = tex;
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a 512x512 Tangent-Space Normal Map for Torso Uniforms / Jackets:
 * - Diagonal tension folds radiating from shoulder & bust toward cinched waist
 * - Crisp lapel & placket bevel height steps + collar crease + pocket flap seams
 * - Subtle tailored back princess seams + woven fabric micro-grain
 */
export function getTorsoNormalMap(
  style: CharacterStyle,
  isFeminine: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `torsoN|${style}|${isFeminine ? 'f' : 'm'}`;
  const hit = normalMapCache.get(key);
  if (hit) return hit;

  try {
    const W = 512;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    // Neutral mid height
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);

    // Smooth tailored fabric base (no harsh horizontal scanline banding in 1st-person close-up!)

    const fx = W * 0.5;

    // Helper to paint soft organic cloth tension wrinkles (ridge + valley pair)
    const drawFold = (
      x0: number,
      y0: number,
      cx: number,
      cy: number,
      x1: number,
      y1: number,
      width: number,
      alpha: number,
    ) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = `rgba(0,0,0,${alpha * 0.9})`;
      ctx.lineWidth = width * 0.72;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + width * 0.45);
      ctx.quadraticCurveTo(cx, cy + width * 0.45, x1, y1 + width * 0.45);
      ctx.stroke();
    };

    // 1. Diagonal chest-to-waist drape tension folds (front & sides)
    for (const side of [-1, 1]) {
      drawFold(
        fx + side * 86,
        130,
        fx + side * 66,
        225,
        fx + side * 32,
        320,
        12,
        0.16,
      );
      drawFold(
        fx + side * 118,
        175,
        fx + side * 88,
        280,
        fx + side * 48,
        385,
        11,
        0.14,
      );
      // Waist cinch horizontal gather creases
      drawFold(
        fx + side * 12,
        390,
        fx + side * 64,
        406,
        fx + side * 126,
        392,
        9,
        0.15,
      );
      drawFold(
        fx + side * 18,
        438,
        fx + side * 78,
        452,
        fx + side * 145,
        436,
        8,
        0.13,
      );
      // Under-bust / pectoral tailored tension curve
      if (isFeminine) {
        drawFold(
          fx + side * 18,
          248,
          fx + side * 52,
          266,
          fx + side * 82,
          236,
          10,
          0.18,
        );
      }
    }

    // 2. Back shoulder-blade drape folds (around u = 0.0 / 1.0 -> x near 0 and W)
    drawFold(18, 130, 56, 225, 28, 360, 13, 0.14);
    drawFold(W - 18, 130, W - 56, 225, W - 28, 360, 13, 0.14);
    drawFold(0, 395, 48, 412, 92, 398, 9, 0.12);
    drawFold(W, 395, W - 48, 412, W - 92, 398, 9, 0.12);

    // 3. Raised jacket lapels, placket & pocket seams
    if (style === 'guard' || style === 'warden' || style === 'director') {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      // Left lapel raised plane
      ctx.beginPath();
      ctx.moveTo(fx - 52, 28);
      ctx.lineTo(fx - 76, 76);
      ctx.lineTo(fx - 8, 252);
      ctx.lineTo(fx, 232);
      ctx.closePath();
      ctx.fill();
      // Right lapel raised plane
      ctx.beginPath();
      ctx.moveTo(fx + 52, 28);
      ctx.lineTo(fx + 76, 76);
      ctx.lineTo(fx + 8, 252);
      ctx.lineTo(fx, 232);
      ctx.closePath();
      ctx.fill();

      // Center seam groove
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(fx - 3, 236, 6, H - 236);
      // Pocket flap bevel
      ctx.strokeStyle = 'rgba(255,255,255,0.26)';
      ctx.lineWidth = 4;
      ctx.strokeRect(fx + 36, 184, 48, 48);
    } else if (style === 'player') {
      // Raised front zipper placket
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.fillRect(fx - 10, 32, 20, H - 32);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(fx - 2, 32, 4, H - 32);
    }

    // 4. Tailored princess vertical seams (front & back)
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 3;
    for (const sx of [fx - 46, fx + 46, 54, W - 54]) {
      ctx.beginPath();
      ctx.moveTo(sx, 72);
      ctx.lineTo(sx, H - 16);
      ctx.stroke();
    }

    const tex = heightCanvasToNormalTexture(
      c,
      1.6,
      THREE.RepeatWrapping,
      THREE.ClampToEdgeWrapping,
    );
    if (tex) normalMapCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a 256x256 Tangent-Space Normal Map for Pleated Skirt & Coat Cloth Panels:
 * Crisp accordion pleat valleys, soft diagonal hem drape ripples, and double hem stitching!
 */
export function getSkirtNormalMap(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'skirtN';
  const hit = normalMapCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);

    // 4 deep crisp vertical accordion pleat waves across each panel
    for (let x = 0; x < W; x++) {
      const phase = (x / W) * Math.PI * 4;
      const ridge = Math.sin(phase) * 0.5 + 0.5;
      const v = Math.round(78 + ridge * 100);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, H);
    }

    // Soft undulating cloth drape waves deepening toward the bottom hem
    for (let y = 0; y < H; y += 2) {
      const vNorm = y / H;
      const amp = vNorm * 22;
      for (let x = 0; x < W; x += 4) {
        const wv = Math.sin((x / W) * Math.PI * 6 + vNorm * 3.2) * amp;
        ctx.fillStyle =
          wv > 0
            ? `rgba(255,255,255,${(wv / 255).toFixed(3)})`
            : `rgba(0,0,0,${(-wv / 255).toFixed(3)})`;
        ctx.fillRect(x, y, 4, 2);
      }
    }

    // Stitched hem crease near bottom
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, H - 30, W, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, H - 27, W, 3);

    const tex = heightCanvasToNormalTexture(
      c,
      2.4,
      THREE.ClampToEdgeWrapping,
      THREE.ClampToEdgeWrapping,
    );
    if (tex) normalMapCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a 256x256 Tangent-Space Normal Map for Sleeves & Trousers:
 * Horizontal elbow/knee flex creases + tailored outer side seam + fabric micro-weave!
 */
export function getLimbNormalMap(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'limbN';
  const hit = normalMapCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);

    // Subtle woven texture
    for (let y = 0; y < H; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      ctx.fillRect(0, y, W, 2);
    }

    // Soft horizontal joint-bend creases around middle & lower cuff
    for (const cy of [96, 128, 162, 208]) {
      const g = ctx.createLinearGradient(0, cy - 10, 0, cy + 10);
      g.addColorStop(0, 'rgba(128,128,128,0)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.16)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.16)');
      g.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, cy - 10, W, 20);
    }

    // Vertical tailored outer side seams (u = 0.25 & u = 0.75)
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(W * 0.25 - 2, 0, 4, H);
    ctx.fillRect(W * 0.75 - 2, 0, 4, H);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(W * 0.25 + 2, 0, 3, H);
    ctx.fillRect(W * 0.75 + 2, 0, 3, H);

    const tex = heightCanvasToNormalTexture(
      c,
      2.2,
      THREE.RepeatWrapping,
      THREE.ClampToEdgeWrapping,
    );
    if (tex) normalMapCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a 256x256 Subtle Facial Contour Tangent-Space Normal Map:
 * Gives the painted UV face real 3D lighting catch along eyelid creases, brow arches,
 * soft cheekbones, and plump cupid's-bow lips!
 */
export function getFaceNormalMap(
  isFeminine: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `faceN|${isFeminine ? 'f' : 'm'}`;
  const hit = normalMapCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);

    const fx = W * 0.5; // 128

    // Soft eyelid crease grooves above eyes (y ≈ 114)
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.24)';
    ctx.lineWidth = 3;
    for (const dir of [-1, 1]) {
      const ex = fx + dir * 16;
      ctx.beginPath();
      ctx.arc(ex, 126, 9.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Subtle brow ridge lift above crease
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex - 9, 98);
      ctx.quadraticCurveTo(ex, 93, ex + 9, 98);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.24)';
      ctx.lineWidth = 3;
    }

    // Subtle lip plumpness relief (y ≈ 194)
    const lipGrad = ctx.createRadialGradient(
      fx,
      195,
      1,
      fx,
      195,
      isFeminine ? 11 : 9,
    );
    lipGrad.addColorStop(0, isFeminine ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.2)');
    lipGrad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = lipGrad;
    ctx.fillRect(fx - 14, 182, 28, 26);

    // Lip parting line crease
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - 9, 194);
    ctx.quadraticCurveTo(fx, 195.5, fx + 9, 194);
    ctx.stroke();

    const tex = heightCanvasToNormalTexture(
      c,
      1.7,
      THREE.RepeatWrapping,
      THREE.ClampToEdgeWrapping,
    );
    if (tex) normalMapCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates an Ultra-Crisp 1024x1024 Anime/Nintendo Stylized Face UV Texture with
 * TRUE 2x-Realistic Giant Sparkling Eyes!
 *
 * Physical Calibration on `buildSculptedHead()` (radius ≈ 0.172 -> circ ≈ 1.081, height = 0.350):
 *   - PX_PER_UNIT_X = 1024 / 1.081 = 947 px/unit
 *   - PX_PER_UNIT_Y = 1024 / 0.350 = 2926 px/unit
 *   - Y_ASPECT = 2926 / 947 = 3.09 -> drawing inside `ctx.scale(1, Y_ASPECT)` maps circles &
 *     huge sparkling anime eyes at EXACT 1:1 3D proportions with crisp antialiased edges!
 */
export function getFaceTexture(
  skinColor: string,
  hairColor: string,
  irisColor: string,
  lipColor: string,
  expression: CharacterExpression,
  isFeminine: boolean,
  characterStyle: CharacterStyle,
  damageTier: 0 | 1 | 2 = 0,
  omitDynamicFeatures = false,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `faceV9|${skinColor}|${hairColor}|${irisColor}|${lipColor}|${expression}|${isFeminine ? 'f' : 'm'}|${characterStyle}|d${damageTier}|${omitDynamicFeatures ? 'live' : 'baked'}`;
  const hit = faceTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 1024;
    const H = 1024;
    const HEAD_H = 0.35;
    const PX_PER_UNIT_X = 947;
    const PX_PER_UNIT_Y = H / HEAD_H; // 2925.7
    const Y_ASPECT = PX_PER_UNIT_Y / PX_PER_UNIT_X; // 3.089

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    const fx = W * 0.5; // 512 = exact front center (-Z)
    const yToCanvas = (y3d: number) => H * (1 - y3d / HEAD_H);

    const skinBase = new THREE.Color(skinColor).getStyle();
    const skinContour = blendHex(skinColor, '#c86d58', 0.24);
    const skinBright = adjustHex(skinColor, 1.07);

    // Cycle 3: Luminous Translucent Porcelain Anime Skin Base (bright translucent peach-pearl center!)
    const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
    baseGrad.addColorStop(0.0, skinContour);
    baseGrad.addColorStop(0.2, skinBase);
    baseGrad.addColorStop(0.52, isFeminine ? adjustHex(skinColor, 1.11) : skinBright);
    baseGrad.addColorStop(0.84, skinBase);
    baseGrad.addColorStop(1.0, skinContour);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // Cycle 46: Bijin Facial Sculpting & Translucent Porcelain Makeup!
    if (isFeminine) {
      // 1. Subtle luminous T-zone (forehead center + delicate slender nose bridge) porcelain glow!
      const glowGrad = ctx.createRadialGradient(fx, yToCanvas(0.185), 18, fx, yToCanvas(0.185), 210);
      glowGrad.addColorStop(0, 'rgba(255, 250, 252, 0.36)');
      glowGrad.addColorStop(1, 'rgba(255, 250, 252, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(fx - 220, yToCanvas(0.29), 440, 320);

      // Luminous slender anime nose-bridge highlight ribbon (gives instant refined 3D bridge elegance!)
      const nbGrad = ctx.createLinearGradient(fx, yToCanvas(0.172), fx, yToCanvas(0.12));
      nbGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      nbGrad.addColorStop(0.5, 'rgba(255, 252, 254, 0.44)');
      nbGrad.addColorStop(1, 'rgba(255, 255, 255, 0.65)');
      ctx.fillStyle = nbGrad;
      ctx.beginPath();
      ctx.ellipse(fx, yToCanvas(0.146), 5.5, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Soft Forehead Bangs Cast Shadow (eliminates "floating wig" look — blends bangs seamlessly onto skin!)
      const bangShadowY = yToCanvas(0.238);
      ctx.save();
      const bsGrad = ctx.createLinearGradient(0, yToCanvas(0.295), 0, yToCanvas(0.205));
      bsGrad.addColorStop(0.0, 'rgba(136, 72, 92, 0.24)');
      bsGrad.addColorStop(0.55, 'rgba(150, 82, 100, 0.14)');
      bsGrad.addColorStop(1.0, 'rgba(150, 82, 100, 0)');
      ctx.fillStyle = bsGrad;
      ctx.beginPath();
      ctx.moveTo(fx - 210, yToCanvas(0.31));
      ctx.lineTo(fx + 210, yToCanvas(0.31));
      // Soft feathered shadow tips mirroring our 11-strand sculpted bangs!
      for (let bx = 210; bx >= -210; bx -= 28) {
        const wave = Math.sin(bx * 0.055) * 26 + Math.pow(Math.abs(bx) / 210, 1.8) * 44;
        ctx.lineTo(fx + bx, bangShadowY + wave);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Ultra-subtle Small-Face Temple & Jawline Contour Shading (小顔シェーディング!)
      for (const dir of [-1, 1]) {
        const shX = fx + dir * (0.145 * PX_PER_UNIT_X);
        const shGrad = ctx.createRadialGradient(shX, yToCanvas(0.095), 10, shX, yToCanvas(0.095), 95);
        shGrad.addColorStop(0, 'rgba(180, 102, 108, 0.16)');
        shGrad.addColorStop(1, 'rgba(180, 102, 108, 0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(shX - 95, yToCanvas(0.18), 190, 260);

        // Cycle 54: Delicate Salon Hairline Baby-Hairs (産毛) & Soft Temple Sideburns (もみあげ)
        // Eliminates the bare gap between bangs & ears for true salon realism!
        const sideburnX = fx + dir * (0.142 * PX_PER_UNIT_X);
        ctx.save();
        ctx.strokeStyle = blendHex(hairColor, skinColor, 0.42);
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.62;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(sideburnX, yToCanvas(0.24));
        ctx.quadraticCurveTo(
          sideburnX - dir * 10,
          yToCanvas(0.182),
          sideburnX - dir * 2,
          yToCanvas(0.132),
        );
        ctx.stroke();

        ctx.globalAlpha = 0.38;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sideburnX - dir * 14, yToCanvas(0.262));
        ctx.quadraticCurveTo(
          sideburnX - dir * 22,
          yToCanvas(0.222),
          sideburnX - dir * 12,
          yToCanvas(0.186),
        );
        ctx.stroke();
        ctx.restore();
      }

      // 4. Delicate Sakura-Pearl Eyeshadow Shimmer above both eyelids (aligned to eyeY = 0.156!)
      for (const dir of [-1, 1]) {
        const esx = fx + dir * (0.062 * PX_PER_UNIT_X);
        const esy = yToCanvas(0.194);
        const esg = ctx.createRadialGradient(esx, esy, 4, esx, esy, 44);
        esg.addColorStop(0, 'rgba(251, 207, 232, 0.48)');
        esg.addColorStop(0.6, 'rgba(253, 164, 175, 0.22)');
        esg.addColorStop(1, 'rgba(253, 164, 175, 0)');
        ctx.fillStyle = esg;
        ctx.beginPath();
        ctx.ellipse(esx, esy, 44, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cycle 73: Soft Porcelain Philtrum Bow Glow & Delicate Chin Pearl Highlight (integrates wide lips seamlessly!)
      const philG = ctx.createRadialGradient(fx, yToCanvas(0.098), 1, fx, yToCanvas(0.098), 18);
      philG.addColorStop(0, 'rgba(255, 252, 254, 0.56)');
      philG.addColorStop(1, 'rgba(255, 252, 254, 0)');
      ctx.fillStyle = philG;
      ctx.beginPath();
      ctx.ellipse(fx, yToCanvas(0.098), 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm shadow whisper in the labiomental hollow between lower lip & chin
      const mentG = ctx.createRadialGradient(fx, yToCanvas(0.056), 2, fx, yToCanvas(0.056), 28);
      mentG.addColorStop(0, 'rgba(176, 94, 106, 0.17)');
      mentG.addColorStop(1, 'rgba(176, 94, 106, 0)');
      ctx.fillStyle = mentG;
      ctx.beginPath();
      ctx.ellipse(fx, yToCanvas(0.056), 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle translucent blush & luminous porcelain pearl on petite chin tip
      const chinG = ctx.createRadialGradient(fx, yToCanvas(0.034), 2, fx, yToCanvas(0.034), 24);
      chinG.addColorStop(0, 'rgba(255, 250, 252, 0.42)');
      chinG.addColorStop(0.55, 'rgba(251, 113, 133, 0.14)');
      chinG.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = chinG;
      ctx.beginPath();
      ctx.ellipse(fx, yToCanvas(0.034), 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cycle 82: Crisp Ikemen / Dashing Masculine Facial Sculpting (nose-bridge shadow, brow depth & mature jaw shade!)
      ctx.save();
      const mNoseSh = ctx.createLinearGradient(fx, yToCanvas(0.185), fx, yToCanvas(0.118));
      mNoseSh.addColorStop(0, 'rgba(92, 48, 36, 0.36)');
      mNoseSh.addColorStop(0.7, 'rgba(92, 48, 36, 0.24)');
      mNoseSh.addColorStop(1, 'rgba(92, 48, 36, 0)');
      ctx.fillStyle = mNoseSh;
      ctx.beginPath();
      ctx.moveTo(fx + 3, yToCanvas(0.184));
      ctx.lineTo(fx + 14, yToCanvas(0.184));
      ctx.lineTo(fx + 10, yToCanvas(0.12));
      ctx.lineTo(fx + 2, yToCanvas(0.124));
      ctx.closePath();
      ctx.fill();

      for (const dir of [-1, 1]) {
        const bx = fx + dir * (0.064 * PX_PER_UNIT_X);
        const bg = ctx.createRadialGradient(bx, yToCanvas(0.195), 4, bx, yToCanvas(0.195), 44);
        bg.addColorStop(0, 'rgba(72, 38, 32, 0.26)');
        bg.addColorStop(1, 'rgba(72, 38, 32, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(bx, yToCanvas(0.195), 44, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle rugged stubble shadow on Boss & Suit/VIP men for mature masculine charisma
      if (characterStyle === 'boss' || characterStyle === 'vip' || characterStyle === 'suit') {
        ctx.fillStyle = 'rgba(42, 28, 24, 0.24)';
        ctx.beginPath();
        ctx.ellipse(fx, yToCanvas(0.036), 46, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cycle 3: Airbrushed Sakura-Peach Cheek Blush + Cute Diagonal Blush Strokes + Pearlescent Dew Gloss!
    const blushOpacity =
      expression === 'charmed'
        ? 0.68
        : expression === 'happy'
          ? 0.52
          : isFeminine
            ? 0.45
            : characterStyle === 'player'
              ? 0.24
              : 0.14;
    // Cycle 67: Elevated High-Cheekbone Peach Glow (frames eyes & wider smile cleanly without crowding mouth corners!)
    const blushCol = expression === 'charmed' ? '#f43f5e' : '#fb7185';
    const cheekY = yToCanvas(0.119);
    for (const dir of [-1, 1]) {
      const bx = fx + dir * (0.091 * PX_PER_UNIT_X);
      ctx.save();
      ctx.translate(bx, cheekY);
      ctx.scale(1, Y_ASPECT);
      ctx.globalAlpha = blushOpacity * 0.9;
      const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
      bg.addColorStop(0, blushCol);
      bg.addColorStop(0.55, 'rgba(253, 164, 175, 0.5)');
      bg.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate subtle anime blush hatch strokes (///)
      if (isFeminine || expression === 'charmed' || expression === 'happy') {
        ctx.globalAlpha = expression === 'charmed' ? 0.48 : 0.22;
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (const ox of [-9, 0, 9]) {
          ctx.beginPath();
          ctx.moveTo(ox - 2.5, 4.5);
          ctx.lineTo(ox + 3.5, -4.5);
          ctx.stroke();
        }
      }

      // Luminous pearlescent cheekbone highlight dot!
      if (isFeminine) {
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(dir * 7, -5, 8.5, 3.4, -dir * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dir * 18, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cycle 66: Razor-Delicate Anime Nose-Tip Crescent & Pinpoint Luminous Glow (zero smudgy dot above mouth!)
    const noseTipY = yToCanvas(0.125);
    ctx.save();
    ctx.translate(fx, noseTipY);
    ctx.scale(1, Y_ASPECT);
    if (isFeminine) {
      const nBlush = ctx.createRadialGradient(0, 0, 1, 0, 0, 13);
      nBlush.addColorStop(0, 'rgba(251, 113, 133, 0.2)');
      nBlush.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = nBlush;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(148, 72, 74, 0.34)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.8, 1.5);
    ctx.quadraticCurveTo(3.4, 3.8, 0.5, 5.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 253, 253, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-1.4, -1.6, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. HIGH-CONTRAST GOLDEN-RATIO BIJIN ANIME EYES (y = 0.156, x = ±0.060)
    const eyeY = yToCanvas(0.156);
    const eyeOffsetX = (isFeminine ? 0.06 : 0.062) * PX_PER_UNIT_X;
    const eyeRx = isFeminine ? 48 : 41;
    const eyeRy =
      expression === 'alert'
        ? isFeminine
          ? 48
          : 39
        : isFeminine
          ? 46
          : 35;

    for (const dir of [-1, 1]) {
      const ex = fx + dir * eyeOffsetX;
      ctx.save();
      ctx.translate(ex, eyeY);
      ctx.scale(1, Y_ASPECT);

      // Soft high-fashion pastel eyeshadow contour above crease
      if (isFeminine) {
        const esCol =
          characterStyle === 'director'
            ? 'rgba(225, 29, 72, 0.28)'
            : characterStyle === 'warden'
              ? 'rgba(147, 51, 234, 0.26)'
              : 'rgba(244, 114, 182, 0.24)';
        const esGrad = ctx.createRadialGradient(dir * 5, -16, 5, dir * 5, -16, 54);
        esGrad.addColorStop(0, esCol);
        esGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = esGrad;
        ctx.beginPath();
        ctx.ellipse(dir * 5, -16, 54, 28, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (omitDynamicFeatures) {
        // Live 3D tracking eyes & animated eyelids render directly over this soft eyeshadow contour!
        // Paint only the delicate double-eyelid fold crease above the socket.
        ctx.strokeStyle = 'rgba(110, 50, 42, 0.56)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 6, eyeRx * 0.98, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
      } else if (expression === 'stunned') {
        ctx.strokeStyle = '#141118';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-27, -22);
        ctx.lineTo(27, 22);
        ctx.moveTo(27, -22);
        ctx.lineTo(-27, 22);
        ctx.stroke();
      } else if (expression === 'happy') {
        ctx.strokeStyle = '#141118';
        ctx.lineWidth = isFeminine ? 11.5 : 9.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 14, 35, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        if (isFeminine) {
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(dir * 30, -4);
          ctx.lineTo(dir * 44, -15);
          ctx.stroke();
        }
      } else {
        // Crisp rounded anime eye opening
        ctx.beginPath();
        ctx.moveTo(-eyeRx, 5);
        ctx.bezierCurveTo(
          -eyeRx * 0.58,
          -eyeRy * 1.24,
          eyeRx * 0.58,
          -eyeRy * 1.24,
          eyeRx,
          2,
        );
        ctx.bezierCurveTo(
          eyeRx * 0.66,
          eyeRy * 1.08,
          -eyeRx * 0.66,
          eyeRy * 1.08,
          -eyeRx,
          5,
        );
        ctx.closePath();

        // Crisp pure sclera with refined upper shadow band
        const scleraGrad = ctx.createLinearGradient(0, -eyeRy, 0, eyeRy);
        scleraGrad.addColorStop(0.0, '#cbd5e1');
        scleraGrad.addColorStop(0.26, '#ffffff');
        scleraGrad.addColorStop(1.0, '#ffffff');
        ctx.fillStyle = scleraGrad;
        ctx.fill();

        ctx.save();
        ctx.clip();

        // HIGH-CONTRAST DEEP JEWEL IRIS (unmistakable & gorgeous from both 1.5m AND 8m!)
        const irisRx =
          expression === 'alert'
            ? isFeminine
              ? 30
              : 24
            : isFeminine
              ? 35
              : 28;
        const irisRy = irisRx * (isFeminine ? 1.15 : 1.08);
        const irisObsidian = adjustHex(irisColor, 0.16);
        const irisRich = adjustHex(irisColor, 0.72);
        const irisGlow = adjustHex(irisColor, 1.65);

        const irisGrad = ctx.createLinearGradient(0, -irisRy, 0, irisRy);
        irisGrad.addColorStop(0.0, irisObsidian);
        irisGrad.addColorStop(0.32, irisRich);
        irisGrad.addColorStop(0.66, irisColor);
        irisGrad.addColorStop(0.9, irisGlow);
        irisGrad.addColorStop(1.0, '#ffffff');
        ctx.fillStyle = irisGrad;
        ctx.beginPath();
        ctx.ellipse(0, 1, irisRx, irisRy, 0, 0, Math.PI * 2);
        ctx.fill();

        // Bold dark limbal outer ring (the secret to readable Switch/Persona eyes at distance!)
        ctx.strokeStyle = irisObsidian;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.ellipse(0, 1, irisRx, irisRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glowing lower jewel crescent highlight
        ctx.fillStyle = irisGlow;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.ellipse(
          0,
          irisRy * 0.48,
          irisRx * 0.7,
          irisRy * 0.3,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Deep glossy center pupil (or vivid glowing heart when charmed!)
        if (expression === 'charmed') {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(-9, -2, 11, 0, Math.PI * 2);
          ctx.arc(9, -2, 11, 0, Math.PI * 2);
          ctx.moveTo(-19.5, 2);
          ctx.lineTo(0, 22);
          ctx.lineTo(19.5, 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#090910';
          ctx.beginPath();
          ctx.ellipse(
            0,
            -1,
            irisRx * 0.52,
            irisRy * 0.52,
            0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }

        // Crisp upper eyelid cast shadow across top 28%
        const lidShadow = ctx.createLinearGradient(0, -eyeRy, 0, -eyeRy * 0.15);
        lidShadow.addColorStop(0, 'rgba(9, 10, 20, 0.56)');
        lidShadow.addColorStop(1, 'rgba(9, 10, 20, 0)');
        ctx.fillStyle = lidShadow;
        ctx.fillRect(-eyeRx, -eyeRy, eyeRx * 2, eyeRy * 0.95);

        // SPARKLING TRIPLE CATCHLIGHTS (crisp bright star/bubble sparkle!)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-13, -14, 12.5, 10.5, -0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(14, 14, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(14, -13, 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // THICK TAPERED OBSIDIAN-ESPRESSO UPPER EYELASH ARCH (high contrast beauty frame!)
        ctx.strokeStyle = '#120d16';
        ctx.lineWidth = isFeminine ? 13.5 : 9.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-eyeRx - (dir < 0 ? 4 : 0), 4);
        ctx.bezierCurveTo(
          -eyeRx * 0.56,
          -eyeRy * 1.28,
          eyeRx * 0.56,
          -eyeRy * 1.28,
          eyeRx + (dir > 0 ? 4 : 0),
          1,
        );
        ctx.stroke();

        // Lush feminine curled outer winged eyelashes
        if (isFeminine) {
          ctx.lineWidth = 6.8;
          ctx.beginPath();
          ctx.moveTo(dir * (eyeRx - 2), 0);
          ctx.lineTo(dir * (eyeRx + 14), -12);
          ctx.moveTo(dir * (eyeRx - 10), -14);
          ctx.lineTo(dir * (eyeRx + 8), -25);
          ctx.stroke();
        }

        // Defined double-eyelid fold curve above upper lash
        ctx.strokeStyle = 'rgba(110, 50, 42, 0.62)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 6, eyeRx * 0.98, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();

        // Crisp subtle lower lash accent
        ctx.strokeStyle = 'rgba(30, 18, 28, 0.52)';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(-eyeRx * 0.64, eyeRy * 0.78);
        ctx.quadraticCurveTo(0, eyeRy * 1.02, eyeRx * 0.64, eyeRy * 0.78);
        ctx.stroke();
      }

      ctx.restore();
    }

    // 3. Crisp Graceful Eyebrows above giant eyes (y = 0.238) — omitted when articulated 3D brows are active
    const browY = yToCanvas(0.238);
    if (!omitDynamicFeatures) for (const dir of [-1, 1]) {
      const ex = fx + dir * eyeOffsetX;
      ctx.save();
      ctx.translate(ex, browY);
      ctx.scale(1, Y_ASPECT);
      const slope =
        expression === 'alert'
          ? 8.0
          : expression === 'sneak'
            ? 5.5
            : expression === 'charmed'
              ? -6.5
              : isFeminine
                ? -4.0
                : 1.5;
      ctx.strokeStyle = adjustHex(hairColor, 0.75);
      ctx.lineWidth = isFeminine ? 6.5 : 9.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-dir * 27, slope);
      ctx.quadraticCurveTo(0, isFeminine ? -10 : -4, dir * 29, -slope * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    // 4. VIP Handlebar Mustache
    if (characterStyle === 'vip') {
      const musY = yToCanvas(0.095);
      ctx.save();
      ctx.translate(fx, musY);
      ctx.scale(1, Y_ASPECT);
      ctx.fillStyle = hairColor;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.quadraticCurveTo(dir * 28, -15, dir * 48, 4);
        ctx.quadraticCurveTo(dir * 24, 12, 0, 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. High-Contrast Appealing Anime Lips & Smile (y = 0.076) — omitted when live 3D morph mouth is active
    if (!omitDynamicFeatures) {
    const mouthY = yToCanvas(0.076);
    ctx.save();
    ctx.translate(fx, mouthY);
    ctx.scale(1, Y_ASPECT);
    if (expression === 'alert') {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(0, 6, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (expression === 'stunned') {
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 2);
      ctx.quadraticCurveTo(-11, -8, 0, 2);
      ctx.quadraticCurveTo(11, 12, 22, 2);
      ctx.stroke();
    } else if (expression === 'charmed' || expression === 'happy') {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-25, -4);
      ctx.quadraticCurveTo(0, 24, 25, -4);
      ctx.quadraticCurveTo(0, 1, -25, -4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-18, -3);
      ctx.quadraticCurveTo(0, 6, 18, -3);
      ctx.quadraticCurveTo(0, 0, -18, -3);
      ctx.fill();
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-25, -4);
      ctx.quadraticCurveTo(0, 24, 25, -4);
      ctx.stroke();
    } else if (isFeminine) {
      // Rich glossy rose-coral beauty lips with crisp smile corners!
      const lipGrad = ctx.createLinearGradient(0, -10, 0, 15);
      lipGrad.addColorStop(0, adjustHex(lipColor, 0.78));
      lipGrad.addColorStop(0.5, lipColor);
      lipGrad.addColorStop(1, '#fb7185');
      ctx.fillStyle = lipGrad;
      ctx.beginPath();
      ctx.moveTo(-21, -2);
      ctx.quadraticCurveTo(-7, -10, 0, -4);
      ctx.quadraticCurveTo(7, -10, 21, -2);
      ctx.quadraticCurveTo(0, 16, -21, -2);
      ctx.closePath();
      ctx.fill();
      // Crisp warm-berry parting smile line
      ctx.strokeStyle = adjustHex(lipColor, 0.48);
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-23, -3);
      ctx.quadraticCurveTo(0, 6, 23, -3);
      ctx.stroke();
      // Glossy lower-lip catchlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, 5.5, 8.5, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = adjustHex(lipColor, 0.55);
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-23, expression === 'sneak' ? 2 : -1);
      ctx.quadraticCurveTo(
        0,
        expression === 'sneak' ? 3 : 11,
        23,
        expression === 'sneak' ? -7 : -2,
      );
      ctx.stroke();
    }
    ctx.restore();
    }

    // 6. Progressive Comedic Battle Wear on Face (Cheek Scuff & Cartoon Band-Aid!)
    if (damageTier >= 1) {
      ctx.save();
      ctx.translate(fx - 0.086 * PX_PER_UNIT_X, yToCanvas(0.105));
      ctx.scale(1, Y_ASPECT);
      ctx.fillStyle = 'rgba(92, 62, 46, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 11, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(fx + 0.082 * PX_PER_UNIT_X, yToCanvas(0.112));
      ctx.scale(1, Y_ASPECT);
      ctx.rotate(-0.24);
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-24, -9, 48, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-9, -7, 18, 14);
      ctx.restore();
    }
    if (damageTier >= 2) {
      ctx.save();
      ctx.translate(fx - 0.048 * PX_PER_UNIT_X, yToCanvas(0.268));
      ctx.scale(1, Y_ASPECT);
      for (const ang of [0.42, -0.42]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-22, -6.5, 44, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    faceTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a woven pleated cloth texture for each articulated skirt panel
 * with soft pleat valley AO, woven cross-grain, and tailored gold/contrast hem trim.
 */
/**
 * Generates a 256x256 Silky Hair Strand Texture with fine longitudinal fiber shading,
 * soft root AO, glossy anisotropic angel-ring sheen band, and darker feathered tip gradients!
 */
export function getHairStrandTexture(
  hairColor: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `hairV2|${hairColor}`;
  const hit = hairTexCache.get(key);
  if (hit) return hit;

  try {
    // Lightweight 256x256 Salon Ombré & Balayage Silky Anime Hair Texture (75% less VRAM!)
    const W = 512;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.scale(0.5, 0.5);

    const baseC = new THREE.Color(hairColor);
    const hsl = {h: 0, s: 0, l: 0};
    baseC.getHSL(hsl);
    // Subtle iridescent salon pastel tip-ombré shift (+0.045 hue toward pearl/sakura!)
    const ombreTip = new THREE.Color()
      .setHSL(
        (hsl.h + 0.045) % 1,
        Math.min(0.88, hsl.s * 0.92 + 0.08),
        Math.min(0.92, hsl.l + 0.22),
      )
      .getStyle();
    const base = baseC.getStyle();
    const dark = adjustHex(hairColor, 0.5);
    const midDeep = adjustHex(hairColor, 0.8);
    const light = adjustHex(hairColor, 1.44);
    const sheen = blendHex(hairColor, '#ffffff', 0.72);

    // Salon vertical silk ombré gradient (deep velvet roots -> glossy crown -> luminous pastel balayage tips!)
    const vGrad = ctx.createLinearGradient(0, 0, 0, H);
    vGrad.addColorStop(0.0, dark);
    vGrad.addColorStop(0.15, midDeep);
    vGrad.addColorStop(0.3, base);
    vGrad.addColorStop(0.46, light);
    vGrad.addColorStop(0.74, base);
    vGrad.addColorStop(1.0, ombreTip);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, W, H);

    // 256 ultra-fine silk hair fiber strands + rich dark clump edge framing (enhances 3D multi-clump locks!)
    for (let x = 0; x < W; x += 2) {
      const edgeAO = Math.pow(Math.abs((x / W) * 2 - 1), 2.2) * 0.24;
      const clump = Math.sin((x / W) * Math.PI * 16) * 0.5 + 0.5;
      const shade = ((x * 47 + 19) % 100) / 100;
      const isBright = shade > 0.48;
      const alpha = isBright
        ? 0.045 + (shade - 0.48) * 0.26 * (0.65 + clump * 0.55)
        : 0.055 + (0.48 - shade) * 0.24 * (1.15 - clump * 0.45);
      ctx.fillStyle = isBright
        ? `rgba(255,255,255,${alpha.toFixed(3)})`
        : `rgba(16,4,28,${Math.min(0.42, alpha + edgeAO).toFixed(3)})`;
      ctx.fillRect(x, 0, 1 + (x % 2), H);
    }

    // Crisp salon zig-zag anime Angel-Ring specular sheen band + soft secondary prism reflection!
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.28);
    for (let x = 0; x <= W; x += 24) {
      const zig = (x / 24) % 2 === 0 ? -16 : 14;
      ctx.lineTo(x, H * 0.28 + zig);
    }
    for (let x = W; x >= 0; x -= 24) {
      const zig = (x / 24) % 2 === 0 ? 12 : -10;
      ctx.lineTo(x, H * 0.37 + zig);
    }
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = ombreTip;
    ctx.fillRect(0, H * 0.44, W, H * 0.05);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    hairTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

export function getSkirtPanelTexture(
  skirtColor: string,
  trimColor: string,
  isStage: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `${skirtColor}|${trimColor}|${isStage ? 's' : 'n'}`;
  const hit = skirtTexCache.get(key);
  if (hit) return hit;
  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const base = new THREE.Color(skirtColor).getStyle();
    const dark = adjustHex(skirtColor, 0.54);
    const light = adjustHex(skirtColor, 1.24);

    // Vertical drape shading (waist shadow -> bright center -> gentle hem fade)
    const vGrad = ctx.createLinearGradient(0, 0, 0, H);
    vGrad.addColorStop(0.0, dark);
    vGrad.addColorStop(0.18, base);
    vGrad.addColorStop(0.78, light);
    vGrad.addColorStop(1.0, base);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, W, H);

    // Pleat fold vertical ambient occlusion stripes
    for (let x = 0; x < W; x += 64) {
      const pGrad = ctx.createLinearGradient(x, 0, x + 64, 0);
      pGrad.addColorStop(0, 'rgba(0,0,0,0.28)');
      pGrad.addColorStop(0.32, 'rgba(255,255,255,0.12)');
      pGrad.addColorStop(0.68, 'rgba(0,0,0,0.05)');
      pGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(x, 0, 64, H);
    }

    // Fine woven cloth grain
    ctx.fillStyle = 'rgba(0,0,0,0.055)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1);
    }

    // Cycle 8: Couture Double Piping + Intricate Scalloped Victorian-Anime Lace Embroidery Hem!
    ctx.fillStyle = isStage ? '#fde047' : trimColor;
    ctx.fillRect(0, H - 36, W, 8);
    ctx.fillStyle = isStage ? '#ffffff' : 'rgba(255,255,255,0.72)';
    ctx.fillRect(0, H - 24, W, 4);

    // Delicate scalloped white-ivory lace embroidery border along bottom edge
    ctx.fillStyle = 'rgba(255, 250, 252, 0.88)';
    for (let x = 8; x < W; x += 16) {
      ctx.beginPath();
      ctx.arc(x, H - 10, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isStage ? '#fef08a' : base;
      ctx.beginPath();
      ctx.arc(x, H - 10, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 250, 252, 0.88)';
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    skirtTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Cycle 17 — 256x256 High-Fashion Sheer Satin Over-the-Knee Thigh-High Stockings + Scalloped Lace Cuff!
 * Mapped onto `MAT_THIGH` (`uv.y = 0` at knee -> `uv.y = 1` at upper hip; canvas y=0 is top/hip, y=255 is knee).
 */
export function getStockingLegTexture(
  stockingColor: string,
  skinColor: string,
  laceColor = '#fff1f2',
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `legV1|${stockingColor}|${skinColor}|${laceColor}`;
  const hit = legTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    const skinBase = new THREE.Color(skinColor).getStyle();
    const skinSoft = adjustHex(skinColor, 1.07);
    const isBareSkin = stockingColor.toLowerCase() === skinColor.toLowerCase();

    // 1. Upper thigh radiant porcelain skin zone (top 52% of thigh -> absolute territory!)
    const skinGrad = ctx.createLinearGradient(0, 0, W, 0);
    skinGrad.addColorStop(0.0, adjustHex(skinColor, 0.92));
    skinGrad.addColorStop(0.5, skinSoft);
    skinGrad.addColorStop(1.0, adjustHex(skinColor, 0.92));
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle rosy knee / inner-thigh porcelain blush
    const blushG = ctx.createRadialGradient(W * 0.5, H * 0.88, 6, W * 0.5, H * 0.88, 68);
    blushG.addColorStop(0, 'rgba(251, 113, 133, 0.22)');
    blushG.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = blushG;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);

    if (!isBareSkin) {
      // 2. Sheer silky over-the-knee stocking starting gracefully at mid-thigh (y = 122..256)!
      const cuffY = 124;
      const sheerMid = blendHex(stockingColor, skinBase, 0.28);
      const stGrad = ctx.createLinearGradient(0, 0, W, 0);
      stGrad.addColorStop(0.0, adjustHex(stockingColor, 0.72));
      stGrad.addColorStop(0.28, stockingColor);
      stGrad.addColorStop(0.5, sheerMid); // sheer silky center-front highlight!
      stGrad.addColorStop(0.72, stockingColor);
      stGrad.addColorStop(1.0, adjustHex(stockingColor, 0.72));
      ctx.fillStyle = stGrad;
      ctx.fillRect(0, cuffY, W, H - cuffY);

      // Soft satin thigh band shadow right above cuff
      const topShadow = ctx.createLinearGradient(0, cuffY - 10, 0, cuffY + 6);
      topShadow.addColorStop(0, 'rgba(130, 52, 72, 0)');
      topShadow.addColorStop(0.65, 'rgba(130, 52, 72, 0.22)');
      topShadow.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
      ctx.fillStyle = topShadow;
      ctx.fillRect(0, cuffY - 10, W, 16);

      // Delicate scalloped lace garter top border + tiny center satin ribbon accent!
      ctx.fillStyle = laceColor;
      ctx.globalAlpha = 0.88;
      for (let x = 8; x < W; x += 16) {
        ctx.beginPath();
        ctx.arc(x, cuffY + 2, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(0, cuffY + 4, W, 8);
      ctx.globalAlpha = 1.0;

      // Subtle rose-gold stripe piping beneath lace
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(0, cuffY + 13, W, 3);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    legTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a 512x512 wrapped UV Albedo texture for LatheGeometry torsos with rich
 * painted fabric fold AO shadows, under-collar shadows, stitched hems & tailoring!
 */
export type RareCosplayId =
  | 'none'
  | 'starlight_leotard'
  | 'idol_stage'
  | 'phantom_gala';

export function getTorsoTexture(
  style: CharacterStyle,
  clothesColor: string,
  isFeminine: boolean,
  cosplay: RareCosplayId = 'none',
  damageTier: 0 | 1 | 2 = 0,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `${style}|${clothesColor}|${isFeminine ? 'f' : 'm'}|${cosplay}|d${damageTier}`;
  const hit = torsoTexCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    const w = 256;
    const h = 256;

    const base = new THREE.Color(clothesColor).getStyle();
    const dark = adjustHex(clothesColor, 0.52);
    const midDark = adjustHex(clothesColor, 0.78);
    const light = adjustHex(clothesColor, 1.38);

    // 1. Base fabric fill + vertical AO & soft drape highlight
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, midDark);
    grad.addColorStop(0.18, base);
    grad.addColorStop(0.42, isFeminine ? adjustHex(clothesColor, 1.12) : base);
    grad.addColorStop(0.76, base);
    grad.addColorStop(1.0, dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle woven micro-grain
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }

    const fx = w * 0.5; // 128

    if (cosplay === 'starlight_leotard') {
      const leoGrad = ctx.createLinearGradient(0, 0, 0, h);
      leoGrad.addColorStop(0.0, '#ffe4d6');
      leoGrad.addColorStop(0.24, '#ffe4d6');
      leoGrad.addColorStop(0.28, '#be185d');
      leoGrad.addColorStop(0.65, '#881337');
      leoGrad.addColorStop(1.0, '#4c0519');
      ctx.fillStyle = leoGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 74);
      ctx.quadraticCurveTo(fx - 26, 56, fx, 82);
      ctx.quadraticCurveTo(fx + 26, 56, w, 74);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx - 18, 76);
      ctx.lineTo(fx - 12, h);
      ctx.moveTo(fx + 18, 76);
      ctx.lineTo(fx + 12, h);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      for (const [sx, sy] of [
        [fx, 98],
        [fx - 26, 118],
        [fx + 26, 118],
        [fx, 152],
        [fx, 198],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cosplay === 'idol_stage') {
      const idolGrad = ctx.createLinearGradient(0, 0, 0, h);
      idolGrad.addColorStop(0.0, '#fdf2f8');
      idolGrad.addColorStop(0.28, '#f472b6');
      idolGrad.addColorStop(0.75, '#db2777');
      idolGrad.addColorStop(1.0, '#9d174d');
      ctx.fillStyle = idolGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx - 16, 42, 32, h - 42);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      for (let ly = 72; ly < h - 16; ly += 26) {
        ctx.beginPath();
        ctx.moveTo(fx - 14, ly);
        ctx.lineTo(fx + 14, ly + 18);
        ctx.moveTo(fx + 14, ly);
        ctx.lineTo(fx - 14, ly + 18);
        ctx.stroke();
      }
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(fx, 56, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (cosplay === 'phantom_gala') {
      const galaGrad = ctx.createLinearGradient(0, 0, 0, h);
      galaGrad.addColorStop(0.0, '#3b0764');
      galaGrad.addColorStop(0.45, '#581c87');
      galaGrad.addColorStop(1.0, '#1e1b4b');
      ctx.fillStyle = galaGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(fx - 22, 16);
      ctx.lineTo(fx + 22, 16);
      ctx.lineTo(fx, 118);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx - 24, 16);
      ctx.lineTo(fx, 122);
      ctx.lineTo(fx + 24, 16);
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(fx - 22, 92, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'player') {
      // Upgraded Tailored Denim/Canvas Prisoner Jumpsuit with Stitching, Collar Flap, Pockets & #777 Tag!
      ctx.fillStyle = light;
      const stripeYs = [52, 102, 152, 202];
      for (const sy of stripeYs) {
        ctx.fillRect(0, sy, w, 14);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(0, sy + 14, w, 2);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(0, sy, w, 1.5);
        ctx.fillStyle = light;
      }
      // Tailored Dark Open Collar V-Neck + White Undershirt Tee
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(fx - 16, 10);
      ctx.lineTo(fx + 16, 10);
      ctx.lineTo(fx, 56);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fx - 18, 12);
      ctx.lineTo(fx, 58);
      ctx.lineTo(fx + 18, 12);
      ctx.stroke();

      // Reinforced Front Zipper Placket + Metallic Zipper Teeth + Pull Tab
      ctx.fillStyle = dark;
      ctx.fillRect(fx - 5, 56, 10, h - 56);
      ctx.fillStyle = '#cbd5e1';
      for (let zy = 62; zy < h - 8; zy += 7) {
        ctx.fillRect(fx - 1.5, zy, 3, 3.5);
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(fx - 3, 62, 6, 9);

      // Left Breast Utility Pocket + Flap Stitch
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2;
      ctx.strokeRect(fx - 38, 74, 24, 26);
      ctx.fillStyle = midDark;
      ctx.fillRect(fx - 39, 73, 26, 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(fx - 26, 78, 2, 0, Math.PI * 2);
      ctx.fill();

      // Right Chest Embroidered Prisoner ID Patch "#777"
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(fx + 14, 74, 30, 18);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(fx + 14, 74, 30, 18);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('#777', fx + 29, 87);
    } else if (style === 'guard' || style === 'warden') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(fx - 26, 14);
      ctx.lineTo(fx + 26, 14);
      ctx.lineTo(fx, 118);
      ctx.closePath();
      ctx.fill();

      // Crisp shirt collar V-shadow (actual necktie is rendered in 3D cloth so there is zero double-tie overlap!)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.moveTo(fx - 10, 18);
      ctx.lineTo(fx + 10, 18);
      ctx.lineTo(fx, 44);
      ctx.closePath();
      ctx.fill();

      // Lapel drop shadows for real depth!
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.moveTo(fx - 26, 16);
      ctx.lineTo(fx - 41, 41);
      ctx.lineTo(fx - 5, 130);
      ctx.lineTo(fx, 118);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx + 26, 16);
      ctx.lineTo(fx + 41, 41);
      ctx.lineTo(fx + 5, 130);
      ctx.lineTo(fx, 118);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(fx - 26, 14);
      ctx.lineTo(fx - 38, 38);
      ctx.lineTo(fx - 4, 126);
      ctx.lineTo(fx, 116);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx + 26, 14);
      ctx.lineTo(fx + 38, 38);
      ctx.lineTo(fx + 4, 126);
      ctx.lineTo(fx, 116);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = dark;
      ctx.fillRect(fx - 2, 118, 4, h - 118);
      ctx.fillStyle = '#eab308';
      for (const by of [146, 184, 220]) {
        ctx.beginPath();
        ctx.arc(fx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2;
      ctx.strokeRect(fx + 18, 92, 24, 24);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(fx - 28, 98, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.stroke();
    } else if (style === 'director') {
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.moveTo(fx - 24, 14);
      ctx.lineTo(fx + 24, 14);
      ctx.lineTo(fx, 128);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx - 26, 14);
      ctx.lineTo(fx, 130);
      ctx.lineTo(fx + 26, 14);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(159, 18, 57, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 22, 108);
      ctx.quadraticCurveTo(fx - 18, 175, fx - 24, h);
      ctx.moveTo(fx + 22, 108);
      ctx.quadraticCurveTo(fx + 18, 175, fx + 24, h);
      ctx.stroke();

      ctx.fillStyle = '#eab308';
      for (const by of [150, 186, 220]) {
        ctx.beginPath();
        ctx.arc(fx - 13, by, 4.5, 0, Math.PI * 2);
        ctx.arc(fx + 13, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(0, h - 24, w, 24);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, h - 26, w, 3);
    } else if (style === 'boss') {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(fx - 28, 36, 56, h - 36);
      ctx.strokeStyle = '#d6c5a3';
      ctx.lineWidth = 2;
      for (let y = 52; y < h; y += 18) {
        ctx.beginPath();
        ctx.moveTo(fx - 28, y);
        ctx.lineTo(fx + 28, y + 6);
        ctx.stroke();
      }
      ctx.fillStyle = dark;
      ctx.fillRect(fx - 34, 16, 8, h - 16);
      ctx.fillRect(fx + 26, 16, 8, h - 16);
    } else if (style === 'suit' || style === 'vip') {
      // Cycle 86: Sharp Tailored Men's Dark Pinstripe Secret-Agent / SP Suit!
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let px = 0; px < w; px += 12) {
        ctx.fillRect(px, 0, 1.5, h);
      }
      // Crisp Tailored White Dress Shirt V-Front
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(fx - 32, 14);
      ctx.lineTo(fx + 32, 14);
      ctx.lineTo(fx, 146);
      ctx.closePath();
      ctx.fill();
      // Sharp Sculpted Peak Suit Lapels (deep satin obsidian contrast!)
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.moveTo(fx - 32, 14);
      ctx.lineTo(fx - 50, 48);
      ctx.lineTo(fx - 35, 68);
      ctx.lineTo(fx - 43, 82);
      ctx.lineTo(fx, 152);
      ctx.lineTo(fx - 20, 88);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx + 32, 14);
      ctx.lineTo(fx + 50, 48);
      ctx.lineTo(fx + 35, 68);
      ctx.lineTo(fx + 43, 82);
      ctx.lineTo(fx, 152);
      ctx.lineTo(fx + 20, 88);
      ctx.closePath();
      ctx.fill();
      // Crisp Crimson / Gold Silk Pocket Square on left breast!
      ctx.fillStyle = style === 'vip' ? '#facc15' : '#e11d48';
      ctx.beginPath();
      ctx.moveTo(fx + 34, 88);
      ctx.lineTo(fx + 48, 74);
      ctx.lineTo(fx + 60, 88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(fx + 31, 88, 32, 6);
      // Metallic Tie Clip & Tailored Suit Buttons
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(fx - 9, 98, 18, 3.5);
      for (const by of [166, 200]) {
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(fx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(fx - 22, 14);
      ctx.lineTo(fx + 22, 14);
      ctx.lineTo(fx, 108);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(fx - 46, 10);
      ctx.lineTo(fx + 46, h - 10);
      ctx.stroke();
    }

    // Painted Soft Cloth Fold AO Shadows matching the Tangent Normal Map!
    ctx.strokeStyle = 'rgba(15, 10, 20, 0.16)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + side * 44, 70);
      ctx.quadraticCurveTo(fx + side * 34, 118, fx + side * 17, 164);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fx + side * 12, 198);
      ctx.quadraticCurveTo(fx + side * 34, 207, fx + side * 66, 200);
      ctx.stroke();
    }

    // Cycle 18: Couture Feminine Tailoring — Pearlescent Blouse Buttons, Lace Collar Trim & Corset Piping!
    if (isFeminine) {
      // Soft satin bust highlight & sculpted under-bust contour
      const bustSheen = ctx.createRadialGradient(fx, 90, 4, fx, 90, 44);
      bustSheen.addColorStop(0, 'rgba(255,250,252,0.28)');
      bustSheen.addColorStop(1, 'rgba(255,250,252,0)');
      ctx.fillStyle = bustSheen;
      ctx.fillRect(fx - 48, 52, 96, 72);

      const bustAo = ctx.createRadialGradient(fx, 134, 6, fx, 134, 44);
      bustAo.addColorStop(0, 'rgba(42,6,26,0.22)');
      bustAo.addColorStop(1, 'rgba(42,6,26,0)');
      ctx.fillStyle = bustAo;
      ctx.fillRect(fx - 48, 100, 96, 66);

      if (cosplay === 'none' && damageTier < 2) {
        // Delicate golden-ivory corset princess-seam embroidery darts framing the hourglass waist!
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
        ctx.lineWidth = 1.6;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(fx + side * 26, 126);
          ctx.quadraticCurveTo(fx + side * 18, 186, fx + side * 24, h - 18);
          ctx.stroke();
        }
        // Scalloped ivory lace trim along front V-neck blouse edge
        ctx.fillStyle = 'rgba(255, 250, 252, 0.84)';
        for (let step = 0; step <= 6; step++) {
          const tL = step / 6;
          const lx = fx - 24 * (1 - tL);
          const rx = fx + 24 * (1 - tL);
          const ly = 22 + tL * 92;
          ctx.beginPath();
          ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
          ctx.arc(rx, ly, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Pearlescent center-front decorative buttons with tiny gold rims
        for (const by of [144, 174, 204]) {
          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.arc(fx, by, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
    }

    // Under-collar & waist ambient occlusion
    const waistAo = ctx.createLinearGradient(0, h - 32, 0, h);
    waistAo.addColorStop(0, 'rgba(0,0,0,0)');
    waistAo.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = waistAo;
    ctx.fillRect(0, h - 32, w, 32);

    // Progressive Comedic Outfit Battle Wear (Tier 1 = Scuffed & Dusted, Tier 2 = Tattered & Patched!)
    if (damageTier >= 1) {
      for (const [sx, sy, sr] of [
        [fx - 26, 136, 26],
        [fx + 32, 182, 22],
        [24, 154, 24],
        [w - 28, 128, 20],
      ]) {
        const dg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
        dg.addColorStop(0, 'rgba(30, 22, 18, 0.42)');
        dg.addColorStop(1, 'rgba(30, 22, 18, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(fx - 36, 152);
      ctx.lineTo(fx - 18, 158);
      ctx.lineTo(fx - 26, 166);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    if (damageTier >= 2) {
      for (const [tx, ty, tw] of [
        [fx + 14, 124, 28],
        [fx - 22, 198, 32],
        [36, 98, 26],
        [w - 42, 178, 28],
      ]) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + tw * 0.45, ty - 6);
        ctx.lineTo(tx + tw, ty + 4);
        ctx.lineTo(tx + tw * 0.65, ty + 14);
        ctx.lineTo(tx + tw * 0.2, ty + 11);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(248,250,252,0.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(fx - 18, 108);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#f5efe0';
      ctx.fillRect(-14, -10, 28, 20);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-14, -10, 28, 20);
      ctx.restore();
    }

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    torsoTexCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}
