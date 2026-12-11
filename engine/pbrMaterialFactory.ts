/**
 * Milestone 2 / Sprint 2.1 — Procedural PBR Material Factory (Cached Albedo + Sobel Tangent Normal + Roughness).
 *
 * Generates & caches rich tactile architectural PBR texture triplets once per floor theme
 * so every prison block, courtyard, luxury warden wing, airship deck, and EX stage
 * replaces flat single-color prototype boxes with high-craft surfaces at 60fps.
 */
import * as THREE from 'three';
import type {StageDefinition} from '../types';
import {LruDisposeCache} from './lruTextureCache';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalScale: [number, number];
  roughness: number;
  metalness: number;
}

const disposePbrSet = (set: PbrTextureSet) => {
  set.map.dispose();
  set.normalMap.dispose();
  set.roughnessMap.dispose();
};

// Bounded LRU GPU texture caches -> guarantees VRAM stays flat across all 20 Nights & Infinite Dungeon!
const floorPbrCache = new LruDisposeCache<PbrTextureSet>(6, disposePbrSet);
const wallPbrCache = new LruDisposeCache<PbrTextureSet>(6, disposePbrSet);
const propPbrCache = new LruDisposeCache<PbrTextureSet>(10, disposePbrSet);
let radialLightPoolTex: THREE.CanvasTexture | null = null;
let lightShaftGradTex: THREE.CanvasTexture | null = null;
const hazeTexCache = new LruDisposeCache<THREE.CanvasTexture>(8, (t) => t.dispose());

/** Deterministic PRNG so textures look organic & reproducible across reloads. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converts a grayscale heightfield canvas into a true Tangent-Space RGB Normal Map
 * using a 3x3 seamless wrapping Sobel operator.
 */
function buildNormalFromHeight(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  const W = heightCanvas.width;
  const H = heightCanvas.height;
  const sCtx = heightCanvas.getContext('2d');
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = W;
  dstCanvas.height = H;
  const dCtx = dstCanvas.getContext('2d');
  if (sCtx && dCtx) {
    const src = sCtx.getImageData(0, 0, W, H).data;
    const out = dCtx.createImageData(W, H);
    const dst = out.data;
    const sample = (x: number, y: number) => {
      const wx = ((x % W) + W) % W;
      const wy = ((y % H) + H) % H;
      return src[(wy * W + wx) * 4] / 255;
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
    dCtx.putImageData(out, 0, 0);
  }
  const tex = new THREE.CanvasTexture(dstCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function finalizeCanvasTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function addSurfaceNoise(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  alphaLight: number,
  alphaDark: number,
  maxSize = 3,
): void {
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * maxSize;
    if (rand() > 0.5) {
      ctx.fillStyle = `rgba(255,255,255,${(rand() * alphaLight).toFixed(3)})`;
    } else {
      ctx.fillStyle = `rgba(0,0,0,${(rand() * alphaDark).toFixed(3)})`;
    }
    ctx.fillRect(x, y, s, s);
  }
}

/**
 * 1. FLOOR PBR MATERIAL FACTORY (All 20 Stage Floor Families with Albedo + Normal + Roughness!)
 */
export function getFloorPbrSet(
  floorType: StageDefinition['floorType'],
): PbrTextureSet {
  const hit = floorPbrCache.get(floorType);
  if (hit) return hit;

  // Lightweight 256px tiled PBR (4x faster Sobel normal-map generation & 75% less VRAM!)
  const S = 256;
  const repeat = 7;
  const [aCan, aCtx] = makeCanvas(S);
  const [hCan, hCtx] = makeCanvas(S);
  const [rCan, rCtx] = makeCanvas(S);
  const rand = mulberry32(
    floorType.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17),
  );

  // Neutral defaults
  hCtx.fillStyle = '#c8c8c8';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, S, S);

  let roughness = 0.85;
  let metalness = 0.08;
  let normalStrength = 2.1;

  if (floorType === 'cellblock') {
    // 1. Poured Prison Concrete Slabs + Beveled Grout + Moisture Sheen + Oil Stains
    aCtx.fillStyle = '#384152';
    aCtx.fillRect(0, 0, S, S);
    const tiles = 4;
    const step = S / tiles;

    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        const tx = c * step;
        const ty = r * step;
        const tone = ((r + c) % 2 === 0 ? 5 : -4) + Math.floor((rand() - 0.5) * 14);
        // Subtle gradient across each poured slab
        const g = aCtx.createLinearGradient(tx, ty, tx + step, ty + step);
        g.addColorStop(0, `rgb(${64 + tone},${73 + tone},${90 + tone})`);
        g.addColorStop(1, `rgb(${54 + tone},${62 + tone},${78 + tone})`);
        aCtx.fillStyle = g;
        aCtx.fillRect(tx + 3, ty + 3, step - 6, step - 6);

        // Slab height & beveled rim
        hCtx.fillStyle = `rgb(${195 + tone},${195 + tone},${195 + tone})`;
        hCtx.fillRect(tx + 4, ty + 4, step - 8, step - 8);
        hCtx.strokeStyle = '#404040';
        hCtx.lineWidth = 5;
        hCtx.strokeRect(tx + 1, ty + 1, step - 2, step - 2);

        // Varied polished/scuffed concrete roughness per slab
        const rVal = 175 + Math.floor(rand() * 55);
        rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        rCtx.fillRect(tx + 3, ty + 3, step - 6, step - 6);
      }
    }

    // Subtle grime blotches & damp glossy puddles (catch warm sodium light beautifully!)
    for (let i = 0; i < 14; i++) {
      const gx = rand() * S;
      const gy = rand() * S;
      const gr = 18 + rand() * 44;
      const ag = aCtx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      ag.addColorStop(0, 'rgba(18, 24, 38, 0.24)');
      ag.addColorStop(1, 'rgba(18, 24, 38, 0)');
      aCtx.fillStyle = ag;
      aCtx.beginPath();
      aCtx.arc(gx, gy, gr, 0, Math.PI * 2);
      aCtx.fill();

      // Damp spots are smoother (darker roughness) so lamps glint across the prison floor!
      const rg = rCtx.createRadialGradient(gx, gy, 2, gx, gy, gr * 0.8);
      rg.addColorStop(0, 'rgba(65, 65, 65, 0.65)');
      rg.addColorStop(1, 'rgba(65, 65, 65, 0)');
      rCtx.fillStyle = rg;
      rCtx.beginPath();
      rCtx.arc(gx, gy, gr * 0.8, 0, Math.PI * 2);
      rCtx.fill();
    }

    // Crisp recessed expansion joints
    aCtx.strokeStyle = '#1f2634';
    aCtx.lineWidth = 4;
    for (let i = 0; i <= tiles; i++) {
      aCtx.beginPath();
      aCtx.moveTo(0, i * step);
      aCtx.lineTo(S, i * step);
      aCtx.stroke();
      aCtx.beginPath();
      aCtx.moveTo(i * step, 0);
      aCtx.lineTo(i * step, S);
      aCtx.stroke();
    }

    // Fine mineral grit on both albedo and height
    addSurfaceNoise(aCtx, S, rand, 1800, 0.06, 0.07, 2.5);
    addSurfaceNoise(hCtx, S, rand, 1500, 0.09, 0.09, 2.2);
    roughness = 0.78;
    metalness = 0.1;
    normalStrength = 2.4;
  } else if (floorType === 'courtyard') {
    // 2. Moonlit Courtyard Cobblestone & Slate Flagstones with Mossy Grout
    aCtx.fillStyle = '#1e2836';
    aCtx.fillRect(0, 0, S, S);
    hCtx.fillStyle = '#3a3a3a';
    hCtx.fillRect(0, 0, S, S);
    const rows = 8;
    const cols = 6;
    const rh = S / rows;
    const rw = S / cols;

    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (rw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * rw + off;
        const by = r * rh;
        const v = Math.floor((rand() - 0.5) * 26);
        const warm = rand() > 0.72 ? 8 : 0;
        aCtx.fillStyle = `rgb(${54 + v + warm},${68 + v},${84 + v})`;
        aCtx.beginPath();
        aCtx.roundRect(bx + 4, by + 4, rw - 8, rh - 8, 8);
        aCtx.fill();

        const hv = 175 + Math.floor(rand() * 55);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.beginPath();
        hCtx.roundRect(bx + 5, by + 5, rw - 10, rh - 10, 8);
        hCtx.fill();

        const rv = 135 + Math.floor(rand() * 80);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(bx + 4, by + 4, rw - 8, rh - 8);
      }
    }
    // Subtle moss flecks along stone seams
    for (let i = 0; i < 240; i++) {
      aCtx.fillStyle = `rgba(74, 222, 128, ${(0.06 + rand() * 0.14).toFixed(2)})`;
      aCtx.fillRect(rand() * S, rand() * S, 4 + rand() * 4, 3 + rand() * 4);
    }
    addSurfaceNoise(aCtx, S, rand, 1200, 0.05, 0.07, 2);
    addSurfaceNoise(hCtx, S, rand, 1200, 0.1, 0.1, 2);
    roughness = 0.76;
    metalness = 0.08;
    normalStrength = 2.8;
  } else if (
    floorType === 'warden' ||
    floorType === 'grand_library' ||
    floorType === 'orient_train' ||
    floorType === 'ferry'
  ) {
    // 3. Luxury Varnished Parquet / Mahogany Planks / Checkered Warden Wing
    const isWarden = floorType === 'warden';
    if (isWarden) {
      // Polished Noir Plum & Slate Marble Checkers with Brass Inlay Grout
      aCtx.fillStyle = '#251c2e';
      aCtx.fillRect(0, 0, S, S);
      const tiles = 4;
      const step = S / tiles;
      for (let r = 0; r < tiles; r++) {
        for (let c = 0; c < tiles; c++) {
          const light = (r + c) % 2 === 0;
          aCtx.fillStyle = light ? '#4e3f5c' : '#2d2238';
          aCtx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
          // Delicate marble veining
          aCtx.strokeStyle = light
            ? 'rgba(255,245,255,0.09)'
            : 'rgba(245,158,11,0.08)';
          aCtx.lineWidth = 2;
          aCtx.beginPath();
          aCtx.moveTo(c * step + rand() * step, r * step);
          aCtx.quadraticCurveTo(
            c * step + step * 0.5,
            r * step + step * 0.5,
            c * step + rand() * step,
            (r + 1) * step,
          );
          aCtx.stroke();

          hCtx.fillStyle = '#d8d8d8';
          hCtx.fillRect(c * step + 4, r * step + 4, step - 8, step - 8);
          hCtx.strokeStyle = '#505050';
          hCtx.lineWidth = 4;
          hCtx.strokeRect(c * step + 1, r * step + 1, step - 2, step - 2);

          rCtx.fillStyle = light ? '#7c7c7c' : '#969696';
          rCtx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        }
      }
      aCtx.strokeStyle = 'rgba(234, 179, 8, 0.42)';
      aCtx.lineWidth = 3;
      for (let i = 0; i <= tiles; i++) {
        aCtx.beginPath();
        aCtx.moveTo(0, i * step);
        aCtx.lineTo(S, i * step);
        aCtx.stroke();
        aCtx.beginPath();
        aCtx.moveTo(i * step, 0);
        aCtx.lineTo(i * step, S);
        aCtx.stroke();
      }
      roughness = 0.42;
      metalness = 0.18;
      normalStrength = 1.9;
    } else {
      // Rich Varnished Herringbone / Teak Wood Planks with Fiber Grain
      const isFerry = floorType === 'ferry';
      aCtx.fillStyle = isFerry ? '#4d331f' : '#3d2213';
      aCtx.fillRect(0, 0, S, S);
      const planks = 8;
      const ph = S / planks;
      for (let r = 0; r < planks; r++) {
        const y = r * ph;
        const offset = (r % 2) * (S * 0.35);
        for (let seg = -1; seg <= 2; seg++) {
          const px = seg * (S * 0.5) + offset;
          const pw = S * 0.5;
          const v = Math.floor((rand() - 0.5) * 20);
          aCtx.fillStyle = isFerry
            ? `rgb(${108 + v},${76 + v},${48 + v})`
            : `rgb(${94 + v},${54 + v},${32 + v})`;
          aCtx.fillRect(px + 2, y + 2, pw - 4, ph - 4);
          hCtx.fillStyle = '#cfcfcf';
          hCtx.fillRect(px + 3, y + 3, pw - 6, ph - 6);
          hCtx.strokeStyle = '#353535';
          hCtx.lineWidth = 3;
          hCtx.strokeRect(px + 1, y + 1, pw - 2, ph - 2);
          const rv = 115 + Math.floor(rand() * 45);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.fillRect(px + 2, y + 2, pw - 4, ph - 4);
        }
        // Horizontal wood grain streaks
        for (let g = 0; g < 10; g++) {
          const gy = y + 4 + rand() * (ph - 8);
          aCtx.fillStyle =
            g % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,180,0.07)';
          aCtx.fillRect(0, gy, S, 1.5);
          hCtx.fillStyle =
            g % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
          hCtx.fillRect(0, gy, S, 1.5);
        }
      }
      roughness = 0.56;
      metalness = 0.08;
      normalStrength = 2.0;
    }
  } else if (
    floorType === 'helipad' ||
    floorType === 'airship' ||
    floorType === 'clock_tower' ||
    floorType === 'space_station' ||
    floorType === 'lunar_base'
  ) {
    // 4. Industrial Riveted Steel / Asphalt Tarmac / Sci-Fi Hull Deck
    const isSpace = floorType === 'space_station' || floorType === 'lunar_base';
    const isClock = floorType === 'clock_tower';
    const isAirship = floorType === 'airship';
    aCtx.fillStyle = isSpace
      ? '#0e1730'
      : isClock
        ? '#2e1f12'
        : isAirship
          ? '#2a2042'
          : '#232a3a';
    aCtx.fillRect(0, 0, S, S);
    const tiles = 4;
    const step = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        const tx = c * step;
        const ty = r * step;
        const alt = (r + c) % 2 === 0 ? 10 : 0;
        aCtx.fillStyle = isSpace
          ? `rgb(${22 + alt},${34 + alt},${66 + alt})`
          : isClock
            ? `rgb(${68 + alt},${46 + alt},${24 + alt})`
            : isAirship
              ? `rgb(${56 + alt},${44 + alt},${84 + alt})`
              : `rgb(${40 + alt},${48 + alt},${64 + alt})`;
        aCtx.fillRect(tx + 3, ty + 3, step - 6, step - 6);

        hCtx.fillStyle = '#c8c8c8';
        hCtx.fillRect(tx + 4, ty + 4, step - 8, step - 8);
        hCtx.strokeStyle = '#303030';
        hCtx.lineWidth = 4;
        hCtx.strokeRect(tx + 1, ty + 1, step - 2, step - 2);

        // Corner industrial steel rivets!
        const rOff = 12;
        for (const [rx, ry] of [
          [tx + rOff, ty + rOff],
          [tx + step - rOff, ty + rOff],
          [tx + rOff, ty + step - rOff],
          [tx + step - rOff, ty + step - rOff],
        ]) {
          aCtx.fillStyle = isClock || isAirship ? '#eab308' : '#64748b';
          aCtx.beginPath();
          aCtx.arc(rx, ry, 4, 0, Math.PI * 2);
          aCtx.fill();
          hCtx.fillStyle = '#ffffff';
          hCtx.beginPath();
          hCtx.arc(rx, ry, 4.5, 0, Math.PI * 2);
          hCtx.fill();
        }
      }
    }
    if (isSpace) {
      aCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      aCtx.lineWidth = 3;
      for (let i = 0; i <= tiles; i++) {
        aCtx.beginPath();
        aCtx.moveTo(0, i * step);
        aCtx.lineTo(S, i * step);
        aCtx.stroke();
        aCtx.beginPath();
        aCtx.moveTo(i * step, 0);
        aCtx.lineTo(i * step, S);
        aCtx.stroke();
      }
    } else if (isClock) {
      aCtx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      aCtx.lineWidth = 5;
      aCtx.beginPath();
      aCtx.arc(S * 0.5, S * 0.5, S * 0.34, 0, Math.PI * 2);
      aCtx.stroke();
    }
    addSurfaceNoise(aCtx, S, rand, 1200, 0.05, 0.06, 2);
    addSurfaceNoise(hCtx, S, rand, 900, 0.08, 0.08, 2);
    roughness = floorType === 'helipad' ? 0.82 : 0.48;
    metalness = floorType === 'helipad' ? 0.14 : 0.45;
    normalStrength = 2.4;
  } else {
    // 5. Thematic EX Floors (Ice Castle, Museum, Undersea, Sakura Spa, Ninja Mansion, Jungle, Pyramid, Sweets, Circus)
    const paletteMap: Record<string, [string, string, string, number, number]> = {
      ice_castle: ['#264c7a', '#35669c', 'rgba(186,230,253,0.45)', 0.25, 0.25],
      museum: ['#1b132b', '#2e2047', 'rgba(250,204,21,0.45)', 0.34, 0.22],
      undersea_dome: ['#0a3859', '#11527d', 'rgba(103,232,249,0.48)', 0.32, 0.18],
      sakura_spa: ['#5e4330', '#7a583e', 'rgba(249,168,212,0.35)', 0.68, 0.06],
      ninja_mansion: ['#657343', '#7a8a54', '#7f1d1d', 0.82, 0.04],
      sky_jungle: ['#163d2d', '#1f523c', 'rgba(134,239,172,0.32)', 0.78, 0.06],
      gold_pyramid: ['#9c6e34', '#b88642', 'rgba(250,204,21,0.48)', 0.74, 0.14],
      sweets_factory: ['#6b2e43', '#9d3b63', 'rgba(254,240,138,0.42)', 0.46, 0.1],
      circus_tent: ['#581c2c', '#881c24', 'rgba(250,204,21,0.52)', 0.7, 0.08],
    };
    const [c1, c2, grout, rVal, mVal] = paletteMap[floorType] ?? [
      '#384152',
      '#465066',
      '#1e293b',
      0.78,
      0.08,
    ];
    aCtx.fillStyle = c1;
    aCtx.fillRect(0, 0, S, S);
    const tiles = 4;
    const step = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        aCtx.fillStyle = (r + c) % 2 === 0 ? c2 : c1;
        aCtx.fillRect(c * step + 4, r * step + 4, step - 8, step - 8);
        hCtx.fillStyle = '#d4d4d4';
        hCtx.fillRect(c * step + 4, r * step + 4, step - 8, step - 8);
        hCtx.strokeStyle = '#3a3a3a';
        hCtx.lineWidth = 5;
        hCtx.strokeRect(c * step + 1, r * step + 1, step - 2, step - 2);
      }
    }
    aCtx.strokeStyle = grout;
    aCtx.lineWidth = 4;
    for (let i = 0; i <= tiles; i++) {
      aCtx.beginPath();
      aCtx.moveTo(0, i * step);
      aCtx.lineTo(S, i * step);
      aCtx.stroke();
      aCtx.beginPath();
      aCtx.moveTo(i * step, 0);
      aCtx.lineTo(i * step, S);
      aCtx.stroke();
    }
    addSurfaceNoise(aCtx, S, rand, 1200, 0.06, 0.07, 2.5);
    addSurfaceNoise(hCtx, S, rand, 1000, 0.08, 0.08, 2);
    roughness = rVal;
    metalness = mVal;
    normalStrength = 2.2;
  }

  const result: PbrTextureSet = {
    map: finalizeCanvasTex(aCan, repeat, repeat, true),
    normalMap: buildNormalFromHeight(hCan, normalStrength, repeat, repeat),
    roughnessMap: finalizeCanvasTex(rCan, repeat, repeat, false),
    normalScale: [0.85, 0.85],
    roughness,
    metalness,
  };
  floorPbrCache.set(floorType, result);
  return result;
}

/**
 * 2. WALL PBR MATERIAL FACTORY (Theme-matched Masonry / Wood Panel / Riveted Hull!)
 */
export function getWallPbrSet(
  floorType: StageDefinition['floorType'],
): PbrTextureSet {
  const family =
    floorType === 'warden' ||
    floorType === 'grand_library' ||
    floorType === 'orient_train'
      ? 'luxury_wood'
      : floorType === 'airship' ||
          floorType === 'space_station' ||
          floorType === 'lunar_base' ||
          floorType === 'clock_tower' ||
          floorType === 'ferry' ||
          floorType === 'undersea_dome'
        ? 'steel_hull'
        : floorType === 'gold_pyramid' ||
            floorType === 'sakura_spa' ||
            floorType === 'ninja_mansion'
          ? 'warm_stone'
          : floorType === 'ice_castle'
            ? 'frost_stone'
            : 'prison_masonry';

  const hit = wallPbrCache.get(family);
  if (hit) return hit;

  const S = 256;
  const [aCan, aCtx] = makeCanvas(S);
  const [hCan, hCtx] = makeCanvas(S);
  const [rCan, rCtx] = makeCanvas(S);
  const rand = mulberry32(family.length * 911 + family.charCodeAt(0) * 17);

  hCtx.fillStyle = '#c0c0c0';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#d0d0d0';
  rCtx.fillRect(0, 0, S, S);

  let roughness = 0.86;
  let metalness = 0.08;

  if (family === 'luxury_wood') {
    // Rich Mahogany Wainscot Wall Paneling with Carved Molded Frames
    aCtx.fillStyle = '#472226';
    aCtx.fillRect(0, 0, S, S);
    for (let c = 0; c < 2; c++) {
      const px = c * 128 + 10;
      aCtx.fillStyle = '#5c2d32';
      aCtx.fillRect(px, 14, 108, S - 28);
      aCtx.strokeStyle = '#d97706';
      aCtx.lineWidth = 3;
      aCtx.strokeRect(px + 8, 24, 92, S - 48);
      hCtx.fillStyle = '#ececec';
      hCtx.fillRect(px, 14, 108, S - 28);
      hCtx.strokeStyle = '#383838';
      hCtx.lineWidth = 5;
      hCtx.strokeRect(px + 8, 24, 92, S - 48);
    }
    addSurfaceNoise(aCtx, S, rand, 600, 0.04, 0.06, 2);
    roughness = 0.58;
    metalness = 0.14;
  } else if (family === 'steel_hull') {
    // Brushed Riveted Industrial Hull Panels
    aCtx.fillStyle = '#253145';
    aCtx.fillRect(0, 0, S, S);
    const step = 128;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const px = c * step;
        const py = r * step;
        aCtx.fillStyle = (r + c) % 2 === 0 ? '#334155' : '#2a364a';
        aCtx.fillRect(px + 3, py + 3, step - 6, step - 6);
        hCtx.fillStyle = '#d8d8d8';
        hCtx.fillRect(px + 4, py + 4, step - 8, step - 8);
        hCtx.strokeStyle = '#202020';
        hCtx.lineWidth = 4;
        hCtx.strokeRect(px + 1, py + 1, step - 2, step - 2);
        // Rivet line
        for (const [rx, ry] of [
          [px + 12, py + 12],
          [px + step - 12, py + 12],
          [px + 12, py + step - 12],
          [px + step - 12, py + step - 12],
        ]) {
          aCtx.fillStyle = '#94a3b8';
          aCtx.beginPath();
          aCtx.arc(rx, ry, 3.5, 0, Math.PI * 2);
          aCtx.fill();
          hCtx.fillStyle = '#ffffff';
          hCtx.beginPath();
          hCtx.arc(rx, ry, 4, 0, Math.PI * 2);
          hCtx.fill();
        }
      }
    }
    roughness = 0.45;
    metalness = 0.52;
  } else {
    // High-Detail 512px Prison Cinderblock Masonry with Beveled Brick Faces, Chipped Edges & Damp Weathering!
    const isWarm = family === 'warm_stone';
    const isFrost = family === 'frost_stone';
    aCtx.fillStyle = isWarm ? '#43301f' : isFrost ? '#162d4a' : '#1f2634';
    aCtx.fillRect(0, 0, S, S);
    hCtx.fillStyle = '#2d2d2d';
    hCtx.fillRect(0, 0, S, S);

    const rows = 10;
    const cols = 5;
    const rh = S / rows;
    const rw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (rw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * rw + off;
        const by = r * rh;
        const v = Math.floor((rand() - 0.5) * 24);
        const bg = aCtx.createLinearGradient(bx, by, bx, by + rh);
        const rBase = isWarm ? 132 + v : isFrost ? 72 + v : 82 + v;
        const gBase = isWarm ? 102 + v : isFrost ? 112 + v : 94 + v;
        const bBase = isWarm ? 68 + v : isFrost ? 152 + v : 114 + v;
        bg.addColorStop(0, `rgb(${rBase + 10},${gBase + 10},${bBase + 12})`);
        bg.addColorStop(0.5, `rgb(${rBase},${gBase},${bBase})`);
        bg.addColorStop(1, `rgb(${rBase - 14},${gBase - 14},${bBase - 14})`);
        aCtx.fillStyle = bg;
        aCtx.fillRect(bx + 4, by + 4, rw - 8, rh - 8);

        // Crisp top-edge stone bevel highlight
        aCtx.fillStyle = 'rgba(255,255,255,0.08)';
        aCtx.fillRect(bx + 5, by + 4, rw - 10, 3);

        const hv = 175 + Math.floor(rand() * 48);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.fillRect(bx + 5, by + 5, rw - 10, rh - 10);

        const rv = 185 + Math.floor(rand() * 55);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(bx + 4, by + 4, rw - 8, rh - 8);
      }
    }
    // Lower damp grime & water-streak weathering along bottom of wall
    const grime = aCtx.createLinearGradient(0, S * 0.58, 0, S);
    grime.addColorStop(0, 'rgba(8,12,22,0)');
    grime.addColorStop(1, 'rgba(8,12,22,0.42)');
    aCtx.fillStyle = grime;
    aCtx.fillRect(0, S * 0.58, S, S * 0.42);

    addSurfaceNoise(aCtx, S, rand, 2400, 0.06, 0.09, 2.5);
    addSurfaceNoise(hCtx, S, rand, 2200, 0.11, 0.11, 2.4);
    roughness = isFrost ? 0.42 : 0.86;
    metalness = isFrost ? 0.2 : 0.06;
  }

  const result: PbrTextureSet = {
    map: finalizeCanvasTex(aCan, 2, 1.5, true),
    normalMap: buildNormalFromHeight(hCan, 2.5, 2, 1.5),
    roughnessMap: finalizeCanvasTex(rCan, 2, 1.5, false),
    normalScale: [0.9, 0.9],
    roughness,
    metalness,
  };
  wallPbrCache.set(family, result);
  return result;
}

/**
 * 3. PROP PBR MATERIAL FACTORY (Wood Grain / Stamped Locker Steel / Cargo Crate / Velvet Carpet)
 */
export function getPropPbrSet(
  kind:
    | 'wood'
    | 'locker_steel'
    | 'crate'
    | 'carpet'
    | 'caution_header'
    | 'duct_metal',
): PbrTextureSet {
  const hit = propPbrCache.get(kind);
  if (hit) return hit;

  const S = 256;
  const [aCan, aCtx] = makeCanvas(S);
  const [hCan, hCtx] = makeCanvas(S);
  const [rCan, rCtx] = makeCanvas(S);
  const rand = mulberry32(kind.charCodeAt(0) * 131 + kind.length * 37);

  hCtx.fillStyle = '#c8c8c8';
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, S, S);

  let roughness = 0.72;
  let metalness = 0.1;

  if (kind === 'wood') {
    aCtx.fillStyle = '#8b5a36';
    aCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 3) {
      const shade = Math.sin(y * 0.14) * 12 + (rand() - 0.5) * 10;
      aCtx.fillStyle = `rgb(${Math.round(138 + shade)},${Math.round(90 + shade * 0.7)},${Math.round(54 + shade * 0.5)})`;
      aCtx.fillRect(0, y, S, 3);
      const hv = Math.round(180 + shade * 2.2);
      hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hCtx.fillRect(0, y, S, 3);
    }
    roughness = 0.62;
    metalness = 0.04;
  } else if (kind === 'locker_steel') {
    aCtx.fillStyle = '#475569';
    aCtx.fillRect(0, 0, S, S);
    // Double locker door split seam
    aCtx.fillStyle = '#1e293b';
    aCtx.fillRect(S * 0.5 - 3, 8, 6, S - 16);
    hCtx.fillStyle = '#252525';
    hCtx.fillRect(S * 0.5 - 3, 8, 6, S - 16);
    // Louver ventilation slots at top & bottom of each door
    for (const doorX of [24, 152]) {
      for (let slot = 0; slot < 5; slot++) {
        const sy = 36 + slot * 14;
        aCtx.fillStyle = '#1e293b';
        aCtx.fillRect(doorX, sy, 80, 6);
        hCtx.fillStyle = '#202020';
        hCtx.fillRect(doorX, sy, 80, 6);
        hCtx.fillStyle = '#ffffff';
        hCtx.fillRect(doorX, sy + 6, 80, 3);
      }
      // Door frame outline
      aCtx.strokeStyle = '#334155';
      aCtx.lineWidth = 4;
      aCtx.strokeRect(doorX - 12, 12, 104, S - 24);
    }
    addSurfaceNoise(aCtx, S, rand, 600, 0.04, 0.05, 2);
    roughness = 0.44;
    metalness = 0.56;
  } else if (kind === 'crate') {
    aCtx.fillStyle = '#a16207';
    aCtx.fillRect(0, 0, S, S);
    // Horizontal cargo slats + heavy outer timber frame + diagonal cross brace
    for (let r = 0; r < 6; r++) {
      const y = r * (S / 6);
      const v = Math.floor((rand() - 0.5) * 18);
      aCtx.fillStyle = `rgb(${164 + v},${106 + v},${32 + v})`;
      aCtx.fillRect(14, y + 3, S - 28, S / 6 - 6);
      hCtx.fillStyle = '#a8a8a8';
      hCtx.fillRect(14, y + 3, S - 28, S / 6 - 6);
    }
    // Raised outer border planks & diagonal brace
    aCtx.strokeStyle = '#78350f';
    aCtx.lineWidth = 26;
    aCtx.strokeRect(13, 13, S - 26, S - 26);
    aCtx.beginPath();
    aCtx.moveTo(22, 22);
    aCtx.lineTo(S - 22, S - 22);
    aCtx.stroke();

    hCtx.strokeStyle = '#f0f0f0';
    hCtx.lineWidth = 24;
    hCtx.strokeRect(13, 13, S - 26, S - 26);
    hCtx.beginPath();
    hCtx.moveTo(22, 22);
    hCtx.lineTo(S - 22, S - 22);
    hCtx.stroke();

    roughness = 0.84;
    metalness = 0.06;
  } else if (kind === 'caution_header') {
    // Weathered Industrial Black-and-Amber Caution Chevron Plate with Corner Rivets!
    aCtx.fillStyle = '#d97706';
    aCtx.fillRect(0, 0, S, S);
    aCtx.fillStyle = '#18181b';
    for (let x = -S; x < S * 2; x += 64) {
      aCtx.beginPath();
      aCtx.moveTo(x, 0);
      aCtx.lineTo(x + 30, 0);
      aCtx.lineTo(x - 34, S);
      aCtx.lineTo(x - 64, S);
      aCtx.closePath();
      aCtx.fill();
    }
    // Top & bottom dark steel frame trim + metallic bolts
    aCtx.fillStyle = '#1e293b';
    aCtx.fillRect(0, 0, S, 24);
    aCtx.fillRect(0, S - 24, S, 24);
    hCtx.fillStyle = '#d8d8d8';
    hCtx.fillRect(0, 0, S, S);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 24, S, S - 48);
    for (let bx = 24; bx < S; bx += 64) {
      for (const by of [12, S - 12]) {
        aCtx.fillStyle = '#94a3b8';
        aCtx.beginPath();
        aCtx.arc(bx, by, 5, 0, Math.PI * 2);
        aCtx.fill();
        hCtx.fillStyle = '#ffffff';
        hCtx.beginPath();
        hCtx.arc(bx, by, 6, 0, Math.PI * 2);
        hCtx.fill();
      }
    }
    addSurfaceNoise(aCtx, S, rand, 1400, 0.08, 0.12, 3);
    roughness = 0.48;
    metalness = 0.48;
  } else if (kind === 'duct_metal') {
    // Galvanized Brushed Sheet-Metal Vent Duct with Cross-Broken Seams & Rivets!
    aCtx.fillStyle = '#475569';
    aCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 2) {
      const shade = Math.sin(y * 0.25) * 6 + (rand() - 0.5) * 8;
      aCtx.fillStyle = `rgb(${Math.round(78 + shade)},${Math.round(92 + shade)},${Math.round(112 + shade)})`;
      aCtx.fillRect(0, y, S, 2);
    }
    // Cross-broken diagonal crease & bolted seam frame
    aCtx.strokeStyle = 'rgba(255,255,255,0.14)';
    aCtx.lineWidth = 4;
    aCtx.beginPath();
    aCtx.moveTo(0, 0);
    aCtx.lineTo(S, S);
    aCtx.moveTo(S, 0);
    aCtx.lineTo(0, S);
    aCtx.stroke();
    aCtx.strokeStyle = '#1e293b';
    aCtx.lineWidth = 10;
    aCtx.strokeRect(5, 5, S - 10, S - 10);

    hCtx.strokeStyle = '#ffffff';
    hCtx.lineWidth = 6;
    hCtx.beginPath();
    hCtx.moveTo(0, 0);
    hCtx.lineTo(S, S);
    hCtx.moveTo(S, 0);
    hCtx.lineTo(0, S);
    hCtx.stroke();
    hCtx.strokeStyle = '#242424';
    hCtx.lineWidth = 10;
    hCtx.strokeRect(5, 5, S - 10, S - 10);

    roughness = 0.36;
    metalness = 0.74;
  } else {
    // Plush Crimson Velvet Carpet Runner with Woven Pile & Gold Damask Border
    aCtx.fillStyle = '#881337';
    aCtx.fillRect(0, 0, S, S);
    aCtx.fillStyle = '#eab308';
    aCtx.fillRect(12, 0, 12, S);
    aCtx.fillRect(S - 24, 0, 12, S);
    aCtx.fillStyle = '#fde047';
    aCtx.fillRect(28, 0, 4, S);
    aCtx.fillRect(S - 32, 0, 4, S);
    addSurfaceNoise(aCtx, S, rand, 1800, 0.06, 0.08, 2);
    addSurfaceNoise(hCtx, S, rand, 1400, 0.12, 0.12, 2);
    roughness = 0.92;
    metalness = 0.04;
  }

  const result: PbrTextureSet = {
    map: finalizeCanvasTex(aCan, 1, 1, true),
    normalMap: buildNormalFromHeight(hCan, 2.2, 1, 1),
    roughnessMap: finalizeCanvasTex(rCan, 1, 1, false),
    normalScale: [0.85, 0.85],
    roughness,
    metalness,
  };
  propPbrCache.set(kind, result);
  return result;
}

/**
 * 4. VOLUMETRIC LIGHT POOL & LIGHT SHAFT GRADIENT TEXTURES (Sprint 2.3 Atmosphere!)
 */
export function getRadialLightPoolTexture(): THREE.CanvasTexture {
  if (radialLightPoolTex) return radialLightPoolTex;
  const [c, ctx] = makeCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255, 240, 195, 0.92)');
  g.addColorStop(0.35, 'rgba(255, 210, 130, 0.45)');
  g.addColorStop(0.75, 'rgba(255, 180, 90, 0.12)');
  g.addColorStop(1.0, 'rgba(255, 180, 90, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  radialLightPoolTex = new THREE.CanvasTexture(c);
  radialLightPoolTex.needsUpdate = true;
  return radialLightPoolTex;
}

export function getLightShaftGradientTexture(): THREE.CanvasTexture {
  if (lightShaftGradTex) return lightShaftGradTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, 'rgba(255, 236, 185, 0.65)');
  g.addColorStop(0.28, 'rgba(255, 214, 145, 0.28)');
  g.addColorStop(0.82, 'rgba(255, 196, 110, 0.06)');
  g.addColorStop(1.0, 'rgba(255, 196, 110, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 128);
  lightShaftGradTex = new THREE.CanvasTexture(c);
  lightShaftGradTex.needsUpdate = true;
  return lightShaftGradTex;
}

let horizonHazeAlphaTex: THREE.CanvasTexture | null = null;

/**
 * Single cached white-alpha horizon haze gradient texture (`v7.28`).
 * Tint dynamically via `<meshBasicMaterial color={hexColor} />` -> ZERO texture allocations
 * or GPU stalls when Blackout / Fever / Golden Time / Weather changes!
 */
export function getHorizonHazeTexture(_hexColor?: string): THREE.CanvasTexture {
  if (horizonHazeAlphaTex) return horizonHazeAlphaTex;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.96)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.48)');
  grad.addColorStop(0.85, 'rgba(255,255,255,0.0)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  horizonHazeAlphaTex = tex;
  return tex;
}
