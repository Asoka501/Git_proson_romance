/**
 * Milestone 0 / Sprint 0.1 — Item #11
 * Active Gadget Traps, Projectiles & Security Laser Gate Simulation.
 * Paper planes mutate their Three.js Group refs directly (zero 60fps React re-renders).
 */
import type * as THREE from 'three';
import type {
  DirectiveCardId,
  Lang,
  StageDefinition,
  UpgradeLevels,
  WallBox,
} from '../types';
import {gameAudio} from '../utils/helper';
import type {
  GadgetEntityPools,
  RuntimeNpc,
  SimEventSink,
  SimRuntime,
  VisualDirtyFlags,
} from './simTypes';
import {isFriendlyNpcRole, pointToSegmentDist} from './spatialMath';

export function stepGadgetEntitiesAndLasers(params: {
  dt: number;
  elapsedTime: number;
  s: SimRuntime;
  stage: StageDefinition;
  extraWalls?: WallBox[];
  npcs: RuntimeNpc[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  planeRefsMap: Map<number, THREE.Group>;
  playerInSmoke: boolean;
  activeDirective: DirectiveCardId | null;
  upgrades: UpgradeLevels;
  lang: Lang;
  sink: SimEventSink;
}): void {
  const {
    dt,
    elapsedTime,
    s,
    stage,
    extraWalls,
    npcs,
    pools,
    dirty,
    planeRefsMap,
    playerInSmoke,
    activeDirective,
    upgrades,
    lang,
    sink,
  } = params;
  const isEn = lang === 'en';

  // 1. Snack Lures
  for (let i = pools.lures.length - 1; i >= 0; i--) {
    pools.lures[i].timer -= dt;
    if (pools.lures[i].timer <= 0) {
      pools.lures.splice(i, 1);
      dirty.luresDirty = true;
    }
  }

  // 2. Banana Peel Traps
  for (let ti = pools.bananaTraps.length - 1; ti >= 0; ti--) {
    const trap = pools.bananaTraps[ti];
    trap.timer -= dt;
    let tripped = false;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.mood === 'stunned' || isFriendlyNpcRole(npc.spec.role)) continue;
      if (npc.trait === 'neat_freak') continue;
      if (Math.hypot(npc.x - trap.x, npc.z - trap.z) < 1.15) {
        tripped = true;
        const isBot = npc.spec.role === 'clean_bot';
        npc.mood = 'stunned';
        npc.moodTimer = isBot ? 13 : npc.trait === 'sprinter' ? 16 : 11;
        npc.detectGauge = 0;
        npc.partnerId = null;
        // Dedicated NPC Reaction #2: Slapstick Banana Wipeout Airborne Flip -> Butt Crash!
        npc.reactionKind = 'banana_wipeout';
        npc.reactionDuration = 1.35;
        npc.reactionTimer = 1.35;
        s.cameraPunch = Math.max(s.cameraPunch, 0.34);
        s.cameraTrauma = Math.max(s.cameraTrauma, 0.45);
        if (!npc.hatDetached && !isBot) {
          npc.hatDetached = true;
          sink.spawnFlyingProp({
            kind:
              npc.spec.role === 'director'
                ? 'director_cap'
                : npc.spec.role === 'warden'
                  ? 'warden_cap'
                  : 'guard_cap',
            x: npc.x,
            y: 2.02 * npc.spec.heightScale,
            z: npc.z,
            power: 1.15,
          });
        }
        dirty.moodsDirty = true;
        sink.onCastMetric(npc.spec.role, 'slips');
        if (isBot) {
          gameAudio.playRobotShort();
          sink.spawnBurst(npc.x, 1.4, npc.z, '#22d3ee', 24);
          sink.spawnBurst(npc.x, 1.5, npc.z, '#facc15', 16);
          sink.spawnDialogue(
            npc.x,
            2.5,
            npc.z,
            '「バチバチッ⚡🤖 バナナ検知エラー!! 大回転ショート!!」',
            '"BZZZT ⚡🤖 BANANA OVERLOAD!! SYSTEM SPINNING!!"',
            'bg-cyan-100 text-stone-950 border-yellow-500',
          );
        } else if (npc.spec.role === 'director') {
          gameAudio.playBananaSlip();
          sink.spawnBurst(npc.x, 1.3, npc.z, '#f472b6', 22);
          sink.spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「きゃっ😳!! 今のは誰にも見られてないわよねっ!?」',
            '"EEK 😳!! NOBODY SAW THE DIRECTOR SLIP, RIGHT?!"',
            'bg-pink-100 text-rose-950 border-rose-500',
          );
        } else {
          gameAudio.playBananaSlip();
          sink.spawnBurst(npc.x, 1.3, npc.z, '#fde047', 18);
          sink.spawnDialogue(
            npc.x,
            2.8,
            npc.z,
            '「うわっバナナァァ!! ズルッ!!」',
            '"WHOA—BANANA PEEL!! WHOOPS!!"',
            'bg-yellow-100 text-stone-950 border-yellow-500',
          );
        }
        sink.onAchievementEvent('banana_slip');
        sink.onCareerDelta({totalBananaSlips: 1});
        sink.onBingoMark('slip_trap');
        sink.awardScoop(
          isBot ? 260 : activeDirective === 'banana_jackpot' ? 500 : 190,
          isBot
            ? `【🤖⚡ロボ大回転ショート!!】${npc.spec.name}がバナナを踏んで感電スピン大暴走!!`
            : `【🍌ズッコケ激写】${npc.spec.name}がバナナの皮で見事に大転倒!!`,
          isBot
            ? `[🤖⚡BOT SHORT-CIRCUIT!!] ${npc.spec.nameEn} slipped on a banana & spun out in sparks!!`
            : `[🍌SLAPSTICK SLIP] ${npc.spec.nameEn} slipped hard on your banana peel!!`,
          'bribe',
          {
            majorFlash: true,
            cardId: isBot ? 'sweeper_bot_short' : undefined,
            popupPos: [npc.x, 2.4, npc.z],
            popupSuffix: isBot ? '🤖⚡' : '🍌💥',
          },
        );
        break;
      }
    }
    if (tripped || trap.timer <= 0) {
      pools.bananaTraps.splice(ti, 1);
      dirty.bananasDirty = true;
    }
  }

  // 3. Decoys & Holograms
  for (let di = pools.decoys.length - 1; di >= 0; di--) {
    pools.decoys[di].timer -= dt;
    if (pools.decoys[di].timer <= 0) {
      pools.decoys.splice(di, 1);
      dirty.decoysDirty = true;
    }
  }
  for (let hi = pools.holos.length - 1; hi >= 0; hi--) {
    pools.holos[hi].timer -= dt;
    if (pools.holos[hi].timer <= 0) {
      pools.holos.splice(hi, 1);
      dirty.holosDirty = true;
    }
  }

  // 4. Wax Slick Pools
  for (let wi = pools.waxPools.length - 1; wi >= 0; wi--) {
    const wax = pools.waxPools[wi];
    wax.timer -= dt;
    let wipedByBot = false;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.mood === 'stunned' || npc.spec.role === 'informant') continue;
      if (Math.hypot(npc.x - wax.x, npc.z - wax.z) < 2.65) {
        if (npc.spec.role === 'clean_bot') {
          wipedByBot = true;
          sink.spawnBurst(wax.x, 0.5, wax.z, '#38bdf8', 12);
          sink.spawnDialogue(
            npc.x,
            2.3,
            npc.z,
            '「ピピッ🤖 ワックス自動清掃完了！」',
            '"BEEP 🤖 WAX AUTOMATICALLY WIPED!"',
            'bg-cyan-100 text-slate-950 border-cyan-400',
          );
          break;
        }
        npc.mood = 'stunned';
        npc.moodTimer = 7.5;
        npc.detectGauge = 0;
        npc.partnerId = null;
        npc.reactionKind = 'banana_wipeout';
        npc.reactionDuration = 1.35;
        npc.reactionTimer = 1.35;
        s.cameraPunch = Math.max(s.cameraPunch, 0.3);
        s.cameraTrauma = Math.max(s.cameraTrauma, 0.4);
        if (!npc.hatDetached) {
          npc.hatDetached = true;
          sink.spawnFlyingProp({
            kind:
              npc.spec.role === 'director'
                ? 'director_cap'
                : npc.spec.role === 'warden'
                  ? 'warden_cap'
                  : 'guard_cap',
            x: npc.x,
            y: 2.02 * npc.spec.heightScale,
            z: npc.z,
            power: 1.05,
          });
        }
        dirty.moodsDirty = true;
        gameAudio.playBananaSlip();
        sink.spawnBurst(npc.x, 1.1, npc.z, '#67e8f9', 16);
        sink.spawnDialogue(
          npc.x,
          2.8,
          npc.z,
          '「ツルッツルだぁぁ!! ワックス誰が塗った!?」',
          '"WHO WAXED THIS FLOOR?! WOOAAHH!!"',
          'bg-cyan-100 text-stone-950 border-cyan-500',
        );
        sink.onBingoMark('slip_trap');
        sink.awardScoop(
          170,
          `【🧹ワックス大滑走!!】${npc.spec.name}がピカピカ床で見事にスリップ!!`,
          `[🧹WAX WIPEOUT!!] ${npc.spec.nameEn} slid right across your freshly waxed floor!!`,
          'bribe',
          {
            majorFlash: true,
            cardId: 'wax_wipeout',
            popupPos: [npc.x, 2.4, npc.z],
            popupSuffix: '🧹💥',
          },
        );
      }
    }
    if (wipedByBot || wax.timer <= 0) {
      pools.waxPools.splice(wi, 1);
      dirty.waxDirty = true;
    }
  }

  // 5. Delayed Remote Firecrackers
  for (let fi = pools.firecrackers.length - 1; fi >= 0; fi--) {
    const fc = pools.firecrackers[fi];
    fc.timer -= dt;
    if (fc.timer <= 0) {
      pools.firecrackers.splice(fi, 1);
      dirty.firecrackersDirty = true;
      gameAudio.playFirecrackerPop();
      sink.onHapticPulse([30, 20, 30]);
      if (Math.hypot(s.chickenX - fc.x, s.chickenZ - fc.z) < 12.0) {
        s.chickenPanicTimer = 7.0;
        const ang = Math.atan2(s.chickenZ - fc.z, s.chickenX - fc.x);
        s.chickenDirX = Math.cos(ang);
        s.chickenDirZ = Math.sin(ang);
        gameAudio.playChickenCluck();
      }
      s.shakeTimer = Math.max(s.shakeTimer, 0.24);
      sink.spawnBurst(fc.x, 1.3, fc.z, '#ef4444', 20);
      sink.spawnBurst(fc.x, 1.6, fc.z, '#facc15', 18);
      sink.spawnBurst(fc.x, 1.8, fc.z, '#38bdf8', 14);
      let luredCnt = 0;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (
          n.spec.role === 'informant' ||
          n.spec.role === 'junior_reporter' ||
          n.spec.role === 'magician' ||
          n.mood === 'stunned' ||
          n.mood === 'triangle' ||
          n.mood === 'rendezvous'
        ) {
          continue;
        }
        if (Math.hypot(n.x - fc.x, n.z - fc.z) < 13.5) {
          n.mood = 'lured';
          n.lureTargetX = fc.x + (Math.random() - 0.5) * 1.6;
          n.lureTargetZ = fc.z + (Math.random() - 0.5) * 1.6;
          n.detectGauge = 0;
          n.rotY = Math.atan2(fc.x - n.x, fc.z - n.z) + Math.PI;
          dirty.moodsDirty = true;
          luredCnt++;
        }
      }
      if (luredCnt > 0) {
        sink.awardScoop(
          110 + luredCnt * 25,
          `【🧨リモコン爆竹炸裂!!】紙吹雪ドッキリで${luredCnt}人の視線を完全陽動!!`,
          `[🧨FIRECRACKER BLAST!!] Diverted ${luredCnt} guards with confetti chaos!!`,
          'bribe',
          {
            majorFlash: luredCnt >= 2,
            cardId: luredCnt >= 2 ? 'firecracker_chaos' : undefined,
            popupPos: [fc.x, 2.4, fc.z],
            popupSuffix: '🧨BOOM!',
          },
        );
      }
    }
  }

  // 6. Flying Love-Letter Paper Planes (direct ref mutation — zero per-frame React re-render!)
  for (let pi = pools.paperPlanes.length - 1; pi >= 0; pi--) {
    const pl = pools.paperPlanes[pi];
    pl.life -= dt;
    pl.x += pl.vx * dt;
    pl.z += pl.vz * dt;
    let hitDone = false;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (
        n.spec.role === 'informant' ||
        n.spec.role === 'junior_reporter' ||
        n.spec.role === 'radio_dj' ||
        n.mood === 'stunned'
      ) {
        continue;
      }
      if (Math.hypot(n.x - pl.x, n.z - pl.z) < 1.35) {
        hitDone = true;
        n.mood = 'charmed';
        n.moodTimer = 18 + upgrades.sweet_aroma * 3;
        n.detectGauge = 0;
        dirty.moodsDirty = true;
        s.romanceCount += 1;
        sink.onCareerDelta({totalRomances: 1});
        sink.onAchievementEvent('paper_sniper');
        if (n.spec.role === 'director') s.directorHit = true;
        gameAudio.playConfirmSelect();
        sink.spawnBurst(n.x, 1.9, n.z, '#f472b6', 18);
        sink.spawnDialogue(
          n.x,
          2.95,
          n.z,
          '「わっ空から紙飛行機の恋文が…♡」',
          '"A flying paper-plane love letter?! ♡"',
        );
        sink.awardScoop(
          210,
          `【✈️遠距離恋文命中♡】${n.spec.name}にペーパープレーンが華麗に直撃メロメロ!!`,
          `[✈️PAPER PLANE HIT ♡] Long-range love letter charmed ${n.spec.nameEn} from afar!!`,
          'romance',
          {
            alignmentDelta: +10,
            majorFlash: n.spec.role === 'director',
            cardId: n.spec.role === 'director' ? 'director_scandal' : undefined,
            popupPos: [n.x, 2.5, n.z],
            popupSuffix: '✈️♡',
          },
        );
        sink.checkStageMissionComplete();
        break;
      }
    }
    const hitSolidWall =
      stage.walls.some(
        (w) =>
          w.kind !== 'bars' &&
          w.kind !== 'table' &&
          w.kind !== 'desk' &&
          Math.abs(pl.x - w.x) < w.w * 0.5 + 0.25 &&
          Math.abs(pl.z - w.z) < w.d * 0.5 + 0.25,
      ) ||
      Boolean(
        extraWalls &&
          extraWalls.some(
            (ew) =>
              Math.abs(pl.x - ew.x) < ew.w * 0.5 + 0.25 &&
              Math.abs(pl.z - ew.z) < ew.d * 0.5 + 0.25,
          ),
      );
    if (
      hitDone ||
      hitSolidWall ||
      pl.life <= 0 ||
      Math.abs(pl.x) > stage.arenaHalfSize ||
      Math.abs(pl.z) > stage.arenaHalfSize
    ) {
      pools.paperPlanes.splice(pi, 1);
      dirty.paperPlanesDirty = true;
    } else {
      const pGrp = planeRefsMap.get(pl.id);
      if (pGrp) pGrp.position.set(pl.x, 1.38, pl.z);
    }
  }

  // 7. Rose Smoke Clouds
  for (let si = pools.smokeClouds.length - 1; si >= 0; si--) {
    pools.smokeClouds[si].timer -= dt;
    if (pools.smokeClouds[si].timer <= 0) {
      pools.smokeClouds.splice(si, 1);
      dirty.smokesDirty = true;
    }
  }

  // 8. Whoopee Cushion Traps
  for (let wi = pools.whoopees.length - 1; wi >= 0; wi--) {
    const wh = pools.whoopees[wi];
    wh.timer -= dt;
    let stepped = false;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.mood === 'stunned' || isFriendlyNpcRole(npc.spec.role)) continue;
      if (Math.hypot(npc.x - wh.x, npc.z - wh.z) < 1.2) {
        stepped = true;
        npc.mood = 'stunned';
        npc.moodTimer = 10.0;
        npc.detectGauge = 0;
        dirty.moodsDirty = true;
        gameAudio.playWhoopeeFart();
        sink.spawnBurst(npc.x, 1.3, npc.z, '#f43f5e', 20);
        sink.spawnDialogue(
          npc.x,
          2.9,
          npc.z,
          '「ブッ!!😳 ち、違う!! 今の音は靴が鳴っただけだっ!!💨」',
          '"PFFFT!! 😳 I-IT WAS MY SHOES, I SWEAR!! 💨"',
          'bg-pink-100 text-rose-950 border-rose-500',
        );
        sink.awardScoop(
          240,
          `【💨ブーブークッション大赤面!!】${npc.spec.name}が爆音オナラ罠を踏んで10秒硬直!!`,
          `[💨WHOOPEE BLUSH!!] ${npc.spec.nameEn} stepped on your fart trap & froze in shock!!`,
          'bribe',
          {
            majorFlash: true,
            cardId: 'whoopee_embarrassment',
            popupPos: [npc.x, 2.5, npc.z],
            popupSuffix: '💨😳!',
          },
        );
        break;
      }
    }
    if (stepped || wh.timer <= 0) {
      pools.whoopees.splice(wi, 1);
      dirty.whoopeesDirty = true;
    }
  }

  // 9. Mini Disco Balls
  for (let di = pools.discoBalls.length - 1; di >= 0; di--) {
    const db = pools.discoBalls[di];
    db.timer -= dt;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (
        npc.mood === 'stunned' ||
        npc.mood === 'dancing' ||
        isFriendlyNpcRole(npc.spec.role)
      ) {
        continue;
      }
      if (Math.hypot(npc.x - db.x, npc.z - db.z) < 6.5) {
        npc.mood = 'dancing';
        npc.moodTimer = 8.5;
        npc.detectGauge = 0;
        dirty.moodsDirty = true;
        sink.spawnBurst(npc.x, 1.8, npc.z, '#c084fc', 12);
      }
    }
    if (db.timer <= 0) {
      pools.discoBalls.splice(di, 1);
      dirty.discoBallsDirty = true;
    }
  }

  // 10. Heart Bubble Machine Zones
  for (let bi = pools.bubbleZones.length - 1; bi >= 0; bi--) {
    const bz = pools.bubbleZones[bi];
    bz.timer -= dt;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (
        npc.mood === 'stunned' ||
        npc.mood === 'charmed' ||
        npc.mood === 'rendezvous' ||
        npc.mood === 'triangle' ||
        isFriendlyNpcRole(npc.spec.role) ||
        npc.spec.role === 'clean_bot'
      ) {
        continue;
      }
      if (Math.hypot(npc.x - bz.x, npc.z - bz.z) < 3.2) {
        npc.mood = 'charmed';
        npc.moodTimer = 14.0;
        npc.detectGauge = 0;
        dirty.moodsDirty = true;
        s.romanceCount += 1;
        gameAudio.playBubblePop();
        sink.spawnBurst(npc.x, 1.8, npc.z, '#f472b6', 16);
        sink.spawnDialogue(
          npc.x,
          2.85,
          npc.z,
          '「ふわふわハートの泡にうっとり…🫧♡」',
          '"Floating pink heart bubbles... I’m in love 🫧♡"',
          'bg-pink-100 text-rose-950 border-pink-400',
        );
        sink.awardScoop(
          160,
          `【🫧ハート泡フィーバー♡】${npc.spec.name}がシャボン玉に触れてメロメロ陥落!!`,
          `[🫧HEART BUBBLE CHARM ♡] ${npc.spec.nameEn} wandered into the pink bubbles & fell in love!!`,
          'romance',
          {
            alignmentDelta: +10,
            majorFlash: true,
            cardId: 'heart_bubble_fever',
            popupPos: [npc.x, 2.4, npc.z],
            popupSuffix: '🫧♡',
          },
        );
      }
    }
    if (bz.timer <= 0) {
      pools.bubbleZones.splice(bi, 1);
      dirty.bubblesDirty = true;
    }
  }

  // 11. Security Laser Gates (Elevation-Aware + Permanently Disabled after Security Control Room Override!)
  if (
    stage.lasers &&
    stage.lasers.length > 0 &&
    !s.controlRoomOverridden &&
    s.py < 1.32 &&
    s.blackoutTimer <= 0 &&
    s.hackTimer <= 0 &&
    s.secretGateTimer <= 0 &&
    s.springHopTimer <= 0 &&
    s.cloakTimer <= 0 &&
    s.mirrorShieldTimer <= 0 &&
    s.comedyDisguise !== 'astronaut' &&
    !s.isHiding &&
    !playerInSmoke &&
    s.laserHitCooldown <= 0
  ) {
    for (let i = 0; i < stage.lasers.length; i++) {
      const las = stage.lasers[i];
      const cyclePos = ((elapsedTime + las.phase) % las.period) / las.period;
      if (cyclePos >= 0.58) continue;
      if (pointToSegmentDist(s.px, s.pz, las.x1, las.z1, las.x2, las.z2) < 0.65) {
        s.laserHitCooldown = 2.6;
        s.shakeTimer = 0.28;
        s.cameraTrauma = Math.max(s.cameraTrauma, 0.48);
        s.hitReactDuration = 0.44;
        s.hitReactTimer = 0.44;
        s.hitKnockbackVx = Math.sin(s.rotY) * 4.8;
        s.hitKnockbackVz = Math.cos(s.rotY) * 4.8;
        s.wantedLevel = Math.min(5, s.wantedLevel + 1);
        s.everAlerted = true;
        gameAudio.playWhistleBlast();
        sink.onDamageFlash();
        sink.spawnBurst(s.px, 1.3, s.pz, '#ff1e56', 18);
        sink.spawnPopup(
          s.px,
          2.3,
          s.pz,
          isEn ? '⚡ LASER TRIPPED!' : '⚡ レーザー警報!',
          'text-red-100 bg-red-600 border-yellow-200',
        );
        s.lastHeadline = isEn
          ? '[LASER ALARM ⚡] Tripped the red security beam! Use Blackout or time your dash!'
          : '【レーザー警報⚡】赤外線センサーに接触！停電ブレーカーか消灯タイミングで突破せよ！';
        s.lastHeadlineTone = 'alert';
        break;
      }
    }
  }
}
