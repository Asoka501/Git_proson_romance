/**
 * P0 Core AI Upgrade — Cached 2D Grid A* Pathfinding NavMesh Engine
 *
 * - Builds & caches a fast walkable cell grid per stage (walls, lockers, pillars,
 *   tables, desks, crates, crawl_ducts inflated by agent radius).
 * - Zero/low-GC A* with timestamped O(1) array reset + binary min-heap.
 * - 8-directional traversal with strict corner-cut prevention.
 * - Automatic nearest-walkable perimeter snapping (when a target hides under a
 *   table/duct or inside a locker).
 * - Line-of-sight string-pulling path smoother for natural diagonal navigation.
 * - Helper `findCoverInspectSpot` to position cover-peeking guards right at the
 *   walkable edge of a desk/table/duct/locker.
 */
import * as THREE from 'three';
import type {StageDefinition, WallBox} from '../types';
import {
  getStairEndpoints,
  isPointOnStairRamp,
  resolveDungeonArchPhysics,
  sampleDungeonFloorElevation,
  type DungeonArchRuntime,
  type StageDungeonArch,
  type StairRampSpec,
} from './dungeonArch';
import {isBlockedByWalls, stepAngleTowards} from './spatialMath';

export interface NavGrid {
  key: string;
  cellSize: number;
  halfSize: number;
  cols: number;
  rows: number;
  originX: number;
  originZ: number;
  /** 1 = walkable, 0 = blocked */
  walkable: Uint8Array;
}

const CELL_SIZE = 0.85;
const AGENT_PAD = 0.48;
const MAX_CACHE_ENTRIES = 6;
const gridCache = new Map<string, NavGrid>();

// Reusable A* scratch buffers (resized only if a larger arena appears -> zero per-search GC!)
let scratchCap = 0;
let gScore = new Float32Array(0);
let fScore = new Float32Array(0);
let cameFrom = new Int32Array(0);
let visitStamp = new Uint32Array(0);
let closedStamp = new Uint32Array(0);
let heapNodes = new Int32Array(0);
let heapF = new Float32Array(0);
let currentStamp = 1;

function ensureScratchCapacity(n: number): void {
  if (n <= scratchCap) return;
  scratchCap = Math.max(n, 2500);
  gScore = new Float32Array(scratchCap);
  fScore = new Float32Array(scratchCap);
  cameFrom = new Int32Array(scratchCap);
  visitStamp = new Uint32Array(scratchCap);
  closedStamp = new Uint32Array(scratchCap);
  heapNodes = new Int32Array(scratchCap * 2);
  heapF = new Float32Array(scratchCap * 2);
  currentStamp = 1;
}

function nextStamp(): number {
  currentStamp += 1;
  if (currentStamp >= 0xffffff00) {
    visitStamp.fill(0);
    closedStamp.fill(0);
    currentStamp = 1;
  }
  return currentStamp;
}

function makeStageNavKey(
  stage: StageDefinition,
  staticArchWalls?: WallBox[],
): string {
  const w0 = stage.walls[0];
  const wLast = stage.walls[stage.walls.length - 1];
  const aw0 = staticArchWalls && staticArchWalls[0];
  return [
    stage.level,
    stage.arenaHalfSize.toFixed(1),
    stage.walls.length,
    staticArchWalls ? staticArchWalls.length : 0,
    w0 ? `${w0.x.toFixed(1)},${w0.z.toFixed(1)}` : '0',
    wLast ? `${wLast.x.toFixed(1)},${wLast.z.toFixed(1)}` : '0',
    aw0 ? `${aw0.x.toFixed(1)},${aw0.z.toFixed(1)}` : '0',
  ].join('|');
}

export function getStageNavGrid(
  stage: StageDefinition,
  staticArchWalls?: WallBox[],
): NavGrid {
  const key = makeStageNavKey(stage, staticArchWalls);
  const cached = gridCache.get(key);
  if (cached) return cached;

  const half = stage.arenaHalfSize;
  const span = half * 2;
  const cols = Math.max(8, Math.ceil(span / CELL_SIZE));
  const rows = cols;
  const originX = -half;
  const originZ = -half;
  const walkable = new Uint8Array(cols * rows);
  const borderLimit = half - 0.85;

  for (let rz = 0; rz < rows; rz++) {
    const wz = originZ + (rz + 0.5) * CELL_SIZE;
    for (let cx = 0; cx < cols; cx++) {
      const wx = originX + (cx + 0.5) * CELL_SIZE;
      const idx = rz * cols + cx;
      if (Math.abs(wx) > borderLimit || Math.abs(wz) > borderLimit) {
        walkable[idx] = 0;
        continue;
      }
      walkable[idx] = isBlockedByWalls(
        wx,
        wz,
        stage.walls,
        AGENT_PAD,
        staticArchWalls,
      )
        ? 0
        : 1;
    }
  }

  const grid: NavGrid = {
    key,
    cellSize: CELL_SIZE,
    halfSize: half,
    cols,
    rows,
    originX,
    originZ,
    walkable,
  };
  if (gridCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = gridCache.keys().next().value;
    if (firstKey) gridCache.delete(firstKey);
  }
  gridCache.set(key, grid);
  return grid;
}

function worldToCellX(grid: NavGrid, x: number): number {
  return THREE.MathUtils.clamp(
    Math.floor((x - grid.originX) / grid.cellSize),
    0,
    grid.cols - 1,
  );
}

function worldToCellZ(grid: NavGrid, z: number): number {
  return THREE.MathUtils.clamp(
    Math.floor((z - grid.originZ) / grid.cellSize),
    0,
    grid.rows - 1,
  );
}

function cellToWorldX(grid: NavGrid, cx: number): number {
  return grid.originX + (cx + 0.5) * grid.cellSize;
}

function cellToWorldZ(grid: NavGrid, cz: number): number {
  return grid.originZ + (cz + 0.5) * grid.cellSize;
}

function isCellWalkable(
  grid: NavGrid,
  cx: number,
  cz: number,
  cartX?: number,
  cartZ?: number,
): boolean {
  if (cx < 0 || cz < 0 || cx >= grid.cols || cz >= grid.rows) return false;
  if (grid.walkable[cz * grid.cols + cx] === 0) return false;
  if (cartX !== undefined && cartZ !== undefined) {
    const wx = cellToWorldX(grid, cx);
    const wz = cellToWorldZ(grid, cz);
    if (Math.abs(wx - cartX) < 1.15 && Math.abs(wz - cartZ) < 0.85) {
      return false;
    }
  }
  return true;
}

function snapToWalkableCell(
  grid: NavGrid,
  cx: number,
  cz: number,
  refX: number,
  refZ: number,
  cartX?: number,
  cartZ?: number,
): [number, number] | null {
  if (isCellWalkable(grid, cx, cz, cartX, cartZ)) return [cx, cz];
  let bestCx = -1;
  let bestCz = -1;
  let bestD2 = Infinity;
  for (let r = 1; r <= 6; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const nx = cx + dx;
        const nz = cz + dz;
        if (!isCellWalkable(grid, nx, nz, cartX, cartZ)) continue;
        const wx = cellToWorldX(grid, nx);
        const wz = cellToWorldZ(grid, nz);
        const d2 = (wx - refX) * (wx - refX) + (wz - refZ) * (wz - refZ);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestCx = nx;
          bestCz = nz;
        }
      }
    }
    if (bestCx !== -1) return [bestCx, bestCz];
  }
  return null;
}

/**
 * Checks if a straight walkable corridor exists between (ax, az) and (bx, bz).
 */
export function hasNavLineOfSight(
  grid: NavGrid,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cartX?: number,
  cartZ?: number,
): boolean {
  const dist = Math.hypot(bx - ax, bz - az);
  if (dist < 0.3) return true;
  const steps = Math.max(2, Math.ceil(dist / (grid.cellSize * 0.45)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = ax + (bx - ax) * t;
    const sz = az + (bz - az) * t;
    const cx = worldToCellX(grid, sx);
    const cz = worldToCellZ(grid, sz);
    if (!isCellWalkable(grid, cx, cz, cartX, cartZ)) {
      return false;
    }
  }
  return true;
}

const DIRS_8: ReadonlyArray<[number, number, number]> = [
  [1, 0, 1.0],
  [-1, 0, 1.0],
  [0, 1, 1.0],
  [0, -1, 1.0],
  [1, 1, 1.4142],
  [1, -1, 1.4142],
  [-1, 1, 1.4142],
  [-1, -1, 1.4142],
];

/**
 * Computes a smoothed 2D world waypoint path from (startX, startZ) to (goalX, goalZ).
 */
export function findPathAStar(
  grid: NavGrid,
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  cartX?: number,
  cartZ?: number,
): Array<[number, number]> {
  const goalCellRawX = worldToCellX(grid, goalX);
  const goalCellRawZ = worldToCellZ(grid, goalZ);
  const goalSnapped = snapToWalkableCell(
    grid,
    goalCellRawX,
    goalCellRawZ,
    goalX,
    goalZ,
    cartX,
    cartZ,
  );
  if (!goalSnapped) return [[goalX, goalZ]];

  const finalGoalX =
    goalSnapped[0] === goalCellRawX && goalSnapped[1] === goalCellRawZ
      ? goalX
      : cellToWorldX(grid, goalSnapped[0]);
  const finalGoalZ =
    goalSnapped[0] === goalCellRawX && goalSnapped[1] === goalCellRawZ
      ? goalZ
      : cellToWorldZ(grid, goalSnapped[1]);

  // Fast-path: completely unobstructed straight corridor!
  if (hasNavLineOfSight(grid, startX, startZ, finalGoalX, finalGoalZ, cartX, cartZ)) {
    return [[finalGoalX, finalGoalZ]];
  }

  const startSnapped = snapToWalkableCell(
    grid,
    worldToCellX(grid, startX),
    worldToCellZ(grid, startZ),
    startX,
    startZ,
  );
  if (!startSnapped) return [[finalGoalX, finalGoalZ]];

  const [scx, scz] = startSnapped;
  const [gcx, gcz] = goalSnapped;
  if (scx === gcx && scz === gcz) {
    return [[finalGoalX, finalGoalZ]];
  }

  const cols = grid.cols;
  const totalCells = cols * grid.rows;
  ensureScratchCapacity(totalCells);
  const stamp = nextStamp();

  const startIdx = scz * cols + scx;
  const goalIdx = gcz * cols + gcx;

  visitStamp[startIdx] = stamp;
  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(gcx - scx, gcz - scz);
  cameFrom[startIdx] = -1;

  let heapSize = 0;
  const heapPush = (node: number, fVal: number) => {
    let idx = heapSize++;
    heapNodes[idx] = node;
    heapF[idx] = fVal;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heapF[parent] <= heapF[idx]) break;
      const tmpN = heapNodes[parent];
      const tmpF = heapF[parent];
      heapNodes[parent] = heapNodes[idx];
      heapF[parent] = heapF[idx];
      heapNodes[idx] = tmpN;
      heapF[idx] = tmpF;
      idx = parent;
    }
  };
  const heapPop = (): number => {
    const top = heapNodes[0];
    heapSize -= 1;
    if (heapSize > 0) {
      heapNodes[0] = heapNodes[heapSize];
      heapF[0] = heapF[heapSize];
      let idx = 0;
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < heapSize && heapF[left] < heapF[smallest]) smallest = left;
        if (right < heapSize && heapF[right] < heapF[smallest]) smallest = right;
        if (smallest === idx) break;
        const tmpN = heapNodes[idx];
        const tmpF = heapF[idx];
        heapNodes[idx] = heapNodes[smallest];
        heapF[idx] = heapF[smallest];
        heapNodes[smallest] = tmpN;
        heapF[smallest] = tmpF;
        idx = smallest;
      }
    }
    return top;
  };

  heapPush(startIdx, fScore[startIdx]);

  let found = false;
  let bestFallbackIdx = startIdx;
  let bestFallbackH = fScore[startIdx];
  let expanded = 0;
  const maxExpand = 720;

  while (heapSize > 0 && expanded < maxExpand) {
    const cur = heapPop();
    if (closedStamp[cur] === stamp) continue;
    closedStamp[cur] = stamp;
    expanded += 1;

    if (cur === goalIdx) {
      found = true;
      break;
    }

    const cx = cur % cols;
    const cz = (cur - cx) / cols;
    const curG = gScore[cur];

    for (let d = 0; d < 8; d++) {
      const dx = DIRS_8[d][0];
      const dz = DIRS_8[d][1];
      const nx = cx + dx;
      const nz = cz + dz;
      if (!isCellWalkable(grid, nx, nz, cartX, cartZ)) continue;
      // Strict corner-cut guard on diagonal steps
      if (dx !== 0 && dz !== 0) {
        if (
          !isCellWalkable(grid, cx + dx, cz, cartX, cartZ) ||
          !isCellWalkable(grid, cx, cz + dz, cartX, cartZ)
        ) {
          continue;
        }
      }
      const nIdx = nz * cols + nx;
      if (closedStamp[nIdx] === stamp) continue;

      const tentativeG = curG + DIRS_8[d][2];
      if (visitStamp[nIdx] !== stamp || tentativeG < gScore[nIdx]) {
        visitStamp[nIdx] = stamp;
        cameFrom[nIdx] = cur;
        gScore[nIdx] = tentativeG;
        const h = Math.hypot(gcx - nx, gcz - nz);
        const f = tentativeG + h;
        fScore[nIdx] = f;
        heapPush(nIdx, f);
        if (h < bestFallbackH) {
          bestFallbackH = h;
          bestFallbackIdx = nIdx;
        }
      }
    }
  }

  let trace = found ? goalIdx : bestFallbackIdx;
  const rawPts: Array<[number, number]> = [];
  let guardCount = 0;
  while (trace !== -1 && trace !== startIdx && guardCount < 160) {
    const tx = trace % cols;
    const tz = (trace - tx) / cols;
    rawPts.push([cellToWorldX(grid, tx), cellToWorldZ(grid, tz)]);
    trace = cameFrom[trace];
    guardCount += 1;
  }
  rawPts.reverse();
  if (found && rawPts.length > 0) {
    rawPts[rawPts.length - 1] = [finalGoalX, finalGoalZ];
  } else if (rawPts.length === 0) {
    return [[finalGoalX, finalGoalZ]];
  }

  // Greedy line-of-sight string-pulling smoother
  const smoothed: Array<[number, number]> = [];
  let anchorX = startX;
  let anchorZ = startZ;
  let i = 0;
  while (i < rawPts.length) {
    let furthest = i;
    for (let j = rawPts.length - 1; j > i; j--) {
      if (
        hasNavLineOfSight(
          grid,
          anchorX,
          anchorZ,
          rawPts[j][0],
          rawPts[j][1],
          cartX,
          cartZ,
        )
      ) {
        furthest = j;
        break;
      }
    }
    smoothed.push(rawPts[furthest]);
    anchorX = rawPts[furthest][0];
    anchorZ = rawPts[furthest][1];
    i = furthest + 1;
  }

  return smoothed.length > 0 ? smoothed : [[finalGoalX, finalGoalZ]];
}

/**
 * Picks the closest walkable perimeter spot right beside a cover object
 * (table, desk, crawl_duct, locker, or crate) so a searching guard walks up to
 * the edge and kneels to peek underneath / check inside!
 */
export function findCoverInspectSpot(
  grid: NavGrid,
  cover: WallBox,
  fromX: number,
  fromZ: number,
  cartX?: number,
  cartZ?: number,
): [number, number] {
  const hw = cover.w * 0.5 + 0.72;
  const hd = cover.d * 0.5 + 0.72;
  const candidates: Array<[number, number]> = [
    [cover.x, cover.z + hd],
    [cover.x, cover.z - hd],
    [cover.x + hw, cover.z],
    [cover.x - hw, cover.z],
  ];
  let bestPt: [number, number] | null = null;
  let bestD = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const [cxW, czW] = candidates[i];
    const cx = worldToCellX(grid, cxW);
    const cz = worldToCellZ(grid, czW);
    if (!isCellWalkable(grid, cx, cz, cartX, cartZ)) continue;
    const d = Math.hypot(cxW - fromX, czW - fromZ);
    if (d < bestD) {
      bestD = d;
      bestPt = [cxW, czW];
    }
  }
  if (bestPt) return bestPt;
  const snapped = snapToWalkableCell(
    grid,
    worldToCellX(grid, cover.x),
    worldToCellZ(grid, cover.z),
    fromX,
    fromZ,
    cartX,
    cartZ,
  );
  return snapped
    ? [cellToWorldX(grid, snapped[0]), cellToWorldZ(grid, snapped[1])]
    : [cover.x, cover.z];
}

export interface NavAgent {
  x: number;
  y?: number;
  vy?: number;
  z: number;
  rotY: number;
  navPath: Array<[number, number]>;
  navIdx: number;
  navTimer: number;
  navGoalX: number;
  navGoalZ: number;
  activeStairId?: string | null;
  stuckTimer?: number;
}

/**
 * Advances an NPC or Guard Dog along an A* NavGrid path toward (targetX, targetZ),
 * smoothly turning and sliding around walls, corners, lockers & the meal cart.
 */
export function stepAgentAlongNavPath(params: {
  agent: NavAgent;
  targetX: number;
  targetZ: number;
  speed: number;
  turnRate: number;
  dt: number;
  grid: NavGrid;
  stage: StageDefinition;
  extraWalls?: WallBox[];
  cartX?: number;
  cartZ?: number;
  pad?: number;
  repathInterval?: number;
}): boolean {
  const {
    agent,
    targetX,
    targetZ,
    speed,
    turnRate,
    dt,
    grid,
    stage,
    extraWalls,
    cartX,
    cartZ,
    pad = 0.45,
    repathInterval = 0.42,
  } = params;

  agent.navTimer = Math.max(0, agent.navTimer - dt);
  const goalDrifted =
    Math.hypot(targetX - agent.navGoalX, targetZ - agent.navGoalZ) > 1.25;
  if (
    agent.navPath.length === 0 ||
    agent.navIdx >= agent.navPath.length ||
    (agent.navTimer <= 0 && goalDrifted) ||
    agent.navTimer <= 0
  ) {
    agent.navPath = findPathAStar(
      grid,
      agent.x,
      agent.z,
      targetX,
      targetZ,
      cartX,
      cartZ,
    );
    agent.navIdx = 0;
    agent.navGoalX = targetX;
    agent.navGoalZ = targetZ;
    agent.navTimer = repathInterval;
  }

  // Advance past waypoints already reached
  while (agent.navIdx < agent.navPath.length - 1) {
    const wp = agent.navPath[agent.navIdx];
    if (Math.hypot(wp[0] - agent.x, wp[1] - agent.z) < 0.55) {
      agent.navIdx += 1;
    } else {
      break;
    }
  }

  const curWp = agent.navPath[agent.navIdx];
  if (!curWp) return false;

  const dx = curWp[0] - agent.x;
  const dz = curWp[1] - agent.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.12) return false;

  const nx = dx / dist;
  const nz = dz / dist;
  const stepDist = Math.min(dist, speed * dt);
  const nextX = THREE.MathUtils.clamp(
    agent.x + nx * stepDist,
    -stage.arenaHalfSize + 1.0,
    stage.arenaHalfSize - 1.0,
  );
  const nextZ = THREE.MathUtils.clamp(
    agent.z + nz * stepDist,
    -stage.arenaHalfSize + 1.0,
    stage.arenaHalfSize - 1.0,
  );

  const prevX = agent.x;
  const prevZ = agent.z;

  const hitsCart = (px: number, pz: number) =>
    cartX !== undefined &&
    cartZ !== undefined &&
    Math.abs(px - cartX) < 1.15 &&
    Math.abs(pz - cartZ) < 0.85;

  let moved = false;
  if (
    !hitsCart(nextX, nextZ) &&
    !isBlockedByWalls(nextX, nextZ, stage.walls, pad, extraWalls)
  ) {
    agent.x = nextX;
    agent.z = nextZ;
    moved = true;
  } else if (
    !hitsCart(nextX, agent.z) &&
    !isBlockedByWalls(nextX, agent.z, stage.walls, pad, extraWalls)
  ) {
    agent.x = nextX;
    moved = true;
    agent.navTimer = Math.min(agent.navTimer, 0.12);
  } else if (
    !hitsCart(agent.x, nextZ) &&
    !isBlockedByWalls(agent.x, nextZ, stage.walls, pad, extraWalls)
  ) {
    agent.z = nextZ;
    moved = true;
    agent.navTimer = Math.min(agent.navTimer, 0.12);
  } else {
    // Force immediate repath around unexpected obstacle / closed door / shutter
    agent.navTimer = 0;
  }

  // v8.4 Dead-End & Blocked-Path Stall Detector: track real progress vs. expected step!
  const actualMove = Math.hypot(agent.x - prevX, agent.z - prevZ);
  if (!moved || actualMove < Math.max(0.008, stepDist * 0.25)) {
    agent.stuckTimer = (agent.stuckTimer ?? 0) + dt;
  } else {
    agent.stuckTimer = Math.max(0, (agent.stuckTimer ?? 0) - dt * 2.4);
  }

  agent.rotY = stepAngleTowards(
    agent.rotY,
    Math.atan2(nx, nz) + Math.PI,
    turnRate * dt,
  );
  return moved;
}

function pickNearestStair(
  x: number,
  z: number,
  goalX: number,
  goalZ: number,
  stairs: StairRampSpec[],
  useTop: boolean,
): StairRampSpec | null {
  let best: StairRampSpec | null = null;
  let bestCost = Infinity;
  for (let i = 0; i < stairs.length; i++) {
    const st = stairs[i];
    const ep = getStairEndpoints(st);
    const entryX = useTop ? ep.topX : ep.footX;
    const entryZ = useTop ? ep.topZ : ep.footZ;
    const exitX = useTop ? ep.footX : ep.topX;
    const exitZ = useTop ? ep.footZ : ep.topZ;
    const cost =
      Math.hypot(entryX - x, entryZ - z) +
      Math.hypot(goalX - exitX, goalZ - exitZ) * 0.7;
    if (cost < bestCost) {
      bestCost = cost;
      best = st;
    }
  }
  return best;
}

/**
 * Multi-Story 3D NavMesh Walker (`v7.20`):
 * Seamlessly navigates guards across 1F floor -> 3D Staircases -> 2F Steel Catwalks and back down!
 * - If guard (1F) chases/investigates a target on 2F: A* routes to the nearest stair foot,
 *   then climbs directly up the staircase onto the 2F catwalk!
 * - If guard (2F) chases/returns to a target on 1F: walks along the catwalk to the nearest
 *   stair top, descends back to 1F, and resumes normal A* pathing!
 * - Guardrails & stair handrails physically keep climbing guards aligned cleanly on the structure!
 */
export function stepAgentMultiStory(params: {
  agent: NavAgent;
  targetX: number;
  targetY: number;
  targetZ: number;
  speed: number;
  turnRate: number;
  dt: number;
  grid: NavGrid;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  dungeonRt?: DungeonArchRuntime;
  extraWalls?: WallBox[];
  cartX?: number;
  cartZ?: number;
  pad?: number;
  repathInterval?: number;
}): boolean {
  const {
    agent,
    targetX,
    targetY,
    targetZ,
    speed,
    turnRate,
    dt,
    grid,
    stage,
    dungeonArch,
    dungeonRt,
    extraWalls,
    cartX,
    cartZ,
    pad = 0.45,
    repathInterval = 0.42,
  } = params;

  const curY = agent.y ?? 0;
  const agentOn2F = curY >= 1.25;
  const targetOn2F = targetY >= 1.25;

  if (!dungeonArch || dungeonArch.stairs.length === 0) {
    return stepAgentAlongNavPath({
      agent,
      targetX,
      targetZ,
      speed,
      turnRate,
      dt,
      grid,
      stage,
      extraWalls,
      cartX,
      cartZ,
      pad,
      repathInterval,
    });
  }

  const walkDirectElevated = (
    gx: number,
    gz: number,
    spd: number,
  ): boolean => {
    const dx = gx - agent.x;
    const dz = gz - agent.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.08) return false;
    const nx = dx / dist;
    const nz = dz / dist;
    const step = Math.min(dist, spd * dt);
    let candX = THREE.MathUtils.clamp(
      agent.x + nx * step,
      -stage.arenaHalfSize + 0.85,
      stage.arenaHalfSize - 0.85,
    );
    let candZ = THREE.MathUtils.clamp(
      agent.z + nz * step,
      -stage.arenaHalfSize + 0.85,
      stage.arenaHalfSize - 0.85,
    );
    if (dungeonRt) {
      const pushed = resolveDungeonArchPhysics(
        candX,
        candZ,
        curY,
        0.34,
        dungeonArch,
        dungeonRt,
      );
      candX = pushed.x;
      candZ = pushed.z;
    }
    agent.x = candX;
    agent.z = candZ;
    const floorY = sampleDungeonFloorElevation(agent.x, agent.z, curY, dungeonArch);
    agent.y = curY + (floorY - curY) * Math.min(1, 18 * dt);
    agent.rotY = stepAngleTowards(
      agent.rotY,
      Math.atan2(nx, nz) + Math.PI,
      turnRate * dt,
    );
    return true;
  };

  // CASE A: Both on 1F & not mid-stair -> standard A* ground navigation!
  const onStairNow = isPointOnStairRamp(agent.x, agent.z, curY, dungeonArch);
  if (!agentOn2F && !targetOn2F && curY < 0.25 && !onStairNow) {
    agent.activeStairId = null;
    return stepAgentAlongNavPath({
      agent,
      targetX,
      targetZ,
      speed,
      turnRate,
      dt,
      grid,
      stage,
      extraWalls,
      cartX,
      cartZ,
      pad,
      repathInterval,
    });
  }

  // CASE B: Both on 2F Catwalk -> walk directly along the catwalk toward target!
  if (agentOn2F && targetOn2F) {
    agent.activeStairId = null;
    return walkDirectElevated(targetX, targetZ, speed);
  }

  // CASE C: Climbing UP from 1F -> 2F via nearest staircase!
  if (!agentOn2F && targetOn2F) {
    let stair =
      dungeonArch.stairs.find((st) => st.id === agent.activeStairId) ??
      pickNearestStair(agent.x, agent.z, targetX, targetZ, dungeonArch.stairs, false);
    if (!stair) return false;
    agent.activeStairId = stair.id;
    const ep = getStairEndpoints(stair);
    const distToFoot = Math.hypot(ep.footX - agent.x, ep.footZ - agent.z);
    if (curY > 0.15 || onStairNow || distToFoot < 1.15) {
      // Aligned at stair foot or already ascending -> climb straight up centerline onto 2F deck!
      return walkDirectElevated(ep.topX, ep.topZ, speed * 0.86);
    }
    // Navigate via 1F A* to stair foot first!
    return stepAgentAlongNavPath({
      agent,
      targetX: ep.footX,
      targetZ: ep.footZ,
      speed,
      turnRate,
      dt,
      grid,
      stage,
      extraWalls,
      cartX,
      cartZ,
      pad,
      repathInterval,
    });
  }

  // CASE D: Descending DOWN from 2F / mid-stair -> 1F via nearest staircase!
  let stair =
    dungeonArch.stairs.find((st) => st.id === agent.activeStairId) ??
    pickNearestStair(agent.x, agent.z, targetX, targetZ, dungeonArch.stairs, true);
  if (!stair) return false;
  agent.activeStairId = stair.id;
  const ep = getStairEndpoints(stair);
  const distToTop = Math.hypot(ep.topX - agent.x, ep.topZ - agent.z);
  if (onStairNow || curY < stair.highY - 0.25 || distToTop < 1.15) {
    // Walk cleanly down staircase to ground exit!
    const moved = walkDirectElevated(ep.footX, ep.footZ, speed * 0.92);
    if ((agent.y ?? 0) < 0.18 && Math.hypot(ep.footX - agent.x, ep.footZ - agent.z) < 0.9) {
      agent.y = 0;
      agent.activeStairId = null;
    }
    return moved;
  }
  // Walk across 2F catwalk to the top of the staircase first!
  return walkDirectElevated(ep.topX, ep.topZ, speed);
}
