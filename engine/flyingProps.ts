/**
 * Milestone 1 / Sprint 1.3 — Physical Flying & Floor-Resting Props Engine.
 * Launches detached hats, sunglasses, stolen batons, scoop memo papers & banquet
 * goblets along realistic parabolic arcs with 3D tumbling spin, gravity, and
 * 2-bounce floor settling. Resting hats remain on the floor for M4 AI investigation.
 * Zero per-frame allocations!
 */
import * as THREE from 'three';
import type {WallBox} from '../types';
import {sampleDungeonFloorElevation, type StageDungeonArch} from './dungeonArch';

export type FlyingPropKind =
  | 'guard_cap'
  | 'warden_cap'
  | 'director_cap'
  | 'top_hat'
  | 'beret'
  | 'sunglasses'
  | 'baton'
  | 'memo_paper'
  | 'love_letter'
  | 'gossip_letter'
  | 'banquet_goblet'
  | 'press_camera';

export interface FlyingPropRuntime {
  id: number;
  kind: FlyingPropKind;
  color: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  bounces: number;
  resting: boolean;
  /** v9.9 Idea #2: Set true when kicked by player so airborne impact bonks guards! */
  kickedByPlayer?: boolean;
  life: number;
}

const GRAVITY = -18.5;
const FLOOR_REST_Y: Record<FlyingPropKind, number> = {
  guard_cap: 0.09,
  warden_cap: 0.09,
  director_cap: 0.09,
  top_hat: 0.14,
  beret: 0.06,
  sunglasses: 0.04,
  baton: 0.045,
  memo_paper: 0.025,
  love_letter: 0.03,
  gossip_letter: 0.03,
  banquet_goblet: 0.11,
  press_camera: 0.11,
};

const MAX_FLYING_PROPS = 28;
let nextPropId = 1;

export function spawnFlyingPropInList(
  list: FlyingPropRuntime[],
  params: {
    kind: FlyingPropKind;
    color?: string;
    x: number;
    y: number;
    z: number;
    dirX?: number;
    dirZ?: number;
    power?: number;
  },
): boolean {
  const {
    kind,
    color = '#0f172a',
    x,
    y,
    z,
    dirX = (Math.random() - 0.5) * 2,
    dirZ = (Math.random() - 0.5) * 2,
    power = 1.0,
  } = params;

  const dLen = Math.hypot(dirX, dirZ);
  const nx = dLen > 0.01 ? dirX / dLen : Math.cos(Math.random() * Math.PI * 2);
  const nz = dLen > 0.01 ? dirZ / dLen : Math.sin(Math.random() * Math.PI * 2);

  const isPaper =
    kind === 'memo_paper' || kind === 'love_letter' || kind === 'gossip_letter';
  const horizSpd =
    (kind === 'love_letter' || kind === 'gossip_letter'
      ? 4.6
      : isPaper
        ? 1.8 + Math.random() * 1.8
        : 2.8 + Math.random() * 2.4) * power;
  const upSpd =
    (kind === 'love_letter' || kind === 'gossip_letter'
      ? 3.1
      : isPaper
        ? 3.2 + Math.random() * 1.4
        : 5.4 + Math.random() * 2.4) * power;

  if (list.length >= MAX_FLYING_PROPS) {
    list.shift();
  }

  list.push({
    id: nextPropId++,
    kind,
    color,
    x,
    y,
    z,
    vx: nx * horizSpd + (Math.random() - 0.5) * 1.4,
    vy: upSpd,
    vz: nz * horizSpd + (Math.random() - 0.5) * 1.4,
    rx: (Math.random() - 0.5) * 0.6,
    ry: Math.random() * Math.PI * 2,
    rz: (Math.random() - 0.5) * 0.6,
    vrx: (Math.random() > 0.5 ? 1 : -1) * (5.5 + Math.random() * 5.0),
    vry: (Math.random() - 0.5) * 9.0,
    vrz: (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 4.5),
    bounces: 0,
    resting: false,
    life: isPaper ? 14.0 : 38.0,
  });
  return true;
}

function bouncePropAgainstWallList(
  p: FlyingPropRuntime,
  prevX: number,
  prevZ: number,
  walls: WallBox[],
): void {
  const pad = 0.22;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind === 'table' || w.kind === 'desk') continue;
    if (p.y > w.h + 0.08) continue;
    const hw = w.w * 0.5 + pad;
    const hd = w.d * 0.5 + pad;
    const dx = p.x - w.x;
    const dz = p.z - w.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      // Reflect along axis of least penetration (realistic rigid-body ricochet!)
      const wasOutsideX = Math.abs(prevX - w.x) >= hw - 0.05;
      const wasOutsideZ = Math.abs(prevZ - w.z) >= hd - 0.05;
      if (wasOutsideX && !wasOutsideZ) {
        p.x = w.x + (dx >= 0 ? hw : -hw);
        p.vx = -p.vx * 0.45;
      } else if (wasOutsideZ && !wasOutsideX) {
        p.z = w.z + (dz >= 0 ? hd : -hd);
        p.vz = -p.vz * 0.45;
      } else {
        const penX = hw - Math.abs(dx);
        const penZ = hd - Math.abs(dz);
        if (penX < penZ) {
          p.x = w.x + (dx >= 0 ? hw : -hw);
          p.vx = -p.vx * 0.45;
        } else {
          p.z = w.z + (dz >= 0 ? hd : -hd);
          p.vz = -p.vz * 0.45;
        }
      }
      p.vry *= 0.65;
    }
  }
}

/**
 * Steps all flying & floor-resting props at 60Hz, mutating Three.js Group refs directly
 * (zero React re-renders while flying!). Includes real wall/door ricochet & elevated surface landing!
 */
export function stepFlyingProps(
  list: FlyingPropRuntime[],
  refsMap: Map<number, THREE.Group>,
  arenaHalfSize: number,
  dt: number,
  walls?: WallBox[],
  extraWalls?: WallBox[],
  dungeonArch?: StageDungeonArch,
): boolean {
  let removedAny = false;
  const bound = arenaHalfSize - 0.55;

  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      removedAny = true;
      continue;
    }

    if (!p.resting) {
      const isPaper =
        p.kind === 'memo_paper' ||
        p.kind === 'love_letter' ||
        p.kind === 'gossip_letter';
      const grav = isPaper ? GRAVITY * 0.24 : GRAVITY;
      p.vy += grav * dt;
      if (isPaper) {
        // Fluttering paper aerodynamics
        p.vy = Math.max(-1.6, p.vy);
        p.vx *= 1 - Math.min(0.4, dt * 1.6);
        p.vz *= 1 - Math.min(0.4, dt * 1.6);
      }

      const prevX = p.x;
      const prevZ = p.z;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      // Perimeter wall ricochet
      if (p.x > bound) {
        p.x = bound;
        p.vx = -Math.abs(p.vx) * 0.45;
      } else if (p.x < -bound) {
        p.x = -bound;
        p.vx = Math.abs(p.vx) * 0.45;
      }
      if (p.z > bound) {
        p.z = bound;
        p.vz = -Math.abs(p.vz) * 0.45;
      } else if (p.z < -bound) {
        p.z = -bound;
        p.vz = Math.abs(p.vz) * 0.45;
      }

      // Interior walls, pillars, lockers & closed doors/shutters ricochet!
      if (walls) bouncePropAgainstWallList(p, prevX, prevZ, walls);
      if (extraWalls && extraWalls.length > 0) {
        bouncePropAgainstWallList(p, prevX, prevZ, extraWalls);
      }

      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      // Compute support surface elevation (ground Y=0, tables Y=1.20, desks Y=1.40, or 2F catwalks!)
      let surfaceY = 0;
      if (dungeonArch) {
        const archY = sampleDungeonFloorElevation(p.x, p.z, p.y, dungeonArch);
        if (archY > surfaceY && p.y >= archY - 0.18) surfaceY = archY;
      }
      if (walls) {
        for (let wi = 0; wi < walls.length; wi++) {
          const w = walls[wi];
          if (w.kind !== 'table' && w.kind !== 'desk') continue;
          const topY = w.kind === 'desk' ? 1.4 : 1.2;
          if (
            p.y >= topY - 0.22 &&
            Math.abs(p.x - w.x) <= w.w * 0.5 &&
            Math.abs(p.z - w.z) <= w.d * 0.5 &&
            topY > surfaceY
          ) {
            surfaceY = topY;
          }
        }
      }

      const restY = surfaceY + FLOOR_REST_Y[p.kind];
      if (p.y <= restY && p.vy <= 0) {
        p.y = restY;
        p.bounces += 1;
        if (isPaper || p.bounces >= 3 || Math.abs(p.vy) < 1.35) {
          p.resting = true;
          p.kickedByPlayer = false;
          p.vx = 0;
          p.vy = 0;
          p.vz = 0;
          p.vrx = 0;
          p.vry = 0;
          p.vrz = 0;
          p.rx = p.kind === 'baton' ? Math.PI / 2 : 0;
          p.rz =
            p.kind === 'guard_cap' || p.kind === 'director_cap'
              ? p.id % 2 === 0
                ? Math.PI
                : 0
              : 0;
        } else {
          p.vy = -p.vy * 0.42;
          p.vx *= 0.56;
          p.vz *= 0.56;
          p.vrx *= 0.55;
          p.vry *= 0.55;
          p.vrz *= 0.55;
        }
      }

      const grp = refsMap.get(p.id);
      if (grp) {
        grp.position.set(p.x, p.y, p.z);
        grp.rotation.set(p.rx, p.ry, p.rz);
      }
    }
  }
  return removedAny;
}
