/**
 * Milestone 0 / Sprint 0.1 — Items #5 & #6
 * Pure Spatial Geometry, Line-of-Sight, Mirror Stage Transform & Vision Sensors.
 * Decoupled from React / R3F so Milestone 2 can plug in raycast occluded cones cleanly.
 */
import * as THREE from 'three';
import type {
  DogSpec,
  Lang,
  NpcRole,
  NpcSpec,
  StageDefinition,
  WallBox,
  WeatherPreset,
} from '../types';
import type {RuntimeNpc} from './simTypes';

export function isFriendlyNpcRole(role: NpcRole): boolean {
  return (
    role === 'informant' ||
    role === 'magician' ||
    role === 'junior_reporter' ||
    role === 'radio_dj' ||
    role === 'gossip_chef' ||
    role === 'hacker_inmate' ||
    role === 'detective_inmate' ||
    role === 'poet_inmate' ||
    role === 'tv_anchor' ||
    role === 'fortune_teller' ||
    role === 'acrobat_inmate' ||
    role === 'camera_mechanic' ||
    role === 'weather_caster'
  );
}

export function npcDisplayName(spec: NpcSpec, lang: Lang): string {
  return lang === 'en' ? spec.nameEn : spec.name;
}

export function dogDisplayName(spec: DogSpec, lang: Lang): string {
  return lang === 'en' ? spec.nameEn : spec.name;
}

export function segmentIntersectsBox(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-8) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  if (!clip(-dx, ax - minX)) return false;
  if (!clip(dx, maxX - ax)) return false;
  if (!clip(-dz, az - minZ)) return false;
  if (!clip(dz, maxZ - az)) return false;
  return t0 <= t1;
}

/**
 * Exact slab ray-segment intersection against an XZ AABB.
 * Returns normalized entry distance t in [0, 1] or null if no hit.
 */
function segmentBoxHitT(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): number | null {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-8) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  if (!clip(-dx, ax - minX)) return null;
  if (!clip(dx, maxX - ax)) return null;
  if (!clip(-dz, az - minZ)) return null;
  if (!clip(dz, maxZ - az)) return null;
  if (t0 > t1) return null;
  return t0;
}

/**
 * Analytical Camera Spring-Arm Wall-Collision Raycast (Sprint 1.4):
 * Casts from player shoulder/head pivot (ax, az) to desired camera eye (bx, bz)
 * against tall walls & arena perimeter with a lens cushion pad so the camera
 * NEVER clips inside or behind walls! Returns clamped hit fraction in [0.16, 1.0].
 */
function castSingleCameraRay(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  walls: WallBox[],
  arenaHalfSize: number,
  lensPad: number,
  inCrawlCover: boolean,
): number {
  let bestT = 1.0;

  // 1. Arena boundary wall clamp
  const bound = Math.max(4, arenaHalfSize - lensPad - 0.15);
  const dx = bx - ax;
  const dz = bz - az;
  if (Math.abs(dx) > 1e-5) {
    if (bx > bound) {
      const t = (bound - ax) / dx;
      if (t >= 0 && t < bestT) bestT = t;
    } else if (bx < -bound) {
      const t = (-bound - ax) / dx;
      if (t >= 0 && t < bestT) bestT = t;
    }
  }
  if (Math.abs(dz) > 1e-5) {
    if (bz > bound) {
      const t = (bound - az) / dz;
      if (t >= 0 && t < bestT) bestT = t;
    } else if (bz < -bound) {
      const t = (-bound - az) / dz;
      if (t >= 0 && t < bestT) bestT = t;
    }
  }

  // 2. Interior tall walls, pillars & lockers (ignore low tables/desks, bars & active crawl_duct tunnel mouth!)
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind === 'bars' || w.kind === 'table' || w.kind === 'desk') continue;
    if (inCrawlCover && w.kind === 'crawl_duct') continue;
    if (w.h < 1.4) continue;
    const hw = w.w * 0.5 + lensPad;
    const hd = w.d * 0.5 + lensPad;
    const hitT = segmentBoxHitT(
      ax,
      az,
      bx,
      bz,
      w.x - hw,
      w.x + hw,
      w.z - hd,
      w.z + hd,
    );
    if (hitT !== null && hitT > 0.02 && hitT < bestT) {
      bestT = hitT;
    }
  }

  return bestT;
}

/**
 * Camera Cycle 1 — 3-Ray Frustum Whisker Spring-Arm Wall-Collision Raycast:
 * Casts center + left/right lens-width whiskers (±0.24m perpendicular) so frustum
 * corners NEVER clip inside or behind walls & lockers!
 */
export function raycastCameraSpringArm(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  walls: WallBox[],
  arenaHalfSize: number,
  lensPad = 0.36,
  inCrawlCover = false,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  let bestT = castSingleCameraRay(
    ax,
    az,
    bx,
    bz,
    walls,
    arenaHalfSize,
    lensPad,
    inCrawlCover,
  );
  if (len > 0.35) {
    const perpX = (-dz / len) * (inCrawlCover ? 0.16 : 0.24);
    const perpZ = (dx / len) * (inCrawlCover ? 0.16 : 0.24);
    const leftT = castSingleCameraRay(
      ax + perpX * 0.45,
      az + perpZ * 0.45,
      bx + perpX,
      bz + perpZ,
      walls,
      arenaHalfSize,
      lensPad * 0.86,
      inCrawlCover,
    );
    const rightT = castSingleCameraRay(
      ax - perpX * 0.45,
      az - perpZ * 0.45,
      bx - perpX,
      bz - perpZ,
      walls,
      arenaHalfSize,
      lensPad * 0.86,
      inCrawlCover,
    );
    if (leftT < bestT) bestT = leftT;
    if (rightT < bestT) bestT = rightT;
  }

  return THREE.MathUtils.clamp(bestT, 0.16, 1.0);
}

export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  walls: WallBox[],
  isSneaking: boolean,
  extraWalls?: WallBox[],
): boolean {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind === 'bars') continue;
    if ((w.kind === 'table' || w.kind === 'desk') && !isSneaking) continue;
    const halfW = w.w * 0.5;
    const halfD = w.d * 0.5;
    if (
      segmentIntersectsBox(
        ax,
        az,
        bx,
        bz,
        w.x - halfW,
        w.x + halfW,
        w.z - halfD,
        w.z + halfD,
      )
    ) {
      return false;
    }
  }
  if (extraWalls && extraWalls.length > 0) {
    for (let i = 0; i < extraWalls.length; i++) {
      const ew = extraWalls[i];
      const halfW = ew.w * 0.5;
      const halfD = ew.d * 0.5;
      if (
        segmentIntersectsBox(
          ax,
          az,
          bx,
          bz,
          ew.x - halfW,
          ew.x + halfW,
          ew.z - halfD,
          ew.z + halfD,
        )
      ) {
        return false;
      }
    }
  }
  return true;
}

export function isBlockedByWalls(
  x: number,
  z: number,
  walls: WallBox[],
  pad = 0.55,
  extraWalls?: WallBox[],
): boolean {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (
      Math.abs(x - w.x) < w.w * 0.5 + pad &&
      Math.abs(z - w.z) < w.d * 0.5 + pad
    ) {
      return true;
    }
  }
  if (extraWalls && extraWalls.length > 0) {
    for (let i = 0; i < extraWalls.length; i++) {
      const ew = extraWalls[i];
      if (
        Math.abs(x - ew.x) < ew.w * 0.5 + pad &&
        Math.abs(z - ew.z) < ew.d * 0.5 + pad
      ) {
        return true;
      }
    }
  }
  return false;
}

const solidResolveOut = {x: 0, z: 0, pushed: false};

function pushCircleOutOfAabb(
  cx: number,
  cz: number,
  r: number,
  bx: number,
  bz: number,
  halfW: number,
  halfD: number,
): boolean {
  const closestX = THREE.MathUtils.clamp(cx, bx - halfW, bx + halfW);
  const closestZ = THREE.MathUtils.clamp(cz, bz - halfD, bz + halfD);
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= r * r) return false;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = r - dist;
    solidResolveOut.x = cx + (dx / dist) * push;
    solidResolveOut.z = cz + (dz / dist) * push;
    return true;
  }
  // Center is deeply inside the AABB -> eject along shallowest penetration axis!
  const penX = halfW + r - Math.abs(cx - bx);
  const penZ = halfD + r - Math.abs(cz - bz);
  if (penX < penZ) {
    solidResolveOut.x = bx + (cx >= bx ? 1 : -1) * (halfW + r);
    solidResolveOut.z = cz;
  } else {
    solidResolveOut.x = cx;
    solidResolveOut.z = bz + (cz >= bz ? 1 : -1) * (halfD + r);
  }
  return true;
}

/**
 * v8.2 Authoritative Zero-Penetration Circle-vs-World XZ Collision Resolver!
 * Runs 2 iterative exact push-out passes against:
 *   1. All interior walls, bars, pillars, lockers, crates (plus solid desk pedestals & crawl-duct piers!)
 *   2. All dungeon architecture partition walls, closed doors & closed shutters (`extraWalls`)
 *   3. All 4 corner security watchtowers (`[±half, ±half]`, 2.24m solid masonry bases)
 *   4. Stage Grand Piano (`pianoPos`) if present
 *   5. Arena perimeter boundary clamp
 * Respects `allowCrawlUnder`: crawling players glide through open table/desk kneeholes & crawl_duct
 * tunnels while still colliding solidly with desk pedestals & duct masonry side piers!
 */
export function resolveSolidWorldCollisionXZ(params: {
  x: number;
  z: number;
  radius: number;
  stage: StageDefinition;
  extraWalls?: WallBox[];
  allowCrawlUnder?: boolean;
}): {x: number; z: number; pushed: boolean} {
  const {radius, stage, extraWalls, allowCrawlUnder = false} = params;
  const half = stage.arenaHalfSize;
  const bound = Math.max(3, half - radius - 0.1);
  let rx = THREE.MathUtils.clamp(params.x, -bound, bound);
  let rz = THREE.MathUtils.clamp(params.z, -bound, bound);
  let pushed = rx !== params.x || rz !== params.z;

  const walls = stage.walls;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (allowCrawlUnder && w.kind === 'table') {
        continue;
      }
      if (allowCrawlUnder && w.kind === 'desk') {
        const deskPedW = Math.min(0.82, w.w * 0.23);
        const offsetX = w.w * 0.5 - deskPedW * 0.5;
        if (pushCircleOutOfAabb(rx, rz, radius, w.x - offsetX, w.z, deskPedW * 0.5, w.d * 0.5)) {
          rx = solidResolveOut.x;
          rz = solidResolveOut.z;
          pushed = true;
        }
        if (pushCircleOutOfAabb(rx, rz, radius, w.x + offsetX, w.z, deskPedW * 0.5, w.d * 0.5)) {
          rx = solidResolveOut.x;
          rz = solidResolveOut.z;
          pushed = true;
        }
        continue;
      }
      if (allowCrawlUnder && w.kind === 'crawl_duct') {
        const ductAlongZ = w.w >= w.d;
        const ductSpan = ductAlongZ ? w.w : w.d;
        const ductOpenW = Math.min(1.9, Math.max(1.42, ductSpan * 0.45));
        const ductPierLen = Math.max(0.35, (ductSpan - ductOpenW) * 0.5);
        if (ductAlongZ) {
          const ox = w.w * 0.5 - ductPierLen * 0.5;
          if (pushCircleOutOfAabb(rx, rz, radius, w.x - ox, w.z, ductPierLen * 0.5, w.d * 0.5)) {
            rx = solidResolveOut.x;
            rz = solidResolveOut.z;
            pushed = true;
          }
          if (pushCircleOutOfAabb(rx, rz, radius, w.x + ox, w.z, ductPierLen * 0.5, w.d * 0.5)) {
            rx = solidResolveOut.x;
            rz = solidResolveOut.z;
            pushed = true;
          }
        } else {
          const oz = w.d * 0.5 - ductPierLen * 0.5;
          if (pushCircleOutOfAabb(rx, rz, radius, w.x, w.z - oz, w.w * 0.5, ductPierLen * 0.5)) {
            rx = solidResolveOut.x;
            rz = solidResolveOut.z;
            pushed = true;
          }
          if (pushCircleOutOfAabb(rx, rz, radius, w.x, w.z + oz, w.w * 0.5, ductPierLen * 0.5)) {
            rx = solidResolveOut.x;
            rz = solidResolveOut.z;
            pushed = true;
          }
        }
        continue;
      }
      if (pushCircleOutOfAabb(rx, rz, radius, w.x, w.z, w.w * 0.5, w.d * 0.5)) {
        rx = solidResolveOut.x;
        rz = solidResolveOut.z;
        pushed = true;
      }
    }

    if (extraWalls && extraWalls.length > 0) {
      for (let i = 0; i < extraWalls.length; i++) {
        const ew = extraWalls[i];
        if (pushCircleOutOfAabb(rx, rz, radius, ew.x, ew.z, ew.w * 0.5, ew.d * 0.5)) {
          rx = solidResolveOut.x;
          rz = solidResolveOut.z;
          pushed = true;
        }
      }
    }

    // 4 Corner Security Watchtowers (2.24m masonry bases)
    if (pushCircleOutOfAabb(rx, rz, radius, -half, -half, 1.15, 1.15)) {
      rx = solidResolveOut.x;
      rz = solidResolveOut.z;
      pushed = true;
    }
    if (pushCircleOutOfAabb(rx, rz, radius, half, -half, 1.15, 1.15)) {
      rx = solidResolveOut.x;
      rz = solidResolveOut.z;
      pushed = true;
    }
    if (pushCircleOutOfAabb(rx, rz, radius, -half, half, 1.15, 1.15)) {
      rx = solidResolveOut.x;
      rz = solidResolveOut.z;
      pushed = true;
    }
    if (pushCircleOutOfAabb(rx, rz, radius, half, half, 1.15, 1.15)) {
      rx = solidResolveOut.x;
      rz = solidResolveOut.z;
      pushed = true;
    }

    // Stage Grand Piano solid body
    if (stage.pianoPos) {
      if (
        pushCircleOutOfAabb(
          rx,
          rz,
          radius,
          stage.pianoPos[0],
          stage.pianoPos[1],
          1.1,
          0.85,
        )
      ) {
        rx = solidResolveOut.x;
        rz = solidResolveOut.z;
        pushed = true;
      }
    }

    const clampedX = THREE.MathUtils.clamp(rx, -bound, bound);
    const clampedZ = THREE.MathUtils.clamp(rz, -bound, bound);
    if (clampedX !== rx || clampedZ !== rz) {
      rx = clampedX;
      rz = clampedZ;
      pushed = true;
    }
  }

  solidResolveOut.x = rx;
  solidResolveOut.z = rz;
  solidResolveOut.pushed = pushed;
  return solidResolveOut;
}

export function distToWallSurface(px: number, pz: number, w: WallBox): number {
  const dx = Math.max(0, Math.abs(px - w.x) - w.w * 0.5);
  const dz = Math.max(0, Math.abs(pz - w.z) - w.d * 0.5);
  return Math.hypot(dx, dz);
}

export function pointToSegmentDist(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
): number {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const lenSq = Math.max(0.001, vx * vx + vz * vz);
  const proj = THREE.MathUtils.clamp(
    ((px - x1) * vx + (pz - z1) * vz) / lenSq,
    0,
    1,
  );
  const cx = x1 + vx * proj;
  const cz = z1 + vz * proj;
  return Math.hypot(px - cx, pz - cz);
}

export function stepAngleTowards(
  currentRotY: number,
  targetRotY: number,
  maxTurn: number,
): number {
  const turn =
    THREE.MathUtils.euclideanModulo(
      targetRotY - currentRotY + Math.PI,
      Math.PI * 2,
    ) - Math.PI;
  return currentRotY + THREE.MathUtils.clamp(turn, -maxTurn, maxTurn);
}

export function createVisionConeGeometry(
  range: number,
  halfAngle: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const a = -halfAngle + (i / segs) * (halfAngle * 2);
    const px = Math.sin(a) * range;
    const py = Math.cos(a) * range;
    shape.lineTo(px, py);
  }
  shape.closePath();
  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);
  return geom;
}

export function mirrorStageDefinition(raw: StageDefinition): StageDefinition {
  return {
    ...raw,
    spawnPos: [-raw.spawnPos[0], raw.spawnPos[1]],
    mailboxPos: [-raw.mailboxPos[0], raw.mailboxPos[1]],
    breakerPos: [-raw.breakerPos[0], raw.breakerPos[1]],
    micPos: [-raw.micPos[0], raw.micPos[1]],
    micRallyPos: [-raw.micRallyPos[0], raw.micRallyPos[1]],
    safePos: [-raw.safePos[0], raw.safePos[1]],
    cartPos: [-raw.cartPos[0], raw.cartPos[1]],
    boxPos: [-raw.boxPos[0], raw.boxPos[1]],
    tunnelPos: [-raw.tunnelPos[0], raw.tunnelPos[1]],
    tunnelExitPos: [-raw.tunnelExitPos[0], raw.tunnelExitPos[1]],
    breakSpotPos: [-raw.breakSpotPos[0], raw.breakSpotPos[1]],
    pianoPos: raw.pianoPos ? [-raw.pianoPos[0], raw.pianoPos[1]] : undefined,
    ducts: [
      [-raw.ducts[0][0], raw.ducts[0][1]],
      [-raw.ducts[1][0], raw.ducts[1][1]],
    ],
    walls: raw.walls.map((w) => ({...w, x: -w.x})),
    npcs: raw.npcs.map((n) => ({
      ...n,
      waypoints: n.waypoints.map(([wx, wz]) => [-wx, wz] as [number, number]),
    })),
    dogs: raw.dogs.map((d) => ({
      ...d,
      waypoints: d.waypoints.map(([wx, wz]) => [-wx, wz] as [number, number]),
    })),
    cameras: raw.cameras.map((c) => ({
      ...c,
      x: -c.x,
      rotSpeed: -c.rotSpeed,
    })),
    lasers: raw.lasers?.map((l) => ({...l, x1: -l.x1, x2: -l.x2})),
    iceZones: raw.iceZones?.map((iz) => ({...iz, x: -iz.x})),
    spaZones: raw.spaZones?.map((sz) => ({...sz, x: -sz.x})),
    conveyors: raw.conveyors?.map((cb) => ({...cb, x: -cb.x, vx: -cb.vx})),
    bouncePads: raw.bouncePads?.map((bp) => ({...bp, x: -bp.x})),
    gimmicks: raw.gimmicks?.map((gm) => ({
      ...gm,
      x: -gm.x,
      targetX: gm.targetX !== undefined ? -gm.targetX : undefined,
    })),
    animals: raw.animals?.map((an) => ({...an, x: -an.x})),
    graffitiPos: raw.graffitiPos
      ? [-raw.graffitiPos[0], raw.graffitiPos[1]]
      : undefined,
    pickups: raw.pickups.map((p) => ({...p, x: -p.x})),
    lampPositions: raw.lampPositions.map(
      ([lx, ly, lz]) => [-lx, ly, lz] as [number, number, number],
    ),
  };
}

export type VisionRayStatus =
  | 'seen'
  | 'blocked_wall'
  | 'blocked_cart'
  | 'out_of_cone';

export function evaluateNpcVisionSensorDetailed(params: {
  npc: RuntimeNpc;
  px: number;
  py?: number;
  pz: number;
  cartX: number;
  cartZ: number;
  catX: number;
  catZ: number;
  walls: WallBox[];
  extraWalls?: WallBox[];
  isHiding: boolean;
  playerStationaryInBox: boolean;
  isSneaking: boolean;
  isMakingFootstepNoise: boolean;
  inCardboardBox: boolean;
  disguiseRank: 0 | 1 | 2;
  comedyDisguise: string;
  invulnTimer: number;
  blackoutVisionMult: number;
  weather: WeatherPreset;
}): VisionRayStatus {
  const {
    npc,
    px,
    py = 0,
    pz,
    cartX,
    cartZ,
    catX,
    catZ,
    walls,
    extraWalls,
    isHiding,
    playerStationaryInBox,
    isSneaking,
    isMakingFootstepNoise,
    inCardboardBox,
    disguiseRank,
    comedyDisguise,
    invulnTimer,
    blackoutVisionMult,
    weather,
  } = params;
  if (isHiding || playerStationaryInBox || invulnTimer > 0) return 'out_of_cone';
  const npcY = npc.y || 0;
  const npcOn2F = npcY > 1.25;
  const playerOn2F = py > 1.35;
  // P1 Vertical Stealth Advantage: Ground-floor guards cannot spot a player sneaking high on the 2F Catwalk!
  // However, a guard who climbed onto 2F has FULL line-of-sight on 2F, and can spot ground sprinters below!
  if (playerOn2F && !npcOn2F && isSneaking) return 'out_of_cone';
  const dx = px - npc.x;
  const dz = pz - npc.z;
  const dist = Math.hypot(dx, dz);

  const elevRangeMult =
    playerOn2F && npcOn2F
      ? 1.05
      : playerOn2F && !npcOn2F
        ? 0.5
        : !playerOn2F && npcOn2F
          ? 0.68
          : 1.0;

  const effVisionRange =
    npc.spec.visionRange *
    blackoutVisionMult *
    elevRangeMult *
    (npc.trait === 'clumsy' ? 0.78 : npc.trait === 'eagle_eye' ? 1.25 : 1.0) *
    (disguiseRank === 2 && npc.trait === 'strict_salute' ? 1.55 : 1.0) *
    (inCardboardBox ? 0.52 : isSneaking ? 0.62 : 1.0) *
    (disguiseRank === 1 ? 0.72 : 1.0) *
    (comedyDisguise === 'mascot' ? 0.6 : 1.0) *
    (npc.mood === 'lured' ? 0.65 : 1.0);

  if (dist >= effVisionRange) return 'out_of_cone';
  if (npc.spec.role === 'sleepy_guard' && !isMakingFootstepNoise && dist > 1.8) {
    return 'out_of_cone';
  }
  if (npc.trait === 'cat_lover' && Math.hypot(catX - npc.x, catZ - npc.z) < 5.2) {
    return 'out_of_cone';
  }

  const fwdX = -Math.sin(npc.rotY);
  const fwdZ = -Math.cos(npc.rotY);
  const cosAngle = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
  const effHalfAngle =
    npc.spec.visionHalfAngle *
    (npc.trait === 'eagle_eye' ? 0.75 : 1.0) *
    (weather === 'storm' ? 0.85 : 1.0);
  if (cosAngle <= Math.cos(effHalfAngle)) return 'out_of_cone';

  // Elevated 2F-to-2F sightline clears 1F ground walls & meal cart!
  if (playerOn2F && npcOn2F) {
    return 'seen';
  }

  const blockedByCart =
    !playerOn2F &&
    !npcOn2F &&
    segmentIntersectsBox(
      npc.x,
      npc.z,
      px,
      pz,
      cartX - 1.05,
      cartX + 1.05,
      cartZ - 0.72,
      cartZ + 0.72,
    );
  if (blockedByCart) return 'blocked_cart';

  return hasLineOfSight(npc.x, npc.z, px, pz, walls, isSneaking, extraWalls)
    ? 'seen'
    : 'blocked_wall';
}

/**
 * Item #6: Unified NPC Vision Sensor Check (ready for Milestone 2 wall-occluded raycasts).
 */
export function evaluateNpcVisionSensor(params: {
  npc: RuntimeNpc;
  px: number;
  pz: number;
  cartX: number;
  cartZ: number;
  catX: number;
  catZ: number;
  walls: WallBox[];
  isHiding: boolean;
  playerStationaryInBox: boolean;
  isSneaking: boolean;
  isMakingFootstepNoise: boolean;
  inCardboardBox: boolean;
  disguiseRank: 0 | 1 | 2;
  comedyDisguise: string;
  invulnTimer: number;
  blackoutVisionMult: number;
  weather: WeatherPreset;
}): boolean {
  return evaluateNpcVisionSensorDetailed(params) === 'seen';
}
