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

// Zero-allocation reusable typed-array buffers for spatial wall pre-filtering
const MAX_CANDIDATE_WALLS = 128;
const _candMinX = new Float32Array(MAX_CANDIDATE_WALLS);
const _candMaxX = new Float32Array(MAX_CANDIDATE_WALLS);
const _candMinZ = new Float32Array(MAX_CANDIDATE_WALLS);
const _candMaxZ = new Float32Array(MAX_CANDIDATE_WALLS);

interface VisionConeCache {
  ox: number;
  oz: number;
  rotY: number;
  maxRange: number;
  halfAngle: number;
  arenaHalfSize: number;
  isSneaking: boolean;
  cartX: number;
  cartZ: number;
  extraLen: number;
  extraSig: number;
  wallsRef: WallBox[] | null;
  geomRef: THREE.BufferGeometry | null;
}

/**
 * Updates a live vision cone mesh's vertices in-place so the cone clips to the exact
 * millimeter against walls, pillars, lockers, crates, low cover (when sneaking),
 * the pushable meal cart, and the arena perimeter! Zero heap allocations per frame.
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
  const effCartX = ignoreCart ? 9999 : cartX;
  const effCartZ = ignoreCart ? 9999 : cartZ;
  const extraLen = extraWalls ? extraWalls.length : 0;
  let extraSig = 0;
  if (extraWalls && extraLen > 0) {
    for (let ei = 0; ei < extraLen; ei++) {
      const ew = extraWalls[ei];
      extraSig += ew.x * 31.1 + ew.z * 17.3 + ew.w * 7.7 + ew.d * 3.1;
    }
  }

  // Skip redundant raycasting + GPU buffer upload when cone parameters are unchanged
  const cache = coneMesh.userData.__vcCache as VisionConeCache | undefined;
  if (
    cache &&
    cache.geomRef === geom &&
    cache.wallsRef === walls &&
    cache.arenaHalfSize === arenaHalfSize &&
    cache.isSneaking === isSneaking &&
    cache.extraLen === extraLen &&
    Math.abs(cache.extraSig - extraSig) < 1e-4 &&
    Math.abs(cache.ox - originX) < 0.005 &&
    Math.abs(cache.oz - originZ) < 0.005 &&
    Math.abs(cache.rotY - rotY) < 0.003 &&
    Math.abs(cache.maxRange - safeMaxRange) < 0.01 &&
    Math.abs(cache.halfAngle - halfAngle) < 0.003 &&
    Math.abs(cache.cartX - effCartX) < 0.02 &&
    Math.abs(cache.cartZ - effCartZ) < 0.02
  ) {
    return;
  }
  if (cache) {
    cache.ox = originX;
    cache.oz = originZ;
    cache.rotY = rotY;
    cache.maxRange = safeMaxRange;
    cache.halfAngle = halfAngle;
    cache.arenaHalfSize = arenaHalfSize;
    cache.isSneaking = isSneaking;
    cache.cartX = effCartX;
    cache.cartZ = effCartZ;
    cache.extraLen = extraLen;
    cache.extraSig = extraSig;
    cache.wallsRef = walls;
    cache.geomRef = geom;
  } else {
    coneMesh.userData.__vcCache = {
      ox: originX,
      oz: originZ,
      rotY,
      maxRange: safeMaxRange,
      halfAngle,
      arenaHalfSize,
      isSneaking,
      cartX: effCartX,
      cartZ: effCartZ,
      extraLen,
      extraSig,
      wallsRef: walls,
      geomRef: geom,
    } satisfies VisionConeCache;
  }

  const posArr = posAttr.array as Float32Array;
  const uvArr = uvAttr.array as Float32Array;
  const wallLen = walls.length;
  const bound = arenaHalfSize - 0.08;

  // Spatial AABB broad-phase pre-filter once per cone instead of testing all walls on all 21 rays
  const qMinX = originX - safeMaxRange;
  const qMaxX = originX + safeMaxRange;
  const qMinZ = originZ - safeMaxRange;
  const qMaxZ = originZ + safeMaxRange;
  let candCount = 0;

  for (let wi = 0; wi < wallLen; wi++) {
    const w = walls[wi];
    if (w.kind === 'bars') continue;
    if ((w.kind === 'table' || w.kind === 'desk') && !isSneaking) continue;
    const hw = w.w * 0.5;
    const hd = w.d * 0.5;
    const minX = w.x - hw;
    const maxX = w.x + hw;
    if (maxX < qMinX || minX > qMaxX) continue;
    const minZ = w.z - hd;
    const maxZ = w.z + hd;
    if (maxZ < qMinZ || minZ > qMaxZ) continue;
    if (candCount < MAX_CANDIDATE_WALLS) {
      _candMinX[candCount] = minX;
      _candMaxX[candCount] = maxX;
      _candMinZ[candCount] = minZ;
      _candMaxZ[candCount] = maxZ;
      candCount++;
    }
  }

  if (extraWalls && extraLen > 0) {
    for (let ei = 0; ei < extraLen; ei++) {
      const ew = extraWalls[ei];
      const hw = ew.w * 0.5;
      const hd = ew.d * 0.5;
      const minX = ew.x - hw;
      const maxX = ew.x + hw;
      if (maxX < qMinX || minX > qMaxX) continue;
      const minZ = ew.z - hd;
      const maxZ = ew.z + hd;
      if (maxZ < qMinZ || minZ > qMaxZ) continue;
      if (candCount < MAX_CANDIDATE_WALLS) {
        _candMinX[candCount] = minX;
        _candMaxX[candCount] = maxX;
        _candMinZ[candCount] = minZ;
        _candMaxZ[candCount] = maxZ;
        candCount++;
      }
    }
  }

  // Include pushable meal cart directly in candidate AABB list if within cone radius
  const cartDx = effCartX - originX;
  const cartDz = effCartZ - originZ;
  const cartLim = safeMaxRange + 1.8;
  if (
    !ignoreCart &&
    cartDx * cartDx + cartDz * cartDz < cartLim * cartLim &&
    candCount < MAX_CANDIDATE_WALLS
  ) {
    _candMinX[candCount] = effCartX - 1.02;
    _candMaxX[candCount] = effCartX + 1.02;
    _candMinZ[candCount] = effCartZ - 0.68;
    _candMaxZ[candCount] = effCartZ + 0.68;
    candCount++;
  }

  const invRayCount = 1 / rayCount;
  const invMaxRange = 1 / safeMaxRange;
  const fullAngle = halfAngle * 2;

  for (let i = 0; i <= rayCount; i++) {
    const frac = i * invRayCount;
    const localA = -halfAngle + frac * fullAngle;
    const localSin = Math.sin(localA);
    const localCos = Math.cos(localA);

    // Transform local direction (sin(localA), -cos(localA)) by group rotation Y = rotY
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

    // 2. Pre-filtered nearby walls, closed doors/shutters & meal cart (flat Float32Array loop)
    for (let ci = 0; ci < candCount; ci++) {
      const hit = raycastBoxDist(
        originX,
        originZ,
        dirX,
        dirZ,
        bestDist,
        _candMinX[ci],
        _candMaxX[ci],
        _candMinZ[ci],
        _candMaxZ[ci],
      );
      if (hit < bestDist) bestDist = hit;
    }

    const vi = (i + 1) * 3;
    posArr[vi] = localSin * bestDist;
    posArr[vi + 1] = 0;
    posArr[vi + 2] = -localCos * bestDist;

    const ui = (i + 1) * 2;
    uvArr[ui] = frac;
    const uvV = bestDist * invMaxRange;
    uvArr[ui + 1] = uvV < 0.05 ? 0.05 : uvV > 1.0 ? 1.0 : uvV;
  }

  posAttr.needsUpdate = true;
  uvAttr.needsUpdate = true;
}
