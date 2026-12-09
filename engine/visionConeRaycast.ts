/**
 * Milestone 2 / Sprint 2.2 — Real-Time Wall-Occluded Raycast Vision Cones (Zero-GC).
 *
 * Replaces static fan meshes (which bled straight through walls & pillars) with a
 * live raycasted stealth visibility polygon updated in-place every frame against:
 *   1. Arena perimeter walls
 *   2. All solid interior walls, pillars, lockers, and cargo crates
 *   3. Low cover tables & desks whenever the player is sneaking (crouching casts a real shadow!)
 *   4. The pushable Meal Cart (pushing the cart dynamically carves a live moving shadow!)
 *
 * Includes a custom procedural radial-fade + sonar scanline gradient texture so vision
 * cones read like high-craft stealth spotlights rather than flat solid triangles.
 */
import * as THREE from 'three';
import type {WallBox} from '../types';

export const VISION_RAY_COUNT = 20;

let sharedConeAlphaTex: THREE.CanvasTexture | null = null;

/**
 * Radial spotlight + subtle sonar sweep ring + crisp leading rim texture mapped via `uv.y = r / maxRange`.
 */
export function getVisionConeGradientTexture(): THREE.CanvasTexture {
  if (sharedConeAlphaTex) return sharedConeAlphaTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // Note: Canvas y=128 maps to UV v=0 (origin near guard feet); y=0 maps to UV v=1 (far edge)!
  const grad = ctx.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.68)');
  grad.addColorStop(0.78, 'rgba(255,255,255,0.34)');
  grad.addColorStop(0.95, 'rgba(255,255,255,0.72)'); // Crisp outer detection perimeter arc!
  grad.addColorStop(1.0, 'rgba(255,255,255,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);

  // Subtle stealth sonar range arcs along radial distance
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (const ry of [38, 72, 102]) {
    ctx.fillRect(0, ry, 64, 2);
  }

  // Soft side edge vignette (fades left & right cone borders gently)
  const edge = ctx.createLinearGradient(0, 0, 64, 0);
  edge.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  edge.addColorStop(0.06, 'rgba(255,255,255,0.35)');
  edge.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  edge.addColorStop(0.94, 'rgba(255,255,255,0.35)');
  edge.addColorStop(1.0, 'rgba(255,255,255,0.95)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 64, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  sharedConeAlphaTex = tex;
  return tex;
}

/**
 * Creates a pre-allocated indexed fan BufferGeometry with `rayCount + 2` vertices.
 * Vertex 0 is origin `(0, 0, 0)`; vertices `1..rayCount+1` are updated in-place every frame.
 */
export function createDynamicVisionConeGeometry(
  initialRange: number,
  halfAngle: number,
  rayCount = VISION_RAY_COUNT,
): THREE.BufferGeometry {
  const vertCount = rayCount + 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  // Origin vertex 0
  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;
  uvs[0] = 0.5;
  uvs[1] = 0.0;

  for (let i = 0; i <= rayCount; i++) {
    const frac = i / rayCount;
    const a = -halfAngle + frac * (halfAngle * 2);
    const vi = (i + 1) * 3;
    positions[vi] = Math.sin(a) * initialRange;
    positions[vi + 1] = 0;
    positions[vi + 2] = -Math.cos(a) * initialRange;

    const ui = (i + 1) * 2;
    uvs[ui] = frac;
    uvs[ui + 1] = 1.0;

    if (i < rayCount) {
      indices.push(0, i + 1, i + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const uvAttr = new THREE.BufferAttribute(uvs, 2);
  uvAttr.setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute('position', posAttr);
  geom.setAttribute('uv', uvAttr);
  geom.setIndex(indices);
  // Generous static bounding sphere so frustum culling never drops dynamically resized cones
  geom.boundingSphere = new THREE.Sphere(
    new THREE.Vector3(0, 0, -initialRange * 0.5),
    initialRange + 2,
  );
  return geom;
}

/**
 * Ultra-fast branch-minimized 2D slab ray-AABB distance test.
 * Returns hit distance in [0, maxDist] or `maxDist` if missed.
 */
function raycastBoxDist(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  maxDist: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): number {
  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < 1e-7) {
    if (ox < minX || ox > maxX) return maxDist;
  } else {
    const invX = 1 / dx;
    let t1 = (minX - ox) * invX;
    let t2 = (maxX - ox) * invX;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return maxDist;
  }

  if (Math.abs(dz) < 1e-7) {
    if (oz < minZ || oz > maxZ) return maxDist;
  } else {
    const invZ = 1 / dz;
    let t1 = (minZ - oz) * invZ;
    let t2 = (maxZ - oz) * invZ;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return maxDist;
  }

  return tMin >= 0 ? tMin : maxDist;
}

// Zero-GC reusable AABB pre-filter buffer (4 floats per box: minX, maxX, minZ, maxZ)
const MAX_FILTERED_BOXES = 96;
const filteredBoxBuf = new Float32Array(MAX_FILTERED_BOXES * 4);

interface ConeDirtyCache {
  ox: number;
  oz: number;
  rotY: number;
  maxRange: number;
  halfAngle: number;
  isSneaking: boolean;
  cartX: number;
  cartZ: number;
  extraHash: number;
  geom: THREE.BufferGeometry;
}
const coneCacheMap = new WeakMap<THREE.Mesh, ConeDirtyCache>();

function hashExtraWalls(extraWalls?: WallBox[]): number {
  if (!extraWalls || extraWalls.length === 0) return 0;
  let h = extraWalls.length * 131;
  for (let i = 0; i < extraWalls.length; i++) {
    const w = extraWalls[i];
    h = ((h << 5) - h + Math.round(w.x * 10) + Math.round(w.z * 10) * 31) | 0;
  }
  return h;
}

/**
 * Updates a live vision cone mesh's vertices in-place with:
 *   1. Per-cone dirty cache (skips raycast & GPU upload completely when stationary!)
 *   2. Cone-AABB pre-filtered flat Float32Array wall buffer (zero GC, avoids brute-force per-ray scan!)
 */
export function updateOccludedVisionCone(params: {
  coneMesh: THREE.Mesh;
  originX: number;
  originZ: number;
  rotY: number;
  maxRange: number;
  halfAngle: number;
  walls: WallBox[];
  extraWalls?: WallBox[];
  arenaHalfSize: number;
  isSneaking: boolean;
  cartX?: number;
  cartZ?: number;
  ignoreCart?: boolean;
}): void {
  const {
    coneMesh,
    originX,
    originZ,
    rotY,
    maxRange,
    halfAngle,
    walls,
    extraWalls,
    arenaHalfSize,
    isSneaking,
    cartX = 9999,
    cartZ = 9999,
    ignoreCart = false,
  } = params;

  const geom = coneMesh.geometry as THREE.BufferGeometry;
  const posAttr = geom.attributes.position as THREE.BufferAttribute | undefined;
  const uvAttr = geom.attributes.uv as THREE.BufferAttribute | undefined;
  if (!posAttr || !uvAttr) return;

  const rayCount = posAttr.count - 2;
  if (rayCount <= 0) return;

  const safeMaxRange = Math.max(0.5, maxRange);
  const extraHash = hashExtraWalls(extraWalls);
  const effCartX = ignoreCart ? 9999 : cartX;
  const effCartZ = ignoreCart ? 9999 : cartZ;

  // 1. Per-cone Dirty Cache check — skips all raycasts & GPU uploads when nothing changed!
  const prev = coneCacheMap.get(coneMesh);
  if (
    prev &&
    prev.geom === geom &&
    prev.isSneaking === isSneaking &&
    prev.extraHash === extraHash &&
    Math.abs(prev.ox - originX) < 0.015 &&
    Math.abs(prev.oz - originZ) < 0.015 &&
    Math.abs(prev.rotY - rotY) < 0.008 &&
    Math.abs(prev.maxRange - safeMaxRange) < 0.04 &&
    Math.abs(prev.halfAngle - halfAngle) < 0.008 &&
    Math.abs(prev.cartX - effCartX) < 0.04 &&
    Math.abs(prev.cartZ - effCartZ) < 0.04
  ) {
    return;
  }

  if (prev) {
    prev.ox = originX;
    prev.oz = originZ;
    prev.rotY = rotY;
    prev.maxRange = safeMaxRange;
    prev.halfAngle = halfAngle;
    prev.isSneaking = isSneaking;
    prev.cartX = effCartX;
    prev.cartZ = effCartZ;
    prev.extraHash = extraHash;
    prev.geom = geom;
  } else {
    coneCacheMap.set(coneMesh, {
      ox: originX,
      oz: originZ,
      rotY,
      maxRange: safeMaxRange,
      halfAngle,
      isSneaking,
      cartX: effCartX,
      cartZ: effCartZ,
      extraHash,
      geom,
    });
  }

  // 2. Pre-filter walls, closed doors/shutters & meal cart into flat Float32Array against cone AABB!
  const coneMinX = originX - safeMaxRange;
  const coneMaxX = originX + safeMaxRange;
  const coneMinZ = originZ - safeMaxRange;
  const coneMaxZ = originZ + safeMaxRange;
  let boxCount = 0;

  const wallLen = walls.length;
  for (let wi = 0; wi < wallLen && boxCount < MAX_FILTERED_BOXES; wi++) {
    const w = walls[wi];
    if (w.kind === 'bars') continue;
    if ((w.kind === 'table' || w.kind === 'desk') && !isSneaking) continue;
    const hw = w.w * 0.5;
    const hd = w.d * 0.5;
    const bMinX = w.x - hw;
    const bMaxX = w.x + hw;
    const bMinZ = w.z - hd;
    const bMaxZ = w.z + hd;
    if (
      bMaxX < coneMinX ||
      bMinX > coneMaxX ||
      bMaxZ < coneMinZ ||
      bMinZ > coneMaxZ
    ) {
      continue;
    }
    const bi = boxCount * 4;
    filteredBoxBuf[bi] = bMinX;
    filteredBoxBuf[bi + 1] = bMaxX;
    filteredBoxBuf[bi + 2] = bMinZ;
    filteredBoxBuf[bi + 3] = bMaxZ;
    boxCount += 1;
  }

  if (extraWalls && extraWalls.length > 0) {
    for (let ei = 0; ei < extraWalls.length && boxCount < MAX_FILTERED_BOXES; ei++) {
      const ew = extraWalls[ei];
      const hw = ew.w * 0.5;
      const hd = ew.d * 0.5;
      const bMinX = ew.x - hw;
      const bMaxX = ew.x + hw;
      const bMinZ = ew.z - hd;
      const bMaxZ = ew.z + hd;
      if (
        bMaxX < coneMinX ||
        bMinX > coneMaxX ||
        bMaxZ < coneMinZ ||
        bMinZ > coneMaxZ
      ) {
        continue;
      }
      const bi = boxCount * 4;
      filteredBoxBuf[bi] = bMinX;
      filteredBoxBuf[bi + 1] = bMaxX;
      filteredBoxBuf[bi + 2] = bMinZ;
      filteredBoxBuf[bi + 3] = bMaxZ;
      boxCount += 1;
    }
  }

  if (
    !ignoreCart &&
    boxCount < MAX_FILTERED_BOXES &&
    Math.abs(cartX - originX) < safeMaxRange + 1.2 &&
    Math.abs(cartZ - originZ) < safeMaxRange + 1.2
  ) {
    const bi = boxCount * 4;
    filteredBoxBuf[bi] = cartX - 1.02;
    filteredBoxBuf[bi + 1] = cartX + 1.02;
    filteredBoxBuf[bi + 2] = cartZ - 0.68;
    filteredBoxBuf[bi + 3] = cartZ + 0.68;
    boxCount += 1;
  }

  const posArr = posAttr.array as Float32Array;
  const uvArr = uvAttr.array as Float32Array;
  const bound = arenaHalfSize - 0.08;
  const flatLen = boxCount * 4;

  for (let i = 0; i <= rayCount; i++) {
    const frac = i / rayCount;
    const localA = -halfAngle + frac * (halfAngle * 2);
    const localSin = Math.sin(localA);
    const localCos = Math.cos(localA);

    const worldAngle = localA - rotY;
    const dirX = Math.sin(worldAngle);
    const dirZ = -Math.cos(worldAngle);

    let bestDist = safeMaxRange;

    // 1. Arena perimeter walls
    if (dirX > 1e-6) {
      const d = (bound - originX) / dirX;
      if (d >= 0 && d < bestDist) bestDist = d;
    } else if (dirX < -1e-6) {
      const d = (-bound - originX) / dirX;
      if (d >= 0 && d < bestDist) bestDist = d;
    }
    if (dirZ > 1e-6) {
      const d = (bound - originZ) / dirZ;
      if (d >= 0 && d < bestDist) bestDist = d;
    } else if (dirZ < -1e-6) {
      const d = (-bound - originZ) / dirZ;
      if (d >= 0 && d < bestDist) bestDist = d;
    }

    // 2. Pre-filtered AABB obstacles in flat Float32Array (cache-friendly inner loop!)
    for (let bi = 0; bi < flatLen; bi += 4) {
      const hit = raycastBoxDist(
        originX,
        originZ,
        dirX,
        dirZ,
        bestDist,
        filteredBoxBuf[bi],
        filteredBoxBuf[bi + 1],
        filteredBoxBuf[bi + 2],
        filteredBoxBuf[bi + 3],
      );
      if (hit < bestDist) bestDist = hit;
    }

    const vi = (i + 1) * 3;
    posArr[vi] = localSin * bestDist;
    posArr[vi + 1] = 0;
    posArr[vi + 2] = -localCos * bestDist;

    const ui = (i + 1) * 2;
    uvArr[ui] = frac;
    uvArr[ui + 1] = THREE.MathUtils.clamp(bestDist / safeMaxRange, 0.05, 1.0);
  }

  posAttr.needsUpdate = true;
  uvAttr.needsUpdate = true;
}
