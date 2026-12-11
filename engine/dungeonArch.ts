/**
 * P1 Multi-Room & Multi-Story 3D Dungeon Architecture Engine (`v7.20`)
 * - Enclosed Security Control Room (3 walls + bulletproof observation glass + ceiling beams + doorway)
 *   containing the Security Master Override Terminal (permanently disables ALL cameras & lasers
 *   and opens ALL security shutters when breached!)
 * - Real Corridor Wing Partition Walls flanking Swing Doors & Electric Security Shutters so
 *   closing doors/shutters genuinely seals corridor choke points!
 * - 2nd-Floor Steel Catwalk Galleries & Climbable 3D Staircases (real elevation Y = 0 <-> 2.65m!)
 * - Multi-Story Stairway Navigation Helpers for 2F Stair-Climbing Guard AI!
 * - Zero-allocation cached WallBox projection (`allArchWalls = roomWalls + closedBlockers`).
 */
import * as THREE from 'three';
import type {StageDefinition, WallBox} from '../types';

export type KeyColorId = 'gold' | 'cyan' | 'crimson';

export interface DungeonDoorSpec {
  id: string;
  x: number;
  z: number;
  /** 'x' = spans along X axis (blocks N/S movement); 'z' = spans along Z axis (blocks E/W movement) */
  orientation: 'x' | 'z';
  width: number;
  locked: boolean;
  keyId?: string;
  keyColor: KeyColorId;
  labelJa: string;
  labelEn: string;
}

export interface DungeonKeySpec {
  id: string;
  x: number;
  z: number;
  y: number;
  keyColor: KeyColorId;
  labelJa: string;
  labelEn: string;
}

export interface SecurityShutterSpec {
  id: string;
  x: number;
  z: number;
  orientation: 'x' | 'z';
  width: number;
  switchX: number;
  switchZ: number;
  defaultClosed: boolean;
  labelJa: string;
  labelEn: string;
}

export interface CatwalkDeckSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  /** Which side has a safe drop-down opening cutout in the guardrail */
  dropSide?: 'north' | 'south' | 'east' | 'west';
}

export interface StairRampSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  lowY: number;
  highY: number;
  /** Walking in this direction ascends from lowY to highY */
  ascendDir: 'north' | 'south' | 'east' | 'west';
}

export interface EnclosedRoomSpec {
  id: string;
  kind: 'security_control' | 'corridor_wing';
  x: number;
  z: number;
  w: number;
  d: number;
  wallHeight: number;
  doorSide: 'south' | 'north' | 'east' | 'west';
  doorWidth: number;
  labelJa: string;
  labelEn: string;
}

export interface ControlRoomTerminalSpec {
  id: string;
  x: number;
  z: number;
  roomId: string;
  labelJa: string;
  labelEn: string;
}

/** Wave 3 #8: 2F High-Ground Hanging Sign Drop Trap! */
export interface HangingSignTrapSpec {
  id: string;
  /** 1F drop impact zone (underneath the overhanging sign) */
  x: number;
  z: number;
  /** 2F catwalk release lever coordinates */
  latchX: number;
  latchZ: number;
  latchY: number;
  labelJa: string;
  labelEn: string;
}

/** Wave 3 #8: 2F High-Ground Zipline Cable spanning across the arena! */
export interface ZiplineSpec {
  id: string;
  ax: number;
  az: number;
  ay: number;
  bx: number;
  bz: number;
  by: number;
  labelJa: string;
  labelEn: string;
}

export interface StageDungeonArch {
  doors: DungeonDoorSpec[];
  keys: DungeonKeySpec[];
  shutters: SecurityShutterSpec[];
  catwalks: CatwalkDeckSpec[];
  stairs: StairRampSpec[];
  rooms: EnclosedRoomSpec[];
  /** Static partition walls (enclosed Security Control Room walls + corridor shutter/door wing walls) */
  roomWalls: WallBox[];
  controlTerminal: ControlRoomTerminalSpec | null;
  hangingSign: HangingSignTrapSpec | null;
  zipline: ZiplineSpec | null;
}

export interface DungeonArchRuntime {
  openDoorIds: Set<string>;
  unlockedDoorIds: Set<string>;
  collectedKeyIds: Set<string>;
  closedShutterIds: Set<string>;
  controlRoomOverridden: boolean;
  /** Reusable zero-GC WallBox list for currently closed doors & shutters only */
  closedBlockers: WallBox[];
  /** Reusable zero-GC combined WallBox list (`arch.roomWalls` + `closedBlockers`) */
  allArchWalls: WallBox[];
  /** Monotonic version bumped whenever a door/shutter opens or closes */
  version: number;
}

export const CATWALK_HEIGHT = 2.65;

export function createDungeonArchRuntime(
  arch: StageDungeonArch,
): DungeonArchRuntime {
  const closedShutterIds = new Set<string>();
  for (let i = 0; i < arch.shutters.length; i++) {
    if (arch.shutters[i].defaultClosed) {
      closedShutterIds.add(arch.shutters[i].id);
    }
  }
  const rt: DungeonArchRuntime = {
    openDoorIds: new Set<string>(),
    unlockedDoorIds: new Set<string>(),
    collectedKeyIds: new Set<string>(),
    closedShutterIds,
    controlRoomOverridden: false,
    closedBlockers: [],
    allArchWalls: [],
    version: 1,
  };
  rebuildClosedArchBlockers(arch, rt);
  return rt;
}

/**
 * Rebuilds the cached WallBox[] representing every currently CLOSED door, CLOSED shutter,
 * plus static room/corridor partition walls (`allArchWalls`). Zero per-frame allocations!
 */
export function rebuildClosedArchBlockers(
  arch: StageDungeonArch,
  rt: DungeonArchRuntime,
): void {
  rt.closedBlockers.length = 0;
  rt.allArchWalls.length = 0;
  for (let i = 0; i < arch.roomWalls.length; i++) {
    rt.allArchWalls.push(arch.roomWalls[i]);
  }
  for (let i = 0; i < arch.doors.length; i++) {
    const door = arch.doors[i];
    if (rt.openDoorIds.has(door.id)) continue;
    const isX = door.orientation === 'x';
    const wb: WallBox = {
      id: `arch_door_${door.id}`,
      x: door.x,
      z: door.z,
      w: isX ? door.width : 0.42,
      h: 2.8,
      d: isX ? 0.42 : door.width,
      kind: 'wall',
    };
    rt.closedBlockers.push(wb);
    rt.allArchWalls.push(wb);
  }
  for (let i = 0; i < arch.shutters.length; i++) {
    const sh = arch.shutters[i];
    if (!rt.closedShutterIds.has(sh.id)) continue;
    const isX = sh.orientation === 'x';
    const wb: WallBox = {
      id: `arch_shutter_${sh.id}`,
      x: sh.x,
      z: sh.z,
      w: isX ? sh.width : 0.52,
      h: 3.0,
      d: isX ? 0.52 : sh.width,
      kind: 'wall',
    };
    rt.closedBlockers.push(wb);
    rt.allArchWalls.push(wb);
  }
  rt.version += 1;
}

/**
 * Builds the solid perimeter WallBox segments for an enclosed 3D room with a south-facing doorway.
 */
function buildEnclosedRoomWalls(room: EnclosedRoomSpec): WallBox[] {
  const t = 0.32;
  const hw = room.w * 0.5;
  const hd = room.d * 0.5;
  const walls: WallBox[] = [];
  // Back wall (-Z north)
  walls.push({
    id: `${room.id}_w_north`,
    x: room.x,
    z: room.z - hd,
    w: room.w + t,
    h: room.wallHeight,
    d: t,
    kind: 'wall',
  });
  // Left wall (-X west)
  walls.push({
    id: `${room.id}_w_west`,
    x: room.x - hw,
    z: room.z,
    w: t,
    h: room.wallHeight,
    d: room.d,
    kind: 'wall',
  });
  // Right wall (+X east)
  walls.push({
    id: `${room.id}_w_east`,
    x: room.x + hw,
    z: room.z,
    w: t,
    h: room.wallHeight,
    d: room.d,
    kind: 'wall',
  });
  // Front wall (+Z south) split cleanly left & right of the Security Doorway!
  const flankW = Math.max(0.45, (room.w - room.doorWidth) * 0.5);
  walls.push({
    id: `${room.id}_w_south_l`,
    x: room.x - room.doorWidth * 0.5 - flankW * 0.5,
    z: room.z + hd,
    w: flankW,
    h: room.wallHeight,
    d: t,
    kind: 'wall',
  });
  walls.push({
    id: `${room.id}_w_south_r`,
    x: room.x + room.doorWidth * 0.5 + flankW * 0.5,
    z: room.z + hd,
    w: flankW,
    h: room.wallHeight,
    d: t,
    kind: 'wall',
  });
  return walls;
}

/**
 * Generates clean, collision-safe P1 Multi-Room & Multi-Story 3D Dungeon Architecture for ANY stage:
 * - Enclosed 3D Security Control Room (`監視室`) with bulletproof glass windows, ceiling lintels,
 *   keycard-locked security door & interior Security Master Override Terminal!
 * - Corridor Wing Partition Walls flanking the Electric Security Shutter & Swing Door!
 * - Twin 3D Staircases ascending smoothly to the 2nd-Floor Steel Catwalk Overlook (`Y = 2.65m`)!
 */
export function buildStageDungeonArch(stage: StageDefinition): StageDungeonArch {
  const half = stage.arenaHalfSize;
  const isDojo = stage.arenaHalfSize <= 11.5;
  if (isDojo) {
    return {
      doors: [
        {
          id: 'dojo_door1',
          x: -2.6,
          z: -4.2,
          orientation: 'x',
          width: 2.3,
          locked: false,
          keyColor: 'cyan',
          labelJa: '🚪 独房セキュリティ扉',
          labelEn: '🚪 Security Door',
        },
      ],
      keys: [],
      shutters: [],
      catwalks: [],
      stairs: [],
      rooms: [],
      roomWalls: [],
      controlTerminal: null,
      hangingSign: null,
      zipline: null,
    };
  }

  // Action Gym: Dedicated 360° Multi-Room & 2F Stair-Climbing Showcase!
  if (stage.name.includes('検証ジム') || stage.nameEn.includes('Test Gym')) {
    const gymRoom: EnclosedRoomSpec = {
      id: 'gym_sec_room',
      kind: 'security_control',
      x: -9.0,
      z: -5.0,
      w: 4.4,
      d: 3.6,
      wallHeight: 3.1,
      doorSide: 'south',
      doorWidth: 2.35,
      labelJa: '🖥️ 監視室',
      labelEn: '🖥️ SECURITY ROOM',
    };
    const roomWalls = buildEnclosedRoomWalls(gymRoom);
    // Flanking corridor wing walls on both sides of the Gym Security Shutter
    roomWalls.push(
      {
        id: 'gym_shutter_wing_l',
        x: 1.85,
        z: -4.2,
        w: 1.25,
        h: 3.1,
        d: 0.34,
        kind: 'wall',
      },
      {
        id: 'gym_shutter_wing_r',
        x: 6.55,
        z: -4.2,
        w: 1.25,
        h: 3.1,
        d: 0.34,
        kind: 'wall',
      },
    );

    return {
      rooms: [gymRoom],
      roomWalls,
      controlTerminal: {
        id: 'gym_term_master',
        x: gymRoom.x,
        z: gymRoom.z - 0.85,
        roomId: gymRoom.id,
        labelJa: '🖥️ 監視室マスター端末',
        labelEn: '🖥️ Security Master Terminal',
      },
      catwalks: [
        {
          id: 'gym_cw_north',
          x: 0,
          z: -9.8,
          w: 11.4,
          d: 2.6,
          y: CATWALK_HEIGHT,
          dropSide: 'south',
        },
        {
          id: 'gym_cw_east',
          x: 9.8,
          z: -2.0,
          w: 2.6,
          d: 10.0,
          y: CATWALK_HEIGHT,
          dropSide: 'west',
        },
      ],
      stairs: [
        {
          id: 'gym_st_nw',
          x: -5.8,
          z: -6.4,
          w: 2.1,
          d: 4.3,
          lowY: 0,
          highY: CATWALK_HEIGHT,
          ascendDir: 'north',
        },
        {
          id: 'gym_st_se',
          x: 9.8,
          z: 5.2,
          w: 2.1,
          d: 4.4,
          lowY: 0,
          highY: CATWALK_HEIGHT,
          ascendDir: 'north',
        },
      ],
      keys: [
        {
          id: 'gym_key_gold',
          x: 0,
          z: -9.8,
          y: CATWALK_HEIGHT,
          keyColor: 'gold',
          labelJa: '🔑 2Fゴールド鍵カード',
          labelEn: '🔑 2F Gold Keycard',
        },
      ],
      doors: [
        {
          id: 'gym_door_lock',
          x: gymRoom.x,
          z: gymRoom.z + gymRoom.d * 0.5,
          orientation: 'x',
          width: 2.35,
          locked: true,
          keyId: 'gym_key_gold',
          keyColor: 'gold',
          labelJa: '🔒 監視室・保安扉',
          labelEn: '🔒 Security Room Door',
        },
        {
          id: 'gym_door_swing',
          x: 0,
          z: -1.4,
          orientation: 'x',
          width: 2.3,
          locked: false,
          keyColor: 'cyan',
          labelJa: '🚪 鋼鉄スイング扉',
          labelEn: '🚪 Steel Swing Door',
        },
      ],
      shutters: [
        {
          id: 'gym_shutter_a',
          x: 4.2,
          z: -4.2,
          orientation: 'x',
          width: 3.3,
          switchX: 6.4,
          switchZ: -3.1,
          defaultClosed: true,
          labelJa: '🚧 電動セキュリティシャッター',
          labelEn: '🚧 Security Shutter',
        },
      ],
      hangingSign: {
        id: 'gym_sign_trap',
        x: -2.4,
        z: -6.8,
        latchX: -2.4,
        latchZ: -8.75,
        latchY: CATWALK_HEIGHT,
        labelJa: '🏗️ 吊り看板落としレバー',
        labelEn: '🏗️ Drop Hanging Sign',
      },
      zipline: {
        id: 'gym_zipline',
        ax: -4.4,
        az: -9.8,
        ay: CATWALK_HEIGHT,
        bx: 9.8,
        bz: 1.6,
        by: CATWALK_HEIGHT,
        labelJa: '🚡 2Fジップライン滑走',
        labelEn: '🚡 2F Zipline Glide',
      },
    };
  }

  // Collision-safe spot finder checking walls, conveyors, spawn, mailbox, safe, breaker, mic & NPC starts!
  const isGroundSpotClear = (cx: number, cz: number, hw: number, hd: number) => {
    if (
      Math.abs(cx) + hw > half - 1.1 ||
      Math.abs(cz) + hd > half - 1.1
    ) {
      return false;
    }
    for (let i = 0; i < stage.walls.length; i++) {
      const w = stage.walls[i];
      if (
        Math.abs(cx - w.x) < hw + w.w * 0.5 + 0.55 &&
        Math.abs(cz - w.z) < hd + w.d * 0.5 + 0.55
      ) {
        return false;
      }
    }
    if (stage.conveyors) {
      for (let i = 0; i < stage.conveyors.length; i++) {
        const cb = stage.conveyors[i];
        if (
          Math.abs(cx - cb.x) < hw + cb.w * 0.5 + 0.5 &&
          Math.abs(cz - cb.z) < hd + cb.d * 0.5 + 0.5
        ) {
          return false;
        }
      }
    }
    const keyPts: Array<[number, number, number]> = [
      [stage.spawnPos[0], stage.spawnPos[1], 2.8],
      [stage.mailboxPos[0], stage.mailboxPos[1], 2.6],
      [stage.safePos[0], stage.safePos[1], 2.2],
      [stage.breakerPos[0], stage.breakerPos[1], 2.0],
      [stage.micPos[0], stage.micPos[1], 2.0],
    ];
    for (let i = 0; i < keyPts.length; i++) {
      const [px, pz, pad] = keyPts[i];
      if (Math.abs(cx - px) < hw + pad && Math.abs(cz - pz) < hd + pad) {
        return false;
      }
    }
    for (let i = 0; i < stage.npcs.length; i++) {
      const wp0 = stage.npcs[i].waypoints[0];
      if (
        wp0 &&
        Math.abs(cx - wp0[0]) < hw + 0.85 &&
        Math.abs(cz - wp0[1]) < hd + 0.85
      ) {
        return false;
      }
    }
    return true;
  };

  const pickClearSpot = (
    candidates: Array<[number, number]>,
    hw: number,
    hd: number,
  ): [number, number] => {
    for (let i = 0; i < candidates.length; i++) {
      const [cx, cz] = candidates[i];
      if (isGroundSpotClear(cx, cz, hw, hd)) return [cx, cz];
    }
    return candidates[0];
  };

  // Standard & EX Nights (Night 1 – Night 20 & Infinite Dungeon)
  const cwZ = half <= 15.2 ? -10.1 : -10.4;
  const cwSpan = Math.min(10.8, half * 0.7);
  const stairLen = 3.8;
  const stairCenterX = cwSpan * 0.5 + stairLen * 0.5 - 0.12;
  const lv = stage.level;
  const flipX = lv % 2 === 0 ? -1 : 1;

  // 1. Enclosed Security Control Room (`監視室`) — 4.3m x 3.4m enclosed room with South Keycard Door!
  const roomW = 4.3;
  const roomD = 3.4;
  const [roomX, roomZ] = pickClearSpot(
    [
      [flipX * (half - 4.4), -3.6],
      [-flipX * (half - 4.4), -3.6],
      [flipX * (half - 4.6), 4.6],
      [-flipX * (half - 4.6), 4.6],
      [flipX * (half * 0.56), -3.5],
    ],
    roomW * 0.5 + 0.35,
    roomD * 0.5 + 0.45,
  );
  const secRoom: EnclosedRoomSpec = {
    id: `sec_room_${lv}`,
    kind: 'security_control',
    x: roomX,
    z: roomZ,
    w: roomW,
    d: roomD,
    wallHeight: 3.05,
    doorSide: 'south',
    doorWidth: 2.3,
    labelJa: '🖥️ 監視室',
    labelEn: '🖥️ SECURITY ROOM',
  };
  const roomWalls = buildEnclosedRoomWalls(secRoom);
  const lockedDoorX = secRoom.x;
  const lockedDoorZ = secRoom.z + secRoom.d * 0.5;

  // 2. Corridor Swing Door + Flanking Wing Partition Walls (placed opposite the Control Room!)
  const [swingDoorX, swingDoorZ] = pickClearSpot(
    [
      [-flipX * (half * 0.54), 2.4],
      [-flipX * (half * 0.48), -1.2],
      [flipX * (half * 0.48), 5.6],
    ],
    1.5,
    0.55,
  );
  // Add compact flanking corridor pillars/wing walls beside swing door if clear
  const swWingL: [number, number] = [swingDoorX - 1.65, swingDoorZ];
  const swWingR: [number, number] = [swingDoorX + 1.65, swingDoorZ];
  if (isGroundSpotClear(swWingL[0], swWingL[1], 0.55, 0.25)) {
    roomWalls.push({
      id: `sw_wing_l_${lv}`,
      x: swWingL[0],
      z: swWingL[1],
      w: 0.95,
      h: 2.95,
      d: 0.32,
      kind: 'wall',
    });
  }
  if (isGroundSpotClear(swWingR[0], swWingR[1], 0.55, 0.25)) {
    roomWalls.push({
      id: `sw_wing_r_${lv}`,
      x: swWingR[0],
      z: swWingR[1],
      w: 0.95,
      h: 2.95,
      d: 0.32,
      kind: 'wall',
    });
  }

  // 3. Electric Security Shutter + Corridor Archway Wing Walls
  const [shutterX, shutterZ] = pickClearSpot(
    [
      [flipX * 3.8, 0.6],
      [-flipX * 3.8, 0.6],
      [0, 3.2],
    ],
    1.85,
    0.6,
  );
  const shWingL: [number, number] = [shutterX - 2.18, shutterZ];
  const shWingR: [number, number] = [shutterX + 2.18, shutterZ];
  if (isGroundSpotClear(shWingL[0], shWingL[1], 0.55, 0.28)) {
    roomWalls.push({
      id: `sh_wing_l_${lv}`,
      x: shWingL[0],
      z: shWingL[1],
      w: 0.95,
      h: 3.1,
      d: 0.36,
      kind: 'wall',
    });
  }
  if (isGroundSpotClear(shWingR[0], shWingR[1], 0.55, 0.28)) {
    roomWalls.push({
      id: `sh_wing_r_${lv}`,
      x: shWingR[0],
      z: shWingR[1],
      w: 0.95,
      h: 3.1,
      d: 0.36,
      kind: 'wall',
    });
  }
  const switchOffsetX = flipX > 0 ? 2.45 : -2.45;

  return {
    rooms: [secRoom],
    roomWalls,
    controlTerminal: {
      id: `ctrl_term_${lv}`,
      x: secRoom.x,
      z: secRoom.z - 0.78,
      roomId: secRoom.id,
      labelJa: '🖥️ 監視室マスター端末',
      labelEn: '🖥️ Security Master Terminal',
    },
    catwalks: [
      {
        id: `cw_main_${lv}`,
        x: 0,
        z: cwZ,
        w: cwSpan,
        d: 2.2,
        y: CATWALK_HEIGHT,
        dropSide: 'south',
      },
    ],
    stairs: [
      {
        id: `st_west_${lv}`,
        x: -stairCenterX,
        z: cwZ,
        w: stairLen,
        d: 2.0,
        lowY: 0,
        highY: CATWALK_HEIGHT,
        ascendDir: 'east',
      },
      {
        id: `st_east_${lv}`,
        x: stairCenterX,
        z: cwZ,
        w: stairLen,
        d: 2.0,
        lowY: 0,
        highY: CATWALK_HEIGHT,
        ascendDir: 'west',
      },
    ],
    keys: [
      {
        id: `key_gold_${lv}`,
        x: flipX * (cwSpan * 0.22),
        z: cwZ,
        y: CATWALK_HEIGHT,
        keyColor: 'gold',
        labelJa: '🔑 2F監視室キーカード',
        labelEn: '🔑 2F Control Room Keycard',
      },
    ],
    doors: [
      {
        id: `door_sec_${lv}`,
        x: lockedDoorX,
        z: lockedDoorZ,
        orientation: 'x',
        width: 2.3,
        locked: true,
        keyId: `key_gold_${lv}`,
        keyColor: 'gold',
        labelJa: '🔒 監視室・保安扉',
        labelEn: '🔒 Security Room Door',
      },
      {
        id: `door_sw_${lv}`,
        x: swingDoorX,
        z: swingDoorZ,
        orientation: 'x',
        width: 2.3,
        locked: false,
        keyColor: 'cyan',
        labelJa: '🚪 連絡スイング扉',
        labelEn: '🚪 Corridor Swing Door',
      },
    ],
    shutters: [
      {
        id: `shutter_${lv}`,
        x: shutterX,
        z: shutterZ,
        orientation: 'x',
        width: 3.3,
        switchX: THREE.MathUtils.clamp(
          shutterX + switchOffsetX,
          -half + 1.8,
          half - 1.8,
        ),
        switchZ: shutterZ + 1.15,
        defaultClosed: lv >= 2,
        labelJa: '🚧 電動セキュリティシャッター',
        labelEn: '🚧 Security Shutter',
      },
    ],
    hangingSign: {
      id: `sign_trap_${lv}`,
      x: -flipX * Math.min(2.6, cwSpan * 0.25),
      z: cwZ + 2.75,
      latchX: -flipX * Math.min(2.6, cwSpan * 0.25),
      latchZ: cwZ + 0.85,
      latchY: CATWALK_HEIGHT,
      labelJa: '🏗️ 吊り看板落としレバー',
      labelEn: '🏗️ Drop Hanging Sign',
    },
    zipline: {
      id: `zipline_${lv}`,
      ax: -cwSpan * 0.42,
      az: cwZ + 0.1,
      ay: CATWALK_HEIGHT,
      bx: cwSpan * 0.42,
      bz: cwZ + 0.1,
      by: CATWALK_HEIGHT,
      labelJa: '🚡 2Fジップライン滑走',
      labelEn: '🚡 2F Zipline Glide',
    },
  };
}

/**
 * Returns the exact ground-entry (foot) and 2F-landing (top) coordinates for a staircase,
 * used by the Multi-Story Stair-Climbing Guard AI (`v7.20`)!
 */
export function getStairEndpoints(st: StairRampSpec): {
  footX: number;
  footZ: number;
  topX: number;
  topZ: number;
} {
  if (st.ascendDir === 'north') {
    return {
      footX: st.x,
      footZ: st.z + st.d * 0.5 + 0.55,
      topX: st.x,
      topZ: st.z - st.d * 0.5 - 0.55,
    };
  }
  if (st.ascendDir === 'south') {
    return {
      footX: st.x,
      footZ: st.z - st.d * 0.5 - 0.55,
      topX: st.x,
      topZ: st.z + st.d * 0.5 + 0.55,
    };
  }
  if (st.ascendDir === 'east') {
    return {
      footX: st.x - st.w * 0.5 - 0.55,
      footZ: st.z,
      topX: st.x + st.w * 0.5 + 0.55,
      topZ: st.z,
    };
  }
  return {
    footX: st.x + st.w * 0.5 + 0.55,
    footZ: st.z,
    topX: st.x - st.w * 0.5 - 0.55,
    topZ: st.z,
  };
}

function pushOutBoxXZ(
  x: number,
  z: number,
  bx: number,
  bz: number,
  hw: number,
  hd: number,
  out: {x: number; z: number; blocked: boolean},
): void {
  const dx = x - bx;
  const dz = z - bz;
  if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
    out.blocked = true;
    const penX = hw - Math.abs(dx);
    const penZ = hd - Math.abs(dz);
    if (penX < penZ) {
      out.x = x + (dx >= 0 ? penX : -penX);
      out.z = z;
    } else {
      out.x = x;
      out.z = z + (dz >= 0 ? penZ : -penZ);
    }
  }
}

/**
 * Checks whether a point (x, z) is currently on a climbable staircase ramp.
 */
export function isPointOnStairRamp(
  x: number,
  z: number,
  py: number,
  arch: StageDungeonArch,
): boolean {
  for (let i = 0; i < arch.stairs.length; i++) {
    const st = arch.stairs[i];
    if (
      Math.abs(x - st.x) <= st.w * 0.5 + 0.14 &&
      Math.abs(z - st.z) <= st.d * 0.5 + 0.14 &&
      py >= st.lowY - 0.15 &&
      py <= st.highY + 0.4
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Idea #8 — Stair-Step IK Incline Sampler (`v7.30`):
 * Returns signed incline alignment in [-1..+1] when standing/walking on a 3D staircase:
 *   +1 = facing & climbing straight UP the stairs
 *   -1 = facing & descending straight DOWN the stairs
 *    0 = flat floor or 2F catwalk deck
 */
export function sampleStairInclineForHeading(
  x: number,
  z: number,
  py: number,
  rotY: number,
  arch: StageDungeonArch,
): number {
  for (let i = 0; i < arch.stairs.length; i++) {
    const st = arch.stairs[i];
    if (
      Math.abs(x - st.x) <= st.w * 0.5 + 0.18 &&
      Math.abs(z - st.z) <= st.d * 0.5 + 0.18 &&
      py >= st.lowY + 0.04 &&
      py <= st.highY - 0.04
    ) {
      const fwdX = -Math.sin(rotY);
      const fwdZ = -Math.cos(rotY);
      const upX =
        st.ascendDir === 'east' ? 1 : st.ascendDir === 'west' ? -1 : 0;
      const upZ =
        st.ascendDir === 'south' ? 1 : st.ascendDir === 'north' ? -1 : 0;
      return THREE.MathUtils.clamp(fwdX * upX + fwdZ * upZ, -1, 1);
    }
  }
  return 0;
}

/**
 * Pure analytical multi-story ground elevation sampler (zero physics jitter!).
 * Enforces realistic step-up height limits (<= 0.78m) so neither players nor NPCs
 * can teleport sideways onto a mid-stair!
 */
export function sampleDungeonFloorElevation(
  x: number,
  z: number,
  curY: number,
  arch: StageDungeonArch,
): number {
  let bestY = 0;

  for (let i = 0; i < arch.stairs.length; i++) {
    const st = arch.stairs[i];
    const alongNS = st.ascendDir === 'north' || st.ascendDir === 'south';
    const hw = st.w * 0.5 + (alongNS ? 0.04 : 0.24);
    const hd = st.d * 0.5 + (alongNS ? 0.24 : 0.04);
    if (Math.abs(x - st.x) <= hw && Math.abs(z - st.z) <= hd) {
      let frac = 0;
      if (st.ascendDir === 'north') {
        frac = (st.z + st.d * 0.5 - z) / Math.max(0.1, st.d);
      } else if (st.ascendDir === 'south') {
        frac = (z - (st.z - st.d * 0.5)) / Math.max(0.1, st.d);
      } else if (st.ascendDir === 'east') {
        frac = (x - (st.x - st.w * 0.5)) / Math.max(0.1, st.w);
      } else {
        frac = (st.x + st.w * 0.5 - x) / Math.max(0.1, st.w);
      }
      const stepY = THREE.MathUtils.lerp(
        st.lowY,
        st.highY,
        THREE.MathUtils.clamp(frac, 0, 1),
      );
      if (stepY <= curY + 0.78 || curY >= st.highY - 0.55) {
        if (stepY > bestY) bestY = stepY;
      }
    }
  }

  for (let i = 0; i < arch.catwalks.length; i++) {
    const cw = arch.catwalks[i];
    const hw = cw.w * 0.5 + 0.12;
    const hd = cw.d * 0.5 + 0.12;
    if (Math.abs(x - cw.x) <= hw && Math.abs(z - cw.z) <= hd) {
      if (curY >= cw.y - 0.62) {
        if (cw.y > bestY) bestY = cw.y;
      }
    }
  }

  return bestY;
}

const archPushScratch = {x: 0, z: 0, blocked: false};

/**
 * Full 3D Multi-Room & Multi-Story Architectural Collision Solver (`v7.20`):
 * - Ground Level (`py < 2.2`):
 *     * Solid enclosed room partition walls, corridor wing walls, closed doors & closed shutters
 *     * Solid steel support columns under every 2F catwalk
 *     * Solid staircase side-stringers
 * - Elevated 2F Catwalk Level (`py >= deck.y - 0.55`):
 *     * Solid steel back & side guardrails (open only at staircases & cyan drop-down gap!)
 */
export function resolveDungeonArchPhysics(
  x: number,
  z: number,
  py: number,
  radius: number,
  arch: StageDungeonArch,
  rt: DungeonArchRuntime,
): {x: number; z: number; blocked: boolean} {
  archPushScratch.x = x;
  archPushScratch.z = z;
  archPushScratch.blocked = false;

  // 1. Ground-level blockers: room walls, corridor wings, closed doors, closed shutters & columns
  if (py < 2.2) {
    for (let i = 0; i < rt.allArchWalls.length; i++) {
      const b = rt.allArchWalls[i];
      pushOutBoxXZ(
        archPushScratch.x,
        archPushScratch.z,
        b.x,
        b.z,
        b.w * 0.5 + radius,
        b.d * 0.5 + radius,
        archPushScratch,
      );
    }
    // Solid Surveillance Console Desk collider inside the Security Control Room
    if (arch.controlTerminal) {
      pushOutBoxXZ(
        archPushScratch.x,
        archPushScratch.z,
        arch.controlTerminal.x,
        arch.controlTerminal.z,
        1.15 + radius,
        0.39 + radius,
        archPushScratch,
      );
    }

    for (let i = 0; i < arch.catwalks.length; i++) {
      const cw = arch.catwalks[i];
      if (py >= cw.y - 0.25) continue;
      const colR = 0.14 + radius;
      const cxOff = cw.w * 0.46;
      const czOff = cw.d * 0.42;
      const cols: Array<[number, number]> = [
        [cw.x - cxOff, cw.z - czOff],
        [cw.x + cxOff, cw.z - czOff],
        [cw.x - cxOff, cw.z + czOff],
        [cw.x + cxOff, cw.z + czOff],
      ];
      for (let c = 0; c < 4; c++) {
        const dx = archPushScratch.x - cols[c][0];
        const dz = archPushScratch.z - cols[c][1];
        const dist = Math.hypot(dx, dz);
        if (dist > 0.0001 && dist < colR) {
          archPushScratch.blocked = true;
          const push = colR - dist;
          archPushScratch.x += (dx / dist) * push;
          archPushScratch.z += (dz / dist) * push;
        }
      }
    }
  }

  // 2. Staircase twin side-stringer / handrail colliders
  for (let i = 0; i < arch.stairs.length; i++) {
    const st = arch.stairs[i];
    if (py > st.highY + 0.5) continue;
    const alongNS = st.ascendDir === 'north' || st.ascendDir === 'south';
    if (alongNS) {
      const railHalfZ = st.d * 0.5 - 0.12;
      if (Math.abs(archPushScratch.z - st.z) < railHalfZ + radius) {
        pushOutBoxXZ(
          archPushScratch.x,
          archPushScratch.z,
          st.x - st.w * 0.48,
          st.z,
          0.08 + radius,
          railHalfZ + radius * 0.5,
          archPushScratch,
        );
        pushOutBoxXZ(
          archPushScratch.x,
          archPushScratch.z,
          st.x + st.w * 0.48,
          st.z,
          0.08 + radius,
          railHalfZ + radius * 0.5,
          archPushScratch,
        );
      }
    } else {
      const railHalfX = st.w * 0.5 - 0.12;
      if (Math.abs(archPushScratch.x - st.x) < railHalfX + radius) {
        pushOutBoxXZ(
          archPushScratch.x,
          archPushScratch.z,
          st.x,
          st.z - st.d * 0.48,
          railHalfX + radius * 0.5,
          0.08 + radius,
          archPushScratch,
        );
        pushOutBoxXZ(
          archPushScratch.x,
          archPushScratch.z,
          st.x,
          st.z + st.d * 0.48,
          railHalfX + radius * 0.5,
          0.08 + radius,
          archPushScratch,
        );
      }
    }
  }

  // 3. Elevated 2F Catwalk Steel Guardrail Containment
  for (let i = 0; i < arch.catwalks.length; i++) {
    const cw = arch.catwalks[i];
    if (py < cw.y - 0.55) continue;
    const inDeckX = Math.abs(archPushScratch.x - cw.x) <= cw.w * 0.5 + 0.25;
    const inDeckZ = Math.abs(archPushScratch.z - cw.z) <= cw.d * 0.5 + 0.25;
    if (!inDeckX || !inDeckZ) continue;

    const minSafeZ = cw.z - cw.d * 0.5 + 0.12 + radius;
    if (archPushScratch.z < minSafeZ) {
      const northStairOpen = arch.stairs.some(
        (st) =>
          Math.abs(archPushScratch.x - st.x) <= st.w * 0.48 &&
          Math.abs(st.z + st.d * 0.5 - (cw.z - cw.d * 0.5)) < 0.85,
      );
      if (!northStairOpen) {
        archPushScratch.z = minSafeZ;
        archPushScratch.blocked = true;
      }
    }

    const maxSafeZ = cw.z + cw.d * 0.5 - 0.12 - radius;
    if (archPushScratch.z > maxSafeZ) {
      const inDropGap =
        cw.dropSide === 'south' && Math.abs(archPushScratch.x - cw.x) <= 1.02;
      const southStairOpen = arch.stairs.some(
        (st) =>
          Math.abs(archPushScratch.x - st.x) <= st.w * 0.48 &&
          Math.abs(st.z - st.d * 0.5 - (cw.z + cw.d * 0.5)) < 1.15,
      );
      if (!inDropGap && !southStairOpen) {
        archPushScratch.z = maxSafeZ;
        archPushScratch.blocked = true;
      }
    }

    const minSafeX = cw.x - cw.w * 0.5 + 0.12 + radius;
    if (archPushScratch.x < minSafeX) {
      const westOpen =
        (cw.dropSide === 'west' && Math.abs(archPushScratch.z - cw.z) <= 1.25) ||
        arch.stairs.some(
          (st) =>
            Math.abs(archPushScratch.z - st.z) <= st.d * 0.48 &&
            Math.abs(st.x + st.w * 0.5 - (cw.x - cw.w * 0.5)) < 0.85,
        ) ||
        arch.catwalks.some(
          (other) =>
            other.id !== cw.id &&
            Math.abs(archPushScratch.z - other.z) <= other.d * 0.5 + 0.3 &&
            other.x + other.w * 0.5 >= cw.x - cw.w * 0.5 - 0.5,
        );
      if (!westOpen) {
        archPushScratch.x = minSafeX;
        archPushScratch.blocked = true;
      }
    }
    const maxSafeX = cw.x + cw.w * 0.5 - 0.12 - radius;
    if (archPushScratch.x > maxSafeX) {
      const eastOpen =
        (cw.dropSide === 'east' && Math.abs(archPushScratch.z - cw.z) <= 1.25) ||
        arch.stairs.some(
          (st) =>
            Math.abs(archPushScratch.z - st.z) <= st.d * 0.48 &&
            Math.abs(st.x - st.w * 0.5 - (cw.x + cw.w * 0.5)) < 0.85,
        ) ||
        arch.catwalks.some(
          (other) =>
            other.id !== cw.id &&
            Math.abs(archPushScratch.z - other.z) <= other.d * 0.5 + 0.3 &&
            other.x - other.w * 0.5 <= cw.x + cw.w * 0.5 + 0.5,
        );
      if (!eastOpen) {
        archPushScratch.x = maxSafeX;
        archPushScratch.blocked = true;
      }
    }
  }

  return archPushScratch;
}

/** Backwards-compatible alias */
export const resolveClosedArchPush = (
  x: number,
  z: number,
  py: number,
  radius: number,
  rt: DungeonArchRuntime,
): {x: number; z: number; blocked: boolean} =>
  resolveDungeonArchPhysics(
    x,
    z,
    py,
    radius,
    {
      doors: [],
      keys: [],
      shutters: [],
      catwalks: [],
      stairs: [],
      rooms: [],
      roomWalls: [],
      controlTerminal: null,
      hangingSign: null,
      zipline: null,
    },
    rt,
  );

/**
 * Mirrors P1 multi-room & multi-story architecture horizontally when Mirror Mode is enabled.
 */
export function mirrorStageDungeonArch(arch: StageDungeonArch): StageDungeonArch {
  return {
    doors: arch.doors.map((d) => ({...d, x: -d.x})),
    keys: arch.keys.map((k) => ({...k, x: -k.x})),
    shutters: arch.shutters.map((s) => ({...s, x: -s.x, switchX: -s.switchX})),
    catwalks: arch.catwalks.map((c) => ({...c, x: -c.x})),
    stairs: arch.stairs.map((st) => ({
      ...st,
      x: -st.x,
      ascendDir:
        st.ascendDir === 'east'
          ? 'west'
          : st.ascendDir === 'west'
            ? 'east'
            : st.ascendDir,
    })),
    rooms: arch.rooms.map((r) => ({...r, x: -r.x})),
    roomWalls: arch.roomWalls.map((w) => ({...w, x: -w.x})),
    controlTerminal: arch.controlTerminal
      ? {...arch.controlTerminal, x: -arch.controlTerminal.x}
      : null,
    hangingSign: arch.hangingSign
      ? {
          ...arch.hangingSign,
          x: -arch.hangingSign.x,
          latchX: -arch.hangingSign.latchX,
        }
      : null,
    zipline: arch.zipline
      ? {
          ...arch.zipline,
          ax: -arch.zipline.ax,
          bx: -arch.zipline.bx,
        }
      : null,
  };
}
