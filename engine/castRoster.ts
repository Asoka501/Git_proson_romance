/**
 * Milestone 1 / Sprint 1.3b — 30-Character Named All-Star Prison Roster & Level-Scaled Crowd Spawner.
 * Unlocks fresh named guards, female officers, eccentric inmates, VIPs, reporters & bosses
 * progressively across levels (Lv.1 -> Lv.20) so the prison feels genuinely alive and bustling!
 */
import type {NpcSpec, StageDefinition} from '../types';

export interface RosterCharacterSpec {
  id: string;
  unlockLevel: number;
  name: string;
  nameEn: string;
  role: NpcSpec['role'];
  skinColor: string;
  clothesColor: string;
  pantsColor: string;
  heightScale: number;
  speed: number;
  visionRange: number;
  visionHalfAngle: number;
  lootItem: NpcSpec['lootItem'];
}

/**
 * 30 Distinct Named Characters (diverse genders, silhouettes, colors & roles)
 * used both to populate bustling higher-level floors and to power the Action Gym crowd tester.
 */
export const ALL_STAR_CAST_30: readonly RosterCharacterSpec[] = [
  {id: 'cast_01', unlockLevel: 1, name: '巡回看守・タロウ', nameEn: 'Guard Taro', role: 'guard', skinColor: '#f5cfa0', clothesColor: '#1e3a8a', pantsColor: '#0f172a', heightScale: 1.04, speed: 2.7, visionRange: 7.2, visionHalfAngle: 0.54, lootItem: 'cap'},
  {id: 'cast_02', unlockLevel: 1, name: '新人女性看守・サクラ', nameEn: 'Officer Sakura', role: 'guard', skinColor: '#fde5ce', clothesColor: '#2563eb', pantsColor: '#1e293b', heightScale: 0.98, speed: 2.8, visionRange: 7.4, visionHalfAngle: 0.54, lootItem: 'cap'},
  {id: 'cast_03', unlockLevel: 1, name: '巡回看守・ケンジ', nameEn: 'Guard Kenji', role: 'guard', skinColor: '#e8bc8e', clothesColor: '#1d4ed8', pantsColor: '#1e293b', heightScale: 1.02, speed: 2.8, visionRange: 7.2, visionHalfAngle: 0.54, lootItem: 'baton'},
  {id: 'cast_04', unlockLevel: 1, name: '番長囚人・ゴロウ', nameEn: 'Boss Goro', role: 'boss_inmate', skinColor: '#d9a173', clothesColor: '#ea580c', pantsColor: '#7c2d12', heightScale: 1.14, speed: 2.6, visionRange: 6.4, visionHalfAngle: 0.6, lootItem: 'key'},
  {id: 'cast_05', unlockLevel: 1, name: '情報屋・ミミ', nameEn: 'Snitch Mimi', role: 'informant', skinColor: '#fde2c4', clothesColor: '#a855f7', pantsColor: '#3b0764', heightScale: 0.95, speed: 2.1, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_06', unlockLevel: 1, name: 'ゴシップ調理員・トメさん', nameEn: 'Chef Tome', role: 'gossip_chef', skinColor: '#fde2c4', clothesColor: '#fef3c7', pantsColor: '#92400e', heightScale: 0.96, speed: 2.0, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_07', unlockLevel: 1, name: '居眠り看守・ネムリ', nameEn: 'Sleepy Nemuri', role: 'sleepy_guard', skinColor: '#f5cfa0', clothesColor: '#3b82f6', pantsColor: '#1e293b', heightScale: 0.99, speed: 1.8, visionRange: 5.5, visionHalfAngle: 0.48, lootItem: 'cap'},
  {id: 'cast_08', unlockLevel: 1, name: '詩人囚人・ポエマー', nameEn: 'Poet Poemer', role: 'poet_inmate', skinColor: '#fde2c4', clothesColor: '#f472b6', pantsColor: '#4a044e', heightScale: 0.98, speed: 2.0, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_09', unlockLevel: 1, name: '医務室ナース・ユキ', nameEn: 'Nurse Yuki', role: 'informant', skinColor: '#fff1e6', clothesColor: '#f8fafc', pantsColor: '#f472b6', heightScale: 0.99, speed: 2.2, visionRange: 4.8, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_10', unlockLevel: 1, name: '書記官看守・エリナ', nameEn: 'Clerk Officer Erina', role: 'guard', skinColor: '#fde5ce', clothesColor: '#312e81', pantsColor: '#0f172a', heightScale: 1.0, speed: 2.7, visionRange: 7.4, visionHalfAngle: 0.56, lootItem: 'cap'},
  {id: 'cast_11', unlockLevel: 2, name: '鬼看守長・レイカ', nameEn: 'Warden Reika', role: 'warden', skinColor: '#fbe0c4', clothesColor: '#7f1d1d', pantsColor: '#18181b', heightScale: 1.08, speed: 3.3, visionRange: 8.4, visionHalfAngle: 0.6, lootItem: 'cap'},
  {id: 'cast_12', unlockLevel: 2, name: '宿敵パパラッチ・ジロウ', nameEn: 'Rival Jiro', role: 'rival_paparazzi', skinColor: '#f6d1a8', clothesColor: '#10b981', pantsColor: '#064e3b', heightScale: 1.01, speed: 3.4, visionRange: 6.0, visionHalfAngle: 0.55, lootItem: 'pro_lens'},
  {id: 'cast_13', unlockLevel: 2, name: '番長囚人・テツ', nameEn: 'Boss Tetsu', role: 'boss_inmate', skinColor: '#cf9668', clothesColor: '#dc2626', pantsColor: '#450a0a', heightScale: 1.15, speed: 2.8, visionRange: 6.8, visionHalfAngle: 0.6, lootItem: 'key'},
  {id: 'cast_14', unlockLevel: 2, name: 'カメラ修理工・ゲンさん', nameEn: 'Mechanic Gen', role: 'camera_mechanic', skinColor: '#e8bc8e', clothesColor: '#0284c7', pantsColor: '#0f172a', heightScale: 0.99, speed: 2.0, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_15', unlockLevel: 2, name: '情報屋・ノア', nameEn: 'Snitch Noa', role: 'informant', skinColor: '#fce4ca', clothesColor: '#0d9488', pantsColor: '#134e4a', heightScale: 0.96, speed: 2.2, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_16', unlockLevel: 3, name: '所長・ヴィクトリア', nameEn: 'Director Victoria', role: 'director', skinColor: '#fde5ce', clothesColor: '#f8fafc', pantsColor: '#881337', heightScale: 1.12, speed: 3.5, visionRange: 9.0, visionHalfAngle: 0.62, lootItem: 'director_badge'},
  {id: 'cast_17', unlockLevel: 3, name: '副所長・カレン', nameEn: 'Deputy Karen', role: 'warden', skinColor: '#fde3c8', clothesColor: '#be123c', pantsColor: '#1f2937', heightScale: 1.07, speed: 3.3, visionRange: 8.4, visionHalfAngle: 0.6, lootItem: 'baton'},
  {id: 'cast_18', unlockLevel: 3, name: 'TVアナウンサー・リナ', nameEn: 'TV Anchor Rina', role: 'tv_anchor', skinColor: '#fde5ce', clothesColor: '#ec4899', pantsColor: '#1e1b4b', heightScale: 1.0, speed: 2.2, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_19', unlockLevel: 3, name: '催眠マジシャン・ミステリオ', nameEn: 'Hypnotist Mysterio', role: 'magician', skinColor: '#fce5cd', clothesColor: '#7e22ce', pantsColor: '#1e1b4b', heightScale: 1.04, speed: 2.4, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_20', unlockLevel: 3, name: '大富豪VIP囚人・リッチ', nameEn: 'VIP Rich', role: 'vip_rich', skinColor: '#f8d9b8', clothesColor: '#facc15', pantsColor: '#422006', heightScale: 1.06, speed: 2.5, visionRange: 6.2, visionHalfAngle: 0.5, lootItem: 'key'},
  {id: 'cast_21', unlockLevel: 4, name: '伝説の番長・リュウ', nameEn: 'Legend Boss Ryu', role: 'boss_inmate', skinColor: '#d49a6a', clothesColor: '#f97316', pantsColor: '#431407', heightScale: 1.18, speed: 3.0, visionRange: 7.2, visionHalfAngle: 0.6, lootItem: 'key'},
  {id: 'cast_22', unlockLevel: 4, name: 'おっちょこちょい新人・ハル', nameEn: 'Junior Haru', role: 'junior_reporter', skinColor: '#fde2c4', clothesColor: '#facc15', pantsColor: '#1e293b', heightScale: 0.94, speed: 3.1, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_23', unlockLevel: 4, name: 'お天気キャスター・ソラ', nameEn: 'Caster Sora', role: 'weather_caster', skinColor: '#fde2c4', clothesColor: '#38bdf8', pantsColor: '#0c4a6e', heightScale: 0.97, speed: 2.2, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_24', unlockLevel: 4, name: '極秘査察官・グランデ', nameEn: 'Inspector Grande', role: 'inspector_boss', skinColor: '#e8bc8e', clothesColor: '#18181b', pantsColor: '#7f1d1d', heightScale: 1.18, speed: 3.5, visionRange: 9.0, visionHalfAngle: 0.62, lootItem: 'director_badge'},
  {id: 'cast_25', unlockLevel: 5, name: 'ラジオDJ・ケン', nameEn: 'Radio DJ Ken', role: 'radio_dj', skinColor: '#f5cfa0', clothesColor: '#06b6d4', pantsColor: '#1e1b4b', heightScale: 0.99, speed: 2.3, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_26', unlockLevel: 6, name: 'お掃除ロボ・スイーパー9号', nameEn: 'Sweeper Bot #9', role: 'clean_bot', skinColor: '#cbd5e1', clothesColor: '#22d3ee', pantsColor: '#0f172a', heightScale: 0.92, speed: 3.0, visionRange: 7.4, visionHalfAngle: 0.56, lootItem: 'key'},
  {id: 'cast_27', unlockLevel: 7, name: '占い師囚人・ルナ', nameEn: 'Fortune Luna', role: 'fortune_teller', skinColor: '#fde5ce', clothesColor: '#7c3aed', pantsColor: '#1e1b4b', heightScale: 0.98, speed: 2.1, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_28', unlockLevel: 8, name: 'サーカス団員・アクロ', nameEn: 'Acrobat Acro', role: 'acrobat_inmate', skinColor: '#fde2c4', clothesColor: '#f43f5e', pantsColor: '#facc15', heightScale: 0.96, speed: 2.5, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_29', unlockLevel: 9, name: '凄腕ハッカー・ビット', nameEn: 'Hacker Bit', role: 'hacker_inmate', skinColor: '#f5cfa0', clothesColor: '#22c55e', pantsColor: '#052e16', heightScale: 0.98, speed: 2.3, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
  {id: 'cast_30', unlockLevel: 10, name: '名探偵囚人・シャーロ', nameEn: 'Detective Sharlo', role: 'detective_inmate', skinColor: '#fde2c4', clothesColor: '#d97706', pantsColor: '#451a03', heightScale: 1.02, speed: 2.3, visionRange: 4.5, visionHalfAngle: 0.45, lootItem: 'snack'},
];

function buildSafeRingWaypoints(
  idx: number,
  total: number,
  arenaHalfSize: number,
): [number, number][] {
  const r = Math.max(4.5, arenaHalfSize - 4.2 - (idx % 3) * 2.2);
  const a0 = (idx / Math.max(1, total)) * Math.PI * 2;
  const a1 = a0 + 0.55;
  const clamp = (v: number) => Math.max(-arenaHalfSize + 2.2, Math.min(arenaHalfSize - 2.2, v));
  return [
    [clamp(Math.cos(a0) * r), clamp(Math.sin(a0) * r)],
    [clamp(Math.cos(a1) * r), clamp(Math.sin(a1) * r)],
  ];
}

/**
 * Expands any stage's NPC roster up to a level-scaled bustling crowd (10 -> 22+ characters)
 * or an explicit target count (e.g., 4 / 12 / 24 in Action Gym), pulling unique named
 * characters from the 30-person All-Star Cast without duplicating existing names.
 */
export function expandStageWithAllStarCrowd(
  stage: StageDefinition,
  targetCount: number,
  levelCap = 20,
): StageDefinition {
  if (stage.npcs.length >= targetCount) return stage;
  const existingNames = new Set(stage.npcs.map((n) => n.name));
  const pool = ALL_STAR_CAST_30.filter(
    (c) => c.unlockLevel <= levelCap && !existingNames.has(c.name),
  );
  const needed = Math.min(pool.length, targetCount - stage.npcs.length);
  if (needed <= 0) return stage;

  const extras: NpcSpec[] = [];
  for (let i = 0; i < needed; i++) {
    const c = pool[i];
    extras.push({
      id: `${c.id}_lv${stage.level}_${i}`,
      name: c.name,
      nameEn: c.nameEn,
      role: c.role,
      skinColor: c.skinColor,
      clothesColor: c.clothesColor,
      pantsColor: c.pantsColor,
      heightScale: c.heightScale,
      waypoints: buildSafeRingWaypoints(i, needed, stage.arenaHalfSize),
      speed: c.speed,
      visionRange: c.visionRange,
      visionHalfAngle: c.visionHalfAngle,
      lootItem: c.lootItem,
    });
  }
  return {
    ...stage,
    npcs: [...stage.npcs, ...extras],
  };
}
