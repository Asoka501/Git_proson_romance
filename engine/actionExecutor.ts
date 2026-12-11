/**
 * Milestone 0 / Sprint 0.1 — Item #10
 * Core Action Execution Layer:
 * - Quick Skills (Pose, Dodge Roll, Soft Whistle, Camera Flashbang)
 * - Primary Ambush / World Interact (Chicken, NPC Ambush/Loot, 40 Stage Gimmicks, Piano, Box, Tunnel, Safe, Breaker, PA Mic, Duct, Locker)
 * - Secondary Romance / Gadgets / Animals / Live Snap / 5 Letter Types
 * Clean extension point for Milestone 1's 3-beat Anticipation → Hitstop → Physical Prop Throw.
 */
import type {RapierRigidBody} from '@react-three/rapier';
import * as THREE from 'three';
import {getConfig} from '../constants';
import type {
  ChallengeModifierId,
  DirectiveCardId,
  GadgetMode,
  Lang,
  LetterType,
  PlayMode,
  ScoopCardId,
  ScoopTone,
  StageDefinition,
  UpgradeLevels,
} from '../types';
import {toVec3} from '../utils';
import {gameAudio} from '../utils/helper';
import {
  rebuildClosedArchBlockers,
  sampleDungeonFloorElevation,
  type DungeonArchRuntime,
  type StageDungeonArch,
} from './dungeonArch';
import {FEEL_TUNING} from './feelTuning';
import type {NormalizedFrameInput} from './inputFrame';
import {buildReiwaSnsComment, type RoguePerkId} from './roguePerks';
import type {
  DestinedPairInfo,
  GadgetEntityPools,
  RuntimeDog,
  RuntimeNpc,
  SimEventSink,
  SimRuntime,
  VisualDirtyFlags,
} from './simTypes';
import {isBlockedByWalls, isFriendlyNpcRole, npcDisplayName} from './spatialMath';
import {emitSoundWave} from './stealthAi';
import type {ProximityContext} from './targeting';

function launchNpcFlyingGear(
  npc: RuntimeNpc,
  fromX: number,
  fromZ: number,
  sink: SimEventSink,
  power = 1.0,
): void {
  const dirX = npc.x - fromX;
  const dirZ = npc.z - fromZ;
  if (!npc.hatDetached) {
    npc.hatDetached = true;
    // Dedicated NPC Reaction #4: Hat-Snatch Panic Shock (hands clapped onto bare head!)
    npc.reactionKind = 'hat_shock';
    npc.reactionDuration = 1.45;
    npc.reactionTimer = 1.45;
    const hatKind =
      npc.spec.role === 'director'
        ? 'director_cap'
        : npc.spec.role === 'warden'
          ? 'warden_cap'
          : npc.spec.role === 'guard' ||
              npc.spec.role === 'sleepy_guard' ||
              npc.spec.role === 'inspector_boss' ||
              npc.spec.role === 'rival_paparazzi'
            ? 'guard_cap'
            : npc.spec.role === 'magician' || npc.spec.role === 'vip_rich'
              ? 'top_hat'
              : npc.spec.role === 'boss_inmate'
                ? 'sunglasses'
                : 'beret';
    sink.spawnFlyingProp({
      kind: hatKind,
      color: npc.spec.clothesColor,
      x: npc.x,
      y: 2.02 * npc.spec.heightScale,
      z: npc.z,
      dirX,
      dirZ,
      power: 1.05 * power,
    });
  }
  if (
    npc.spec.role === 'guard' ||
    npc.spec.role === 'warden' ||
    npc.spec.role === 'director'
  ) {
    sink.spawnFlyingProp({
      kind: 'baton',
      x: npc.x,
      y: npc.y + 1.2,
      z: npc.z,
      dirX: -dirZ,
      dirZ: dirX,
      power: 0.9 * power,
    });
  } else if (npc.spec.role === 'rival_paparazzi') {
    sink.spawnFlyingProp({
      kind: 'press_camera',
      x: npc.x,
      y: npc.y + 1.35,
      z: npc.z,
      dirX: -dirZ,
      dirZ: dirX,
      power: 0.95 * power,
    });
  }
  // Fluttering secret scoop memos scatter in the air!
  for (let m = 0; m < 2; m++) {
    sink.spawnFlyingProp({
      kind: 'memo_paper',
      x: npc.x,
      y: 1.55,
      z: npc.z,
      dirX: dirX + (m === 0 ? 0.8 : -0.8),
      dirZ: dirZ + (m === 0 ? -0.6 : 0.6),
      power: 0.85 * power,
    });
  }
}

export function hasValidAmbushOrInteractTarget(
  s: SimRuntime,
  prox: ProximityContext,
  stage: StageDefinition,
): boolean {
  return Boolean(
    prox.nearSignLatch ||
      prox.nearZiplineEnd ||
      s.draggingNpcId ||
      prox.nearestStunnedNpc ||
      prox.isNearChicken ||
      prox.nearestNpc ||
      s.batonTimer > 0 ||
      prox.nearGimmick ||
      (prox.isNearPiano && stage.pianoPos) ||
      s.inCardboardBox ||
      prox.isNearBox ||
      prox.isNearTunnel ||
      prox.isNearSafe ||
      prox.isNearBreaker ||
      prox.isNearMic ||
      prox.nearDuctIdx >= 0 ||
      prox.nearControlTerminal ||
      prox.nearShutter ||
      prox.nearDoor ||
      prox.nearestHideWall,
  );
}

export function hasValidTargetedRomanceAction(
  s: SimRuntime,
  prox: ProximityContext,
  stage: StageDefinition,
  activeGadget: GadgetMode,
): boolean {
  return Boolean(
    (prox.isNearGraffiti && stage.graffitiPos) ||
      prox.nearAnimal ||
      prox.isNearHorse ||
      prox.isNearCat ||
      (prox.liveSnapCardId && (prox.liveSnapTargetNpc || prox.liveSnapTargetDog)) ||
      prox.isNearEavesdrop ||
      (prox.nearestDog && s.snacks > 0) ||
      prox.nearestNpc ||
      prox.snipeNpc ||
      activeGadget !== 'auto',
  );
}

/**
 * v8.6 Idea #5 — Interactive Red Fire Extinguisher CO2 Smoke-Screen Explosion!
 * Triggered by Ambush, Flashbang, Love Letter hit, or Flying Bowled Guard impact.
 */
export function detonateFireExtinguisher(params: {
  ext: {id: string; x: number; z: number; popped: boolean};
  s: SimRuntime;
  npcs: RuntimeNpc[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  isEn: boolean;
  sink: SimEventSink;
}): void {
  const {ext, s, npcs, pools, dirty, isEn, sink} = params;
  if (ext.popped) return;
  ext.popped = true;
  s.envTrapSetupTimer = Math.max(s.envTrapSetupTimer, 12.0);
  pools.smokeClouds.push({
    id: s.nextLureId++,
    x: ext.x,
    z: ext.z,
    timer: 9.5,
  });
  dirty.smokesDirty = true;
  s.hitstopTimer = Math.max(s.hitstopTimer, 0.06);
  s.shakeTimer = Math.max(s.shakeTimer, 0.28);
  s.cameraTrauma = Math.max(s.cameraTrauma, 0.58);
  gameAudio.playExtinguisherBurst();
  sink.onHapticPulse([26, 16, 36]);
  sink.onSpeedlineFlash?.('viral');
  sink.spawnBurst(ext.x, 1.0, ext.z, '#f8fafc', 30);
  sink.spawnBurst(ext.x, 1.3, ext.z, '#e0f2fe', 20);
  emitSoundWave(s, ext.x, ext.z, 11.5, '#f8fafc', 0.9);

  let blinded = 0;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.hiddenInLocker || n.y > 1.3 || isFriendlyNpcRole(n.spec.role)) continue;
    if (Math.hypot(n.x - ext.x, n.z - ext.z) < 4.5) {
      n.mood = 'stunned';
      n.moodTimer = Math.max(n.moodTimer, 8.5);
      n.detectGauge = 0;
      n.reactionKind = 'surprise_jump';
      n.reactionTimer = 1.35;
      dirty.moodsDirty = true;
      blinded++;
      sink.spawnDialogue(
        n.x,
        2.85,
        n.z,
        '「ゴホッ!! 消火器の白いCO2煙幕で前が見えん🧯💨」',
        '"COUGH!! CO2 EXTINGUISHER SMOKE EVERYWHERE 🧯💨"',
        'bg-slate-100 text-slate-950 border-sky-400',
      );
    }
  }
  // v9.3 Idea #5: Alarm Bell Lure × CO2 Extinguisher "PERFECT TRAP COMBO!!" Golden Wipe!
  const recentBellLure = s.alarmBells.some(
    (bl) => bl.ringTimer > 0 || bl.cooldown > 4.0,
  );
  const isPerfectTrapCombo = recentBellLure && blinded >= 2;
  if (isPerfectTrapCombo) {
    gameAudio.playGoldenShotFanfare();
    sink.onLiveWipe?.({
      camLabel: isEn ? '🏆 PERFECT TRAP COMBO!!' : '🏆 完璧トラップ大連鎖!!',
      caption: isEn
        ? `🔔×🧯 Bell Lure into CO2 Blast! Swept ${blinded} guards (+250pt!!)`
        : `🔔×🧯 非常ベルおびき寄せ→CO2煙幕で看守${blinded}人を一網打尽 (+250pt!!)`,
      tone: 'gold',
    });
  } else if (Math.hypot(ext.x - s.px, ext.z - s.pz) > 7.5) {
    sink.onLiveWipe?.({
      camLabel: isEn ? 'CAM-CO2 • SMOKE BLAST' : '監視ワイプ • 消火器大噴射',
      caption: isEn
        ? `🧯 CO2 Extinguisher popped! Blinded ${blinded} guard(s)!`
        : `🧯 消火器が破裂!! 白煙で看守${blinded}人を目隠し!!`,
      tone: 'electric',
    });
  }
  sink.awardScoop(
    240 + blinded * 60 + (isPerfectTrapCombo ? 250 : 0),
    blinded > 0
      ? `【🧯消火器CO2大噴射コンボ!!】白煙ブラインドで看守${blinded}人を一網打尽＆9.5秒間完全隠密!!`
      : '【🧯消火器スモーク爆発!!】巨大CO2白煙で9.5秒間の緊急隠密ゾーン発生!!',
    blinded > 0
      ? `[🧯CO2 EXTINGUISHER BLAST!!] Blinded ${blinded} guard(s) in thick white smoke for 9.5s!!`
      : '[🧯CO2 SMOKE SCREEN!!] Popped a fire extinguisher for 9.5s instant stealth cover!!',
    'justice',
    {
      majorFlash: blinded > 0,
      popupPos: [ext.x, 2.35, ext.z],
      popupSuffix: '🧯CO2煙幕!',
    },
  );
}

/**
 * v8.9 Idea #7 — Wall-Mounted Brass Emergency Alarm Bell Crowd-Gather Lure!
 * Triggerable via [Space] melee/interact OR remote [E] Love Letter Snipe!
 */
export function ringWallAlarmBell(params: {
  bell: {id: string; x: number; z: number; cooldown: number; ringTimer: number};
  s: SimRuntime;
  npcs: RuntimeNpc[];
  dirty: VisualDirtyFlags;
  isEn: boolean;
  sink: SimEventSink;
}): void {
  const {bell, s, npcs, dirty, isEn, sink} = params;
  if (bell.cooldown > 0) return;
  bell.cooldown = 14.0;
  bell.ringTimer = 3.2;
  s.bellRingTotal += 1;
  const isRepeatPrank = s.bellRingTotal >= 2;
  s.envTrapSetupTimer = Math.max(s.envTrapSetupTimer, 12.0);
  gameAudio.playAlarmBellRing();
  sink.onHapticPulse([20, 14, 24]);
  sink.spawnBurst(bell.x, 1.85, bell.z, '#facc15', 22);
  emitSoundWave(s, bell.x, bell.z, 13.5, '#facc15', 0.95);
  let gathered = 0;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.hiddenInLocker || n.mood === 'stunned' || isFriendlyNpcRole(n.spec.role)) continue;
    if (Math.hypot(n.x - bell.x, n.z - bell.z) < 12.5) {
      n.mood = 'lured';
      n.lureTargetX = bell.x + (Math.random() - 0.5) * 1.4;
      n.lureTargetZ = bell.z + (Math.random() - 0.5) * 1.4;
      n.detectGauge = isRepeatPrank ? Math.max(n.detectGauge, 0.22) : 0;
      n.turnLookTimer = 3.2;
      dirty.moodsDirty = true;
      gathered++;
      // v10.0 Idea #5: 2nd+ Alarm Bell ring triggers living-world annoyed guard prankster dialogue!
      sink.spawnDialogue(
        n.x,
        2.85,
        n.z,
        isRepeatPrank
          ? '「おいまた非常ベルだぞ!! 絶対イタズラ犯がいるな💢🔔」'
          : '「ジリリッ🔔 非常ベルだ！全員ベル前へ急行せよ!!」',
        isRepeatPrank
          ? '"AGAIN?! SOME PRANKSTER KEEPS RINGING THAT BELL!! 💢🔔"'
          : '"RINGGG 🔔 EMERGENCY BELL! ALL GUARDS TO THE BELL!!"',
        isRepeatPrank
          ? 'bg-rose-100 text-rose-950 border-rose-500'
          : 'bg-amber-100 text-stone-950 border-amber-500',
      );
    }
  }
  sink.awardScoop(
    110 + gathered * 35,
    `【🔔非常ベル大集合陽動!!】轟音ベルで看守${gathered}人を1か所へおびき寄せた！今が激写＆煙幕チャンス!!`,
    `[🔔EMERGENCY BELL LURE!!] Drew ${gathered} guard(s) into one spot! Prime photo & trap setup!!`,
    'bribe',
    {
      majorFlash: gathered >= 2,
      popupPos: [bell.x, 2.5, bell.z],
      popupSuffix: `🔔${gathered}人集合!`,
    },
  );
}

export function executeQuickSkills(params: {
  s: SimRuntime;
  stage?: StageDefinition;
  prox?: ProximityContext;
  pools?: GadgetEntityPools;
  input: NormalizedFrameInput;
  npcs: RuntimeNpc[];
  dogs: RuntimeDog[];
  dirty: VisualDirtyFlags;
  lang: Lang;
  sink: SimEventSink;
}): {rollExecuted: boolean} {
  const {s, stage, prox, pools, input, npcs, dogs, dirty, lang, sink} = params;
  const isEn = lang === 'en';
  let rollExecuted = false;
  if (s.isHiding) return {rollExecuted};

  // 0. Idea #5: Instant Disguise Checkpoint Salute Response (bypasses poseCooldown!)
  if (input.poseTriggered && s.saluteCheckActive) {
    const checker = npcs.find((n) => n.spec.id === s.saluteCheckNpcId) ?? null;
    const checkerName = s.saluteCheckNpcName || (isEn ? 'Guard' : '看守');
    s.saluteCheckActive = false;
    s.saluteCheckTimer = 0;
    s.saluteCheckNpcId = null;
    s.saluteCheckNpcName = '';
    s.disguiseTimer = Math.max(s.disguiseTimer, 11.0);
    s.actionStyle = 'banquet_toast';
    s.actionAnimDuration = 0.52;
    s.actionAnimTimer = 0.52;
    s.poseCooldown = Math.max(s.poseCooldown, 1.5);
    gameAudio.playSaluteBugle();
    gameAudio.playVoiceBark('salute_sir');
    sink.onHapticPulse([20, 14, 28]);
    sink.spawnBurst(s.px, s.py + 2.0, s.pz, '#facc15', 18);
    if (checker) {
      checker.mood = 'salute';
      checker.moodTimer = 5.2;
      checker.saluteCooldown = 12.0;
      checker.detectGauge = 0;
      dirty.moodsDirty = true;
      sink.spawnBurst(checker.x, checker.y + 1.9, checker.z, '#34d399', 14);
      sink.spawnDialogue(
        checker.x,
        checker.y + 3.0,
        checker.z,
        '「うむ、見事な敬礼だ!! よし通っていいぞ!! 🫡✨」',
        '"Crisp salute! Carry on, officer!! 🫡✨"',
        'bg-emerald-100 text-stone-950 border-emerald-500',
      );
      sink.onRelationEvent(
        checkerName,
        isEn ? 'Disguised You' : '変装中のあなた',
        'salute',
      );
    }
    sink.awardScoop(
      160,
      `【🫡完璧な検問敬礼突破!!】${checkerName}を堂々たる敬礼で完全に欺いた！+160pt!!`,
      `[🫡SALUTE CHECKPOINT PASSED!!] Fooled ${checkerName} with a textbook salute! +160pt!!`,
      'justice',
      {
        alignmentDelta: +8,
        majorFlash: true,
        popupPos: [s.px, s.py + 2.5, s.pz],
        popupSuffix: '🫡突破+160!',
      },
    );
    return {rollExecuted};
  }

  // 0b. Wave 1 #2: Disguise Fake-Order Bluff ("ウソ指示コマンド" — send a nearby guard away from their post!)
  if (
    input.poseTriggered &&
    prox?.bluffTargetNpc &&
    !s.saluteCheckActive &&
    !s.draggingNpcId
  ) {
    const target = prox.bluffTargetNpc;
    const tName = npcDisplayName(target.spec, lang);
    const half = stage ? stage.arenaHalfSize : 16;
    const farX = (s.px >= 0 ? -1 : 1) * (half - 3.6);
    const farZ = (s.pz >= 0 ? -1 : 1) * (half - 3.6);
    target.mood = 'lured';
    target.lureTargetX = farX;
    target.lureTargetZ = farZ;
    target.moodTimer = 12.0;
    target.bluffCooldown = 16.0;
    target.detectGauge = 0;
    dirty.moodsDirty = true;
    s.lureCount += 1;
    s.actionStyle = 'banquet_toast';
    s.actionAnimDuration = 0.44;
    s.actionAnimTimer = 0.44;
    s.poseCooldown = Math.max(s.poseCooldown, 1.4);
    gameAudio.playConfirmSelect();
    gameAudio.playVoiceBark('salute_sir');
    sink.onHapticPulse([18, 12, 22]);
    sink.spawnBurst(target.x, target.y + 1.9, target.z, '#38bdf8', 16);
    sink.spawnDialogue(
      target.x,
      target.y + 3.0,
      target.z,
      '「食堂で騒ぎですか!? 了解！持ち場を離れて急行します🫡💨」',
      '"Disturbance in the cafeteria?! Copy that! Leaving my post now 🫡💨"',
      'bg-sky-100 text-slate-950 border-sky-500',
    );
    sink.awardScoop(
      110,
      `【🗣️変装ウソ指示!!】${tName}に偽の応援指令を出し、持ち場から遠方へ走らせた！+110pt!!`,
      `[🗣️BLUFF ORDER!!] Tricked ${tName} with a fake dispatch and cleared their post! +110pt!!`,
      'justice',
      {
        alignmentDelta: +6,
        countsCombo: false,
        popupPos: [target.x, target.y + 2.45, target.z],
        popupSuffix: '🗣️離脱+110!',
      },
    );
    return {rollExecuted};
  }

  // 1. Stylish Paparazzi Pose & Midnight Gala Banquet Toast (G)
  if (input.poseTriggered && s.poseCooldown <= 0) {
    s.poseCooldown = FEEL_TUNING.poseCooldownSec;
    const charmedNearby = npcs.filter(
      (n) =>
        (n.mood === 'charmed' ||
          n.mood === 'rendezvous' ||
          n.mood === 'triangle' ||
          n.mood === 'dancing') &&
        Math.hypot(n.x - s.px, n.z - s.pz) < 10.5,
    );

    if (charmedNearby.length >= 1) {
      // Exuberant Grand Gala Banquet Fiesta Toast ("大宴会カーニバル")!
      s.actionStyle = 'banquet_toast';
      s.actionAnimDuration = FEEL_TUNING.banquetToastDurationSec;
      s.actionAnimTimer = FEEL_TUNING.banquetToastDurationSec;
      s.galaFiestaTimer = FEEL_TUNING.galaFiestaDurationSec;
      s.hitstopTimer = Math.max(s.hitstopTimer, FEEL_TUNING.actionHitstopCharmSec);
      gameAudio.playVictoryFanfare();
      sink.onHapticPulse([25, 18, 35]);
      sink.spawnBurst(s.px, 2.1, s.pz, '#f472b6', 24);
      sink.spawnBurst(s.px, 2.3, s.pz, '#fde047', 22);
      for (let g = 0; g < 3; g++) {
        const ang = (g / 3) * Math.PI * 2 + Math.random() * 0.6;
        sink.spawnFlyingProp({
          kind: 'banquet_goblet',
          x: s.px,
          y: 1.75,
          z: s.pz,
          dirX: Math.cos(ang),
          dirZ: Math.sin(ang),
          power: 0.72,
        });
      }
      for (const n of charmedNearby) {
        n.mood = 'dancing';
        n.moodTimer = Math.max(n.moodTimer, 12.0);
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        sink.spawnBurst(n.x, 1.9, n.z, '#f472b6', 14);
        sink.spawnDialogue(
          n.x,
          2.95,
          n.z,
          '「カンパーイ🥂♪ 今夜は朝まで大宴会カーニバルよ♡」',
          '"CHEERS 🥂♪ LET’S DANCE ALL NIGHT AT THE GRAND GALA ♡"',
          'bg-pink-100 text-rose-950 border-amber-400',
        );
      }
      s.snsBuzz = Math.min(100, s.snsBuzz + 28);
      sink.awardScoop(
        180 + charmedNearby.length * 60,
        `【🥂真夜中の大宴会カーニバル!!】ゾッコン状態の${charmedNearby.length}人と華麗な乾杯＆ダンス宴会開幕♡!!`,
        `[🥂MIDNIGHT GALA BANQUET!!] Sparked a sparkling toast & dance fiesta with ${charmedNearby.length} charmed stars ♡!!`,
        'romance',
        {
          alignmentDelta: +12,
          majorFlash: charmedNearby.length >= 2,
          popupPos: [s.px, 2.6, s.pz],
          popupSuffix: '🥂💃!',
        },
      );
    } else {
      s.actionStyle = 'banquet_toast';
      s.actionAnimDuration = 0.48;
      s.actionAnimTimer = 0.48;
      gameAudio.playCameraShutter();
      gameAudio.playVoiceCallout('taunt');
      sink.onHapticPulse(20);
      sink.spawnBurst(s.px, 2.0, s.pz, '#fde047', 16);
      const nearWitness = npcs.some(
        (n) => Math.hypot(n.x - s.px, n.z - s.pz) < FEEL_TUNING.poseWitnessRange,
      );
      const posePts = (nearWitness ? 85 : 35) * (s.feverActive ? 2 : 1);
      s.snsBuzz = Math.min(100, s.snsBuzz + 14);
      sink.awardScoop(
        posePts,
        nearWitness
          ? '【😎ドヤ顔決めポーズ!!】ギャラリーの前で神ポーズ連発！SNSバズ急上昇!!'
          : '【😎華麗な決めポーズ!!】カメラ目線で決めポーズ！+SNSバズ!!',
        nearWitness
          ? '[😎STYLISH TAUNT POSE!!] Struck a bold pose in front of witnesses! SNS Buzz UP!!'
          : '[😎PAPARAZZI POSE!!] Looking sharp for page one! +SNS Buzz!!',
        'goal',
        {countsCombo: false, popupPos: [s.px, 2.5, s.pz], popupSuffix: '😎✨'},
      );
    }
  }

  // 2. Dodge Roll (V) OR v8.6 Idea #4 Smart Parkour Vault Over Low Tables/Desks!
  if ((input.rollTriggered || input.rollBuffered) && s.rollCooldown <= 0) {
    rollExecuted = true;
    const dirX = input.rawMag > 0.15 ? input.rawX : -Math.sin(s.rotY);
    const dirZ = input.rawMag > 0.15 ? input.rawZ : -Math.cos(s.rotY);
    const dMag = Math.max(0.001, Math.hypot(dirX, dirZ));
    const vxN = dirX / dMag;
    const vzN = dirZ / dMag;

    // Check if player is facing a low table or desk within 1.55m -> Athletic One-Hand Parkour Vault OVER it!
    const vaultTarget =
      stage && s.py < 0.85 && s.springHopTimer <= 0 && !s.inCardboardBox
        ? stage.walls.find((w) => {
            if (w.kind !== 'table' && w.kind !== 'desk') return false;
            const probeX = s.px + vxN * 1.15;
            const probeZ = s.pz + vzN * 1.15;
            return (
              Math.abs(probeX - w.x) < w.w * 0.5 + 0.52 &&
              Math.abs(probeZ - w.z) < w.d * 0.5 + 0.52
            );
          })
        : undefined;

    if (s.inCrawlCover && !s.inCardboardBox) {
      // v9.8 Idea #5 + v9.9 Idea #4: Under-Table Ninja Slide (primes +220pt Pop-Out Leg Sweep!)
      s.slideTimer = 0.44;
      s.fromCrawlSlide = true;
      s.slideCooldown = 0.85;
      s.rollCooldown = FEEL_TUNING.dodgeCooldownSec;
      s.slideVx = vxN * 11.4;
      s.slideVz = vzN * 11.4;
      s.invulnTimer = Math.max(s.invulnTimer, 0.42);
      s.actionAnimTimer = 0.38;
      gameAudio.playSlideScreech();
      sink.onHapticPulse([16, 10, 20]);
      sink.spawnBurst(s.px, 0.16, s.pz, '#38bdf8', 12);
      sink.spawnPopup(
        s.px,
        1.85,
        s.pz,
        isEn ? '🥷 UNDER-TABLE NINJA SLIDE!!' : '🥷 机下忍者スライド抜け!!',
        'text-cyan-100 bg-indigo-950 border-cyan-300',
      );
    } else if (vaultTarget) {
      s.springHopTimer = 0.44;
      s.vaultLeapAwarded = false;
      s.vy = 9.4;
      s.springHopVx = vxN * 9.8;
      s.springHopVz = vzN * 9.8;
      s.rollCooldown = FEEL_TUNING.dodgeCooldownSec;
      s.invulnTimer = Math.max(s.invulnTimer, 0.48);
      s.actionAnimTimer = 0.4;
      gameAudio.playSpringHop();
      sink.onHapticPulse([16, 10, 22]);
      sink.spawnBurst(s.px, 0.45, s.pz, '#34d399', 14);
      sink.spawnPopup(
        s.px,
        2.15,
        s.pz,
        isEn ? '🏃‍♂️ PARKOUR VAULT!!' : '🏃‍♂️ 華麗ヴォルト跳躍!!',
        'text-emerald-100 bg-emerald-950 border-emerald-300',
      );
    } else {
      s.rollTimer = FEEL_TUNING.dodgeDurationSec;
      s.rollCooldown = FEEL_TUNING.dodgeCooldownSec;
      s.invulnTimer = Math.max(s.invulnTimer, FEEL_TUNING.dodgeInvulnSec);
      s.rollVx = vxN * FEEL_TUNING.dodgeSpeed;
      s.rollVz = vzN * FEEL_TUNING.dodgeSpeed;
      s.actionAnimTimer = FEEL_TUNING.dodgeDurationSec;
      gameAudio.playDodgeWhoosh();
      sink.onHapticPulse(18);
      sink.spawnBurst(s.px, 0.6, s.pz, '#38bdf8', 14);
      sink.spawnPopup(
        s.px,
        2.0,
        s.pz,
        isEn ? '🌀 DODGE ROLL!' : '🌀 緊急回避!!',
        'text-cyan-100 bg-sky-900 border-cyan-300',
      );
    }
    // Stylish breeze from a close dodge roll makes nearby skirt-wearing NPCs hold their fluttering hem!
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const hasSkirtRole =
        n.spec.role === 'director' ||
        n.spec.role === 'warden' ||
        n.spec.role === 'tv_anchor' ||
        n.spec.role === 'fortune_teller';
      if (
        hasSkirtRole &&
        n.skirtCooldown <= 0 &&
        n.mood !== 'stunned' &&
        Math.hypot(n.x - s.px, n.z - s.pz) < 3.6
      ) {
        n.skirtFlutterTimer = 3.2;
        n.skirtCooldown = 10.0;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        sink.spawnBurst(n.x, 0.9, n.z, '#fbcfe8', 14);
        sink.spawnDialogue(
          n.x,
          2.9,
          n.z,
          '「キャッ！すごい風圧っ…！裾がっ💨」',
          '"EEK! What a gust—my skirt hem!! 💨"',
          'bg-pink-100 text-rose-950 border-pink-400',
        );
        sink.awardScoop(
          120,
          `【💨そよ風ハプニング♡】回避の風圧で${n.spec.name}が慌てて裾を押さえ大スキ発生!!`,
          `[💨BREEZE BLUSH ♡] Your dash breeze flustered ${n.spec.nameEn} into holding her fluttering hem!!`,
          'romance',
          {
            alignmentDelta: +6,
            countsCombo: false,
            popupPos: [n.x, 2.3, n.z],
            popupSuffix: '💨♡',
          },
        );
      }
    }
  }

  // 3. Tactical Wall-Knock Lure (when pressed against cover!) OR Soft Whistle (B)
  if (input.whistleTriggered && s.whistleCooldown <= 0) {
    s.whistleCooldown = FEEL_TUNING.whistleCooldownSec;
    const isWallKnock = s.locomotion.wallHugBlend > 0.25 || s.inCrawlCover;
    if (isWallKnock) {
      if (s.inCrawlCover) {
        // v9.6 Idea #3: Under-table knock primes the Table-Knock -> Ankle-Trip Trap Combo!
        s.tableKnockLureTimer = 8.5;
      }
      // v9.7 Idea #3: Wall-Knock also primes the 5.5s Corner-Ambush KO Window!
      s.wallCornerAmbushTimer = Math.max(s.wallCornerAmbushTimer, 5.5);
      gameAudio.playFootstepStone();
      window.setTimeout(() => gameAudio.playFootstepStone(), 130);
      s.actionAnimTimer = 0.26;
    } else {
      gameAudio.playSoftWhistle();
    }
    let closestNpc: RuntimeNpc | null = null;
    let minDistW: number = isWallKnock ? 13.5 : FEEL_TUNING.whistleRange;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (isFriendlyNpcRole(n.spec.role) || n.spec.role === 'clean_bot') continue;
      if (n.mood !== 'patrol' && n.mood !== 'suspicious' && n.mood !== 'lured') {
        continue;
      }
      const d = Math.hypot(n.x - s.px, n.z - s.pz);
      if (d < minDistW) {
        minDistW = d;
        closestNpc = n;
      }
    }
    emitSoundWave(
      s,
      s.px,
      s.pz,
      isWallKnock ? 12.0 : FEEL_TUNING.whistleRange,
      isWallKnock ? '#38bdf8' : '#fde047',
      0.85,
    );
    sink.spawnBurst(
      s.px,
      isWallKnock ? 1.15 : 1.8,
      s.pz,
      isWallKnock ? '#38bdf8' : '#fde047',
      isWallKnock ? 14 : 10,
    );
    if (closestNpc) {
      closestNpc.mood = 'lured';
      closestNpc.lureTargetX = s.px;
      closestNpc.lureTargetZ = s.pz;
      closestNpc.detectGauge = 0;
      // v8.9 Idea #3: Whistle / Wall-Knock makes guard turn toward camera for +150pt Turn-Look Photo Combo!
      closestNpc.rotY = Math.atan2(s.px - closestNpc.x, s.pz - closestNpc.z) + Math.PI;
      closestNpc.turnLookTimer = 3.2;
      dirty.moodsDirty = true;
      sink.spawnDialogue(
        closestNpc.x,
        2.85,
        closestNpc.z,
        isWallKnock
          ? '「ん？ 今の『コンコン』って壁の音は…誰だ!? ✊」'
          : '「ん？ 誰か口笛を吹いたか？ 😗」',
        isWallKnock
          ? '"Huh? Who just knocked on that wall?! ✊"'
          : '"Huh? Did someone just whistle? 😗"',
        isWallKnock
          ? 'bg-cyan-100 text-slate-950 border-cyan-500'
          : 'bg-amber-100 text-stone-950 border-amber-400',
      );
      sink.spawnPopup(
        s.px,
        2.2,
        s.pz,
        isWallKnock
          ? isEn
            ? '✊ WALL KNOCK! LURED GUARD!'
            : '✊ 壁コンコン陽動!! 角へ誘い出し!'
          : isEn
            ? '😗 LURED 1 GUARD!'
            : '😗 看守1人を静かに誘導!',
        isWallKnock
          ? 'text-cyan-100 bg-sky-950 border-cyan-400'
          : 'text-amber-100 bg-slate-900 border-amber-400',
      );
    } else {
      sink.spawnPopup(
        s.px,
        2.1,
        s.pz,
        isWallKnock
          ? isEn
            ? '✊ KNOCK-KNOCK...'
            : '✊ コンコン…（反応なし）'
          : isEn
            ? '😗 WHISTLE...'
            : '😗 口笛♪（周囲に看守なし）',
        'text-slate-200 bg-slate-900 border-slate-500',
      );
    }
  }

  // 4. Paparazzi Strobe Flashbang (F)
  if (input.flashTriggered && s.flashCooldown <= 0) {
    s.flashCooldown = FEEL_TUNING.flashCooldownSec;
    s.actionAnimTimer = 0.28;
    s.shakeTimer = 0.22;
    emitSoundWave(s, s.px, s.pz, FEEL_TUNING.flashRange, '#fef08a', 0.65);
    gameAudio.playFlashbangPop();
    sink.spawnBurst(s.px, 1.7, s.pz, '#ffffff', 24);
    sink.spawnBurst(s.px, 1.9, s.pz, '#fde047', 16);
    let stunnedCount = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.spec.role === 'informant' ||
        n.mood === 'ally' ||
        n.mood === 'bodyguard'
      ) {
        continue;
      }
      if (
        Math.abs(n.y - s.py) < 2.2 &&
        Math.hypot(n.x - s.px, n.z - s.pz) < FEEL_TUNING.flashRange
      ) {
        n.mood = 'stunned';
        n.moodTimer =
          n.trait === 'scaredy'
            ? FEEL_TUNING.flashScaredyStunSec
            : FEEL_TUNING.flashStunSec;
        n.detectGauge = 0;
        n.partnerId = null;
        dirty.moodsDirty = true;
        stunnedCount++;
      }
    }
    for (let i = 0; i < dogs.length; i++) {
      const d = dogs[i];
      if (d.mood !== 'tamed' && Math.hypot(d.x - s.px, d.z - s.pz) < FEEL_TUNING.flashRange) {
        d.mood = 'patrol';
        d.detectGauge = 0;
        dirty.dogsDirty = true;
        stunnedCount++;
      }
    }
    // v8.6 Idea #5: Flashbang Strobe pops nearby Red Fire Extinguishers into CO2 Smoke Blasts!
    if (pools && s.extinguishers.length > 0) {
      for (let ei = 0; ei < s.extinguishers.length; ei++) {
        const ext = s.extinguishers[ei];
        if (!ext.popped && Math.hypot(ext.x - s.px, ext.z - s.pz) < FEEL_TUNING.flashRange) {
          detonateFireExtinguisher({ext, s, npcs, pools, dirty, isEn, sink});
        }
      }
    }
    // v8.5 Idea #5: Systemic Environmental Chain — Flashbang Strobe + Water Puddle = Electric Shock Chain!
    let puddleElectroCount = 0;
    for (let pi = 0; pi < s.puddles.length; pi++) {
      const pd = s.puddles[pi];
      if (Math.hypot(pd.x - s.px, pd.z - s.pz) < FEEL_TUNING.flashRange + pd.r) {
        sink.spawnBurst(pd.x, 0.55, pd.z, '#38bdf8', 20);
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (
            n.hiddenInLocker ||
            n.y > 1.2 ||
            isFriendlyNpcRole(n.spec.role)
          ) {
            continue;
          }
          if (Math.hypot(n.x - pd.x, n.z - pd.z) < pd.r + 3.2) {
            n.mood = 'stunned';
            n.koHp = 0;
            n.moodTimer = 11.5;
            n.detectGauge = 0;
            n.reactionKind = 'surprise_jump';
            n.reactionTimer = 1.4;
            dirty.moodsDirty = true;
            puddleElectroCount++;
            sink.spawnBurst(n.x, 1.45, n.z, '#7dd3fc', 18);
            sink.spawnDialogue(
              n.x,
              2.85,
              n.z,
              '「ビリビリッ⚡ 水たまりに閃光が通電したぁ!!」',
              '"BZZZT ⚡ THE WATER PUDDLE CONDUCTED THE SHOCK!!"',
              'bg-sky-100 text-slate-950 border-cyan-500',
            );
          }
        }
      }
    }
    if (puddleElectroCount > 0) {
      s.envTrapSetupTimer = Math.max(s.envTrapSetupTimer, 12.0);
      gameAudio.playElectricZap();
      sink.onSpeedlineFlash?.('viral');
      sink.onLiveWipe?.({
        camLabel: isEn ? 'CAM-ELEC • PUDDLE CHAIN' : '監視ワイプ • 水たまり感電連鎖',
        caption: isEn
          ? `⚡ Puddle Electro-Chain zapped ${puddleElectroCount} guard(s)!`
          : `⚡ 水たまり通電コンボで看守${puddleElectroCount}人をビリビリ一網打尽!!`,
        tone: 'electric',
      });
      sink.awardScoop(
        220 * puddleElectroCount,
        `【⚡環境連鎖・水たまり感電コンボ!!】閃光×水たまりで看守${puddleElectroCount}人をビリビリKO!!`,
        `[⚡SYSTEMIC ELECTRIC PUDDLE CHAIN!!] Strobe + Puddle zapped ${puddleElectroCount} guard(s)!!`,
        'justice',
        {
          majorFlash: true,
          popupPos: [s.px, 2.75, s.pz],
          popupSuffix: '⚡感電連鎖!',
        },
      );
    }
    if (stunnedCount > 0) {
      sink.onBingoMark('flashbang');
      sink.awardScoop(
        110 * stunnedCount,
        `【⚡フラッシュ目潰し!!】パパラッチ閃光で${stunnedCount}人を一斉スタン!!`,
        `[⚡FLASHBANG!!] Blinded ${stunnedCount} pursuers with your strobe flash!!`,
        'justice',
        {
          majorFlash: stunnedCount >= 2,
          cardId: 'flashbang_escape',
          popupPos: [s.px, 2.6, s.pz],
          popupSuffix: '⚡FLASH!',
        },
      );
    } else {
      sink.spawnPopup(
        s.px,
        2.3,
        s.pz,
        isEn ? '⚡ FLASH!' : '⚡ 閃光フラッシュ！',
        'text-yellow-100 bg-slate-900 border-yellow-300',
      );
    }
  }
  return {rollExecuted};
}

export function executeAmbushOrWorldInteract(params: {
  s: SimRuntime;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  dungeonRt?: DungeonArchRuntime;
  onArchDirty?: () => void;
  prox: ProximityContext;
  npcs: RuntimeNpc[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  body: RapierRigidBody;
  pVisual: THREE.Group;
  usingTouch: boolean;
  extraAssist: boolean;
  visualSfxOn: boolean;
  playMode: PlayMode;
  effChallenges: ChallengeModifierId[];
  roguePerks?: RoguePerkId[];
  activeDirective: DirectiveCardId | null;
  lang: Lang;
  sink: SimEventSink;
}): void {
  const {
    s,
    stage,
    dungeonArch,
    dungeonRt,
    onArchDirty,
    prox,
    npcs,
    pools,
    dirty,
    body,
    pVisual,
    usingTouch,
    extraAssist,
    visualSfxOn,
    playMode,
    effChallenges,
    roguePerks = [],
    activeDirective,
    lang,
    sink,
  } = params;
  const isEn = lang === 'en';

  // v8.6 Idea #5: Melee/Ambush Strike on nearby Interactive Red Fire Extinguisher!
  if (!prox.nearestNpc && s.py < 1.1 && s.extinguishers.length > 0) {
    const nearExt = s.extinguishers.find(
      (ex) => !ex.popped && Math.hypot(ex.x - s.px, ex.z - s.pz) < 2.25,
    );
    if (nearExt) {
      s.actionAnimTimer = 0.28;
      detonateFireExtinguisher({ext: nearExt, s, npcs, pools, dirty, isEn, sink});
      return;
    }
  }

  // v8.9 Idea #7: Ring nearby Wall-Mounted Brass Emergency Alarm Bell!
  if (!prox.nearestNpc && s.py < 1.3 && s.alarmBells.length > 0) {
    const nearBell = s.alarmBells.find(
      (bl) => bl.cooldown <= 0 && Math.hypot(bl.x - s.px, bl.z - s.pz) < 2.45,
    );
    if (nearBell) {
      s.actionAnimTimer = 0.28;
      ringWallAlarmBell({bell: nearBell, s, npcs, dirty, isEn, sink});
      return;
    }
  }

  // Wave 3 #8a: 2F High-Ground Hanging Sign Drop Trap!
  if (prox.nearSignLatch && dungeonArch?.hangingSign && !s.hangingSignDropped) {
    const sign = dungeonArch.hangingSign;
    s.hangingSignDropped = true;
    s.hangingSignResetTimer = 18.0;
    s.actionStyle = 'banquet_toast';
    s.actionAnimDuration = 0.36;
    s.actionAnimTimer = 0.36;
    s.shakeTimer = Math.max(s.shakeTimer, 0.36);
    s.cameraTrauma = Math.max(s.cameraTrauma, 0.72);
    gameAudio.playFirecrackerPop();
    gameAudio.playJumpLandingThud();
    sink.onHapticPulse([32, 18, 46]);
    sink.spawnBurst(sign.x, 0.9, sign.z, '#facc15', 28);
    sink.spawnBurst(sign.x, 0.6, sign.z, '#f43f5e', 20);
    emitSoundWave(s, sign.x, sign.z, 13.5, '#facc15', 1.0);

    let hitCount = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.hiddenInLocker ||
        n.mood === 'stunned' ||
        n.y > 1.2 ||
        isFriendlyNpcRole(n.spec.role)
      ) {
        continue;
      }
      const d = Math.hypot(n.x - sign.x, n.z - sign.z);
      if (d < 4.5) {
        n.mood = 'stunned';
        n.koHp = 0;
        n.moodTimer = 11.0;
        n.detectGauge = 0;
        n.reactionKind = 'banana_wipeout';
        n.reactionTimer = 1.6;
        hitCount += 1;
        sink.spawnBurst(n.x, 1.5, n.z, '#fef08a', 14);
        sink.spawnDialogue(
          n.x,
          2.8,
          n.z,
          '「うわっ!! 2階からネオン看板が降ってきたぁ!! 🏗️💥」',
          '"WHOA!! THE 2F NEON SIGN DROPPED RIGHT ON US!! 🏗️💥"',
          'bg-amber-100 text-red-950 border-red-500',
        );
      } else if (d < 13.5 && n.mood === 'patrol') {
        n.mood = 'lured';
        n.lureTargetX = sign.x;
        n.lureTargetZ = sign.z;
      }
    }
    dirty.moodsDirty = true;
    if (hitCount > 0) {
      s.ambushCount += hitCount;
      const pts = 290 + (hitCount - 1) * 110;
      sink.awardScoop(
        pts,
        `【🏗️2F吊り看板落とし一網打尽!!】頭上から看板を落とし看守${hitCount}人を一撃KO +${pts}pt!!`,
        `[🏗️2F HANGING SIGN DROP!!] Flattened ${hitCount} guard(s) from the 2F catwalk +${pts}pt!!`,
        'ambush',
        {
          alignmentDelta: -10,
          majorFlash: true,
          popupPos: [sign.x, 2.5, sign.z],
          popupSuffix: `🏗️${hitCount}体KO!`,
        },
      );
      sink.checkStageMissionComplete();
    } else {
      sink.awardScoop(
        140,
        '【🏗️吊り看板大クラッシュ!!】大爆音で1Fの看守たちを看板下へおびき寄せた！+140pt',
        '[🏗️HANGING SIGN CRASH!!] Loud crash lured 1F guards to investigate! +140pt',
        'justice',
        {
          countsCombo: false,
          popupPos: [sign.x, 2.3, sign.z],
          popupSuffix: '🏗️陽動+140!',
        },
      );
    }
    return;
  }

  // Wave 3 #8b: 2F High-Ground Zipline Glide across the hall!
  if (prox.nearZiplineEnd && dungeonArch?.zipline && !s.ziplineActive) {
    const zp = dungeonArch.zipline;
    const fromA = prox.nearZiplineEnd === 'a';
    s.ziplineActive = true;
    s.ziplineProgress = 0;
    s.ziplineStart = fromA ? [zp.ax, zp.ay, zp.az] : [zp.bx, zp.by, zp.bz];
    s.ziplineEnd = fromA ? [zp.bx, zp.by, zp.bz] : [zp.ax, zp.ay, zp.az];
    s.cameraPunch = Math.max(s.cameraPunch, 0.3);
    gameAudio.playDodgeWhoosh();
    gameAudio.playPowerupChime();
    sink.onHapticPulse([20, 12, 26]);
    sink.spawnBurst(s.px, s.py + 1.8, s.pz, '#38bdf8', 18);
    sink.awardScoop(
      120,
      '【🚡2Fジップライン華麗滑走!!】看守たちの頭上を飛び越え対岸キャットウォークへ急行！+120pt',
      '[🚡2F ZIPLINE GLIDE!!] Zipped high over the patrolling guards across the hall! +120pt',
      'justice',
      {
        countsCombo: false,
        popupPos: [s.px, s.py + 2.4, s.pz],
        popupSuffix: '🚡滑走+120!',
      },
    );
    return;
  }

  // Wave 1 #1: Stash Dragged KO Guard inside Locker OR Drop Gently!
  if (s.draggingNpcId) {
    const dragged = npcs.find((n) => n.spec.id === s.draggingNpcId) ?? null;
    if (dragged && dragged.mood === 'stunned' && prox.nearestHideWall) {
      dragged.hiddenInLocker = true;
      dragged.moodTimer = 999;
      dragged.x = prox.nearestHideWall.x;
      dragged.z = prox.nearestHideWall.z;
      dragged.detectGauge = 0;
      if (dragged.groupRef) dragged.groupRef.visible = false;
      if (dragged.coneMeshRef) dragged.coneMeshRef.visible = false;
      s.draggingNpcId = null;
      s.bodiesHiddenCount += 1;
      s.actionAnimTimer = 0.34;
      dirty.moodsDirty = true;
      gameAudio.playConfirmSelect();
      gameAudio.playPowerupChime();
      sink.onHapticPulse([24, 15, 32]);
      sink.spawnBurst(
        prox.nearestHideWall.x,
        1.4,
        prox.nearestHideWall.z,
        '#34d399',
        22,
      );
      sink.awardScoop(
        180,
        `【📦完全犯罪ステルス!!】気絶した${dragged.spec.name}をロッカーへ完璧に隠した！発見リスクゼロ +180pt!!`,
        `[📦CLEAN BODY STASH!!] Hid KO’d ${dragged.spec.nameEn} inside the locker! Zero discovery risk +180pt!!`,
        'justice',
        {
          alignmentDelta: +8,
          majorFlash: true,
          popupPos: [prox.nearestHideWall.x, 2.35, prox.nearestHideWall.z],
          popupSuffix: '📦隠蔽+180!',
        },
      );
      return;
    }
    s.draggingNpcId = null;
    gameAudio.playCrispClick();
    sink.spawnPopup(
      s.px,
      s.py + 2.1,
      s.pz,
      isEn ? '🤚 Dropped guard' : '🤚 気絶看守を降ろした',
      'text-slate-100 bg-slate-900 border-slate-400',
    );
    return;
  }

  // Wave 1 #1: Pick up & Drag nearby KO'd Guard to hide in a Locker!
  if (!prox.nearestNpc && prox.nearestStunnedNpc) {
    const st = prox.nearestStunnedNpc;
    s.draggingNpcId = st.spec.id;
    st.moodTimer = Math.max(st.moodTimer, 18.0);
    s.actionAnimTimer = 0.25;
    gameAudio.playCrispClick();
    sink.onHapticPulse(18);
    sink.spawnPopup(
      st.x,
      st.y + 2.1,
      st.z,
      isEn
        ? `🤚 Dragging ${st.spec.nameEn} → Locker!`
        : `🤚 ${st.spec.name}を引きずり中 → ロッカーへ!`,
      'text-emerald-100 bg-emerald-950 border-emerald-400',
    );
    return;
  }

  if (prox.isNearChicken) {
    s.chickenPanicTimer = activeDirective === 'chicken_festival' ? 14.0 : 7.0;
    const ang = Math.atan2(s.chickenZ - s.pz, s.chickenX - s.px);
    s.chickenDirX = Math.cos(ang);
    s.chickenDirZ = Math.sin(ang);
    gameAudio.playChickenCluck();
    sink.onHapticPulse(25);
    sink.spawnBurst(s.chickenX, 0.9, s.chickenZ, '#fef08a', 16);
    sink.spawnDialogue(
      s.chickenX,
      2.0,
      s.chickenZ,
      '「コケコッコー!! 🐔💨」',
      '"BOK-BOK-BOK!! 🐔💨"',
      'bg-amber-200 text-stone-950 border-amber-500',
    );
    return;
  }

  if (prox.nearestNpc) {
    if (
      effChallenges.includes('romance_only') ||
      playMode === 'paparazzi_safari'
    ) {
      gameAudio.playErrorBuzz();
      s.lastHeadline =
        playMode === 'paparazzi_safari'
          ? isEn
            ? '[📸 PHOTO SAFARI] Peaceful mode! Use E/K for Love & Live Snaps!'
            : '【📸激写サファリ】平和撮影モード！E/Kで恋文＆生激写を連写せよ！'
          : isEn
            ? '[💌 LOVE-ONLY CHALLENGE] Ambush disabled! Win hearts with Love Letters!'
            : '【💌恋文のみ縛り】不意打ちは封印中！恋文とバラで攻略せよ♡';
      s.lastHeadlineTone = 'romance';
      return;
    }

    const npc = prox.nearestNpc;
    const nName = npcDisplayName(npc.spec, lang);
    if (usingTouch) {
      s.rotY = Math.atan2(npc.x - s.px, npc.z - s.pz) + Math.PI;
    }

    // v9.5 Idea #4: Under-Table Sneak Foot-Tickle Trip Takedown (from low crawl cover!)
    if (s.inCrawlCover && !isFriendlyNpcRole(npc.spec.role)) {
      s.actionStyle = 'punch_left';
      s.actionAnimDuration = 0.34;
      s.actionAnimTimer = 0.34;
      npc.mood = 'stunned';
      npc.koHp = 0;
      npc.moodTimer = 9.5;
      npc.detectGauge = 0;
      npc.partnerId = null;
      npc.reactionKind = 'banana_wipeout';
      npc.reactionDuration = 1.5;
      npc.reactionTimer = 1.5;
      npc.bowlingSpinVel = 20;
      const tdx = (npc.x - s.px) / Math.max(0.1, prox.nearestNpcDist);
      const tdz = (npc.z - s.pz) / Math.max(0.1, prox.nearestNpcDist);
      npc.knockbackVx = tdx * 7.8;
      npc.knockbackVz = tdz * 7.8;
      npc.hitStaggerTimer = 0.45;
      dirty.moodsDirty = true;
      s.ambushCount += 1;
      s.hitstopTimer = Math.max(s.hitstopTimer, 0.064);
      s.shakeTimer = Math.max(s.shakeTimer, 0.24);
      gameAudio.playMeleePunch();
      sink.onHapticPulse([22, 14, 30]);
      sink.onSpeedlineFlash?.('ambush');
      launchNpcFlyingGear(npc, s.px, s.pz, sink, 1.15);
      sink.spawnBurst(npc.x, 0.4, npc.z, '#fde047', 18);
      sink.spawnDialogue(
        npc.x,
        2.9,
        npc.z,
        '「ひゃっ!? 机の下に誰かいるっ!! 足首つかまれたぁ🦶💥」',
        '"YIKES!! SOMEONE’S UNDER THE TABLE!! MY ANKLE 🦶💥"',
        'bg-amber-100 text-stone-950 border-rose-500',
      );
      // v9.6 Idea #3: Table-Knock Lure -> Under-Table Ankle Trip Perfect Trap Combo (+120pt extra!)
      const isKnockTripCombo = s.tableKnockLureTimer > 0;
      if (isKnockTripCombo) {
        s.tableKnockLureTimer = 0;
        gameAudio.playGoldenShotFanfare();
        sink.spawnBurst(npc.x, 1.35, npc.z, '#38bdf8', 18);
      }
      const tripPts = isKnockTripCombo ? 310 : 190;
      sink.awardScoop(
        tripPts,
        isKnockTripCombo
          ? `【🕵️完璧トラップ足払いコンボ!!】机コンコン陽動→机下足首キャッチで${npc.spec.name}を仰天転倒 +310pt!!`
          : `【🕵️机下足元くすぐり転倒!!】テーブルの下から${npc.spec.name}の足元を引っかけて帽子ごと仰天転倒!! +190pt!!`,
        isKnockTripCombo
          ? `[🕵️PERFECT TABLE-KNOCK TRIP COMBO!!] Lured & tripped ${npc.spec.nameEn} from under the table +310pt!!`
          : `[🕵️UNDER-TABLE ANKLE TRIP!!] Tripped ${npc.spec.nameEn} right from under the table +190pt!!`,
        'ambush',
        {
          alignmentDelta: -10,
          majorFlash: true,
          popupPos: [npc.x, 2.35, npc.z],
          popupSuffix: isKnockTripCombo ? '🕵️罠足払い+310!' : '🦶机下転倒!',
        },
      );
      sink.checkStageMissionComplete();
      return;
    }
    const npcFwdX = -Math.sin(npc.rotY);
    const npcFwdZ = -Math.cos(npc.rotY);
    const dirToPlayerX = (s.px - npc.x) / Math.max(0.001, prox.nearestNpcDist);
    const dirToPlayerZ = (s.pz - npc.z) / Math.max(0.001, prox.nearestNpcDist);
    const frontDot = npcFwdX * dirToPlayerX + npcFwdZ * dirToPlayerZ;
    const isStealthBack = frontDot < 0.35 && npc.mood !== 'alert';
    const usingBaton = s.batonTimer > 0;

    // === EXPLICIT MELEE & KNOCKOUT (KO) COMBAT SYSTEM ===
    // Stealth Back-Ambush = 2 dmg (3 dmg w/ Baton) -> Instant KO on Patrol Guards!
    // Frontal Brawl = 3-Hit Combo: Left Jab (1) -> Right Hook (1) -> Roundhouse Kick (2 + Knockback KO!)
    const comboStep = s.meleeComboResetTimer > 0 ? s.meleeComboStep : 0;
    s.meleeComboResetTimer = 1.65;

    let dmg = 1;
    let strikeTagJa = '🥊左ジャブ';
    let strikeTagEn = '🥊JAB';
    if (usingBaton) {
      s.actionStyle = 'baton_swing';
      s.actionAnimDuration = FEEL_TUNING.batonSwingDurationSec;
      dmg = isStealthBack ? 3 : 2;
      strikeTagJa = '🏏警棒スマッシュ';
      strikeTagEn = '🏏BATON SMASH';
    } else if (isStealthBack) {
      s.actionStyle = 'punch_right';
      s.actionAnimDuration = 0.34;
      dmg = 2;
      strikeTagJa = '💥背後クリティカル拳';
      strikeTagEn = '💥BACK CRIT';
    } else if (comboStep === 0) {
      s.actionStyle = 'punch_left';
      s.actionAnimDuration = 0.28;
      s.meleeComboStep = 1;
      dmg = 1;
      strikeTagJa = '🥊左ジャブ';
      strikeTagEn = '🥊LEFT JAB';
    } else if (comboStep === 1) {
      s.actionStyle = 'punch_right';
      s.actionAnimDuration = 0.32;
      s.meleeComboStep = 2;
      dmg = 1;
      strikeTagJa = '🥊右フック';
      strikeTagEn = '🥊RIGHT HOOK';
    } else {
      s.actionStyle = 'roundhouse_kick';
      s.actionAnimDuration = 0.42;
      s.meleeComboStep = 0;
      dmg = 2;
      strikeTagJa = '🦵必殺回し蹴り';
      strikeTagEn = '🦵ROUNDHOUSE KICK';
    }
    s.actionAnimTimer = s.actionAnimDuration;

    // Apply physical knockback impulse away from player
    // Difficulty Rebalance (No Free Frontal Musou!):
    // Alerted guards facing you BRACE bare-handed frontal punches (reduced knockback, short hit-stun, loud noise ring!)
    // Rewarding real stealth back-ambush, dodge-flanking, bananas, or stolen batons!
    const frontalGuardBrace =
      !isStealthBack &&
      !usingBaton &&
      npc.mood === 'alert' &&
      frontDot > 0.35 &&
      (npc.spec.role === 'guard' ||
        npc.spec.role === 'warden' ||
        npc.spec.role === 'director' ||
        npc.spec.role === 'boss_inmate');
    if (frontalGuardBrace && dmg > 1) {
      dmg = 1;
    }

    // Brawl impacts emit an acoustic noise wave that nearby guards can hear!
    emitSoundWave(
      s,
      npc.x,
      npc.z,
      isStealthBack ? 4.2 : 8.8,
      isStealthBack ? '#fbbf24' : '#ef4444',
      0.7,
    );

    const kbDist = Math.max(0.1, prox.nearestNpcDist);
    const kbNx = (npc.x - s.px) / kbDist;
    const kbNz = (npc.z - s.pz) / kbDist;
    const isKick = s.actionStyle === 'roundhouse_kick';
    const hasBowling = roguePerks.includes('guard_bowling');
    const hasSlapstick = roguePerks.includes('slapstick_mayhem');
    const kbScale =
      (frontalGuardBrace ? 0.38 : 1.0) *
      (hasBowling ? 1.48 : 1.0) *
      (hasSlapstick ? 1.45 : 1.0);
    const baseLaunch = isKick || usingBaton ? 11.8 : isStealthBack ? 9.2 : 6.4;
    npc.knockbackVx = kbNx * baseLaunch * kbScale;
    npc.knockbackVz = kbNz * baseLaunch * kbScale;
    npc.hitStaggerTimer = frontalGuardBrace
      ? 0.16
      : hasBowling || hasSlapstick
        ? 0.72
        : 0.48;
    npc.bowlingSpinVel = frontalGuardBrace
      ? 0
      : (hasBowling ? 26 : 16) * (Math.random() > 0.5 ? 1 : -1);
    if (isKick || usingBaton) {
      // High-speed kick/cleave draft ripples nearby characters' cloth & hair!
      for (let wi = 0; wi < npcs.length; wi++) {
        const wn = npcs[wi];
        if (Math.hypot(wn.x - s.px, wn.z - s.pz) < 4.2) {
          wn.skirtFlutterTimer = Math.max(wn.skirtFlutterTimer, 1.8);
        }
      }
    }
    npc.koHp = Math.max(0, npc.koHp - dmg);
    const isKnockout = npc.koHp <= 0;

    s.hitstopTimer = Math.max(
      s.hitstopTimer,
      isKnockout
        ? usingBaton || isKick
          ? FEEL_TUNING.actionHitstopBatonSec
          : FEEL_TUNING.actionHitstopAmbushSec
        : 0.048,
    );
    s.shakeTimer = isKnockout ? (usingBaton || isKick ? 0.34 : 0.26) : 0.14;
    s.cameraTrauma = Math.max(
      s.cameraTrauma,
      isKnockout ? (usingBaton || isKick ? 0.72 : 0.56) : 0.3,
    );
    s.cameraPunch = Math.max(
      s.cameraPunch,
      isKnockout ? (usingBaton || isKick ? 0.48 : 0.36) : 0.18,
    );
    if (frontalGuardBrace) gameAudio.playShieldPing();
    else gameAudio.playMeleePunch();
    sink.onHapticPulse(isKnockout ? [35, 20, 40] : 20);
    sink.spawnBurst(
      npc.x,
      1.45,
      npc.z,
      isKnockout
        ? usingBaton
          ? '#38bdf8'
          : '#facc15'
        : frontalGuardBrace
          ? '#94a3b8'
          : '#fb923c',
      isKnockout ? 24 : 12,
    );

    // Non-KO Hit (frontal brawling against an alerted guard carries genuine counter-tackle risk!)
    if (!isKnockout) {
      npc.detectGauge = Math.min(1, npc.detectGauge + 0.55);
      npc.mood = 'alert';
      npc.moodTimer = Math.max(npc.moodTimer, 5.2);
      npc.hitCooldown = Math.max(npc.hitCooldown, frontalGuardBrace ? 0.34 : 0.48);
      dirty.moodsDirty = true;
      sink.spawnPopup(
        npc.x,
        2.45,
        npc.z,
        frontalGuardBrace
          ? isEn
            ? `🛡️ GUARDED! Flank behind! (KO ${npc.koHp}/${npc.maxKoHp})`
            : `🛡️ ガードされた! 背後へ回れ! (KO ${npc.koHp}/${npc.maxKoHp})`
          : `${isEn ? strikeTagEn : strikeTagJa}! (KO ${npc.koHp}/${npc.maxKoHp})`,
        frontalGuardBrace
          ? 'text-slate-100 bg-slate-900/95 border-amber-400'
          : 'text-amber-100 bg-orange-950/95 border-amber-400',
      );
      sink.spawnDialogue(
        npc.x,
        2.9,
        npc.z,
        frontalGuardBrace
          ? '「正面から素手で殴りかかるとは甘いッ!! 🛡️ 確保するぞ!!」'
          : '「ぐはっ!! やりやがったな!!💢」',
        frontalGuardBrace
          ? '"Bare-handed from the front?! Too sloppy!! 🛡️"'
          : '"OOF!! RIGHT IN THE JAW!! 💢"',
        'bg-amber-100 text-stone-950 border-red-500',
      );
      s.lastHeadline = frontalGuardBrace
        ? isEn
          ? `[GUARD BRACED 🛡️] ${nName} blocked your frontal punch! Dodge behind [V] or use gadgets!`
          : `【正面ガード🛡️】警戒中の${nName}に受け止められた！回避[V]で背後へ回るか道具を使え！`
        : isEn
          ? `[BRAWL ${strikeTagEn}] ${nName} staggered! KO HP ${npc.koHp}/${npc.maxKoHp} — watch for counter!`
          : `【格闘ヒット ${strikeTagJa}】${nName}が怯んだ！(残りKO耐久 ${npc.koHp}/${npc.maxKoHp}) 反撃に注意して決めろ！`;
      s.lastHeadlineTone = 'ambush';
      return;
    }

    // === FULL KNOCKOUT ACHIEVED (KO HP = 0)! ===
    const stoppedRivalRace =
      npc.spec.role === 'rival_paparazzi' && npc.mood === 'poach';
    s.meleeComboStep = 0;
    npc.mood = 'stunned';
    npc.partnerId = null;
    npc.moodTimer = extraAssist ? 14 : 11;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    s.ambushCount += 1;
    sink.onCareerDelta({totalAmbushes: 1});
    // v8.0 Slapstick Mayhem Perk: Drop a bonus Banana Peel under every KO'd guard!
    if (hasSlapstick) {
      pools.bananaTraps.push({
        id: s.nextLureId++,
        x: npc.x,
        z: npc.z,
        timer: 22.0,
      });
      dirty.bananasDirty = true;
    }
    if (npc.spec.role === 'director' || npc.spec.role === 'inspector_boss') {
      sink.onKimeKoma?.({
        title: isEn ? 'BOSS KNOCKED OUT!!' : 'ボス電撃KO!!',
        subtitle: isEn
          ? `${npc.spec.nameEn} sent spinning into tomorrow’s front page!`
          : `${npc.spec.name}がド派手に吹っ飛び朝刊一面確定!!`,
        badge: '👑 KO!!',
        tone: 'boss',
      });
    }
    // Physically detach & launch hat, baton & fluttering memo papers into the air on KO!
    launchNpcFlyingGear(npc, s.px, s.pz, sink, usingBaton || isKick ? 1.32 : 1.0);
    // Stolen Baton Wide Cleave: knocks out a 2nd nearby guard within 3.15m!
    if (usingBaton) {
      for (let i = 0; i < npcs.length; i++) {
        const extra = npcs[i];
        if (
          extra.spec.id === npc.spec.id ||
          extra.mood === 'stunned' ||
          isFriendlyNpcRole(extra.spec.role)
        ) {
          continue;
        }
        if (Math.hypot(extra.x - s.px, extra.z - s.pz) < FEEL_TUNING.batonCleaveRange) {
          extra.mood = 'stunned';
          extra.moodTimer = 10;
          extra.detectGauge = 0;
          extra.partnerId = null;
          dirty.moodsDirty = true;
          sink.spawnBurst(extra.x, 1.5, extra.z, '#fde047', 16);
          launchNpcFlyingGear(extra, s.px, s.pz, sink, 1.2);
          break;
        }
      }
    }
    sink.bumpMvp(npc.spec.id, npc.spec.name, npc.spec.nameEn, npc.spec.role);

    let pts = getConfig('ambushPoints');
    if (npc.trait === 'hotblooded') pts = Math.round(pts * 1.6);
    let alignDelta = -18;
    let tone: ScoopTone = 'ambush';
    let unlockedCard: ScoopCardId | undefined;
    sink.onCastMetric(npc.spec.role, 'encounters');

    if (npc.spec.role === 'director') {
      pts += s.bossPhase === 2 ? 610 : 260;
      alignDelta = -32;
      s.directorHit = true;
      unlockedCard = 'director_scandal';
    } else if (npc.spec.role === 'inspector_boss') {
      pts += s.bossPhase === 2 ? 770 : 420;
      alignDelta = -30;
      unlockedCard = 'inspector_grande_scoop';
    } else if (npc.spec.role === 'vip_rich') {
      pts += 320;
      alignDelta = -18;
    } else if (npc.spec.role === 'rival_paparazzi') {
      pts += stoppedRivalRace ? 260 : 150;
      alignDelta = +14;
      tone = 'justice';
      unlockedCard = 'rival_paparazzi_ko';
      sink.onRelationEvent(isEn ? 'You' : 'あなた', nName, 'rival');
    } else if (npc.spec.role === 'warden') {
      pts += 120;
      alignDelta = -26;
    } else if (npc.spec.role === 'boss_inmate') {
      pts += 90;
      alignDelta = +26;
      tone = 'justice';
      unlockedCard = 'justice_hero';
    }
    if (s.batonTimer > 0) pts += 40;
    // v9.7 Idea #3: Quick Wall-Corner Ambush Takedown Bonus (+140pt & extra crisp hitstop!)
    const isCornerAmbushKo = isStealthBack && s.wallCornerAmbushTimer > 0;
    if (isCornerAmbushKo) {
      s.wallCornerAmbushTimer = 0;
      pts += 140;
      s.hitstopTimer = Math.max(s.hitstopTimer, 0.082);
      gameAudio.playGoldenShotFanfare();
      sink.spawnBurst(npc.x, 1.85, npc.z, '#38bdf8', 18);
      sink.spawnPopup(
        npc.x,
        2.75,
        npc.z,
        isEn ? '🥷 CORNER AMBUSH +140pt!!' : '🥷 コーナー奇襲KO +140pt!!',
        'text-cyan-100 bg-indigo-950 border-cyan-300',
      );
    }

    let hJa =
      npc.spec.role === 'boss_inmate'
        ? `【正義KO!! ${strikeTagJa}】${npc.spec.name}を華麗にノックアウト！模範囚ヒーロー！`
        : npc.spec.role === 'rival_paparazzi'
          ? `【SR返り討ちKO!! ${strikeTagJa}】ライバル記者${npc.spec.name}を撃退＆機材強奪！`
          : `【KO決着!! ${strikeTagJa}】${npc.spec.name}を完全ノックアウト！`;
    let hEn =
      npc.spec.role === 'boss_inmate'
        ? `[HERO KO!! ${strikeTagEn}] Knocked out ${npc.spec.nameEn}! Model Prisoner!`
        : npc.spec.role === 'rival_paparazzi'
          ? `[SR RIVAL KO!! ${strikeTagEn}] Out-snapped ${npc.spec.nameEn} & swiped pro gear!`
          : `[KNOCKOUT!! ${strikeTagEn}] Knocked out ${npc.spec.nameEn} cold!`;
    let majorFlash =
      npc.spec.role === 'director' ||
      npc.spec.role === 'warden' ||
      npc.spec.role === 'boss_inmate' ||
      npc.spec.role === 'rival_paparazzi';

    if (!npc.lootTaken) {
      npc.lootTaken = true;
      majorFlash = true;
      gameAudio.playPowerupChime();
      if (npc.spec.lootItem === 'director_badge') {
        if (!effChallenges.includes('no_disguise')) {
          s.disguiseRank = 2;
          s.disguiseTimer = 19;
          sink.setDisguiseRankVisual(2);
        }
        s.speedBoostTimer = 14;
        unlockedCard = 'director_scandal';
        hJa = `【👑所長なりすまし進化!!】${npc.spec.name}の黄金バッジを強奪！一般看守が敬礼するぞ!!`;
        hEn = `[👑DIRECTOR DISGUISE!!] Stole ${npc.spec.nameEn}’s Badge! Guards will SALUTE you!!`;
      } else if (npc.spec.lootItem === 'pro_lens') {
        s.speedBoostTimer = 13;
        pts += 80;
        hJa = `【SRライバル撃退!!】${npc.spec.name}の高級レンズを奪取！俊足＆大スクープ！`;
        hEn = `[SR PRO LENS] Swiped ${npc.spec.nameEn}’s camera gear! Speed UP!`;
      } else if (npc.spec.lootItem === 'cap') {
        if (!effChallenges.includes('no_disguise')) {
          if (s.disguiseRank < 2) {
            s.disguiseRank = 1;
            sink.setDisguiseRankVisual(1);
          }
          s.disguiseTimer = Math.max(s.disguiseTimer, 14);
        }
        unlockedCard = unlockedCard ?? 'phantom_heist';
        hJa = `【装備強奪】${npc.spec.name}から看守帽を奪って変装！`;
        hEn = `[GEAR HEIST] Snatched ${npc.spec.nameEn}’s Guard Cap for disguise!`;
      } else if (npc.spec.lootItem === 'baton') {
        s.batonTimer = 11;
        sink.setHasBatonVisual(true);
        unlockedCard = unlockedCard ?? 'phantom_heist';
        hJa = `【装備強奪】${npc.spec.name}の警棒を奪取！正面突破可能！`;
        hEn = `[GEAR HEIST] Stole ${npc.spec.nameEn}’s Baton! Frontal bonks unlocked!`;
      } else if (npc.spec.lootItem === 'key') {
        s.speedBoostTimer = 15;
        pts += 60;
        hJa = `【正義の凱旋】${npc.spec.name}から秘密マスターキー回収！俊足UP！`;
        hEn = `[JUSTICE] Recovered Master Key from ${npc.spec.nameEn}! Speed UP!`;
      } else {
        s.snacks += 2;
        hJa = `【強奪】${npc.spec.name}から極上お菓子2個をゲット！`;
        hEn = `[STOLEN] Swiped 2 luxury snacks from ${npc.spec.nameEn}!`;
      }
    }
    sink.onHapticPulse(35);
    sink.onDailyMissionEvent('ambush_2');
    sink.onBingoMark('ambush');
    sink.awardScoop(pts, hJa, hEn, tone, {
      alignmentDelta: alignDelta,
      majorFlash,
      cardId: unlockedCard,
      popupSuffix: visualSfxOn ? (isEn ? 'BONK!!' : 'ドンッ!!') : undefined,
    });
    sink.checkStageMissionComplete();
    return;
  }

  if (prox.nearGimmick) {
    const gm = prox.nearGimmick;
    s.gimmickCooldown = 1.6;
    s.actionAnimTimer = 0.3;
    if (gm.kind === 'conveyor_lever') {
      s.conveyorsReversed = !s.conveyorsReversed;
      gameAudio.playConfirmSelect();
      sink.spawnBurst(gm.x, 1.2, gm.z, '#22c55e', 16);
      sink.awardScoop(
        90,
        '【🔄ベルトコンベア逆転!!】フロア全コンベアの流れを反転させた！',
        '[🔄BELT REVERSED!!] Flipped every conveyor belt direction on the floor!',
        'justice',
        {countsCombo: false, popupPos: [gm.x, 2.2, gm.z], popupSuffix: '🔄'},
      );
    } else if (
      (gm.kind === 'teleporter' ||
        gm.kind === 'aerial_zip' ||
        gm.kind === 'rail_trolley') &&
      gm.targetX !== undefined &&
      gm.targetZ !== undefined
    ) {
      gameAudio.playConfirmSelect();
      sink.spawnBurst(s.px, 1.0, s.pz, '#38bdf8', 16);
      body.setTranslation(toVec3({x: gm.targetX, y: 0.05, z: gm.targetZ}), true);
      body.setLinvel({x: 0, y: 0, z: 0}, true);
      s.px = gm.targetX;
      s.py = 0;
      s.vy = 0;
      s.pz = gm.targetZ;
      sink.spawnBurst(gm.targetX, 1.2, gm.targetZ, '#facc15', 18);
      sink.awardScoop(
        100,
        `【⚡ギミック高速移動!!】${gm.labelJa}で一気に別エリアへワープ!!`,
        `[⚡FAST TRAVEL!!] Zipped cleanly across the floor via ${gm.labelEn}!!`,
        'justice',
        {countsCombo: false, popupPos: [gm.targetX, 2.2, gm.targetZ]},
      );
    } else if (gm.kind === 'magic_door') {
      const archWalls = dungeonRt?.allArchWalls;
      const cands: Array<[number, number]> = [
        [9.2, 8.0],
        [-9.2, 8.0],
        [9.2, -7.2],
        [-9.2, -7.2],
        [stage.spawnPos[0], stage.spawnPos[1]],
      ];
      let rx = stage.spawnPos[0];
      let rz = stage.spawnPos[1];
      const startIdx = Math.floor(Math.random() * 4);
      for (let ci = 0; ci < cands.length; ci++) {
        const [cx, cz] = cands[(startIdx + ci) % cands.length];
        if (!isBlockedByWalls(cx, cz, stage.walls, 0.65, archWalls)) {
          rx = cx;
          rz = cz;
          break;
        }
      }
      gameAudio.playPowerupChime();
      body.setTranslation(toVec3({x: rx, y: 0.05, z: rz}), true);
      body.setLinvel({x: 0, y: 0, z: 0}, true);
      s.px = rx;
      s.py = 0;
      s.vy = 0;
      s.pz = rz;
      s.vx = 0;
      s.vz = 0;
      sink.spawnBurst(rx, 1.2, rz, '#c026d3', 20);
    } else if (gm.kind === 'hourglass_switch') {
      s.slowMoTimer = 12.0;
      gameAudio.playPowerupChime();
      sink.spawnBurst(gm.x, 1.4, gm.z, '#38bdf8', 22);
      sink.awardScoop(
        150,
        '【⏳スローモ砂時計発動!!】12秒間フロア全体の看守＆カメラ速度が超スローに!!',
        '[⏳SLOW-MO HOURGLASS!!] Guards & cameras slowed to 45% speed for 12s!!',
        'justice',
        {majorFlash: true, popupPos: [gm.x, 2.3, gm.z], popupSuffix: '⏳12s!'},
      );
    } else if (gm.kind === 'hack_terminal') {
      s.hackTimer = 15.0;
      gameAudio.playHackerBeep();
      sink.spawnBurst(gm.x, 1.4, gm.z, '#4ade80', 22);
      sink.awardScoop(
        160,
        '【💻警備モニター端末ハック!!】全監視カメラ＆レーザー網を15秒間強制停止!!',
        '[💻SECURITY TERMINAL HACKED!!] Disabled all cameras & lasers for 15s!!',
        'justice',
        {majorFlash: true, popupPos: [gm.x, 2.3, gm.z], popupSuffix: '💻15s!'},
      );
    } else if (gm.kind === 'wishing_fountain') {
      s.usedGimmickIds.push(gm.id);
      s.speedBoostTimer = Math.max(s.speedBoostTimer, 10.0);
      s.roses += 1;
      gameAudio.playLevelUpStinger();
      sink.spawnBurst(gm.x, 1.5, gm.z, '#38bdf8', 24);
      sink.awardScoop(
        180,
        '【⛲願いの泉バフ発動!!】コインの願いが叶いバラ🌹+1＆10秒間超加速!!',
        '[⛲WISHING FOUNTAIN!!] Granted +1 Rose Bouquet 🌹 & 10s Speed Boost!!',
        'romance',
        {popupPos: [gm.x, 2.4, gm.z], popupSuffix: '⛲✨'},
      );
    } else if (gm.kind === 'call_bell' || gm.kind === 'aroma_lure') {
      gameAudio.playCoinPickup();
      sink.spawnBurst(gm.x, 1.3, gm.z, '#facc15', 18);
      let cnt = 0;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.mood === 'patrol' && Math.hypot(n.x - gm.x, n.z - gm.z) < 13.0) {
          n.mood = 'lured';
          n.lureTargetX = gm.x;
          n.lureTargetZ = gm.z;
          n.detectGauge = 0;
          dirty.moodsDirty = true;
          cnt++;
          if (cnt >= 3) break;
        }
      }
      sink.awardScoop(
        110,
        `【🔔陽動ギミック成功!!】${gm.labelJa}で${cnt}人の看守をおびき寄せた！`,
        `[🔔GIMMICK LURE!!] Drew ${cnt} guards straight to ${gm.labelEn}!`,
        'bribe',
        {popupPos: [gm.x, 2.3, gm.z]},
      );
    } else if (gm.kind === 'breakable_crate' || gm.kind === 'secret_vault') {
      s.usedGimmickIds.push(gm.id);
      gameAudio.playVictoryFanfare();
      sink.spawnBurst(gm.x, 1.3, gm.z, '#facc15', 24);
      sink.awardScoop(
        gm.kind === 'secret_vault' ? 260 : 80,
        gm.kind === 'secret_vault'
          ? '【💎隠し秘宝室を発見!!】黄金スクープ資料＋260pt獲得!!'
          : '【📦木箱バリケード破壊!!】一撃で近道を開通＋80pt!!',
        gm.kind === 'secret_vault'
          ? '[💎HIDDEN VAULT LOOTED!!] Secret gold archive +260pt!!'
          : '[📦CRATE SMASHED!!] Opened a secret shortcut +80pt!!',
        'ambush',
        {majorFlash: gm.kind === 'secret_vault', popupPos: [gm.x, 2.3, gm.z]},
      );
    } else if (gm.kind === 'wet_slip_valve') {
      pools.waxPools.push({id: s.nextLureId++, x: gm.x, z: gm.z, timer: 16});
      dirty.waxDirty = true;
      gameAudio.playWaxSplash();
      sink.spawnBurst(gm.x, 1.2, gm.z, '#38bdf8', 22);
    } else if (gm.kind === 'shutter_button') {
      s.shutterTimer = 6.0;
      gameAudio.playConfirmSelect();
      sink.spawnBurst(gm.x, 1.5, gm.z, '#ef4444', 18);
      s.lastHeadline = isEn
        ? '[🚪 SHUTTER / CURTAIN DROPPED!] Blocking guard vision for 6s!'
        : '【🚪電動シャッター／舞台幕発動!!】6秒間追っ手の視界を完全遮断！';
      s.lastHeadlineTone = 'justice';
    } else if (gm.kind === 'printing_press') {
      pools.smokeClouds.push({id: s.nextLureId++, x: gm.x, z: gm.z, timer: 9});
      dirty.smokesDirty = true;
      gameAudio.playCameraShutter();
      sink.spawnBurst(gm.x, 1.6, gm.z, '#f8fafc', 26);
      sink.awardScoop(
        150,
        '【🗞️巨大新聞印刷機フル稼働!!】舞い上がる紙吹雪で視界カモフラ＋150pt!!',
        '[🗞️GIANT PRINTING PRESS!!] Confetti smoke cover +150pt!!',
        'goal',
        {popupPos: [gm.x, 2.3, gm.z], popupSuffix: '🗞️'},
      );
    } else if (gm.kind === 'antenna_tower') {
      s.usedGimmickIds.push(gm.id);
      s.readerLove = Math.min(100, s.readerLove + 30);
      s.snsBuzz = Math.min(100, s.snsBuzz + 30);
      gameAudio.playBroadcastChime();
      sink.spawnBurst(gm.x, 2.6, gm.z, '#f43f5e', 24);
      sink.awardScoop(
        180,
        '【📡屋上アンテナ電波ジャック!!】世論バロメーター＋30%急上昇!!',
        '[📡ANTENNA HIJACK!!] Boosted Public Opinion by +30%!!',
        'goal',
        {majorFlash: true, popupPos: [gm.x, 2.5, gm.z]},
      );
    } else if (gm.kind === 'pedal_gen') {
      s.breakerCooldown = 0;
      sink.setBreakerReadyVisual(true);
      gameAudio.playPowerupChime();
      sink.spawnBurst(gm.x, 1.3, gm.z, '#facc15', 18);
      sink.spawnPopup(
        gm.x,
        2.2,
        gm.z,
        isEn ? '⚡ BREAKER RECHARGED!' : '⚡ 停電再チャージ完了!',
        'text-amber-100 bg-slate-900 border-amber-300',
      );
    } else if (gm.kind === 'binocular_point') {
      s.binoWideTimer = 8.0;
      gameAudio.playCameraShutter();
      sink.awardScoop(
        80,
        '【🔭双眼鏡偵察!!】8秒間カメラが超広角ワイド俯瞰モードに!!',
        '[🔭BINOCULARS SCOUT!!] Ultra-wide tactical camera view for 8s!!',
        'justice',
        {countsCombo: false, popupPos: [gm.x, 2.3, gm.z]},
      );
    } else if (gm.kind === 'mail_belt') {
      s.usedGimmickIds.push(gm.id);
      gameAudio.playCoinPickup();
      sink.awardScoop(
        140,
        '【📮郵便仕分けベルト自動配送!!】特ダネ原稿を先行入稿＋140pt!!',
        '[📮MAIL BELT EXPRESS!!] Auto-shipped bonus scoop +140pt!!',
        'goal',
        {popupPos: [gm.x, 2.2, gm.z]},
      );
    } else if (gm.kind === 'icicle_drop' || gm.kind === 'mirror_flash') {
      gameAudio.playFlashbangPop();
      sink.spawnBurst(gm.x, 1.6, gm.z, '#7dd3fc', 22);
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.mood !== 'stunned' && Math.hypot(n.x - gm.x, n.z - gm.z) < 7.5) {
          n.mood = 'stunned';
          n.moodTimer = 6.5;
          n.detectGauge = 0;
          dirty.moodsDirty = true;
        }
      }
      sink.awardScoop(
        150,
        `【✨トラップ炸裂!!】${gm.labelJa}で周囲の看守を一斉スタン!!`,
        `[✨TRAP HIT!!] Stunned nearby guards with ${gm.labelEn}!!`,
        'justice',
        {popupPos: [gm.x, 2.3, gm.z]},
      );
    } else if (gm.kind === 'hide_prop') {
      s.cloakTimer = Math.max(s.cloakTimer, 5.0);
      gameAudio.playCloakShimmer();
      sink.spawnBurst(gm.x, 1.2, gm.z, '#e2e8f0', 16);
      sink.spawnPopup(
        gm.x,
        2.2,
        gm.z,
        isEn ? '🥷 CAMOUFLAGE (5s)!' : '🥷 擬態ステルス(5秒)!',
        'text-cyan-100 bg-slate-900 border-cyan-300',
      );
    }
    return;
  }

  if (prox.isNearPiano && stage.pianoPos) {
    s.pianoCooldown = 16.0;
    s.actionAnimTimer = 0.35;
    gameAudio.playPianoChord();
    sink.onHapticPulse(25);
    sink.spawnBurst(stage.pianoPos[0], 1.6, stage.pianoPos[1], '#f472b6', 22);
    let charmedMusic = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.mood === 'stunned' ||
        n.spec.role === 'informant' ||
        n.spec.role === 'clean_bot'
      ) {
        continue;
      }
      if (Math.hypot(n.x - stage.pianoPos[0], n.z - stage.pianoPos[1]) < 12.5) {
        n.mood = 'dancing';
        n.moodTimer = n.trait === 'music_lover' ? 12.5 : 6.8;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        charmedMusic++;
        sink.spawnBurst(n.x, 1.9, n.z, '#e879f9', 10);
      }
    }
    sink.awardScoop(
      180 + charmedMusic * 40,
      `【🎹グランドピアノ演奏会♪】美しい和音で周囲${charmedMusic}人の看守がうっとり停止!!`,
      `[🎹GRAND PIANO RECITAL ♪] Dreamy chords charmed ${charmedMusic} guards into dancing!!`,
      'romance',
      {
        majorFlash: charmedMusic >= 2,
        popupPos: [stage.pianoPos[0], 2.5, stage.pianoPos[1]],
        popupSuffix: visualSfxOn ? '♪ポロン〜♪' : '🎹♪',
      },
    );
    return;
  }

  if (s.inCardboardBox) {
    s.inCardboardBox = false;
    s.boxX = s.px;
    s.boxZ = s.pz;
    sink.setInBoxVisual(false);
    sink.setBoxPosVisual([s.px, s.pz]);
    gameAudio.playCrispClick();
    sink.spawnBurst(s.px, 0.7, s.pz, '#d97706', 8);
    return;
  }

  if (prox.isNearBox) {
    s.inCardboardBox = true;
    sink.setInBoxVisual(true);
    gameAudio.playCrispClick();
    sink.spawnBurst(s.px, 1.0, s.pz, '#fde68a', 12);
    s.lastHeadline = isEn
      ? '[STEALTH BOX 📦] Stand still to become 100% invisible! Move slowly to sneak!'
      : '【ダンボール潜入📦】静止中は完全無敵！動きながら隠密できるぞ！';
    s.lastHeadlineTone = 'justice';
    return;
  }

  if (prox.isNearTunnel) {
    if (s.tunnelDigs < 3) {
      if (s.hasGoldenSpoon) {
        s.hasGoldenSpoon = false;
        s.tunnelDigs = 3;
      } else {
        s.tunnelDigs += 1;
      }
      s.actionAnimTimer = 0.28;
      sink.setTunnelDigsVisual(s.tunnelDigs);
      gameAudio.playSpoonDig();
      sink.spawnBurst(stage.tunnelPos[0], 0.5, stage.tunnelPos[1], '#b47b44', 12);
      sink.spawnPopup(
        stage.tunnelPos[0],
        1.9,
        stage.tunnelPos[1],
        s.tunnelDigs >= 3
          ? isEn
            ? '🕳️ TUNNEL OPEN!!'
            : '🕳️ 脱獄トンネル開通!!'
          : `🥄 ${s.tunnelDigs}/3`,
        'text-amber-100 bg-stone-900 border-amber-400',
      );
      if (s.tunnelDigs >= 3) {
        sink.onCareerDelta({totalTunnelsDug: 1});
        sink.awardScoop(
          160,
          '【🥄脱獄トンネル開通!!】スプーンで掘り抜いた極秘ショートカット完成！',
          '[🥄ESCAPE TUNNEL OPEN!!] Spoon-dug secret shortcut past the cameras!',
          'justice',
          {
            majorFlash: true,
            popupPos: [stage.tunnelPos[0], 2.3, stage.tunnelPos[1]],
            popupSuffix: '🕳️',
          },
        );
      }
    } else {
      s.tunnelCooldown = 2.8;
      gameAudio.playSpoonDig();
      sink.spawnBurst(s.px, 0.7, s.pz, '#34d399', 14);
      body.setTranslation(
        toVec3({x: stage.tunnelExitPos[0], y: 0.05, z: stage.tunnelExitPos[1]}),
        true,
      );
      body.setLinvel({x: 0, y: 0, z: 0}, true);
      s.px = stage.tunnelExitPos[0];
      s.py = 0;
      s.vy = 0;
      s.pz = stage.tunnelExitPos[1];
      s.vx = 0;
      s.vz = 0;
      sink.spawnBurst(s.px, 0.9, s.pz, '#34d399', 18);
      s.lastHeadline = isEn
        ? '[TUNNEL SHORTCUT 🕳️] Popped out behind the security perimeter!'
        : '【脱獄トンネル抜出🕳️】監視網をくぐり抜けて北側エリアへショートカット！';
      s.lastHeadlineTone = 'justice';
    }
    return;
  }

  if (prox.isNearSafe) {
    s.safeOpened = true;
    s.actionAnimTimer = 0.35;
    s.shakeTimer = 0.28;
    sink.setSafeOpenedVisual(true);
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(stage.safePos[0], 1.7, stage.safePos[1], '#facc15', 28);
    sink.spawnBurst(stage.safePos[0], 2.0, stage.safePos[1], '#f472b6', 18);
    sink.onBingoMark('k9_or_safe');
    const safeBonus = Math.round(stage.targetScoop * 0.48);
    sink.awardScoop(
      safeBonus,
      '【秘密金庫開錠🔓】『所長の禁断スキャンダル極秘ファイル』を奪取!! 特大スクープ!!',
      '[SECRET SAFE CRACKED 🔓] Looted the Forbidden Scandal Dossier! Massive Scoop!!',
      'ambush',
      {
        alignmentDelta: -22,
        majorFlash: true,
        cardId: 'phantom_heist',
        popupPos: [stage.safePos[0], 2.5, stage.safePos[1]],
        popupSuffix: '🔓MEGA!',
      },
    );
    return;
  }

  if (prox.isNearBreaker) {
    s.blackoutTimer = 10.0;
    s.breakerCooldown = 26.0;
    s.actionAnimTimer = 0.3;
    s.shakeTimer = 0.25;
    sink.setIsBlackoutVisual(true);
    sink.setBreakerReadyVisual(false);
    sink.onBlackoutVisualChange(true);
    gameAudio.playPowerupChime();
    sink.onBingoMark('blackout');
    sink.spawnBurst(stage.breakerPos[0], 1.7, stage.breakerPos[1], '#f472b6', 24);
    sink.awardScoop(
      140,
      '【停電発生】暗闇ロマンスタイム突入！監視カメラ停止＆視界半減＆+35%♡',
      '[BLACKOUT ROMANCE] Power cut! Cameras offline, half-vision & +35% scoops ♡',
      'blackout',
      {alignmentDelta: -10, majorFlash: true, cardId: 'blackout_kiss'},
    );
    return;
  }

  if (prox.isNearMic) {
    s.broadcastTimer = 11.0;
    s.micCooldown = 28.0;
    s.broadcastUsed = true;
    s.actionAnimTimer = 0.3;
    sink.setIsBroadcastingVisual(true);
    sink.setMicReadyVisual(false);
    gameAudio.playBroadcastChime();
    sink.onBingoMark('broadcast');
    sink.spawnBurst(stage.micPos[0], 1.8, stage.micPos[1], '#22d3ee', 26);

    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.mood === 'stunned' ||
        n.mood === 'rendezvous' ||
        n.mood === 'triangle' ||
        n.mood === 'scuffle'
      ) {
        continue;
      }
      n.mood = 'lured';
      n.lureTargetX = stage.micRallyPos[0] + (Math.random() - 0.5) * 3.0;
      n.lureTargetZ = stage.micRallyPos[1] + (Math.random() - 0.5) * 3.0;
      n.detectGauge = 0;
      dirty.moodsDirty = true;
    }

    sink.awardScoop(
      180,
      '【SR偽放送ジャック!!】「中央で限定プリン配布中！」全看守が一斉に大集合するぞ！',
      '[SR PA PRANK!!] "Free Pudding at Center!" Every guard is stampeding over!',
      'bribe',
      {
        alignmentDelta: -14,
        majorFlash: true,
        cardId: 'broadcast_prank',
        popupPos: [stage.micPos[0], 2.5, stage.micPos[1]],
        popupSuffix: '🎙️',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }

  if (prox.nearDuctIdx >= 0) {
    const dest = stage.ducts[prox.nearDuctIdx === 0 ? 1 : 0];
    s.ductCooldown = 3.2;
    sink.setDuctReadyVisual(false);
    sink.spawnBurst(s.px, 0.8, s.pz, '#2dd4bf', 14);
    body.setTranslation(toVec3({x: dest[0], y: 0.05, z: dest[1]}), true);
    body.setLinvel({x: 0, y: 0, z: 0}, true);
    s.px = dest[0];
    s.py = 0;
    s.vy = 0;
    s.pz = dest[1];
    s.vx = 0;
    s.vz = 0;
    gameAudio.playConfirmSelect();
    sink.spawnBurst(dest[0], 1.0, dest[1], '#2dd4bf', 18);
    s.lastHeadline = isEn
      ? '[VENT WARP] Teleported across the cellblock via air duct!'
      : '【通気口ワープ】ダクトを潜り抜けてフロア対角へ瞬間移動！';
    s.lastHeadlineTone = 'justice';
    return;
  }

  // P1 Multi-Room Dungeon: Security Control Room Master Override Terminal Takeover!
  if (prox.nearControlTerminal && dungeonArch && dungeonRt) {
    const term = prox.nearControlTerminal;
    s.controlRoomOverridden = true;
    dungeonRt.controlRoomOverridden = true;
    dungeonRt.closedShutterIds.clear();
    rebuildClosedArchBlockers(dungeonArch, dungeonRt);
    onArchDirty?.();
    s.actionAnimTimer = 0.38;
    s.shakeTimer = 0.28;
    s.cameraTrauma = Math.max(s.cameraTrauma, 0.55);
    gameAudio.playVictoryFanfare();
    sink.onHapticPulse([30, 18, 40]);
    sink.spawnBurst(term.x, 1.5, term.z, '#34d399', 28);
    sink.spawnBurst(term.x, 1.9, term.z, '#facc15', 20);
    sink.awardScoop(
      350,
      '【🖥️監視室を完全制圧!!】全監視カメラ＆レーザー網を永久停止＆全電動シャッター開放!! +350pt!!',
      '[🖥️SECURITY ROOM OVERRIDDEN!!] Permanently killed ALL cameras & lasers + opened every shutter!! +350pt!!',
      'justice',
      {
        alignmentDelta: +18,
        majorFlash: true,
        popupPos: [term.x, 2.45, term.z],
        popupSuffix: '🖥️制圧+350!',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }

  // P1 Multi-Story Dungeon: Electric Security Shutter Switch Toggle
  if (prox.nearShutter && dungeonArch && dungeonRt) {
    const sh = prox.nearShutter;
    s.actionAnimTimer = 0.25;
    const wasClosed = dungeonRt.closedShutterIds.has(sh.id);
    if (wasClosed) {
      dungeonRt.closedShutterIds.delete(sh.id);
    } else {
      dungeonRt.closedShutterIds.add(sh.id);
    }
    rebuildClosedArchBlockers(dungeonArch, dungeonRt);
    onArchDirty?.();
    gameAudio.playConfirmSelect();
    sink.onHapticPulse(22);
    sink.spawnBurst(sh.x, 1.4, sh.z, wasClosed ? '#34d399' : '#facc15', 16);
    sink.spawnPopup(
      sh.x,
      2.3,
      sh.z,
      wasClosed
        ? isEn
          ? '🚧 SHUTTER OPEN!'
          : '🚧 シャッター開放!'
        : isEn
          ? '🚧 SHUTTER SLAMMED!'
          : '🚧 シャッター閉鎖!!',
      wasClosed
        ? 'text-emerald-100 bg-emerald-950 border-emerald-400'
        : 'text-amber-100 bg-red-950 border-amber-400',
    );
    s.lastHeadline = wasClosed
      ? isEn
        ? '[🚧 SHUTTER RAISED] Opened the security corridor!'
        : '【🚧電動シャッター開放】ショートカット通路が開通した！'
      : isEn
        ? '[🚧 SHUTTER DROPPED!] Steel curtain blocks chasing guards & vision!'
        : '【🚧電動シャッター閉鎖!!】追っ手の進路と視界を鉄壁シャットアウト！';
    s.lastHeadlineTone = 'justice';
    return;
  }

  // P1 Multi-Story Dungeon: Interactive Swing Door & Keycard-Locked Security Door
  if (prox.nearDoor && dungeonArch && dungeonRt) {
    const dr = prox.nearDoor;
    const isUnlocked = !dr.locked || dungeonRt.unlockedDoorIds.has(dr.id);
    if (!isUnlocked) {
      const hasKey =
        s.disguiseRank === 2 ||
        (dr.keyId ? dungeonRt.collectedKeyIds.has(dr.keyId) : false) ||
        dungeonRt.collectedKeyIds.size > 0;
      if (!hasKey) {
        gameAudio.playErrorBuzz();
        sink.spawnPopup(
          dr.x,
          2.2,
          dr.z,
          isEn ? '🔒 NEED 2F KEYCARD!' : '🔒 2Fの鍵カードが必要!',
          'text-red-100 bg-red-950 border-red-400',
        );
        s.lastHeadline = isEn
          ? '[🔒 LOCKED DOOR] Climb the stairs to the 2nd-floor catwalk to grab the Gold Keycard!'
          : '【🔒施錠された保安扉】階段で2階キャットウォークへ上がり、ゴールド鍵カードを回収せよ！';
        s.lastHeadlineTone = 'alert';
        return;
      }
      dungeonRt.unlockedDoorIds.add(dr.id);
      dungeonRt.openDoorIds.add(dr.id);
      rebuildClosedArchBlockers(dungeonArch, dungeonRt);
      onArchDirty?.();
      s.actionAnimTimer = 0.28;
      gameAudio.playPowerupChime();
      sink.onHapticPulse([20, 15, 25]);
      sink.spawnBurst(dr.x, 1.5, dr.z, '#facc15', 22);
      sink.awardScoop(
        120,
        `【🔓保安扉を解錠!!】${dr.labelJa}を突破！裏ルート開通＋120pt！`,
        `[🔓DOOR UNLOCKED!!] Opened ${dr.labelEn} shortcut +120pt!`,
        'justice',
        {
          countsCombo: false,
          popupPos: [dr.x, 2.3, dr.z],
          popupSuffix: '🔓OPEN!',
        },
      );
      return;
    }

    s.actionAnimTimer = 0.22;
    const wasOpen = dungeonRt.openDoorIds.has(dr.id);
    if (wasOpen) {
      dungeonRt.openDoorIds.delete(dr.id);
    } else {
      dungeonRt.openDoorIds.add(dr.id);
    }
    rebuildClosedArchBlockers(dungeonArch, dungeonRt);
    onArchDirty?.();
    gameAudio.playCrispClick();
    sink.spawnBurst(dr.x, 1.3, dr.z, wasOpen ? '#94a3b8' : '#38bdf8', 10);
    return;
  }

  if (prox.nearestHideWall) {
    s.isHiding = true;
    s.hideTimer = 0;
    s.hideWallId = prox.nearestHideWall.id;
    s.hideReturnX = s.px;
    s.hideReturnZ = s.pz;
    sink.setActiveHideVisual(prox.nearestHideWall.id, [
      prox.nearestHideWall.x,
      prox.nearestHideWall.h + 0.5,
      prox.nearestHideWall.z,
    ]);
    body.setLinvel({x: 0, y: 0, z: 0}, true);
    pVisual.visible = false;
    gameAudio.playLockerLatch(true);
    sink.spawnBurst(s.px, 1.0, s.pz, '#38bdf8', 10);
    s.lastHeadline = isEn
      ? '[HIDING] Inside locker! Guards are losing your trail…'
      : '【隠密潜伏】ロッカーに隠れた！看守の警戒が急速に解除中…';
    s.lastHeadlineTone = 'justice';
    return;
  }

  // Active Stolen Baton Free-Swing Cleave (lets player swing stolen weapon anytime!)
  if (s.batonTimer > 0 && s.actionAnimTimer <= 0.05) {
    s.actionStyle = 'baton_swing';
    s.actionAnimDuration = FEEL_TUNING.batonSwingDurationSec;
    s.actionAnimTimer = FEEL_TUNING.batonSwingDurationSec;
    gameAudio.playDodgeWhoosh();
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    sink.spawnBurst(s.px + fwdX * 1.2, 1.25, s.pz + fwdZ * 1.2, '#facc15', 10);
    let cleaved = 0;
    for (let i = 0; i < npcs.length; i++) {
      const cand = npcs[i];
      if (cand.mood === 'stunned' || isFriendlyNpcRole(cand.spec.role)) continue;
      if (Math.hypot(cand.x - s.px, cand.z - s.pz) < FEEL_TUNING.batonCleaveRange) {
        cand.mood = 'stunned';
        cand.moodTimer = 10;
        cand.detectGauge = 0;
        cand.partnerId = null;
        dirty.moodsDirty = true;
        cleaved++;
        launchNpcFlyingGear(cand, s.px, s.pz, sink, 1.25);
        sink.spawnBurst(cand.x, 1.5, cand.z, '#facc15', 20);
      }
    }
    if (cleaved > 0) {
      s.hitstopTimer = Math.max(s.hitstopTimer, FEEL_TUNING.actionHitstopBatonSec);
      s.shakeTimer = 0.28;
      gameAudio.playMeleePunch();
      sink.awardScoop(
        160 * cleaved,
        `【🏏奪取警棒フルスイング!!】広範囲なぎ払いで${cleaved}人の帽子ごと吹き飛ばした!!`,
        `[🏏STOLEN BATON CLEAVE!!] Sent ${cleaved} guards & their hats flying!!`,
        'ambush',
        {alignmentDelta: -14, popupPos: [s.px, 2.4, s.pz], popupSuffix: '🏏💥'},
      );
    }
  }
}

export function executeRomanceOrGadgetAction(params: {
  s: SimRuntime;
  stage: StageDefinition;
  dungeonArch?: StageDungeonArch;
  dungeonRt?: DungeonArchRuntime;
  prox: ProximityContext;
  npcs: RuntimeNpc[];
  dogs: RuntimeDog[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  body: RapierRigidBody;
  destinedPair: DestinedPairInfo;
  activeGadget: GadgetMode;
  activeLetter: LetterType;
  gadgetMastery: Record<string, number>;
  upgrades: UpgradeLevels;
  usingTouch: boolean;
  extraAssist: boolean;
  visualSfxOn: boolean;
  playMode: PlayMode;
  effChallenges: ChallengeModifierId[];
  roguePerks?: RoguePerkId[];
  activeDirective: DirectiveCardId | null;
  lang: Lang;
  sink: SimEventSink;
}): void {
  const {
    s,
    stage,
    dungeonArch,
    dungeonRt,
    prox,
    npcs,
    dogs,
    pools,
    dirty,
    body,
    destinedPair,
    activeGadget: gMode,
    activeLetter,
    gadgetMastery,
    upgrades,
    usingTouch,
    extraAssist,
    visualSfxOn,
    playMode,
    effChallenges,
    roguePerks = [],
    activeDirective,
    lang,
    sink,
  } = params;
  const isEn = lang === 'en';
  const archWalls = dungeonRt?.allArchWalls;
  const masteryBonus = (key: string) => ((gadgetMastery[key] ?? 0) >= 15 ? 1.2 : 1.0);

  // Priority 1: Graffiti Art
  if (prox.isNearGraffiti && stage.graffitiPos) {
    s.graffitiCollected = true;
    s.actionAnimTimer = 0.3;
    sink.onGraffitiFound(stage.level);
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(stage.graffitiPos[0], 1.5, stage.graffitiPos[1], '#ec4899', 24);
    sink.awardScoop(
      150,
      `【🎨隠し落書きアート発見!!】夜${stage.level}の秘密ウォールアートを激写 (+10★)!!`,
      `[🎨HIDDEN GRAFFITI FOUND!!] Captured Night ${stage.level}’s secret street art (+10★)!!`,
      'goal',
      {
        majorFlash: true,
        popupPos: [stage.graffitiPos[0], 2.3, stage.graffitiPos[1]],
        popupSuffix: '🎨+10★!',
      },
    );
    return;
  }

  // Priority 2: Stage Companion Animals
  if (prox.nearAnimal) {
    const an = prox.nearAnimal;
    s.usedAnimalIds.push(an.id);
    s.actionAnimTimer = 0.3;
    gameAudio.playAnimalChirp();
    sink.onAffinityGain(an.kind);
    sink.onCastMetric(an.kind, 'encounters');
    sink.spawnBurst(an.x, 1.3, an.z, '#f472b6', 22);
    if (an.kind === 'pigeon_poppo') {
      sink.awardScoop(
        180,
        '【🕊️伝書バト・ポッポ空輸便!!】編集部へスクープ原稿を遠隔先送り＋180pt!!',
        '[🕊️PIGEON EXPRESS!!] Poppo airmailed your scoop straight to the press +180pt!!',
        'goal',
        {majorFlash: true, popupPos: [an.x, 2.3, an.z], popupSuffix: '🕊️+180!'},
      );
    } else if (an.kind === 'nap_panda') {
      s.wantedLevel = 0;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.mood === 'alert' || n.mood === 'suspicious') {
          n.mood = 'patrol';
          n.detectGauge = 0;
          dirty.moodsDirty = true;
        }
      }
      sink.awardScoop(
        160,
        '【🐼パンダ・モフもふもふ停戦♡】フロア中の警戒＆手配度が完全リセット!!',
        '[🐼PANDA PEACE HUG ♡] Fluffy truce reset ALL alerts & Wanted level to 0!!',
        'romance',
        {
          majorFlash: true,
          cardId: 'panda_peace_hug',
          popupPos: [an.x, 2.3, an.z],
          popupSuffix: '🐼♡',
        },
      );
    } else if (an.kind === 'slide_penguin') {
      s.speedBoostTimer = Math.max(s.speedBoostTimer, 9.0);
      sink.awardScoop(
        160,
        '【🐧ペン太スライディング応援!!】9秒間ツルツル高速移動ブースト発動!!',
        '[🐧PENGUIN SLIDE BOOST!!] 9s Turbo Speed Boost unlocked!!',
        'justice',
        {popupPos: [an.x, 2.2, an.z], popupSuffix: '🐧💨'},
      );
    } else if (an.kind === 'capybara_yuzu') {
      const maxH = getConfig('startingLives');
      if (!effChallenges.includes('no_damage') && s.lives < maxH) {
        s.lives += 1;
        sink.setLivesUi(s.lives);
      }
      sink.awardScoop(
        150,
        '【🍊温泉カピバラ・ユズの癒やし♨️】耐久ハート回復＆ほっこりスクープ＋150pt!!',
        '[🍊CAPYBARA YUZU SPA ♨️] Restored Heart & cozy scoop +150pt!!',
        'romance',
        {popupPos: [an.x, 2.2, an.z], popupSuffix: '🍊♨️'},
      );
    } else {
      let lured = 0;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.mood === 'patrol' || n.mood === 'alert') {
          n.mood = 'lured';
          n.lureTargetX = an.x;
          n.lureTargetZ = an.z;
          n.detectGauge = 0;
          dirty.moodsDirty = true;
          lured++;
          if (lured >= 2) break;
        }
      }
      sink.awardScoop(
        140,
        '【🐰脱走ウサギ・ピョン陽動!!】ぴょんぴょん跳ねて看守の視線を釘付け!!',
        '[🐰HOP BUNNY DECOY!!] Pyon hopped past and lured nearby guards away!!',
        'bribe',
        {popupPos: [an.x, 2.2, an.z], popupSuffix: '🐰💨'},
      );
    }
    return;
  }

  // Priority 3: Pet Cat Mike or Royal Horse Prince (matches TouchControls priority!)
  if (prox.isNearHorse) {
    s.horsePetCooldown = 16.0;
    s.speedBoostTimer = Math.max(s.speedBoostTimer, 10.0);
    s.actionAnimTimer = 0.3;
    sink.onAffinityGain('royal_horse');
    gameAudio.playHorseNeigh();
    sink.onHapticPulse(25);
    sink.spawnBurst(s.horseX, 1.5, s.horseZ, '#facc15', 20);
    sink.spawnDialogue(
      s.horseX,
      2.6,
      s.horseZ,
      '「ヒヒーン🐴✨（10秒間ギャロップ超加速バフ！）」',
      '"NEIGH!! 🐴✨ (10s Royal Gallop Speed Boost!)"',
      'bg-amber-100 text-stone-950 border-amber-500',
    );
    sink.awardScoop(
      150,
      '【🐴名馬プリンスと記念撮影✨】ロイヤルスクープ＆10秒間ギャロップ超加速!!',
      '[🐴ROYAL HORSE PRINCE ✨] Royal scoop +150pt & 10s Gallop Speed Boost!!',
      'justice',
      {
        countsCombo: false,
        popupPos: [s.horseX, 2.3, s.horseZ],
        popupSuffix: '🐴⚡',
      },
    );
    return;
  }

  if (prox.isNearCat) {
    s.catPetCooldown = 16.0;
    s.luckyCatTimer = 15.0;
    s.actionAnimTimer = 0.3;
    sink.onAffinityGain('mascot_cat');
    sink.onAchievementEvent('cat_bestie');
    sink.onDailyMissionEvent('pet_cat');
    sink.onHapticPulse(20);
    gameAudio.playMeowChime();
    sink.spawnBurst(s.catX, 1.0, s.catZ, '#f472b6', 18);
    sink.spawnDialogue(
      s.catX,
      2.0,
      s.catZ,
      '「ニャ〜ン♡（幸運バフ+25%＆番犬ほっこり！）」',
      '"MEOW~ ♡ (+25% Lucky Scoop & K9s Soothed!)"',
      'bg-pink-100 text-rose-950 border-pink-400',
    );
    for (let i = 0; i < dogs.length; i++) {
      const d = dogs[i];
      if (d.mood !== 'tamed' && Math.hypot(d.x - s.catX, d.z - s.catZ) < 12.0) {
        d.mood = 'tamed';
        d.moodTimer = 15;
        d.detectGauge = 0;
        dirty.dogsDirty = true;
        sink.spawnBurst(d.x, 1.0, d.z, '#f472b6', 12);
      }
    }
    sink.awardScoop(
      110,
      '【🐱看板猫ミケをなでた♡】15秒間ラッキーニャンコ(+25%得点)＆周囲の番犬が和み状態に!!',
      '[🐱PETTED MASCOT CAT MIKE ♡] +25% Lucky Scoop Buff (15s) & Nearby K9s Calmed!!',
      'romance',
      {
        majorFlash: true,
        cardId: 'mascot_cat_miracle',
        countsCombo: false,
        popupPos: [s.catX, 1.9, s.catZ],
        popupSuffix: '🐱LUCKY!',
      },
    );
    return;
  }

  // Priority 4: Live Paparazzi Best-Shot Snap
  if (prox.liveSnapCardId && (prox.liveSnapTargetNpc || prox.liveSnapTargetDog)) {
    s.actionAnimTimer = 0.25;
    s.shakeTimer = 0.16;
    s.bestShotCount += 1;
    if (prox.liveSnapTargetNpc) {
      prox.liveSnapTargetNpc.liveSnapped = true;
      for (let i = 0; i < npcs.length; i++) {
        const other = npcs[i];
        if (
          other.mood === prox.liveSnapTargetNpc.mood &&
          Math.hypot(
            other.x - prox.liveSnapTargetNpc.x,
            other.z - prox.liveSnapTargetNpc.z,
          ) < 5.5
        ) {
          other.liveSnapped = true;
        }
      }
      sink.spawnBurst(
        prox.liveSnapTargetNpc.x,
        2.0,
        prox.liveSnapTargetNpc.z,
        '#fef08a',
        22,
      );
    } else if (prox.liveSnapTargetDog) {
      prox.liveSnapTargetDog.liveSnapped = true;
      sink.spawnBurst(
        prox.liveSnapTargetDog.x,
        1.3,
        prox.liveSnapTargetDog.z,
        '#fef08a',
        20,
      );
    }
    const snapMult = prox.liveSnapQuality >= 0.85 ? 1.5 : 1.25;
    const camPtsBonus = 1 + upgrades.pro_camera * 0.1;
    const goldenMult = s.goldenTimeTimer > 0 || s.eventSnapBonus ? 2.0 : 1.0;
    const showoffMult = prox.liveSnapTargetNpc?.trait === 'showoff' ? 1.5 : 1.0;
    const safariMult = playMode === 'paparazzi_safari' ? 1.5 : 1.0;
    const baseSnapPts = Math.round(
      180 * snapMult * camPtsBonus * goldenMult * showoffMult * safariMult,
    );
    gameAudio.playCameraShutter();
    sink.onHapticPulse([20, 20, 40]);
    sink.onDailyMissionEvent('live_snap');
    sink.onCareerDelta({totalBestShots: 1});
    sink.onBingoMark('live_snap');
    sink.awardScoop(
      baseSnapPts,
      `【✨箔押し激写 ${snapMult * goldenMult}x!!】${prox.liveSnapLabel}の決定的瞬間を完璧な構図で生撮影!!`,
      `[✨GOLD FOIL SHOT ${snapMult * goldenMult}x!!] Framed ${prox.liveSnapLabel}’s scandal live on camera!!`,
      'romance',
      {majorFlash: true, cardId: prox.liveSnapCardId, isFoil: true},
    );
    return;
  }

  // Priority 5: Coffee Break Eavesdrop
  if (prox.isNearEavesdrop) {
    s.coffeeEavesdropped = true;
    s.coffeeTimer = 0;
    sink.setCoffeeBreakVisual(false);
    s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
    gameAudio.playCameraShutter();
    sink.onCareerDelta({totalEavesdrops: 1});
    sink.onBingoMark('eavesdrop');
    sink.spawnBurst(stage.breakSpotPos[0], 1.8, stage.breakSpotPos[1], '#f472b6', 18);
    sink.spawnDialogue(
      stage.breakSpotPos[0],
      3.0,
      stage.breakSpotPos[1],
      '「えっ今の愚痴と恋バナ全部聞かれた!?」',
      '"WAIT—DID SOMEONE JUST RECORD OUR GOSSIP?!"',
      'bg-pink-100 text-rose-950 border-pink-500',
    );
    sink.awardScoop(
      240,
      '【👂極秘盗み聞きスクープ】休憩中の看守の毒舌＆恋バナ＋金庫の暗証番号を入手!!',
      '[👂COFFEE EAVESDROP] Recorded secret guard gossip + Safe Code clue!!',
      'romance',
      {
        majorFlash: true,
        popupPos: [stage.breakSpotPos[0], 2.5, stage.breakSpotPos[1]],
        popupSuffix: '☕👂',
      },
    );
    return;
  }

  // Priority 6: Explicitly Equipped Gadgets
  if (gMode === 'whoopee_cushion' && s.whoopees > 0) {
    s.whoopees -= 1;
    s.actionAnimTimer = 0.26;
    sink.onGadgetUsed('whoopee_cushion');
    sink.onDailyMissionEvent('use_gadget');
    pools.whoopees.push({id: s.nextLureId++, x: s.px, z: s.pz, timer: 26.0});
    dirty.whoopeesDirty = true;
    gameAudio.playCrispClick();
    sink.spawnBurst(s.px, 0.4, s.pz, '#f43f5e', 12);
    sink.spawnPopup(
      s.px,
      2.0,
      s.pz,
      isEn ? '💨 WHOOPEE SET!' : '💨 ブーブークッション設置!',
      'text-pink-100 bg-rose-900 border-pink-300',
    );
    return;
  }
  if (gMode === 'confetti_cannon' && s.confettis > 0) {
    s.confettis -= 1;
    s.actionAnimTimer = 0.32;
    sink.onGadgetUsed('confetti_cannon');
    sink.onDailyMissionEvent('use_gadget');
    gameAudio.playConfettiPop();
    sink.onHapticPulse([25, 15, 25]);
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    sink.spawnBurst(s.px + fwdX * 2.5, 1.8, s.pz + fwdZ * 2.5, '#facc15', 22);
    sink.spawnBurst(s.px + fwdX * 3.5, 2.0, s.pz + fwdZ * 3.5, '#f472b6', 22);
    sink.spawnBurst(s.px + fwdX * 4.5, 1.9, s.pz + fwdZ * 4.5, '#38bdf8', 18);
    let hits = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.mood === 'stunned' || isFriendlyNpcRole(n.spec.role)) continue;
      const dx = n.x - s.px;
      const dz = n.z - s.pz;
      const d = Math.hypot(dx, dz);
      if (d < 9.2 && (d < 2.2 || (dx * fwdX + dz * fwdZ) / Math.max(0.01, d) > 0.2)) {
        n.mood = 'dancing';
        n.moodTimer = 8.0;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        hits++;
      }
    }
    sink.awardScoop(
      Math.round((180 + hits * 45) * masteryBonus('confetti_cannon')),
      `【🎉紙吹雪クラッカー砲!!】虹色シャワーで${hits}人の看守が8秒間お祭りダンス!!`,
      `[🎉CONFETTI CANNON!!] Rainbow blast turned ${hits} guards into dancers for 8s!!`,
      'romance',
      {majorFlash: hits >= 2, popupPos: [s.px, 2.5, s.pz], popupSuffix: '🎉✨'},
    );
    return;
  }
  if (gMode === 'disco_ball' && s.discoBalls > 0) {
    s.discoBalls -= 1;
    s.actionAnimTimer = 0.3;
    sink.onGadgetUsed('disco_ball');
    sink.onDailyMissionEvent('use_gadget');
    gameAudio.playLevelUpStinger();
    pools.discoBalls.push({id: s.nextLureId++, x: s.px, z: s.pz, timer: 10.0});
    dirty.discoBallsDirty = true;
    sink.spawnBurst(s.px, 2.2, s.pz, '#c084fc', 24);
    sink.awardScoop(
      Math.round(160 * masteryBonus('disco_ball')),
      '【🪩ミニディスコボール展開!!】10秒間ミラーボール空間で周囲の看守全員ダンス!!',
      '[🪩MINI DISCO BALL!!] 10s spinning disco zone makes nearby guards dance!!',
      'romance',
      {
        majorFlash: true,
        cardId: 'disco_prison_fever',
        popupPos: [s.px, 2.5, s.pz],
        popupSuffix: '🪩♪',
      },
    );
    return;
  }
  if (gMode === 'grapple_hook' && s.grapples > 0) {
    s.grapples -= 1;
    s.actionAnimTimer = 0.35;
    s.invulnTimer = Math.max(s.invulnTimer, 0.55);
    sink.onGadgetUsed('grapple_hook');
    sink.onDailyMissionEvent('use_gadget');
    gameAudio.playGrappleZip();
    sink.onHapticPulse(25);
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    let destX = s.px;
    let destZ = s.pz;
    const stepDists = [8.5, 6.8, 5.2, 3.6, 2.2];
    for (let si = 0; si < stepDists.length; si++) {
      const cx = THREE.MathUtils.clamp(
        s.px + fwdX * stepDists[si],
        -stage.arenaHalfSize + 1.1,
        stage.arenaHalfSize - 1.1,
      );
      const cz = THREE.MathUtils.clamp(
        s.pz + fwdZ * stepDists[si],
        -stage.arenaHalfSize + 1.1,
        stage.arenaHalfSize - 1.1,
      );
      if (!isBlockedByWalls(cx, cz, stage.walls, 0.52, archWalls)) {
        destX = cx;
        destZ = cz;
        break;
      }
    }
    const landY = dungeonArch
      ? sampleDungeonFloorElevation(destX, destZ, s.py, dungeonArch)
      : 0;
    sink.spawnBurst(s.px, s.py + 1.2, s.pz, '#38bdf8', 18);
    body.setTranslation(toVec3({x: destX, y: landY + 0.05, z: destZ}), true);
    body.setLinvel({x: 0, y: 0, z: 0}, true);
    s.px = destX;
    s.py = landY;
    s.vy = 0;
    s.pz = destZ;
    sink.spawnBurst(destX, 1.3, destZ, '#facc15', 22);
    sink.awardScoop(
      Math.round(150 * masteryBonus('grapple_hook')),
      '【🪝怪盗グラップルフック!!】ワイヤー一閃で障害物もレーザーも華麗に空中突破!!',
      '[🪝PHANTOM GRAPPLE!!] Zipped cleanly 8.5m over lasers & obstacles!!',
      'justice',
      {
        majorFlash: true,
        cardId: 'phantom_grapple_heist',
        popupPos: [destX, 2.3, destZ],
        popupSuffix: '🪝ZIP!',
      },
    );
    return;
  }
  if (gMode === 'mirror_shield' && s.mirrorShields > 0) {
    s.mirrorShields -= 1;
    s.mirrorShieldTimer = 10.0;
    s.actionAnimTimer = 0.28;
    sink.onGadgetUsed('mirror_shield');
    sink.onDailyMissionEvent('use_gadget');
    gameAudio.playShieldPing();
    sink.onHapticPulse(22);
    sink.spawnBurst(s.px, 1.4, s.pz, '#fde047', 24);
    sink.awardScoop(
      Math.round(170 * masteryBonus('mirror_shield')),
      '【🛡️レーザー反射鏡シールド!!】10秒間カメラ＆レーザー完全反射バリア展開!!',
      '[🛡️MIRROR SHIELD!!] 10s golden barrier deflecting cameras, lasers & alerts!!',
      'justice',
      {majorFlash: true, popupPos: [s.px, 2.4, s.pz], popupSuffix: '🛡️10s!'},
    );
    return;
  }
  if (gMode === 'rubber_chicken' && s.rubberChickens > 0) {
    s.rubberChickens -= 1;
    sink.onGadgetUsed('rubber_chicken');
    s.actionAnimTimer = 0.32;
    gameAudio.playRubberChickenSqueak();
    sink.onDailyMissionEvent('use_gadget');
    sink.onHapticPulse([25, 20, 30]);
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    const tx = THREE.MathUtils.clamp(
      s.px + fwdX * 3.8,
      -stage.arenaHalfSize + 1.4,
      stage.arenaHalfSize - 1.4,
    );
    const tz = THREE.MathUtils.clamp(
      s.pz + fwdZ * 3.8,
      -stage.arenaHalfSize + 1.4,
      stage.arenaHalfSize - 1.4,
    );
    sink.spawnBurst(tx, 1.1, tz, '#fde047', 22);
    let luredCount = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.mood === 'stunned' || isFriendlyNpcRole(n.spec.role)) continue;
      if (Math.hypot(n.x - tx, n.z - tz) < 16.0) {
        n.mood = 'lured';
        n.lureTargetX = tx + (Math.random() - 0.5) * 2.0;
        n.lureTargetZ = tz + (Math.random() - 0.5) * 2.0;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        luredCount++;
      }
    }
    sink.awardScoop(
      130 + luredCount * 20,
      `【🐥爆音ゴム鶏グァーッ!!】絶叫サウンドで周囲${luredCount}人の看守を一斉陽動!!`,
      `[🐥RUBBER CHICKEN HONK!!] Mega-squeak lured ${luredCount} guards across 16m!!`,
      'bribe',
      {
        majorFlash: luredCount >= 2,
        popupPos: [tx, 2.3, tz],
        popupSuffix: visualSfxOn ? 'グァーッ!!🐥' : '🐥HONK!',
      },
    );
    return;
  }
  if (gMode === 'bubble_machine' && s.bubbleMachines > 0) {
    s.bubbleMachines -= 1;
    sink.onGadgetUsed('bubble_machine');
    s.actionAnimTimer = 0.3;
    gameAudio.playBubblePop();
    sink.onDailyMissionEvent('use_gadget');
    sink.onHapticPulse(22);
    pools.bubbleZones.push({id: s.nextLureId++, x: s.px, z: s.pz, timer: 9.0});
    dirty.bubblesDirty = true;
    sink.spawnBurst(s.px, 1.3, s.pz, '#f472b6', 22);
    sink.spawnPopup(
      s.px,
      2.2,
      s.pz,
      isEn ? '🫧 HEART BUBBLES (9s)!' : '🫧 ハート泡マシン起動(9秒)!',
      'text-pink-100 bg-fuchsia-900 border-pink-300',
    );
    s.lastHeadline = isEn
      ? '[🫧 HEART BUBBLE MACHINE] Floating pink bubbles charm every passing guard for 9s ♡!'
      : '【🫧ハート型シャボン玉マシン】9秒間ピンクの泡を噴射！触れた看守が次々メロメロに♡';
    s.lastHeadlineTone = 'romance';
    return;
  }
  if (gMode === 'cloak' && s.cloaks > 0) {
    s.cloaks -= 1;
    s.cloakTimer = 6.5;
    s.actionAnimTimer = 0.3;
    gameAudio.playCloakShimmer();
    sink.onDailyMissionEvent('use_gadget');
    sink.onHapticPulse(25);
    sink.spawnBurst(s.px, 1.2, s.pz, '#a5b4fc', 24);
    sink.awardScoop(
      140,
      '【👻透明マント完全潜入!!】6.5秒間、看守・番犬・カメラ・レーザーから完全不可視!!',
      '[👻INVISIBILITY CLOAK!!] 6.5s ghost stealth past guards, K9s, cameras & lasers!!',
      'justice',
      {
        majorFlash: true,
        cardId: 'invis_cloak_phantom',
        popupPos: [s.px, 2.4, s.pz],
        popupSuffix: visualSfxOn ? 'スゥーッ👻' : '👻6.5s',
      },
    );
    return;
  }
  if (gMode === 'pepper_bomb' && s.peppers > 0) {
    s.peppers -= 1;
    s.actionAnimTimer = 0.32;
    gameAudio.playPepperSneeze();
    sink.onDailyMissionEvent('use_gadget');
    sink.onHapticPulse([25, 15, 25]);
    sink.spawnBurst(s.px, 1.3, s.pz, '#fb923c', 26);
    let sneezed = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.mood === 'stunned' ||
        n.spec.role === 'informant' ||
        n.spec.role === 'clean_bot'
      ) {
        continue;
      }
      if (Math.abs(n.y - s.py) < 2.2 && Math.hypot(n.x - s.px, n.z - s.pz) < 7.5) {
        n.mood = 'stunned';
        n.moodTimer = 9.0;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        sneezed++;
        sink.spawnDialogue(
          n.x,
          2.8,
          n.z,
          '「ハックション!!🤧 コショウが目に…!!」',
          '"ACHOO!! 🤧 SPICY PEPPER CLOUD!!"',
          'bg-orange-100 text-stone-950 border-orange-500',
        );
      }
    }
    sink.awardScoop(
      130 + sneezed * 45,
      `【🌶️くしゃみコショウ爆弾!!】周囲${sneezed}人が連続くしゃみで9秒間ダウン!!`,
      `[🌶️PEPPER SNEEZE BOMB!!] ${sneezed} guards sneezing uncontrollably for 9s!!`,
      'bribe',
      {
        majorFlash: sneezed >= 2,
        popupPos: [s.px, 2.4, s.pz],
        popupSuffix: visualSfxOn ? 'ハックション!!🤧' : '🌶️🤧',
      },
    );
    return;
  }
  if (gMode === 'spring_boots' && s.springBoots > 0) {
    s.springBoots -= 1;
    s.springHopTimer = 0.48;
    s.actionAnimTimer = 0.38;
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    s.springHopVx = fwdX * 11.5;
    s.springHopVz = fwdZ * 11.5;
    gameAudio.playSpringHop();
    sink.onHapticPulse(25);
    sink.onDailyMissionEvent('use_gadget');
    sink.spawnBurst(s.px, 0.35, s.pz, '#34d399', 18);
    sink.spawnPopup(
      s.px,
      2.2,
      s.pz,
      isEn ? '👢 SPRING VAULT!!' : '👢 バネ大跳躍!!',
      'text-emerald-100 bg-emerald-900 border-emerald-300',
    );
    s.lastHeadline = isEn
      ? '[👢 SPRING DASH BOOTS] Vaulted cleanly over desks, tables & laser beams!'
      : '【👢バネ仕掛けダッシュブーツ】テーブルもレーザーも華麗にひとっ飛び!!';
    s.lastHeadlineTone = 'justice';
    return;
  }
  if (gMode === 'megaphone' && s.megaphones > 0) {
    s.megaphones -= 1;
    s.actionAnimTimer = 0.35;
    s.megaphoneWaveTimer = 0.55;
    sink.onDailyMissionEvent('use_gadget');
    sink.onHapticPulse(30);
    gameAudio.playMegaphoneLove();
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    const hitNpcs: RuntimeNpc[] = [];
    for (let i = 0; i < npcs.length; i++) {
      const cand = npcs[i];
      if (
        cand.mood === 'stunned' ||
        isFriendlyNpcRole(cand.spec.role) ||
        cand.spec.role === 'clean_bot'
      ) {
        continue;
      }
      const dx = cand.x - s.px;
      const dz = cand.z - s.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 7.8) {
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.01, dist);
        if (dist < 2.2 || dot > 0.25) hitNpcs.push(cand);
      }
    }
    sink.spawnBurst(s.px + fwdX * 2.5, 1.5, s.pz + fwdZ * 2.5, '#f472b6', 24);
    if (hitNpcs.length >= 2) {
      sink.onAchievementEvent('megaphone_maestro');
      const [a, b, c] = hitNpcs;
      if (c) {
        const cx = (a.x + b.x + c.x) / 3;
        const cz = (a.z + b.z + c.z) / 3;
        for (const tri of [a, b, c]) {
          tri.mood = 'triangle';
          tri.moodTimer = 18;
          tri.detectGauge = 0;
          tri.triangleAnchorX = cx;
          tri.triangleAnchorZ = cz;
          sink.bumpMvp(tri.spec.id, tri.spec.name, tri.spec.nameEn, tri.spec.role);
        }
        s.triangleCount += 1;
        dirty.moodsDirty = true;
        sink.awardScoop(
          440,
          `【📣愛のメガホン修羅場砲!!】扇状ポエム一斉放送で${hitNpcs.length}人が一撃三角関係に!!`,
          `[📣LOVE MEGAPHONE TRIANGLE!!] Wide poem blast sparked instant 3-way drama!!`,
          'romance',
          {
            alignmentDelta: +18,
            majorFlash: true,
            cardId: 'megaphone_love_chorus',
            popupPos: [cx, 2.6, cz],
            popupSuffix: '📣💔!',
          },
        );
      } else {
        a.mood = 'rendezvous';
        b.mood = 'rendezvous';
        a.partnerId = b.spec.id;
        b.partnerId = a.spec.id;
        a.coupleAwarded = true;
        b.coupleAwarded = true;
        a.moodTimer = 18;
        b.moodTimer = 18;
        a.detectGauge = 0;
        b.detectGauge = 0;
        sink.bumpMvp(a.spec.id, a.spec.name, a.spec.nameEn, a.spec.role);
        sink.bumpMvp(b.spec.id, b.spec.name, b.spec.nameEn, b.spec.role);
        s.coupleCount += 1;
        dirty.moodsDirty = true;
        sink.onBingoMark('rendezvous');
        sink.awardScoop(
          320,
          `【📣ラブレター・メガホン砲!!】${a.spec.name}×${b.spec.name}を一斉ポエムで即密会♡!!`,
          `[📣LOVE MEGAPHONE!!] Wide poem broadcast sparked ${a.spec.nameEn} x ${b.spec.nameEn} Rendezvous ♡!!`,
          'romance',
          {
            alignmentDelta: +15,
            majorFlash: true,
            cardId: 'megaphone_love_chorus',
            popupPos: [(a.x + b.x) * 0.5, 2.5, (a.z + b.z) * 0.5],
            popupSuffix: '📣♡!',
          },
        );
      }
      sink.checkStageMissionComplete();
    } else if (hitNpcs.length === 1) {
      const tNpc = hitNpcs[0];
      tNpc.mood = 'charmed';
      tNpc.moodTimer = 19;
      tNpc.detectGauge = 0;
      sink.bumpMvp(tNpc.spec.id, tNpc.spec.name, tNpc.spec.nameEn, tNpc.spec.role);
      dirty.moodsDirty = true;
      sink.awardScoop(
        200,
        `【📣愛のポエム砲♡】${tNpc.spec.name}がメガホンの甘い囁きでメロメロに！`,
        `[📣LOVE MEGAPHONE ♡] ${tNpc.spec.nameEn} swooned from your amplified love poem!`,
        'romance',
        {alignmentDelta: +10, popupPos: [tNpc.x, 2.4, tNpc.z], popupSuffix: '📣♡'},
      );
    } else {
      sink.spawnPopup(
        s.px,
        2.2,
        s.pz,
        isEn ? '📣 ECHOED LOVE!' : '📣 愛のポエム響き渡る！',
        'text-pink-100 bg-pink-900 border-pink-300',
      );
    }
    return;
  }
  if (gMode === 'magnet' && s.magnets > 0) {
    const magnetRange = activeDirective === 'magnetic_storm' ? 15.0 : 9.8;
    let mTarget: RuntimeNpc | null = null;
    let bestMD = magnetRange;
    for (let i = 0; i < npcs.length; i++) {
      const cand = npcs[i];
      if (cand.mood === 'stunned' || isFriendlyNpcRole(cand.spec.role)) continue;
      const d = Math.hypot(cand.x - s.px, cand.z - s.pz);
      const priority = cand.spec.role === 'director' && !cand.lootTaken ? -3.0 : 0;
      if (d < magnetRange && d + priority < bestMD) {
        bestMD = d + priority;
        mTarget = cand;
      }
    }
    if (mTarget) {
      s.magnets -= 1;
      s.actionAnimTimer = 0.3;
      s.magnetBeamTimer = 0.45;
      s.magnetTargetX = mTarget.x;
      s.magnetTargetZ = mTarget.z;
      mTarget.mood = 'stunned';
      mTarget.moodTimer = 7.5;
      mTarget.detectGauge = 0;
      mTarget.hatDetached = true;
      mTarget.reactionKind = 'hat_shock';
      mTarget.reactionDuration = 1.55;
      mTarget.reactionTimer = 1.55;
      s.cameraPunch = Math.max(s.cameraPunch, 0.36);
      s.cameraTrauma = Math.max(s.cameraTrauma, 0.42);
      dirty.moodsDirty = true;
      gameAudio.playMagnetPull();
      sink.spawnBurst(mTarget.x, 1.8, mTarget.z, '#38bdf8', 22);
      sink.spawnDialogue(
        mTarget.x,
        2.95,
        mTarget.z,
        '「わっ!? 磁石で帽子とバッジが飛んでったぁ🧲!!」',
        '"WHOA?! MY BADGE JUST FLEW OFF BY MAGNET 🧲!!"',
        'bg-sky-100 text-slate-950 border-rose-500',
      );
      if (!mTarget.lootTaken) {
        mTarget.lootTaken = true;
        if (mTarget.spec.lootItem === 'director_badge') {
          s.directorHit = true;
          if (!effChallenges.includes('no_disguise')) {
            s.disguiseRank = 2;
            s.disguiseTimer = 26;
            sink.setDisguiseRankVisual(2);
          }
          s.speedBoostTimer = 18;
        } else if (mTarget.spec.lootItem === 'cap') {
          if (!effChallenges.includes('no_disguise') && s.disguiseRank < 2) {
            s.disguiseRank = 1;
            s.disguiseTimer = Math.max(s.disguiseTimer, 18);
            sink.setDisguiseRankVisual(1);
          }
        } else if (mTarget.spec.lootItem === 'baton') {
          s.batonTimer = 18;
          sink.setHasBatonVisual(true);
        } else {
          s.speedBoostTimer = 15;
        }
      }
      sink.onBingoMark('ambush');
      sink.awardScoop(
        mTarget.spec.role === 'director' ? 420 : 230,
        `【🧲遠距離マグネット強奪!!】${mTarget.spec.name}から一歩も近づかず装備を釣り上げた!!`,
        `[🧲MAGNET SNATCH!!] Pulled ${mTarget.spec.nameEn}’s gear right off from afar!!`,
        'ambush',
        {
          alignmentDelta: -16,
          majorFlash: true,
          cardId:
            mTarget.spec.role === 'director'
              ? 'director_scandal'
              : 'phantom_heist',
          popupPos: [mTarget.x, 2.5, mTarget.z],
          popupSuffix: '🧲SNATCH!',
        },
      );
      sink.checkStageMissionComplete();
    } else {
      gameAudio.playErrorBuzz();
      s.lastHeadline = isEn
        ? '[🧲 MAGNET] Move within 9.8m of a Guard or Director to snatch their gear!'
        : '【🧲マグネット】9.8m以内に看守・所長を捉えてE/Kで装備を遠隔強奪！';
      s.lastHeadlineTone = 'alert';
    }
    return;
  }
  if (gMode === 'holo' && s.holos > 0) {
    s.holos -= 1;
    s.actionAnimTimer = 0.28;
    let hX = THREE.MathUtils.clamp(
      s.px - Math.sin(s.rotY) * 1.4,
      -stage.arenaHalfSize + 1.2,
      stage.arenaHalfSize - 1.2,
    );
    let hZ = THREE.MathUtils.clamp(
      s.pz - Math.cos(s.rotY) * 1.4,
      -stage.arenaHalfSize + 1.2,
      stage.arenaHalfSize - 1.2,
    );
    if (isBlockedByWalls(hX, hZ, stage.walls, 0.45, archWalls)) {
      hX = s.px;
      hZ = s.pz;
    }
    pools.holos.push({id: s.nextLureId++, x: hX, z: hZ, rotY: s.rotY, timer: 9.0});
    dirty.holosDirty = true;
    gameAudio.playHoloDeploy();
    sink.spawnBurst(hX, 1.2, hZ, '#22d3ee', 20);
    sink.spawnPopup(
      hX,
      2.4,
      hZ,
      isEn ? '🪞 HOLO CLONE (9s)!' : '🪞 ホロ分身投影(9秒)!',
      'text-cyan-100 bg-cyan-950 border-cyan-300',
    );
    sink.awardScoop(
      140,
      '【🪞ホログラム分身投影!!】看守も監視カメラも9秒間まるごと分身へロックオン!!',
      '[🪞HOLO CLONE!!] Guards & security cameras locked onto your dancing 3D clone!!',
      'justice',
      {
        majorFlash: true,
        cardId: 'holo_decoy_prank',
        popupPos: [hX, 2.4, hZ],
        popupSuffix: '🪞HOLO!',
      },
    );
    return;
  }
  if (gMode === 'paper_plane' && s.paperPlanes > 0) {
    s.paperPlanes -= 1;
    s.actionAnimTimer = 0.28;
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    pools.paperPlanes.push({
      id: s.nextLureId++,
      x: s.px + fwdX * 0.7,
      z: s.pz + fwdZ * 0.7,
      vx: fwdX * 13.5,
      vz: fwdZ * 13.5,
      rotY: s.rotY,
      life: 1.4,
    });
    dirty.paperPlanesDirty = true;
    gameAudio.playPaperPlaneWhoosh();
    sink.spawnBurst(s.px + fwdX * 0.7, 1.4, s.pz + fwdZ * 0.7, '#f472b6', 10);
    s.lastHeadline = isEn
      ? '[✈️ LOVE PAPER PLANE] Launched a long-range love letter across the hall ♡!'
      : '【✈️恋文ペーパープレーン発射】鉄格子越しに遠くのNPCへ遠隔恋文をお届け♡！';
    s.lastHeadlineTone = 'romance';
    return;
  }
  if (gMode === 'firecracker' && s.firecrackers > 0) {
    s.firecrackers -= 1;
    s.actionAnimTimer = 0.28;
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    let fx = THREE.MathUtils.clamp(
      s.px + fwdX * 4.6,
      -stage.arenaHalfSize + 1.4,
      stage.arenaHalfSize - 1.4,
    );
    let fz = THREE.MathUtils.clamp(
      s.pz + fwdZ * 4.6,
      -stage.arenaHalfSize + 1.4,
      stage.arenaHalfSize - 1.4,
    );
    if (isBlockedByWalls(fx, fz, stage.walls, 0.45, archWalls)) {
      fx = s.px + fwdX * 2.0;
      fz = s.pz + fwdZ * 2.0;
      if (isBlockedByWalls(fx, fz, stage.walls, 0.45, archWalls)) {
        fx = s.px;
        fz = s.pz;
      }
    }
    pools.firecrackers.push({id: s.nextLureId++, x: fx, z: fz, timer: 2.4});
    dirty.firecrackersDirty = true;
    gameAudio.playCrispClick();
    sink.spawnBurst(fx, 0.4, fz, '#ef4444', 10);
    sink.spawnPopup(
      fx,
      1.9,
      fz,
      isEn ? '🧨 FUSE LIT! (2.4s)' : '🧨 爆竹着火！(2.4秒)',
      'text-yellow-100 bg-red-900 border-yellow-300',
    );
    s.lastHeadline = isEn
      ? '[FIRECRACKER 🧨] Tossed ahead! Guards will rush to the confetti blast in 2.4s!'
      : '【リモコン爆竹🧨】遠くへ投擲！2.4秒後に大爆音で全看守の視線を逸らすぞ！';
    s.lastHeadlineTone = 'bribe';
    return;
  }
  if (gMode === 'smoke' && s.smokes > 0) {
    s.smokes -= 1;
    s.actionAnimTimer = 0.28;
    pools.smokeClouds.push({id: s.nextLureId++, x: s.px, z: s.pz, timer: 8.5});
    dirty.smokesDirty = true;
    gameAudio.playWaxSplash();
    sink.spawnBurst(s.px, 1.1, s.pz, '#f472b6', 24);
    sink.awardScoop(
      130,
      '【🌸煙幕パフューム展開】バラ色の霧で完全隠密＆恋文レンジUP♡',
      '[🌸ROSE SMOKE CLOUD] Cloaked in fragrant pink mist & boosted love range ♡',
      'romance',
      {
        majorFlash: true,
        cardId: 'rose_smoke_phantom',
        popupPos: [s.px, 2.3, s.pz],
        popupSuffix: '🌸MIST!',
      },
    );
    return;
  }
  if (gMode === 'wax' && (s.waxes > 0 || s.comedyDisguise === 'janitor')) {
    if (s.comedyDisguise !== 'janitor') s.waxes -= 1;
    s.actionAnimTimer = 0.28;
    pools.waxPools.push({id: s.nextLureId++, x: s.px, z: s.pz, timer: 18.0});
    dirty.waxDirty = true;
    gameAudio.playWaxSplash();
    sink.spawnBurst(s.px, 0.3, s.pz, '#67e8f9', 16);
    sink.spawnPopup(
      s.px,
      2.0,
      s.pz,
      isEn ? '🧹 WAX SLICK!' : '🧹 ワックス塗布！',
      'text-cyan-100 bg-cyan-950/90 border-cyan-300',
    );
    s.lastHeadline = isEn
      ? '[WAX SLICK 🧹] Coated the floor in super-slippery wax! Watch guards wipe out!'
      : '【床ワックス罠🧹】広範囲ツルツル滑走ゾーン完成！看守を連続スリップさせろ！';
    s.lastHeadlineTone = 'bribe';
    return;
  }
  if (gMode === 'decoy' && s.decoys > 0) {
    s.decoys -= 1;
    s.actionAnimTimer = 0.28;
    let dX = THREE.MathUtils.clamp(
      s.px - Math.sin(s.rotY) * 1.3,
      -stage.arenaHalfSize + 1.2,
      stage.arenaHalfSize - 1.2,
    );
    let dZ = THREE.MathUtils.clamp(
      s.pz - Math.cos(s.rotY) * 1.3,
      -stage.arenaHalfSize + 1.2,
      stage.arenaHalfSize - 1.2,
    );
    if (isBlockedByWalls(dX, dZ, stage.walls, 0.45, archWalls)) {
      dX = s.px;
      dZ = s.pz;
    }
    pools.decoys.push({id: s.nextLureId++, x: dX, z: dZ, rotY: s.rotY, timer: 14.0});
    dirty.decoysDirty = true;
    gameAudio.playConfirmSelect();
    sink.spawnBurst(dX, 1.2, dZ, '#38bdf8', 14);
    sink.spawnPopup(
      dX,
      2.2,
      dZ,
      isEn ? '🧍 DECOY SET!' : '🧍 おとり設置！',
      'text-sky-100 bg-indigo-950/90 border-sky-300',
    );
    s.lastHeadline = isEn
      ? '[DECOY MANNEQUIN 🧍] Guards will rush over & chat with your fake dummy!'
      : '【偽マネキン設置🧍】看守が本物と勘違いして話しかけに来るぞ！';
    s.lastHeadlineTone = 'justice';
    return;
  }
  if (gMode === 'banana' && s.bananas > 0) {
    dropBananaPeel(s, pools, dirty, isEn, sink);
    return;
  }
  if (gMode === 'snack' && s.snacks > 0 && !prox.nearestDog) {
    tossSnackLure(s, stage, pools, dirty, isEn, sink, archWalls);
    return;
  }

  // Priority 7: Guard Dog Snack Tame
  if (prox.nearestDog && s.snacks > 0) {
    s.snacks -= 1;
    s.dogTameCount += 1;
    s.actionAnimTimer = 0.3;
    prox.nearestDog.mood = 'tamed';
    prox.nearestDog.moodTimer = 20;
    prox.nearestDog.detectGauge = 0;
    dirty.dogsDirty = true;
    gameAudio.playConfirmSelect();
    sink.spawnBurst(prox.nearestDog.x, 1.1, prox.nearestDog.z, '#f472b6', 18);
    sink.onAffinityGain('k9');
    sink.onBingoMark('k9_or_safe');
    sink.awardScoop(
      160,
      `【SRほっこりスクープ】${prox.nearestDog.spec.name}がお菓子でデレデレに懐いた♡`,
      `[SR PUPPY SCOOP] ${prox.nearestDog.spec.nameEn} fell in love with your snack ♡`,
      'romance',
      {alignmentDelta: +12, majorFlash: true, cardId: 'k9_sweetheart'},
    );
    sink.checkStageMissionComplete();
    return;
  }

  // Priority 8: Rose Bouquet AoE on Nearest NPC
  const allowRose = s.roses > 0 && (gMode === 'rose' || gMode === 'auto');
  if (prox.nearestNpc && allowRose && prox.nearestNpc.spec.role !== 'informant') {
    const target = prox.nearestNpc;
    s.roses -= 1;
    s.actionStyle = 'charm_kneel';
    s.actionAnimDuration = FEEL_TUNING.charmKneelDurationSec;
    s.actionAnimTimer = FEEL_TUNING.charmKneelDurationSec;
    s.hitstopTimer = Math.max(s.hitstopTimer, FEEL_TUNING.actionHitstopCharmSec);
    const roseTargets: RuntimeNpc[] = [target];
    for (let i = 0; i < npcs.length; i++) {
      const cand = npcs[i];
      if (
        cand.spec.id === target.spec.id ||
        cand.mood === 'stunned' ||
        cand.spec.role === 'informant'
      ) {
        continue;
      }
      if (Math.hypot(cand.x - s.px, cand.z - s.pz) < 7.8) {
        roseTargets.push(cand);
        if (roseTargets.length >= 2) break;
      }
    }
    gameAudio.playLevelUpStinger();
    for (const rt of roseTargets) {
      rt.detectGauge = 0;
      rt.liveSnapped = false;
      sink.spawnBurst(rt.x, 1.8, rt.z, '#f43f5e', 18);
    }
    dirty.moodsDirty = true;
    s.romanceCount += roseTargets.length;
    if (target.spec.role === 'boss_inmate') {
      target.mood = 'bodyguard';
      target.moodTimer = 36;
      target.detectGauge = 0;
      s.bodyguardName = npcDisplayName(target.spec, lang);
      sink.onAffinityGain('boss_inmate');
      sink.spawnDialogue(
        target.x,
        3.0,
        target.z,
        '「バラとは粋だぜ！俺が看守をブッ飛ばしてやる💪」',
        '"Roses?! Count me in—I’ll tackle any guard for ya 💪"',
        'bg-orange-100 text-stone-950 border-orange-500',
      );
      sink.awardScoop(
        260,
        `【💪最強用心棒スカウト!!】${target.spec.name}がバラに感動し用心棒共犯者に！追っ手を体当たり撃退！`,
        `[💪BODYGUARD JOINED!!] ${target.spec.nameEn} melted for your roses & now tackles chasing guards!`,
        'justice',
        {
          alignmentDelta: +18,
          majorFlash: true,
          popupPos: [target.x, 2.5, target.z],
          popupSuffix: '💪GUARD!',
        },
      );
    } else if (roseTargets.length >= 2) {
      const [a, b] = roseTargets;
      a.mood = 'rendezvous';
      b.mood = 'rendezvous';
      a.partnerId = b.spec.id;
      b.partnerId = a.spec.id;
      a.coupleAwarded = true;
      b.coupleAwarded = true;
      a.moodTimer = 20;
      b.moodTimer = 20;
      s.coupleCount += 1;
      const isDestined =
        (a.spec.id === destinedPair.idA && b.spec.id === destinedPair.idB) ||
        (a.spec.id === destinedPair.idB && b.spec.id === destinedPair.idA);
      if (isDestined) {
        s.destinedPairDone = true;
        // v9.6 Idea #6: Fated Pair Pink & Gold 3D Celebration Fireworks + Slow-Mo Photo Window!
        s.slowMoTimer = Math.max(s.slowMoTimer, 2.2);
        const fmx = (a.x + b.x) * 0.5;
        const fmz = (a.z + b.z) * 0.5;
        gameAudio.playVictoryFanfare();
        sink.spawnBurst(fmx, 2.5, fmz, '#f472b6', 32);
        sink.spawnBurst(fmx, 3.0, fmz, '#facc15', 26);
        sink.spawnBurst(fmx, 2.2, fmz, '#fb7185', 22);
        sink.onLiveWipe?.({
          camLabel: isEn ? '🎆 FATED PAIR FIREWORKS!!' : '🎆 運命ペア成立・花火!!',
          caption: isEn
            ? `💘 ${a.spec.nameEn} × ${b.spec.nameEn}! Snap [P] NOW for historic photo!!`
            : `💘 ${a.spec.name}×${b.spec.name}成立!! 今[P]で歴史的1枚を激写せよ!!`,
          tone: 'gold',
        });
      }
      sink.onRelationEvent(
        npcDisplayName(a.spec, lang),
        npcDisplayName(b.spec, lang),
        'love',
      );
      sink.onBingoMark('rendezvous');
      sink.awardScoop(
        isDestined ? 640 : 340,
        isDestined
          ? `【🌹💘運命ペア2倍!!】バラの花束で${a.spec.name}×${b.spec.name}が一瞬で禁断密会♡!!`
          : `【🌹バラの花束マジック】${a.spec.name}×${b.spec.name}を2人同時メロメロ＆即密会♡!!`,
        isDestined
          ? `[🌹💘DESTINED PAIR 2x!!] Roses sparked ${a.spec.nameEn} x ${b.spec.nameEn} instant Rendezvous ♡!!`
          : `[🌹ROSE MAGIC] Double-charmed ${a.spec.nameEn} x ${b.spec.nameEn} into instant Rendezvous ♡!!`,
        'romance',
        {
          alignmentDelta: +20,
          majorFlash: true,
          cardId: 'forbidden_rendezvous',
          popupPos: [(a.x + b.x) * 0.5, 2.6, (a.z + b.z) * 0.5],
          popupSuffix: isDestined ? '🌹💘2x!' : '🌹♡',
        },
      );
      sink.checkStageMissionComplete();
    } else {
      target.mood = 'charmed';
      target.moodTimer = 22;
      sink.awardScoop(
        220,
        `【🌹バラの花束】${target.spec.name}が一瞬で骨抜きメロメロに♡`,
        `[🌹ROSES] ${target.spec.nameEn} completely melted over your bouquet ♡`,
        'romance',
        {
          alignmentDelta: +12,
          majorFlash: true,
          popupPos: [target.x, 2.4, target.z],
          popupSuffix: '🌹♡',
        },
      );
    }
    return;
  }

  // Priority 9: Nearest NPC OR v8.1 Mid-Range Love Letter Snipe OR v8.7 Wall-Bounce Trick Shot!
  const socialTarget = prox.nearestNpc ?? prox.snipeNpc;
  if (socialTarget) {
    const isLongSnipe = !prox.nearestNpc && Boolean(prox.snipeNpc);
    const isBounceSnipe = isLongSnipe && prox.snipeViaWallBounce && Boolean(prox.snipeBouncePos);
    const snipeTargetName = npcDisplayName(socialTarget.spec, lang);
    if (isBounceSnipe && prox.snipeBouncePos) {
      const [bx, bz] = prox.snipeBouncePos;
      s.rotY = Math.atan2(bx - s.px, bz - s.pz) + Math.PI;
      // v9.8 Idea #6: Juicy 0.115s Heart-Impact Hitstop + Chime + Named Romance Banner!
      s.hitstopTimer = Math.max(s.hitstopTimer, 0.115);
      s.cameraPunch = Math.max(s.cameraPunch, 0.44);
      gameAudio.playShieldPing();
      gameAudio.playGoldenFrameChime();
      sink.onSpeedlineFlash?.('romance');
      sink.spawnBurst(bx, 1.4, bz, '#38bdf8', 16);
      sink.spawnBurst(bx, 1.5, bz, '#f472b6', 14);
      sink.spawnPopup(
        bx,
        2.3,
        bz,
        isEn ? '🎱 WALL BOUNCE!' : '🎱 壁反射!!',
        'text-cyan-100 bg-indigo-950 border-cyan-300',
      );
      sink.spawnPopup(
        socialTarget.x,
        socialTarget.y + 2.95,
        socialTarget.z,
        isEn
          ? `💘 DIRECT HIT → ${snipeTargetName} +120pt!!`
          : `💘 ${snipeTargetName}へ壁反射ハート直撃 +120pt!!`,
        'text-amber-100 bg-rose-600 border-amber-300',
      );
      s.stageScoop += 120;
    } else if (isLongSnipe) {
      const is2FSnipe = prox.snipeFromHighGround;
      s.rotY = Math.atan2(socialTarget.x - s.px, socialTarget.z - s.pz) + Math.PI;
      // v9.8 Idea #6: Juicy 0.11s Heart-Impact Hitstop + Named Romance Banner!
      s.hitstopTimer = Math.max(s.hitstopTimer, 0.11);
      s.cameraPunch = Math.max(s.cameraPunch, 0.36);
      gameAudio.playGoldenFrameChime();
      if (is2FSnipe) {
        sink.spawnBurst(s.px, s.py + 1.4, s.pz, '#facc15', 10);
      }
      sink.spawnPopup(
        socialTarget.x,
        socialTarget.y + 2.9,
        socialTarget.z,
        is2FSnipe
          ? isEn
            ? `🦅 2F HEART SNIPE → ${snipeTargetName} +90pt!!`
            : `🦅 2Fから${snipeTargetName}へ直撃 +90pt!!`
          : isEn
            ? `💘 HEART SNIPE → ${snipeTargetName} +40pt!!`
            : `💘 ${snipeTargetName}へ遠距離ハート直撃 +40pt!!`,
        is2FSnipe
          ? 'text-amber-100 bg-indigo-950 border-amber-300'
          : 'text-pink-100 bg-rose-600 border-yellow-200',
      );
      s.stageScoop += is2FSnipe ? 90 : 40;
    }
    executeNpcSocialAction({
      npc: socialTarget,
      s,
      stage,
      npcs,
      dirty,
      destinedPair,
      activeLetter,
      upgrades,
      usingTouch,
      extraAssist,
      roguePerks,
      pools,
      lang,
      sink,
    });
    return;
  }

  // Priority 9b: v8.8 Idea #5 — Remote Love Letter Snipe Detonation on Red CO2 Fire Extinguisher!
  if (!prox.nearestNpc && !prox.snipeNpc && s.extinguishers.length > 0) {
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    let targetExt: (typeof s.extinguishers)[number] | null = null;
    let bestExtD = 8.4;
    for (let ei = 0; ei < s.extinguishers.length; ei++) {
      const ex = s.extinguishers[ei];
      if (ex.popped) continue;
      const dx = ex.x - s.px;
      const dz = ex.z - s.pz;
      const d = Math.hypot(dx, dz);
      if (d < 1.0 || d >= bestExtD) continue;
      const dot = (dx * fwdX + dz * fwdZ) / d;
      if (dot > 0.32) {
        bestExtD = d;
        targetExt = ex;
      }
    }
    if (targetExt) {
      s.rotY = Math.atan2(targetExt.x - s.px, targetExt.z - s.pz) + Math.PI;
      s.actionAnimTimer = 0.3;
      s.loveHandFlashTimer = 0.65;
      gameAudio.playLoveLetterToss();
      sink.spawnFlyingProp({
        kind: 'love_letter',
        x: s.px,
        y: s.py + 1.38,
        z: s.pz,
        dirX: targetExt.x - s.px,
        dirZ: targetExt.z - s.pz,
        power: 1.05,
      });
      sink.spawnPopup(
        targetExt.x,
        2.75,
        targetExt.z,
        isEn ? '💌🧯 REMOTE CO2 SNIPE!' : '💌🧯 遠隔恋文・消火器起爆!!',
        'text-cyan-100 bg-rose-700 border-amber-300',
      );
      detonateFireExtinguisher({
        ext: targetExt,
        s,
        npcs,
        pools,
        dirty,
        isEn,
        sink,
      });
      return;
    }
  }

  // Priority 9c: v8.9 Idea #7 — Remote Love Letter Snipe to Ring Wall-Mounted Alarm Bell!
  if (!prox.nearestNpc && !prox.snipeNpc && s.alarmBells.length > 0) {
    const fwdX = -Math.sin(s.rotY);
    const fwdZ = -Math.cos(s.rotY);
    let targetBell: (typeof s.alarmBells)[number] | null = null;
    let bestBellD = 9.0;
    for (let bi = 0; bi < s.alarmBells.length; bi++) {
      const bl = s.alarmBells[bi];
      if (bl.cooldown > 0) continue;
      const dx = bl.x - s.px;
      const dz = bl.z - s.pz;
      const d = Math.hypot(dx, dz);
      if (d < 1.0 || d >= bestBellD) continue;
      const dot = (dx * fwdX + dz * fwdZ) / d;
      if (dot > 0.3) {
        bestBellD = d;
        targetBell = bl;
      }
    }
    if (targetBell) {
      s.rotY = Math.atan2(targetBell.x - s.px, targetBell.z - s.pz) + Math.PI;
      s.actionAnimTimer = 0.3;
      s.loveHandFlashTimer = 0.65;
      gameAudio.playLoveLetterToss();
      sink.spawnFlyingProp({
        kind: 'love_letter',
        x: s.px,
        y: s.py + 1.38,
        z: s.pz,
        dirX: targetBell.x - s.px,
        dirZ: targetBell.z - s.pz,
        power: 1.05,
      });
      ringWallAlarmBell({bell: targetBell, s, npcs, dirty, isEn, sink});
      return;
    }
  }

  // Priority 10: Open-space Auto Fallback (Banana Peel -> Snack Toss)
  if (s.bananas > 0) {
    dropBananaPeel(s, pools, dirty, isEn, sink);
  } else if (s.snacks > 0) {
    tossSnackLure(s, stage, pools, dirty, isEn, sink, archWalls);
  }
}

function dropBananaPeel(
  s: SimRuntime,
  pools: GadgetEntityPools,
  dirty: VisualDirtyFlags,
  isEn: boolean,
  sink: SimEventSink,
): void {
  s.bananas -= 1;
  s.actionAnimTimer = 0.25;
  pools.bananaTraps.push({id: s.nextLureId++, x: s.px, z: s.pz, timer: 25.0});
  dirty.bananasDirty = true;
  gameAudio.playCrispClick();
  sink.spawnBurst(s.px, 0.4, s.pz, '#fde047', 10);
  sink.spawnPopup(
    s.px,
    2.0,
    s.pz,
    isEn ? '🍌 TRAP SET!' : '🍌 バナナ設置！',
    'text-yellow-100 bg-amber-900/90 border-yellow-300',
  );
  s.lastHeadline = isEn
    ? '[BANANA TRAP 🍌] Dropped a slippery peel! Lure a guard or rival onto it!'
    : '【バナナの皮設置🍌】追ってくる看守やライバルをコミカルに大転倒させろ！';
  s.lastHeadlineTone = 'bribe';
}

function tossSnackLure(
  s: SimRuntime,
  stage: StageDefinition,
  pools: GadgetEntityPools,
  dirty: VisualDirtyFlags,
  isEn: boolean,
  sink: SimEventSink,
  extraWalls?: import('../types').WallBox[],
): void {
  s.snacks -= 1;
  s.lureCount += 1;
  s.actionAnimTimer = 0.28;
  const fwdX = -Math.sin(s.rotY);
  const fwdZ = -Math.cos(s.rotY);
  let targetX = THREE.MathUtils.clamp(
    s.px + fwdX * 4.2,
    -stage.arenaHalfSize + 1.4,
    stage.arenaHalfSize - 1.4,
  );
  let targetZ = THREE.MathUtils.clamp(
    s.pz + fwdZ * 4.2,
    -stage.arenaHalfSize + 1.4,
    stage.arenaHalfSize - 1.4,
  );
  if (isBlockedByWalls(targetX, targetZ, stage.walls, 0.45, extraWalls)) {
    targetX = s.px + fwdX * 1.8;
    targetZ = s.pz + fwdZ * 1.8;
    if (isBlockedByWalls(targetX, targetZ, stage.walls, 0.45, extraWalls)) {
      targetX = s.px;
      targetZ = s.pz;
    }
  }
  pools.lures.push({id: s.nextLureId++, x: targetX, z: targetZ, timer: 8.5});
  dirty.luresDirty = true;
  gameAudio.playCoinPickup();
  sink.spawnBurst(targetX, 0.6, targetZ, '#fde047', 12);
  s.lastHeadline = isEn
    ? '[SNACK LURE] Tossed a treat! Nearby guards & K9s are rushing over!'
    : '【おびき寄せ】お菓子を投げた！近くの看守や番犬が集まってくるぞ！';
  s.lastHeadlineTone = 'bribe';
}

function executeNpcSocialAction(params: {
  npc: RuntimeNpc;
  s: SimRuntime;
  stage: StageDefinition;
  npcs: RuntimeNpc[];
  dirty: VisualDirtyFlags;
  destinedPair: DestinedPairInfo;
  activeLetter: LetterType;
  upgrades: UpgradeLevels;
  usingTouch: boolean;
  extraAssist: boolean;
  roguePerks?: RoguePerkId[];
  pools?: GadgetEntityPools;
  lang: Lang;
  sink: SimEventSink;
}): void {
  const {
    npc,
    s,
    stage,
    npcs,
    dirty,
    destinedPair,
    activeLetter,
    upgrades,
    usingTouch,
    extraAssist,
    roguePerks = [],
    pools,
    lang,
    sink,
  } = params;
  const isEn = lang === 'en';
  s.actionAnimTimer = 0.32;
  if (usingTouch) {
    s.rotY = Math.atan2(npc.x - s.px, npc.z - s.pz) + Math.PI;
  }

  // Friendly / Ally NPC Special Roles
  if (npc.spec.role === 'poet_inmate') {
    s.poetBuffTimer = 20.0;
    sink.onAffinityGain('poet_inmate');
    sink.onCastMetric('poet_inmate', 'encounters');
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#f472b6', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「愛の詩を朗読しよう🪶 20秒間恋文レンジ＆得点+35%♡」',
      '"Hear my love verses 🪶 +35% Romance Range & Score for 20s ♡"',
      'bg-pink-100 text-rose-950 border-pink-400',
    );
    sink.awardScoop(
      150,
      `【🪶ロマンチスト詩人バフ!!】${npc.spec.name}の甘美な朗読で20秒間恋愛スコア＆射程UP!!`,
      `[🪶POET ROMANCE BUFF!!] ${npc.spec.nameEn} boosted Romance Range & Score +35% for 20s!!`,
      'romance',
      {popupPos: [npc.x, 2.5, npc.z], popupSuffix: '🪶+35%!'},
    );
    return;
  }
  if (npc.spec.role === 'tv_anchor') {
    s.tvLiveTimer = 18.0;
    sink.onAffinityGain('tv_anchor');
    sink.onCastMetric('tv_anchor', 'encounters');
    gameAudio.playTvJingle();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#38bdf8', 24);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「全国ネット緊急生中継📺 18秒間全スクープ1.5倍!!」',
      '"LIVE ON NATIONAL TV 📺 ALL SCOOPS 1.5x FOR 18s!!"',
      'bg-sky-100 text-stone-950 border-pink-500',
    );
    sink.awardScoop(
      200,
      `【📺TV緊急生中継コラボ!!】${npc.spec.name}のカメラが回り18秒間全スコア1.5倍!!`,
      `[📺LIVE TV BROADCAST!!] ${npc.spec.nameEn} went live—ALL scoops 1.5x for 18s!!`,
      'goal',
      {
        majorFlash: true,
        cardId: 'live_tv_broadcast',
        popupPos: [npc.x, 2.5, npc.z],
        popupSuffix: '📺1.5x!',
      },
    );
    return;
  }
  if (npc.spec.role === 'fortune_teller') {
    s.roses += 1;
    sink.onAffinityGain('fortune_teller');
    sink.onCastMetric('fortune_teller', 'encounters');
    gameAudio.playPowerupChime();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#c084fc', 22);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「星が微笑んでいるわ🔮 バラ🌹+1＆ラッキー+250pt!!」',
      '"The stars smile upon you 🔮 +1 Rose 🌹 & +250pt!!"',
      'bg-purple-100 text-purple-950 border-purple-400',
    );
    sink.awardScoop(
      250,
      '【🔮占い師ルナの幸運予言!!】バラの花束🌹+1＆予言ボーナス+250pt獲得!!',
      '[🔮FORTUNE PROPHECY!!] Luna granted +1 Rose Bouquet 🌹 & +250pt!!',
      'romance',
      {majorFlash: true, popupPos: [npc.x, 2.5, npc.z], popupSuffix: '🔮+250!'},
    );
    return;
  }
  if (npc.spec.role === 'acrobat_inmate') {
    s.springBoots += 2;
    sink.onAffinityGain('acrobat_inmate');
    sink.onCastMetric('acrobat_inmate', 'encounters');
    gameAudio.playSpringHop();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#facc15', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「ほらバネブーツ2足追加だ🤸 レーザーも跳び越えろ!!」',
      '"Catch! +2 Spring Boots 🤸 Vault over every laser!!"',
      'bg-amber-100 text-stone-950 border-rose-500',
    );
    sink.awardScoop(
      150,
      `【🤸サーカス曲芸サポート!!】${npc.spec.name}からバネブーツ👢+2補充!!`,
      `[🤸ACROBAT REFILL!!] ${npc.spec.nameEn} restocked +2 Spring Dash Boots 👢!!`,
      'justice',
      {popupPos: [npc.x, 2.5, npc.z], popupSuffix: '👢+2!'},
    );
    return;
  }
  if (npc.spec.role === 'camera_mechanic') {
    s.flashCooldown = 0;
    sink.onAffinityGain('camera_mechanic');
    sink.onCastMetric('camera_mechanic', 'encounters');
    gameAudio.playConfirmSelect();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#38bdf8', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「フラッシュ即チャージ完了だ🔧 思い切り焚いてこい!!」',
      '"Flashbang tuned & recharged 🔧 Go blind the patrol!!"',
      'bg-sky-100 text-stone-950 border-sky-500',
    );
    sink.awardScoop(
      140,
      '【🔧カメラ修理工ゲンさん整備!!】パパラッチ閃光フラッシュ即リチャージ完了!!',
      '[🔧PRO LENS TUNE-UP!!] Gen instantly recharged your Camera Flashbang!!',
      'justice',
      {popupPos: [npc.x, 2.5, npc.z], popupSuffix: '⚡READY!'},
    );
    return;
  }
  if (npc.spec.role === 'weather_caster') {
    s.speedBoostTimer = Math.max(s.speedBoostTimer, 12.0);
    sink.onAffinityGain('weather_caster');
    sink.onCastMetric('weather_caster', 'encounters');
    gameAudio.playPowerupChime();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#38bdf8', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「追い風100%予報です🌦️ 12秒間超スピードアップ!!」',
      '"Forecast: 12s Tailwind Speed Boost 🌦️ Go! Go!"',
      'bg-cyan-100 text-slate-950 border-cyan-500',
    );
    sink.awardScoop(
      160,
      `【🌦️お天気キャスター追い風!!】${npc.spec.name}の気流予報で12秒間ダッシュ加速!!`,
      `[🌦️TAILWIND FORECAST!!] ${npc.spec.nameEn} summoned a 12s Speed Boost!!`,
      'justice',
      {popupPos: [npc.x, 2.5, npc.z], popupSuffix: '🌦️💨'},
    );
    return;
  }
  if (npc.spec.role === 'hacker_inmate') {
    s.hackTimer = 20.0;
    sink.onAffinityGain('hacker_inmate');
    gameAudio.playHackerBeep();
    sink.spawnBurst(npc.x, 1.8, npc.z, '#4ade80', 22);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「侵入完了💻 全カメラ＆レーザーを20秒停止したぜ！」',
      '"ACCESS GRANTED 💻 ALL CAMERAS & LASERS OFFLINE FOR 20s!"',
      'bg-emerald-100 text-stone-950 border-emerald-500',
    );
    sink.awardScoop(
      200,
      `【💻セキュリティ完全ハック!!】${npc.spec.name}が全監視カメラ＆レーザー網を20秒間シャットダウン!!`,
      `[💻SECURITY HACKED!!] ${npc.spec.nameEn} disabled every camera & laser gate for 20s!!`,
      'justice',
      {majorFlash: true, popupPos: [npc.x, 2.5, npc.z], popupSuffix: '💻20s!'},
    );
    return;
  }
  if (npc.spec.role === 'detective_inmate') {
    s.safeClues = s.safeCluesNeeded;
    sink.onAffinityGain('detective_inmate');
    gameAudio.playPowerupChime();
    sink.spawnBurst(npc.x, 1.8, npc.z, '#facc15', 22);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「真実はいつもひとつ🔎 金庫の暗証番号は完全解読済みだ！」',
      '"ELEMENTARY! 🔎 I CRACKED THE SECRET SAFE COMBINATION FOR YOU!"',
      'bg-amber-100 text-stone-950 border-amber-500',
    );
    sink.awardScoop(
      160,
      `【🔎名探偵の暗証番号解読!!】${npc.spec.name}が秘密金庫の暗号を1発解読！今すぐ金庫へ急げ!!`,
      `[🔎SAFE CODE SOLVED!!] ${npc.spec.nameEn} deduced the entire Secret Safe code immediately!!`,
      'justice',
      {majorFlash: true, popupPos: [npc.x, 2.5, npc.z], popupSuffix: '🔎UNLOCK!'},
    );
    return;
  }
  if (npc.spec.role === 'gossip_chef') {
    sink.onAffinityGain('gossip_chef');
    gameAudio.playGossipChatter();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#fb923c', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「あら大変!! みんな聞いて!! 恋と特ダネの3連鎖よ🍲」',
      '"OH MY!! LISTEN EVERYONE!! TRIPLE GOSSIP WAVE 🍲"',
      'bg-amber-100 text-stone-950 border-orange-500',
    );
    let spreadCnt = 0;
    for (let i = 0; i < npcs.length; i++) {
      const g = npcs[i];
      if (
        g.spec.id === npc.spec.id ||
        isFriendlyNpcRole(g.spec.role) ||
        g.spec.role === 'clean_bot' ||
        g.mood === 'stunned'
      ) {
        continue;
      }
      if (Math.hypot(g.x - npc.x, g.z - npc.z) < 13.5) {
        g.mood = 'charmed';
        g.moodTimer = 15;
        g.detectGauge = 0;
        dirty.moodsDirty = true;
        sink.spawnBurst(g.x, 1.9, g.z, '#f472b6', 14);
        spreadCnt++;
        if (spreadCnt >= 3) break;
      }
    }
    sink.awardScoop(
      220 + spreadCnt * 40,
      `【🍲井戸端ゴシップ砲!!】${npc.spec.name}がフロア中に噂を拡散し${spreadCnt}人を一斉メロメロ!!`,
      `[🍲TRIPLE GOSSIP WAVE!!] ${npc.spec.nameEn} spread rumors charming ${spreadCnt} guards at once!!`,
      'romance',
      {
        alignmentDelta: +12,
        majorFlash: true,
        popupPos: [npc.x, 2.5, npc.z],
        popupSuffix: '🍲🗣️x3!',
      },
    );
    return;
  }
  if (npc.spec.role === 'clean_bot') {
    gameAudio.playErrorBuzz();
    sink.spawnDialogue(
      npc.x,
      2.3,
      npc.z,
      '「ピピッ🤖 お菓子モ恋文モ無効デス。バナナ注意!!」',
      '"BEEP 🤖 IMMUNE TO SNACKS & LOVE! AVOID BANANAS!!"',
      'bg-cyan-100 text-slate-950 border-cyan-500',
    );
    s.lastHeadline = isEn
      ? '[🤖 SWEEPER BOT] Immune to snacks & love letters! Trip it with a Banana Peel 🍌!'
      : '【🤖お掃除ロボ看守】お菓子も恋文も無効！バナナの皮🍌を踏ませてショートさせろ！';
    s.lastHeadlineTone = 'alert';
    return;
  }
  if (npc.spec.role === 'radio_dj') {
    s.djHypeTimer = 18.0;
    s.comboTimer = Math.max(s.comboTimer, 12.0);
    sink.onAffinityGain('radio_dj');
    sink.onAchievementEvent('dj_fever_king');
    gameAudio.playDjScratch();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#22d3ee', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「YO!! 今夜の特ダネは激アツだぜ📻 フィーバー＆コンボ延長!!」',
      '"YO!! ON AIR LIVE 📻 FEVER & COMBO EXTENDED!!"',
      'bg-cyan-100 text-slate-950 border-cyan-500',
    );
    sink.awardScoop(
      180,
      `【📻ラジオDJ実況コラボ!!】${npc.spec.name}がフロアを爆アゲ！コンボ減衰半減＆フィーバー延長!!`,
      `[📻RADIO DJ HYPE!!] ${npc.spec.nameEn} boosted Fever +18s & halved combo decay!!`,
      'blackout',
      {majorFlash: true, popupPos: [npc.x, 2.5, npc.z], popupSuffix: '📻HYPE!'},
    );
    return;
  }
  if (npc.spec.role === 'magician') {
    sink.onAffinityGain('magician');
    let danced = 0;
    for (let i = 0; i < npcs.length; i++) {
      const g = npcs[i];
      if (g.spec.id === npc.spec.id || g.mood === 'stunned') continue;
      if (Math.hypot(g.x - npc.x, g.z - npc.z) < 11.5) {
        g.mood = 'dancing';
        g.moodTimer = 9.5;
        g.detectGauge = 0;
        g.partnerId = null;
        danced++;
        sink.spawnBurst(g.x, 1.9, g.z, '#e879f9', 12);
      }
    }
    npc.mood = 'dancing';
    npc.moodTimer = 8.5;
    dirty.moodsDirty = true;
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(npc.x, 2.0, npc.z, '#facc15', 22);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「ワン・ツー・スリー🎩 みんな踊りたまえ♪」',
      '"ABRACADABRA 🎩 EVERYBODY DANCE NOW!! ♪"',
      'bg-fuchsia-100 text-purple-950 border-purple-500',
    );
    sink.awardScoop(
      210 + danced * 55,
      `【🎩催眠ダンス開幕!!】${npc.spec.name}の催眠術で周囲${danced}人が一斉にダンス中♪`,
      `[🎩HYPNO DANCE!!] ${npc.spec.nameEn} hypnotized ${danced} guards into a disco groove ♪`,
      'romance',
      {
        majorFlash: true,
        cardId: 'hypno_disco_chorus',
        popupPos: [npc.x, 2.5, npc.z],
        popupSuffix: '🎩🕺',
      },
    );
    return;
  }
  if (npc.spec.role === 'informant') {
    s.snacks += 2;
    s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
    s.romanceCount += 1;
    npc.mood = 'ally';
    npc.moodTimer = 38;
    s.allyName = npcDisplayName(npc.spec, lang);
    dirty.moodsDirty = true;
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(npc.x, 1.6, npc.z, '#34d399', 18);
    sink.onAffinityGain('informant');
    sink.awardScoop(
      150,
      `【🤝共犯者スカウト!!】${npc.spec.name}が仲間に！お菓子2個＆金庫ヒント＋看守を自動陽動してくれるぞ！`,
      `[🤝ACCOMPLICE JOINED!!] ${npc.spec.nameEn} follows you & auto-distracts guards +2 Snacks & Safe Clue!`,
      'justice',
      {alignmentDelta: +14, popupPos: [npc.x, 2.4, npc.z], popupSuffix: '🤝ALLY!'},
    );
    return;
  }

  // Bribe alerted/suspicious/lured guard with snack (unless explicit Extort/Bribe Deal tactic is selected)
  if (
    activeLetter !== 'extort' &&
    activeLetter !== 'bribe_deal' &&
    (npc.spec.role === 'guard' ||
      npc.spec.role === 'warden' ||
      npc.spec.role === 'director') &&
    s.snacks > 0 &&
    (npc.mood === 'alert' || npc.mood === 'suspicious' || npc.mood === 'lured')
  ) {
    s.snacks -= 1;
    s.bribeCount += 1;
    npc.mood = 'bribed';
    npc.partnerId = null;
    npc.moodTimer = extraAssist ? 24 : 20;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    gameAudio.playCoinPickup();
    sink.spawnBurst(npc.x, 1.5, npc.z, '#facc15', 16);
    if (npc.spec.role === 'director') s.directorHit = true;
    sink.bumpMvp(npc.spec.id, npc.spec.name, npc.spec.nameEn, npc.spec.role);
    sink.awardScoop(
      npc.trait === 'foodie' ? 315 : 210,
      `【買収発覚】${npc.spec.name}をお菓子で買収！ライバルへ陽動乱闘に向かうぞ★`,
      `[BRIBED] Paid off ${npc.spec.nameEn} with snacks! Diversion brawl incoming!`,
      'bribe',
      {
        alignmentDelta: -20,
        majorFlash: true,
        cardId: npc.spec.role === 'director' ? 'director_scandal' : undefined,
      },
    );
    sink.checkStageMissionComplete();
    return;
  }

  // === NEW UNDERWORLD NEGOTIATION TACTICS: 😈 BLACKMAIL EXTORTION & 💼 SHADOW BRIBE ===
  if (activeLetter === 'extort' && !isFriendlyNpcRole(npc.spec.role)) {
    const npcFwdX = -Math.sin(npc.rotY);
    const npcFwdZ = -Math.cos(npc.rotY);
    const dToP = Math.max(0.01, Math.hypot(s.px - npc.x, s.pz - npc.z));
    const frontDotE =
      (npcFwdX * (s.px - npc.x) + npcFwdZ * (s.pz - npc.z)) / dToP;
    const isBehind = frontDotE < 0.3 && npc.mood !== 'alert';
    const hasLeverage =
      npc.mood === 'charmed' ||
      npc.mood === 'rendezvous' ||
      npc.mood === 'triangle' ||
      npc.mood === 'bribed' ||
      npc.mood === 'lured' ||
      npc.koHp < npc.maxKoHp ||
      npc.spec.role === 'director' ||
      npc.spec.role === 'vip_rich';

    // Rebalance: You cannot blackmail an alerted guard head-on without leverage!
    if (!hasLeverage && !isBehind) {
      gameAudio.playErrorBuzz();
      npc.mood = 'alert';
      npc.moodTimer = 5.5;
      npc.detectGauge = 1;
      dirty.moodsDirty = true;
      sink.spawnDialogue(
        npc.x,
        3.0,
        npc.z,
        '「証拠もないくせに正面から脅すとはいい度胸だな!! 💢」',
        '"Trying to bluff me to my face with no dirt?! BUSTED!! 💢"',
        'bg-red-100 text-red-950 border-red-500',
      );
      s.lastHeadline = isEn
        ? '[😈 BLUFF CALLED!] Blackmail requires sneaking behind OR catching them charmed/bribed/weakened!'
        : '【😈恐喝失敗!!】正面ハッタリは通じない！背後から迫るか、メロメロ・買収・弱らせた隙に脅せ！';
      s.lastHeadlineTone = 'alert';
      return;
    }

    s.actionStyle = 'extort_threat';
    s.actionAnimDuration = 0.45;
    s.actionAnimTimer = 0.45;
    s.hitstopTimer = Math.max(s.hitstopTimer, 0.06);
    npc.mood = 'stunned';
    npc.koHp = 0;
    npc.moodTimer = 11.0;
    npc.detectGauge = 0;
    npc.partnerId = null;
    dirty.moodsDirty = true;
    s.snacks += 1;
    s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
    s.ambushCount += 1;
    gameAudio.playWhistleBlast();
    sink.onHapticPulse([25, 15, 35]);
    sink.spawnBurst(npc.x, 1.85, npc.z, '#c084fc', 22);
    sink.spawnFlyingProp({
      kind: 'memo_paper',
      x: npc.x,
      y: 1.65,
      z: npc.z,
      power: 0.9,
    });
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      hasLeverage
        ? '「ひぃっ😱 その秘蔵写真だけは朝刊に載せないで!! 暗証番号も菓子も全部渡すからっ!!」'
        : '「くっ…弱みを握られたか😰 お菓子と金庫メモを渡すから見逃してくれ!!」',
      hasLeverage
        ? '"EEK 😱 NOT THAT SCANDAL PHOTO!! Take my snacks & safe digits—just don’t print it!!"'
        : '"Gah... you’ve got dirt on me 😰 Here’s a snack & safe clue—please stay quiet!!"',
      'bg-purple-100 text-purple-950 border-fuchsia-500',
    );
    if (npc.spec.role === 'director') s.directorHit = true;
    sink.awardScoop(
      hasLeverage ? 380 : 220,
      hasLeverage
        ? `【😈特大スキャンダル恐喝成功!!】${npc.spec.name}の弱みを握り、お菓子＋金庫メモ＋380ptを巻き上げた!!`
        : `【😈ネタ脅し恐喝成功!!】${npc.spec.name}を極秘写真で脅し、お菓子＋金庫メモを奪って無力化!!`,
      hasLeverage
        ? `[😈MEGA BLACKMAIL!!] Leveraged ${npc.spec.nameEn}’s scandal for +380pt, Snacks & Safe Clue!!`
        : `[😈BLACKMAIL EXTORTION!!] Intimidated ${npc.spec.nameEn} into handing over Snacks & Safe Clue!!`,
      'ambush',
      {
        alignmentDelta: -22,
        majorFlash: true,
        cardId: npc.spec.role === 'director' ? 'director_scandal' : undefined,
        popupPos: [npc.x, 2.5, npc.z],
        popupSuffix: '😈脅迫成功!',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }

  if (activeLetter === 'bribe_deal' && !isFriendlyNpcRole(npc.spec.role)) {
    const usedSnack = s.snacks > 0;
    if (usedSnack) {
      s.snacks -= 1;
    } else if (s.stageScoop >= 100) {
      s.stageScoop = Math.max(0, s.stageScoop - 100);
    } else {
      gameAudio.playErrorBuzz();
      s.lastHeadline = isEn
        ? '[💼 BRIBE DEAL] Need 1 Snack (or 100pt Scoop favor) to buy off an officer!'
        : '【💼裏賄賂交渉】買収にはお菓子1個（または報道ポイント100pt）が必要だ！';
      s.lastHeadlineTone = 'alert';
      return;
    }
    s.actionStyle = 'charm_kneel';
    s.actionAnimDuration = 0.42;
    s.actionAnimTimer = 0.42;
    s.bribeCount += 1;
    s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
    npc.mood = 'bribed';
    npc.partnerId = null;
    npc.moodTimer = 24;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    gameAudio.playCoinPickup();
    sink.spawnBurst(npc.x, 1.8, npc.z, '#facc15', 22);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「ふふ、話がわかるな💼 24秒間見なかったことにして、ついでにライバルへ喧嘩を売ってやろう！」',
      '"Heh, pleasure doing business 💼 Looking the other way for 24s & starting a distraction!"',
      'bg-amber-100 text-stone-950 border-amber-500',
    );
    if (npc.spec.role === 'director') s.directorHit = true;
    sink.bumpMvp(npc.spec.id, npc.spec.name, npc.spec.nameEn, npc.spec.role);
    sink.awardScoop(
      npc.trait === 'foodie' ? 320 : 230,
      `【💼裏賄賂で完全買収!!】${npc.spec.name}を裏取引で寝返らせ、金庫メモ入手＆陽動乱闘へ送り込んだ!!`,
      `[💼UNDERWORLD BRIBE!!] Bought off ${npc.spec.nameEn}—gained Safe Clue & sent them to spark chaos!!`,
      'bribe',
      {
        alignmentDelta: -20,
        majorFlash: true,
        cardId: npc.spec.role === 'director' ? 'director_scandal' : undefined,
        popupPos: [npc.x, 2.5, npc.z],
        popupSuffix: '💼買収成立!',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }

  // Special Letter Types (Gossip / Fan Mail / Breakup / Promo)
  if (activeLetter === 'gossip' && npc.spec.role !== 'rival_paparazzi') {
    npc.mood = 'bribed';
    npc.partnerId = null;
    npc.moodTimer = 18;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    gameAudio.playLoveLetterToss();
    sink.spawnFlyingProp({
      kind: 'gossip_letter',
      x: s.px,
      y: s.py + 1.38,
      z: s.pz,
      dirX: npc.x - s.px,
      dirZ: npc.z - s.pz,
      power: 0.95,
    });
    sink.spawnBurst(npc.x, 1.7, npc.z, '#f97316', 16);
    sink.spawnDialogue(
      npc.x,
      2.95,
      npc.z,
      '「あいつが陰口を!? 許さん!!」',
      '"THEY SAID WHAT?! FIGHT ME!!"',
      'bg-amber-100 text-stone-950 border-orange-500',
    );
    if (npc.spec.role === 'director') s.directorHit = true;
    sink.awardScoop(
      180,
      `【📰挑発ゴシップ紙】${npc.spec.name}がゴシップに激昂！ライバルへ喧嘩を売りに行ったぞ！`,
      `[📰GOSSIP TABLOID] ${npc.spec.nameEn} fell for the rumor and marched to start a brawl!`,
      'bribe',
      {
        alignmentDelta: -12,
        majorFlash: true,
        popupPos: [npc.x, 2.4, npc.z],
        popupSuffix: '📰💥',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }
  if (activeLetter === 'fan_mail' && npc.spec.role !== 'rival_paparazzi') {
    npc.mood = 'dancing';
    npc.moodTimer = 12.0;
    npc.liveSnapped = false;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    s.rumorChainCount += 1;
    s.rumorChainTimer = 12.0;
    s.snsBuzz = Math.min(100, s.snsBuzz + 25);
    gameAudio.playLoveLetterToss();
    sink.spawnFlyingProp({
      kind: 'love_letter',
      x: s.px,
      y: s.py + 1.38,
      z: s.pz,
      dirX: npc.x - s.px,
      dirZ: npc.z - s.pz,
      power: 0.92,
    });
    sink.spawnBurst(npc.x, 1.9, npc.z, '#facc15', 18);
    sink.spawnDialogue(
      npc.x,
      2.95,
      npc.z,
      '「えっ俺の熱烈ファンレター!? サイン書きます⭐📸」',
      '"MY #1 FAN MAIL?! LET ME POSE FOR THE CAMERA ⭐📸"',
      'bg-yellow-100 text-stone-950 border-amber-500',
    );
    if (npc.spec.role === 'director') s.directorHit = true;
    const chainBonus = Math.max(0, (s.rumorChainCount - 1) * 60);
    const gotRumorCard = s.rumorChainCount >= 3 && !s.rumorCardAwarded;
    if (gotRumorCard) s.rumorCardAwarded = true;
    sink.awardScoop(
      165 + chainBonus,
      `【⭐熱烈ファンレター!!】${npc.spec.name}が有頂天で12秒ポーズ中！今すぐ生激写チャンス!!`,
      `[⭐FAN MAIL!!] ${npc.spec.nameEn} struck a proud 12s pose! Snap them live!!`,
      'romance',
      {
        alignmentDelta: +10,
        majorFlash: gotRumorCard,
        cardId: gotRumorCard ? 'rumor_domino_chain' : undefined,
        popupPos: [npc.x, 2.4, npc.z],
        popupSuffix: '⭐📸',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }
  if (activeLetter === 'breakup' && npc.spec.role !== 'rival_paparazzi') {
    npc.mood = 'charmed';
    npc.moodTimer = 14.0;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    s.rumorChainCount += 2;
    s.rumorChainTimer = 12.0;
    let spread = 0;
    for (let i = 0; i < npcs.length; i++) {
      const nb = npcs[i];
      if (
        nb.spec.id === npc.spec.id ||
        isFriendlyNpcRole(nb.spec.role) ||
        nb.mood === 'stunned'
      ) {
        continue;
      }
      if (Math.hypot(nb.x - npc.x, nb.z - npc.z) < 10.5) {
        nb.mood = 'lured';
        nb.lureTargetX = npc.x;
        nb.lureTargetZ = npc.z;
        nb.detectGauge = 0;
        spread++;
        if (spread >= 2) break;
      }
    }
    gameAudio.playLoveLetterToss();
    sink.spawnFlyingProp({
      kind: 'gossip_letter',
      x: s.px,
      y: s.py + 1.38,
      z: s.pz,
      dirX: npc.x - s.px,
      dirZ: npc.z - s.pz,
      power: 0.95,
    });
    sink.spawnBurst(npc.x, 1.9, npc.z, '#c084fc', 20);
    sink.spawnDialogue(
      npc.x,
      2.95,
      npc.z,
      '「なっ、電撃破局スクープ!? 噂が一気に広がった💔🗣️」',
      '"SHOCKING BREAKUP SCOOP?! THE RUMOR IS EVERYWHERE 💔🗣️"',
      'bg-fuchsia-100 text-purple-950 border-fuchsia-500',
    );
    if (npc.spec.role === 'director') s.directorHit = true;
    const gotRumorCard = s.rumorChainCount >= 3 && !s.rumorCardAwarded;
    if (gotRumorCard) s.rumorCardAwarded = true;
    sink.awardScoop(
      190 + spread * 45 + Math.max(0, (s.rumorChainCount - 1) * 55),
      `【💔ニセ破局スクープ!!】噂ドミノ${s.rumorChainCount}連鎖爆発で周囲${spread}人も釘付け!!`,
      `[💔FAKE BREAKUP!!] Rumor Domino x${s.rumorChainCount} drew ${spread} stunned bystanders!!`,
      'romance',
      {
        alignmentDelta: -8,
        majorFlash: true,
        cardId: gotRumorCard ? 'rumor_domino_chain' : undefined,
        popupPos: [npc.x, 2.4, npc.z],
        popupSuffix: `🗣️x${s.rumorChainCount}`,
      },
    );
    sink.checkStageMissionComplete();
    return;
  }
  if (
    activeLetter === 'promo' &&
    (npc.spec.role === 'guard' ||
      npc.spec.role === 'warden' ||
      npc.spec.role === 'director')
  ) {
    npc.mood = 'lured';
    npc.lureTargetX = stage.micRallyPos[0] + (Math.random() - 0.5) * 2.5;
    npc.lureTargetZ = stage.micRallyPos[1] + (Math.random() - 0.5) * 2.5;
    npc.moodTimer = 16;
    npc.detectGauge = 0;
    dirty.moodsDirty = true;
    gameAudio.playPowerupChime();
    sink.spawnBurst(npc.x, 1.8, npc.z, '#38bdf8', 16);
    sink.spawnDialogue(
      npc.x,
      2.95,
      npc.z,
      '「やったー昇進だぁ!! 持ち場さよなら〜♪」',
      '"I GOT PROMOTED!! BYE POST!!"',
      'bg-sky-100 text-stone-950 border-sky-500',
    );
    if (npc.spec.role === 'director') s.directorHit = true;
    sink.awardScoop(
      170,
      `【📜偽の昇進通知】${npc.spec.name}が大喜びで持ち場を放棄！今が突破チャンス！`,
      `[📜FAKE PROMOTION] ${npc.spec.nameEn} danced away from their post in joy!`,
      'justice',
      {alignmentDelta: +6, popupPos: [npc.x, 2.4, npc.z], popupSuffix: '📜✨'},
    );
    sink.checkStageMissionComplete();
    return;
  }

  // Default: Sweet Love Letter (💌)
  const aromaExtra =
    upgrades.sweet_aroma * 3 + (s.comedyDisguise === 'doctor' ? 5 : 0);
  sink.onAffinityGain(npc.spec.role);
  if (npc.spec.role === 'boss_inmate' && s.snacks >= 2) {
    s.snacks -= 2;
    s.romanceCount += 1;
    npc.mood = 'bodyguard';
    npc.moodTimer = 36;
    npc.detectGauge = 0;
    s.bodyguardName = npcDisplayName(npc.spec, lang);
    dirty.moodsDirty = true;
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(npc.x, 1.7, npc.z, '#fb923c', 20);
    sink.spawnDialogue(
      npc.x,
      3.0,
      npc.z,
      '「恋文に極上お菓子2個!? 兄貴、一生ついて行きます💪」',
      '"Love letter AND 2 snacks?! I got your back, Boss 💪"',
      'bg-orange-100 text-stone-950 border-orange-500',
    );
    sink.awardScoop(
      240,
      `【💪番長が用心棒に!!】${npc.spec.name}が共犯者加入！警戒看守を体当たりで吹き飛ばすぞ！`,
      `[💪BOSS BODYGUARD!!] ${npc.spec.nameEn} joined your crew to tackle alert guards!`,
      'justice',
      {
        alignmentDelta: +18,
        majorFlash: true,
        popupPos: [npc.x, 2.5, npc.z],
        popupSuffix: '💪GUARD!',
      },
    );
    sink.checkStageMissionComplete();
    return;
  }

  s.actionStyle = 'charm_kneel';
  s.actionAnimDuration = FEEL_TUNING.charmKneelDurationSec;
  s.actionAnimTimer = FEEL_TUNING.charmKneelDurationSec;
  s.hitstopTimer = Math.max(s.hitstopTimer, FEEL_TUNING.actionHitstopCharmSec);
  s.cameraPunch = Math.max(s.cameraPunch, 0.3);
  s.romanceCount += 1;
  s.rumorChainCount += 1;
  s.rumorChainTimer = 12.0;
  // v9.2 Idea #4 + v9.3 Idea #3: Cupid Chain (+35pt/chain) & ×3+ Heart-Shower Pheromone Aura (+30% Romance 8s!)
  s.cupidChainCount = s.cupidChainTimer > 0 ? s.cupidChainCount + 1 : 1;
  s.cupidChainTimer = 11.5;
  if (s.cupidChainCount >= 3) {
    const firstAura = s.pheromoneAuraTimer <= 0;
    s.pheromoneAuraTimer = 8.0;
    if (firstAura) {
      gameAudio.playPowerupChime();
      sink.spawnBurst(s.px, s.py + 1.5, s.pz, '#f472b6', 24);
      sink.spawnBurst(s.px, s.py + 1.8, s.pz, '#fde047', 14);
      sink.spawnPopup(
        s.px,
        s.py + 2.55,
        s.pz,
        isEn ? '💘 PHEROMONE AURA (+30% 8s!!)' : '💘 フェロモンオーラ発動 (+30% 8秒!!)',
        'text-pink-100 bg-fuchsia-700 border-amber-300',
      );
    }
  }
  sink.onDailyMissionEvent('romance_3');
  sink.onCareerDelta({totalRomances: 1});
  npc.mood = 'charmed';
  npc.moodTimer = (extraAssist ? 22 : 18) + aromaExtra;
  npc.detectGauge = 0;
  // v8.9 Idea #3: Charmed target spins to face you in surprise for 3.2s -> +150pt Turn-Look [P] Photo Combo!
  npc.rotY = Math.atan2(s.px - npc.x, s.pz - npc.z) + Math.PI;
  npc.turnLookTimer = 3.2;
  dirty.moodsDirty = true;
  // v8.4 Briefly flourish the glossy 3D Love Letter in hand even when Camera is default!
  s.loveHandFlashTimer = 0.75;
  // v9.6 Idea #7: Door-Bash -> Surprise Doorway Confession Combo (+130pt!)
  let doorConfessBonus = 0;
  if (s.doorBashTimer > 0) {
    s.doorBashTimer = 0;
    doorConfessBonus = 130;
    gameAudio.playGoldenShotFanfare();
    sink.spawnBurst(npc.x, 1.9, npc.z, '#fde047', 18);
    sink.spawnPopup(
      npc.x,
      npc.y + 2.95,
      npc.z,
      isEn ? '🚪💌 DOORWAY SURPRISE CONFESSION +130pt!!' : '🚪💌 ドア越し電撃告白 +130pt!!',
      'text-amber-100 bg-rose-600 border-amber-300',
    );
  }
  sink.onSpeedlineFlash?.('romance');
  // v8.0 Unmistakable Glossy 3D Wax-Sealed Love Letter Envelope arcs visibly right into target!
  gameAudio.playLoveLetterToss();
  gameAudio.playRomanceChime();
  gameAudio.playVoiceBark(
    npc.spec.role === 'director' ? 'director_ohoho' : 'romance_kya',
  );
  sink.spawnFlyingProp({
    kind: 'love_letter',
    x: s.px,
    y: s.py + 1.42,
    z: s.pz,
    dirX: npc.x - s.px,
    dirZ: npc.z - s.pz,
    power: 0.88,
  });
  const chainHearts = 18 + Math.min(20, s.cupidChainCount * 5);
  sink.spawnBurst(npc.x, 1.6, npc.z, '#f472b6', chainHearts);
  sink.spawnBurst(npc.x, 2.0, npc.z, '#fef08a', 6 + Math.min(12, s.cupidChainCount * 3));
  if (s.cupidChainCount >= 2) {
    sink.spawnPopup(
      npc.x,
      npc.y + 2.65,
      npc.z,
      isEn
        ? `💘 CUPID CHAIN ×${s.cupidChainCount} (+${(s.cupidChainCount - 1) * 35}pt!)`
        : `💘 キューピッド連鎖 ×${s.cupidChainCount} (+${(s.cupidChainCount - 1) * 35}pt!)`,
      'text-pink-100 bg-rose-600 border-amber-300',
    );
  }
  sink.spawnDialogue(
    npc.x,
    2.95,
    npc.z,
    '「ま、まさか私に恋文💌…!? 好きだぁぁ!! ドキドキ♡」',
    '"A love letter 💌... for ME?! I’M IN LOVE!! ♡"',
  );

  // v9.5 Idea #3: Alarm Bell 🔔 × Love Letter Snipe "Bell-Front Group Matchmaking Combo (+220pt!)"
  const activeBell = s.alarmBells.find(
    (bl) =>
      (bl.ringTimer > 0 || bl.cooldown > 4.0) &&
      Math.hypot(bl.x - npc.x, bl.z - npc.z) < 5.2,
  );
  if (activeBell) {
    const bellBystander = npcs.find(
      (cand) =>
        cand.spec.id !== npc.spec.id &&
        !cand.hiddenInLocker &&
        cand.mood !== 'stunned' &&
        !isFriendlyNpcRole(cand.spec.role) &&
        cand.spec.role !== 'clean_bot' &&
        Math.hypot(cand.x - npc.x, cand.z - npc.z) < 4.2,
    );
    if (bellBystander && bellBystander.mood !== 'charmed' && bellBystander.mood !== 'rendezvous') {
      bellBystander.mood = 'charmed';
      bellBystander.moodTimer = Math.max(bellBystander.moodTimer, 18 + aromaExtra);
      bellBystander.detectGauge = 0;
      bellBystander.turnLookTimer = 3.2;
      dirty.moodsDirty = true;
      sink.spawnBurst(bellBystander.x, 1.85, bellBystander.z, '#f472b6', 20);
      sink.spawnPopup(
        activeBell.x,
        2.75,
        activeBell.z,
        isEn ? '🔔💘 BELL MATCHMAKING +220pt!!' : '🔔💘 ベル前お見合い大連鎖 +220pt!!',
        'text-amber-100 bg-rose-600 border-amber-300',
      );
      s.stageScoop += 220;
    }
  }

  // v8.0 Double Love Volley Perk: launch a 2nd homing Love Letter at another nearby guard automatically!
  if (roguePerks.includes('rapid_love_volley')) {
    let secondNpc: RuntimeNpc | null = null;
    let bestD = 9.5;
    for (let vi = 0; vi < npcs.length; vi++) {
      const cand = npcs[vi];
      if (
        cand.spec.id === npc.spec.id ||
        cand.hiddenInLocker ||
        cand.mood === 'stunned' ||
        isFriendlyNpcRole(cand.spec.role)
      ) {
        continue;
      }
      const d = Math.hypot(cand.x - npc.x, cand.z - npc.z);
      if (d < bestD) {
        bestD = d;
        secondNpc = cand;
      }
    }
    if (secondNpc) {
      secondNpc.mood = 'charmed';
      secondNpc.moodTimer = Math.max(secondNpc.moodTimer, 18 + aromaExtra);
      secondNpc.detectGauge = 0;
      sink.spawnFlyingProp({
        kind: 'love_letter',
        x: s.px,
        y: s.py + 1.5,
        z: s.pz,
        dirX: secondNpc.x - s.px,
        dirZ: secondNpc.z - s.pz,
        power: 1.05,
      });
      sink.spawnBurst(secondNpc.x, 1.8, secondNpc.z, '#f472b6', 18);
      sink.spawnPopup(
        secondNpc.x,
        2.5,
        secondNpc.z,
        isEn ? '💌 DOUBLE VOLLEY!' : '💌 二股ラブレター直撃!!',
        'text-pink-100 bg-fuchsia-900 border-pink-300',
      );
    }
  }

  sink.bumpMvp(npc.spec.id, npc.spec.name, npc.spec.nameEn, npc.spec.role);
  let pts = getConfig('romancePoints');
  if (npc.trait === 'romantic') pts = Math.round(pts * 1.8);
  if (s.platinumLetterBuff) {
    s.platinumLetterBuff = false;
    pts = Math.round(pts * 3);
    sink.spawnBurst(npc.x, 2.0, npc.z, '#38bdf8', 22);
  }
  let unlockedCard: ScoopCardId | undefined;
  let majorFlash =
    npc.spec.role === 'warden' ||
    npc.spec.role === 'director' ||
    npc.spec.role === 'rival_paparazzi';
  let alignDelta = +8;

  sink.onCastMetric(npc.spec.role, 'romances');
  if (npc.spec.role === 'director') {
    pts += s.bossPhase === 2 ? 610 : 260;
    s.directorHit = true;
    unlockedCard = 'director_scandal';
    sink.onAchievementEvent('director_charmed');
  } else if (npc.spec.role === 'inspector_boss') {
    pts += s.bossPhase === 2 ? 770 : 420;
    majorFlash = true;
    unlockedCard = 'inspector_grande_scoop';
  } else if (npc.spec.role === 'vip_rich') {
    pts += 320;
    majorFlash = true;
  } else if (npc.spec.role === 'rival_paparazzi') {
    pts += 120;
    unlockedCard = 'rival_paparazzi_ko';
    sink.onRelationEvent(
      isEn ? 'You' : 'あなた',
      npcDisplayName(npc.spec, lang),
      'love',
    );
  } else if (npc.spec.role === 'warden') {
    pts += 100;
  }

  let hJa =
    npc.spec.role === 'director'
      ? `【UR独占激写!!】最高権力者・${npc.spec.name}が秘密の恋文で完全に陥落♡!!`
      : npc.spec.role === 'rival_paparazzi'
        ? `【SRライバル籠絡♡】宿敵${npc.spec.name}が恋に落ちてスクープ横取り中止！`
        : npc.spec.role === 'guard' || npc.spec.role === 'warden'
          ? `【禁断の恋】${npc.spec.name}が秘密の恋文でメロメロに♡`
          : `【獄中ロマンス】${npc.spec.name}と秘密の恋文を交換♡`;
  let hEn =
    npc.spec.role === 'director'
      ? `[UR EXCLUSIVE!!] ${npc.spec.nameEn} melted over your secret love letter ♡!!`
      : npc.spec.role === 'rival_paparazzi'
        ? `[SR RIVAL CHARMED ♡] ${npc.spec.nameEn} fell in love & dropped their camera!`
        : npc.spec.role === 'guard' || npc.spec.role === 'warden'
          ? `[FORBIDDEN LOVE] ${npc.spec.nameEn} swooned over your love letter ♡`
          : `[CELL ROMANCE] Secret love letter delivered to ${npc.spec.nameEn} ♡`;

  // Love Triangle Check
  let triangleTriggered = false;
  for (let j = 0; j < npcs.length; j++) {
    const c1 = npcs[j];
    if (c1.spec.id === npc.spec.id || c1.mood !== 'rendezvous') continue;
    if (Math.hypot(c1.x - npc.x, c1.z - npc.z) < 13.5) {
      const c2 = npcs.find((o) => o.spec.id === c1.partnerId);
      if (c2) {
        const cx = (npc.x + c1.x + c2.x) / 3;
        const cz = (npc.z + c1.z + c2.z) / 3;
        for (const tri of [npc, c1, c2]) {
          tri.mood = 'triangle';
          tri.moodTimer = 18 + aromaExtra;
          tri.coupleAwarded = true;
          tri.liveSnapped = false;
          tri.triangleAnchorX = cx;
          tri.triangleAnchorZ = cz;
        }
        sink.spawnDialogue(
          cx,
          3.05,
          cz,
          '「えっ、私だけじゃなかったの!? 修羅場!!」',
          '"Wait—I wasn’t your only one?! DRAMA!!"',
          'bg-rose-100 text-rose-950 border-rose-500',
        );
        s.triangleCount += 1;
        s.shurabaChainCount += 1;
        s.shurabaChainTimer = 18.0;
        const shurabaMult = Math.min(4, s.shurabaChainCount);
        pts += 480 * shurabaMult;
        alignDelta = +18;
        majorFlash = true;
        triangleTriggered = true;
        unlockedCard = unlockedCard ?? 'love_triangle';
        s.shakeTimer = 0.38;
        s.cameraTrauma = Math.max(s.cameraTrauma, 0.72);
        gameAudio.playLevelUpStinger();
        sink.spawnBurst(cx, 1.9, cz, '#f43f5e', 30);
        sink.spawnBurst(cx, 2.2, cz, '#facc15', 18);
        if (pools && roguePerks.includes('slapstick_mayhem')) {
          pools.bananaTraps.push({
            id: s.nextLureId++,
            x: cx,
            z: cz,
            timer: 22.0,
          });
          dirty.bananasDirty = true;
        }
        const snsTri = buildReiwaSnsComment('triangle', lang);
        s.viralLikes += snsTri.likesDelta * shurabaMult;
        s.viralTrendTag = snsTri.tag;
        sink.onLiveComment(snsTri.text, 'romance');
        sink.onKimeKoma?.({
          title: isEn
            ? `LOVE TRIANGLE CHAIN ×${shurabaMult}!!`
            : `修羅場ドミノ連鎖 ×${shurabaMult}!!`,
          subtitle: isEn
            ? `${npc.spec.nameEn} crashed the secret rendezvous!!`
            : `${npc.spec.name}が密会現場に乱入！監獄が大炎上!!`,
          badge: `💔 ×${shurabaMult}`,
          tone: 'romance',
        });
        sink.onRelationEvent(
          npcDisplayName(npc.spec, lang),
          npcDisplayName(c1.spec, lang),
          'triangle',
        );
        hJa = `【SSR修羅場チェイン×${shurabaMult}!!】${npc.spec.name}が密会に乱入！禁断の三角関係勃発♡!!`;
        hEn = `[SSR SHURABA CHAIN ×${shurabaMult}!!] ${npc.spec.nameEn} crashed the rendezvous! Chaos +${480 * shurabaMult}!`;
        break;
      }
    }
  }

  // Couple Rendezvous Check
  if (!triangleTriggered) {
    for (let j = 0; j < npcs.length; j++) {
      const other = npcs[j];
      if (other.spec.id === npc.spec.id) continue;
      if (other.mood === 'charmed' && !npc.coupleAwarded && !other.partnerId) {
        if (Math.hypot(other.x - npc.x, other.z - npc.z) < 13.0) {
          npc.coupleAwarded = true;
          other.coupleAwarded = true;
          npc.mood = 'rendezvous';
          other.mood = 'rendezvous';
          npc.partnerId = other.spec.id;
          other.partnerId = npc.spec.id;
          npc.moodTimer = 18 + aromaExtra;
          other.moodTimer = 18 + aromaExtra;
          sink.spawnDialogue(
            (npc.x + other.x) * 0.5,
            3.0,
            (npc.z + other.z) * 0.5,
            '「ここだけの秘密だよ…♡」',
            '"Keep this between us... ♡"',
          );
          s.coupleCount += 1;
          sink.onBingoMark('rendezvous');
          const isDestined =
            (npc.spec.id === destinedPair.idA && other.spec.id === destinedPair.idB) ||
            (npc.spec.id === destinedPair.idB && other.spec.id === destinedPair.idA);
          if (isDestined) {
            s.destinedPairDone = true;
            pts = (pts + 280) * 2;
            // v9.6 Idea #6: Fated Pair 3D Pink/Gold Celebration Fireworks + 2.2s Photo Slow-Mo!
            s.slowMoTimer = Math.max(s.slowMoTimer, 2.2);
            const fmx = (npc.x + other.x) * 0.5;
            const fmz = (npc.z + other.z) * 0.5;
            gameAudio.playVictoryFanfare();
            sink.spawnBurst(fmx, 2.5, fmz, '#f472b6', 32);
            sink.spawnBurst(fmx, 3.0, fmz, '#facc15', 26);
            sink.spawnBurst(fmx, 2.2, fmz, '#fb7185', 22);
            sink.onLiveWipe?.({
              camLabel: isEn ? '🎆 FATED PAIR FIREWORKS!!' : '🎆 運命ペア成立・花火!!',
              caption: isEn
                ? `💘 ${npc.spec.nameEn} × ${other.spec.nameEn}! Snap [P] NOW!!`
                : `💘 ${npc.spec.name}×${other.spec.name}成立!! 今[P]で歴史的1枚を激写!!`,
              tone: 'gold',
            });
          } else {
            pts += 280;
          }
          alignDelta = +16;
          majorFlash = true;
          unlockedCard = unlockedCard ?? 'forbidden_rendezvous';
          gameAudio.playPowerupChime();
          sink.spawnBurst(
            (npc.x + other.x) * 0.5,
            1.8,
            (npc.z + other.z) * 0.5,
            '#fb7185',
            24,
          );
          sink.onRelationEvent(
            npcDisplayName(npc.spec, lang),
            npcDisplayName(other.spec, lang),
            'love',
          );
          const bothGuards =
            (npc.spec.role === 'guard' ||
              npc.spec.role === 'warden' ||
              npc.spec.role === 'director') &&
            (other.spec.role === 'guard' ||
              other.spec.role === 'warden' ||
              other.spec.role === 'director');
          const bothInmates =
            npc.spec.role === 'boss_inmate' &&
            (other.spec.role === 'boss_inmate' || other.spec.role === 'informant');
          hJa = bothGuards
            ? `【一面激写】看守同士(${npc.spec.name}×${other.spec.name})が秘密の密会♡`
            : bothInmates
              ? `【一面激写】囚人同士(${npc.spec.name}×${other.spec.name})の禁断カップル誕生♡`
              : `【特大スクープ】${npc.spec.name}×${other.spec.name}の禁断密会を激写♡`;
          hEn = bothGuards
            ? `[FRONT PAGE] Secret Guard Romance (${npc.spec.nameEn} x ${other.spec.nameEn}) ♡`
            : bothInmates
              ? `[FRONT PAGE] Cellblock Couple (${npc.spec.nameEn} x ${other.spec.nameEn}) ♡`
              : `[MEGA SCOOP] ${npc.spec.nameEn} x ${other.spec.nameEn} Forbidden Rendezvous ♡`;
          break;
        }
      }
    }
  }

  const rumorBonus = Math.max(0, (s.rumorChainCount - 1) * 60);
  const cupidChainBonus = Math.max(0, (s.cupidChainCount - 1) * 35);
  if (s.rumorChainCount >= 3 && !s.rumorCardAwarded && !unlockedCard) {
    s.rumorCardAwarded = true;
    unlockedCard = 'rumor_domino_chain';
    majorFlash = true;
  }
  const auraMult = s.pheromoneAuraTimer > 0 ? 1.3 : 1.0;
  sink.awardScoop(
    Math.round((pts + rumorBonus + cupidChainBonus + doorConfessBonus) * auraMult),
    hJa,
    hEn,
    'romance',
    {
    alignmentDelta: alignDelta,
    majorFlash,
    cardId: unlockedCard,
  });
  if (s.romanceCount >= 4 && !s.fanClubActive) {
    s.fanClubActive = true;
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(s.px, 2.5, s.pz, '#f472b6', 28);
    sink.awardScoop(
      320,
      '【💖看守公認ファンクラブ結成!!】恋文4発達成！以降すべての恋愛スクープ+25%♡',
      '[💖OFFICIAL GUARD FAN CLUB!!] 4+ Romances! All Romance scoops +25% ♡',
      'romance',
      {
        majorFlash: true,
        cardId: 'guard_fan_club',
        countsCombo: false,
        popupPos: [s.px, 2.8, s.pz],
        popupSuffix: '💖FAN+25%',
      },
    );
  }
  sink.checkStageMissionComplete();
}
