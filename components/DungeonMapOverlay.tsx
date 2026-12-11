/**
 * Milestone 1 / Sprint 1.3g — Live Tactical Dungeon Floor Map Overlay ([M] key / 🗺️ button).
 * Renders the full current floor blueprint (walls, iron bars, lockers, tables, ducts, safe,
 * breaker, broadcast mic, drop-off postbox, live player position/heading, and all live NPCs
 * with mood colors & vision cones) so Over-the-Shoulder / 1st-Person dungeon exploration
 * has crystal-clear spatial awareness at a glance.
 */
import React from 'react';
import type {StageDungeonArch} from '../engine/dungeonArch';
import type {Lang, NpcMood, StageDefinition} from '../types';

export interface DungeonMapNpcMarker {
  id: string;
  name: string;
  role: string;
  x: number;
  y?: number;
  z: number;
  rotY: number;
  mood: NpcMood;
  visionRange: number;
  visionHalfAngle: number;
  isFriendly: boolean;
}

export interface DungeonMapSnapshot {
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  openDoorIds?: string[];
  closedShutterIds?: string[];
  collectedKeyIds?: string[];
  controlRoomOverridden?: boolean;
  px: number;
  py?: number;
  pz: number;
  rotY: number;
  safeOpened: boolean;
  mailboxUnlocked: boolean;
  extinguishers?: Array<{id: string; x: number; z: number; popped: boolean}>;
  alarmBells?: Array<{id: string; x: number; z: number; cooldown: number; ringTimer: number}>;
  goldenFilmRoll?: {x: number; z: number; collected: boolean} | null;
  npcs: DungeonMapNpcMarker[];
}

export function DungeonMapOverlay({
  snapshot,
  lang,
  onClose,
}: {
  snapshot: DungeonMapSnapshot;
  lang: Lang;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  const {
    stage,
    dungeonArch,
    openDoorIds = [],
    closedShutterIds = [],
    collectedKeyIds = [],
    controlRoomOverridden = false,
    px,
    py = 0,
    pz,
    rotY,
    safeOpened,
    mailboxUnlocked,
    extinguishers = [],
    alarmBells = [],
    goldenFilmRoll = null,
    npcs,
  } = snapshot;
  const onSecondFloor = py > 1.35;
  const half = Math.max(8, stage.arenaHalfSize);
  const viewSize = 440;
  const pad = 22;
  const inner = viewSize - pad * 2;
  const toSvg = (v: number) => pad + ((v + half) / (half * 2)) * inner;
  const scaleLen = (len: number) => (len / (half * 2)) * inner;

  const pSx = toSvg(px);
  const pSz = toSvg(pz);
  // Facing direction (-Z forward): fwdX = -sin(rotY), fwdZ = -cos(rotY)
  const pDeg = (Math.atan2(-Math.sin(rotY), -Math.cos(rotY)) * 180) / Math.PI;

  const npcColor = (m: DungeonMapNpcMarker): string => {
    if (m.mood === 'stunned') return '#94a3b8';
    if (
      m.mood === 'charmed' ||
      m.mood === 'rendezvous' ||
      m.mood === 'triangle'
    ) {
      return '#f472b6';
    }
    if (m.mood === 'bribed' || m.mood === 'salute') return '#facc15';
    if (m.mood === 'alert') return '#ef4444';
    if (m.role === 'director' || m.role === 'inspector_boss') return '#c084fc';
    if (m.isFriendly) return '#22d3ee';
    return '#fb923c';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}>
      <div
        className="w-full max-w-[560px] max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-slate-900/95 border-2 border-cyan-400/80 shadow-2xl p-3 sm:p-4 text-slate-100"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-cyan-500/30">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
              {isEn ? 'DUNGEON FLOOR BLUEPRINT' : 'ダンジョン全体見取り図 [M]'}
            </div>
            <h2 className="text-base sm:text-lg font-black text-amber-300 leading-tight flex items-center gap-2">
              <span>🗺️ {isEn ? stage.nameEn : stage.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-black border ${
                  onSecondFloor
                    ? 'bg-amber-400 text-stone-950 border-white'
                    : 'bg-slate-800 text-cyan-200 border-cyan-500/60'
                }`}>
                {onSecondFloor ? '🪜 2F CATWALK' : '1F FLOOR'}
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs shadow">
            {isEn ? 'CLOSE [M]' : '閉じる [M]'}
          </button>
        </div>

        <div className="relative flex justify-center">
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="w-full max-w-[420px] aspect-square rounded-xl bg-[#071324] border border-cyan-500/40 shadow-inner">
            {/* Blueprint Grid */}
            {Array.from({length: 9}).map((_, gi) => {
              const p = pad + (inner * gi) / 8;
              return (
                <g key={gi}>
                  <line
                    x1={p}
                    y1={pad}
                    x2={p}
                    y2={viewSize - pad}
                    stroke="#0ea5e9"
                    strokeOpacity={0.14}
                    strokeWidth={1}
                  />
                  <line
                    x1={pad}
                    y1={p}
                    x2={viewSize - pad}
                    y2={p}
                    stroke="#0ea5e9"
                    strokeOpacity={0.14}
                    strokeWidth={1}
                  />
                </g>
              );
            })}

            {/* Arena Perimeter */}
            <rect
              x={pad}
              y={pad}
              width={inner}
              height={inner}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2.5}
              strokeOpacity={0.7}
            />

            {/* Walls, Bars, Lockers, Crawl-Under Tables & Vent Crawl Tunnels */}
            {stage.walls.map((w) => {
              const x = toSvg(w.x - w.w * 0.5);
              const y = toSvg(w.z - w.d * 0.5);
              const rw = Math.max(3, scaleLen(w.w));
              const rd = Math.max(3, scaleLen(w.d));
              const isCrawlDuct = w.kind === 'crawl_duct';
              const isCrawlUnder = w.kind === 'table' || w.kind === 'desk';
              const fill = isCrawlDuct
                ? '#0f766e'
                : w.kind === 'locker'
                  ? '#0284c7'
                  : w.kind === 'bars'
                    ? '#475569'
                    : isCrawlUnder
                      ? '#78350f'
                      : '#1e293b';
              const stroke = isCrawlDuct
                ? '#2dd4bf'
                : w.kind === 'locker'
                  ? '#38bdf8'
                  : isCrawlUnder
                    ? '#fbbf24'
                    : w.kind === 'bars'
                      ? '#cbd5e1'
                      : '#64748b';
              return (
                <g key={w.id}>
                  <rect
                    x={x}
                    y={y}
                    width={rw}
                    height={rd}
                    fill={fill}
                    fillOpacity={isCrawlDuct ? 0.55 : isCrawlUnder ? 0.65 : 1}
                    stroke={stroke}
                    strokeWidth={isCrawlDuct || w.kind === 'locker' ? 1.8 : 1.1}
                    strokeDasharray={
                      isCrawlDuct ? '3,2' : isCrawlUnder ? '2,2' : undefined
                    }
                    rx={1.5}
                  />
                  {isCrawlDuct && (
                    <text
                      x={x + rw * 0.5}
                      y={y + rd * 0.5 + 3}
                      textAnchor="middle"
                      fontSize="8"
                      fill="#99f6e4"
                      fontWeight="bold">
                      🕳️
                    </text>
                  )}
                </g>
              );
            })}

            {/* P1 Multi-Room & Multi-Story 3D Architecture: Security Control Room, Corridor Wings, 2F Catwalks, Stairs, Doors, Shutters & Keycards! */}
            {dungeonArch?.rooms.map((rm) => (
              <g key={rm.id}>
                <rect
                  x={toSvg(rm.x - rm.w * 0.5)}
                  y={toSvg(rm.z - rm.d * 0.5)}
                  width={Math.max(6, scaleLen(rm.w))}
                  height={Math.max(6, scaleLen(rm.d))}
                  fill={controlRoomOverridden ? '#064e3b' : '#1e1b4b'}
                  fillOpacity={0.72}
                  stroke={controlRoomOverridden ? '#34d399' : '#f43f5e'}
                  strokeWidth={2}
                  rx={2}
                />
                <text
                  x={toSvg(rm.x)}
                  y={toSvg(rm.z) + 3}
                  textAnchor="middle"
                  fontSize="8"
                  fill={controlRoomOverridden ? '#a7f3d0' : '#fecdd3'}
                  fontWeight="bold">
                  {controlRoomOverridden ? '🖥️済' : '🖥️監視室'}
                </text>
              </g>
            ))}
            {dungeonArch?.roomWalls
              .filter((w) => w.id.includes('_wing_'))
              .map((w) => (
                <rect
                  key={w.id}
                  x={toSvg(w.x - w.w * 0.5)}
                  y={toSvg(w.z - w.d * 0.5)}
                  width={Math.max(3, scaleLen(w.w))}
                  height={Math.max(3, scaleLen(w.d))}
                  fill="#334155"
                  stroke="#94a3b8"
                  strokeWidth={1.1}
                />
              ))}
            {dungeonArch?.catwalks.map((cw) => (
              <g key={cw.id}>
                <rect
                  x={toSvg(cw.x - cw.w * 0.5)}
                  y={toSvg(cw.z - cw.d * 0.5)}
                  width={Math.max(4, scaleLen(cw.w))}
                  height={Math.max(4, scaleLen(cw.d))}
                  fill="#eab308"
                  fillOpacity={0.22}
                  stroke="#facc15"
                  strokeWidth={1.8}
                  strokeDasharray="4,2"
                  rx={2}
                />
                <text
                  x={toSvg(cw.x)}
                  y={toSvg(cw.z) + 3}
                  textAnchor="middle"
                  fontSize="8"
                  fill="#fef08a"
                  fontWeight="bold">
                  2F CATWALK
                </text>
              </g>
            ))}
            {dungeonArch?.stairs.map((st) => (
              <g key={st.id}>
                <rect
                  x={toSvg(st.x - st.w * 0.5)}
                  y={toSvg(st.z - st.d * 0.5)}
                  width={Math.max(4, scaleLen(st.w))}
                  height={Math.max(4, scaleLen(st.d))}
                  fill="#475569"
                  fillOpacity={0.7}
                  stroke="#fde047"
                  strokeWidth={1.3}
                />
                <text
                  x={toSvg(st.x)}
                  y={toSvg(st.z) + 3}
                  textAnchor="middle"
                  fontSize="8"
                  fill="#fef08a">
                  🪜
                </text>
              </g>
            ))}
            {dungeonArch?.doors.map((dr) => {
              const isOpen = openDoorIds.includes(dr.id);
              const isX = dr.orientation === 'x';
              const wSvg = Math.max(4, scaleLen(isX ? dr.width : 0.6));
              const dSvg = Math.max(4, scaleLen(isX ? 0.6 : dr.width));
              return (
                <g key={dr.id}>
                  <rect
                    x={toSvg(dr.x) - wSvg * 0.5}
                    y={toSvg(dr.z) - dSvg * 0.5}
                    width={wSvg}
                    height={dSvg}
                    fill={isOpen ? '#10b981' : dr.locked ? '#ef4444' : '#38bdf8'}
                    fillOpacity={isOpen ? 0.35 : 0.9}
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                  <text
                    x={toSvg(dr.x)}
                    y={toSvg(dr.z) - 5}
                    textAnchor="middle"
                    fontSize="8"
                    fill="#ffffff">
                    {isOpen ? '🚪' : dr.locked ? '🔒' : '🚪'}
                  </text>
                </g>
              );
            })}
            {dungeonArch?.shutters.map((sh) => {
              const isClosed = closedShutterIds.includes(sh.id);
              const isX = sh.orientation === 'x';
              const wSvg = Math.max(4, scaleLen(isX ? sh.width : 0.65));
              const dSvg = Math.max(4, scaleLen(isX ? 0.65 : sh.width));
              return (
                <g key={sh.id}>
                  <rect
                    x={toSvg(sh.x) - wSvg * 0.5}
                    y={toSvg(sh.z) - dSvg * 0.5}
                    width={wSvg}
                    height={dSvg}
                    fill={isClosed ? '#f97316' : '#34d399'}
                    fillOpacity={isClosed ? 0.92 : 0.3}
                    stroke="#fef08a"
                    strokeWidth={1.3}
                  />
                  <circle
                    cx={toSvg(sh.switchX)}
                    cy={toSvg(sh.switchZ)}
                    r={4}
                    fill={isClosed ? '#ef4444' : '#34d399'}
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                </g>
              );
            })}
            {dungeonArch?.keys.map((ks) => {
              if (collectedKeyIds.includes(ks.id)) return null;
              return (
                <g key={ks.id} transform={`translate(${toSvg(ks.x)},${toSvg(ks.z)})`}>
                  <circle r={6} fill="#713f12" stroke="#facc15" strokeWidth={1.5} />
                  <text y={3} textAnchor="middle" fontSize="8" fill="#fef08a">
                    🔑
                  </text>
                </g>
              );
            })}

            {/* Key Dungeon Landmarks */}
            {/* Ducts */}
            {stage.ducts.map((dp, idx) => (
              <g key={`duct-${idx}`} transform={`translate(${toSvg(dp[0])},${toSvg(dp[1])})`}>
                <circle r={6} fill="#0e7490" stroke="#22d3ee" strokeWidth={1.5} />
                <text
                  y={3}
                  textAnchor="middle"
                  fontSize="8"
                  fill="#cffafe"
                  fontWeight="bold">
                  🌀
                </text>
              </g>
            ))}

            {/* Breaker */}
            <g transform={`translate(${toSvg(stage.breakerPos[0])},${toSvg(stage.breakerPos[1])})`}>
              <circle r={7} fill="#581c87" stroke="#c084fc" strokeWidth={1.5} />
              <text y={3} textAnchor="middle" fontSize="9" fill="#fef08a">
                ⚡
              </text>
            </g>

            {/* Broadcast Mic */}
            <g transform={`translate(${toSvg(stage.micPos[0])},${toSvg(stage.micPos[1])})`}>
              <circle r={7} fill="#0c4a6e" stroke="#38bdf8" strokeWidth={1.5} />
              <text y={3} textAnchor="middle" fontSize="9" fill="#e0f2fe">
                🎤
              </text>
            </g>

            {/* Secret Safe */}
            {!safeOpened && (
              <g transform={`translate(${toSvg(stage.safePos[0])},${toSvg(stage.safePos[1])})`}>
                <rect
                  x={-7}
                  y={-7}
                  width={14}
                  height={14}
                  rx={3}
                  fill="#713f12"
                  stroke="#facc15"
                  strokeWidth={1.8}
                />
                <text y={3} textAnchor="middle" fontSize="9" fill="#fef08a">
                  🔐
                </text>
              </g>
            )}

            {/* v9.4 Idea #6: Interactive CO2 Extinguishers, Wall Alarm Bells & Golden Film Roll */}
            {extinguishers.map((ex) =>
              ex.popped ? null : (
                <g key={ex.id} transform={`translate(${toSvg(ex.x)},${toSvg(ex.z)})`}>
                  <circle r={6.5} fill="#7f1d1d" stroke="#f87171" strokeWidth={1.5} />
                  <text y={3} textAnchor="middle" fontSize="8.5" fill="#fef2f2">
                    🧯
                  </text>
                </g>
              ),
            )}
            {alarmBells.map((bl) => (
              <g key={bl.id} transform={`translate(${toSvg(bl.x)},${toSvg(bl.z)})`}>
                <circle
                  r={6.5}
                  fill={bl.ringTimer > 0 ? '#ca8a04' : '#713f12'}
                  stroke="#fde047"
                  strokeWidth={1.5}
                />
                <text y={3} textAnchor="middle" fontSize="8.5" fill="#fef9c3">
                  🔔
                </text>
              </g>
            ))}
            {goldenFilmRoll && !goldenFilmRoll.collected && (
              <g
                transform={`translate(${toSvg(goldenFilmRoll.x)},${toSvg(goldenFilmRoll.z)})`}>
                <circle r={7} fill="#854d0e" stroke="#fef08a" strokeWidth={1.8} />
                <text y={3} textAnchor="middle" fontSize="9" fill="#fef9c3">
                  🎞️
                </text>
              </g>
            )}

            {/* Drop-off Postbox (Goal!) */}
            <g transform={`translate(${toSvg(stage.mailboxPos[0])},${toSvg(stage.mailboxPos[1])})`}>
              <circle
                r={mailboxUnlocked ? 11 : 8}
                fill={mailboxUnlocked ? '#10b981' : '#9f1239'}
                stroke="#ffffff"
                strokeWidth={2}
              />
              <text y={3.5} textAnchor="middle" fontSize="10" fill="#ffffff">
                📮
              </text>
            </g>

            {/* Live NPCs + Vision Cones */}
            {npcs.map((n) => {
              const nx = toSvg(n.x);
              const nz = toSvg(n.z);
              const col = npcColor(n);
              const showCone =
                !n.isFriendly &&
                n.mood !== 'stunned' &&
                n.mood !== 'charmed' &&
                n.mood !== 'rendezvous' &&
                n.mood !== 'dancing';
              const rSvg = scaleLen(Math.min(n.visionRange, 9));
              const fwdAngle = Math.atan2(-Math.cos(n.rotY), -Math.sin(n.rotY));
              const a1 = fwdAngle - n.visionHalfAngle;
              const a2 = fwdAngle + n.visionHalfAngle;
              const x1 = nx + Math.cos(a1) * rSvg;
              const y1 = nz + Math.sin(a1) * rSvg;
              const x2 = nx + Math.cos(a2) * rSvg;
              const y2 = nz + Math.sin(a2) * rSvg;

              return (
                <g key={n.id}>
                  {showCone && (
                    <path
                      d={`M ${nx} ${nz} L ${x1} ${y1} A ${rSvg} ${rSvg} 0 0 1 ${x2} ${y2} Z`}
                      fill={col}
                      fillOpacity={0.22}
                      stroke={col}
                      strokeOpacity={0.45}
                      strokeWidth={0.8}
                    />
                  )}
                  <circle
                    cx={nx}
                    cy={nz}
                    r={n.role === 'director' || n.role === 'inspector_boss' ? 6.5 : 4.8}
                    fill={col}
                    stroke={(n.y ?? 0) > 1.25 ? '#fef08a' : '#020617'}
                    strokeWidth={(n.y ?? 0) > 1.25 ? 2.2 : 1.3}
                  />
                  {(n.y ?? 0) > 1.25 && (
                    <text
                      x={nx}
                      y={nz - 7}
                      textAnchor="middle"
                      fontSize="7.5"
                      fill="#fef08a"
                      fontWeight="bold">
                      2F
                    </text>
                  )}
                </g>
              );
            })}

            {/* Live Player Position & Heading Arrow */}
            <g transform={`translate(${pSx},${pSz}) rotate(${pDeg})`}>
              <circle
                r={10}
                fill="#38bdf8"
                fillOpacity={0.24}
                stroke="#38bdf8"
                strokeWidth={1.2}
              />
              <polygon
                points="0,-9 6.5,7 0,3.5 -6.5,7"
                fill="#ffffff"
                stroke="#0284c7"
                strokeWidth={1.6}
              />
            </g>
          </svg>
        </div>

        {/* Compact Legend */}
        <div className="mt-2.5 grid grid-cols-3 sm:grid-cols-4 gap-1.5 text-[10px] font-bold">
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span className="w-2.5 h-2.5 rounded-full bg-white border border-sky-400 inline-block" />
            <span>{isEn ? 'You' : '主人公'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block" />
            <span>{isEn ? 'Guards' : '看守・敵'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400 inline-block" />
            <span>{isEn ? 'Director/Boss' : '所長・ボス'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400 inline-block" />
            <span>{isEn ? 'Charmed' : 'メロメロ'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
            <span>{isEn ? 'Allies' : '仲間・協力'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 border border-teal-300 inline-block" />
            <span>{isEn ? 'Crawl Duct / Table' : 'ダクト/机下(しゃがみ)'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span>🧯/🔔/🎞️</span>
            <span>{isEn ? 'CO2/Bell/Film' : '消火器・ベル・フィルム'}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded">
            <span>📮</span>
            <span>
              {mailboxUnlocked
                ? isEn
                  ? 'POST OPEN!'
                  : '投函OK!'
                : isEn
                  ? 'Goal Post'
                  : '投函ポスト'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
