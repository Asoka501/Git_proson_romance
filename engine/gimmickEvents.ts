/**
 * Milestone 0 / Sprint 0.1 — Item #15
 * Stage Timers, Mid-Stage Weather Shift, Bell Clock, Secret Star Switch,
 * Aerial Press Drone Supply Drop, Shutter Duel QTE, Coffee Break Gossip,
 * 15 Midnight Happenings, Pickups & Goal Completion Sequence.
 */
import type * as THREE from 'three';
import {buildMvpInterview} from '../scoopAlbum';
import type {Lang, NpcSpec, PlayMode, StageDefinition} from '../types';
import {gameAudio} from '../utils/helper';
import {FEEL_TUNING} from './feelTuning';
import type {NormalizedFrameInput} from './inputFrame';
import {
  getFloorEscapeScoop,
  getGoalCaptureRadius,
  isFinalWinCondition,
  isSurvivalScoreMode,
} from './scoreRules';
import type {
  GadgetEntityPools,
  RuntimeDog,
  RuntimeNpc,
  SimEventSink,
  SimRuntime,
  VisualDirtyFlags,
} from './simTypes';
import {isBlockedByWalls, isFriendlyNpcRole} from './spatialMath';

export function stepBuffAndCooldownTimers(params: {
  dt: number;
  s: SimRuntime;
  stage: StageDefinition;
  npcs: RuntimeNpc[];
  playMode: PlayMode;
  lang: Lang;
  isBlackoutVisual: boolean;
  breakerReadyVisual: boolean;
  isBroadcastingVisual: boolean;
  micReadyVisual: boolean;
  ductReadyVisual: boolean;
  secretGateOpenVisual: boolean;
  sink: SimEventSink;
}): void {
  const {
    dt,
    s,
    stage,
    npcs,
    playMode,
    lang,
    isBlackoutVisual,
    breakerReadyVisual,
    isBroadcastingVisual,
    micReadyVisual,
    ductReadyVisual,
    secretGateOpenVisual,
    sink,
  } = params;
  const isEn = lang === 'en';

  if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
  if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
  if (s.actionAnimTimer > 0) {
    s.actionAnimTimer = Math.max(0, s.actionAnimTimer - dt);
    if (s.actionAnimTimer <= 0) s.actionStyle = 'none';
  }
  if (s.meleeComboResetTimer > 0) {
    s.meleeComboResetTimer = Math.max(0, s.meleeComboResetTimer - dt);
    if (s.meleeComboResetTimer <= 0) s.meleeComboStep = 0;
  }
  if (s.galaFiestaTimer > 0) {
    s.galaFiestaTimer = Math.max(0, s.galaFiestaTimer - dt);
    if (Math.random() < 0.14) {
      sink.spawnBurst(
        s.px + (Math.random() - 0.5) * 6.5,
        2.6,
        s.pz + (Math.random() - 0.5) * 6.5,
        Math.random() > 0.5 ? '#f472b6' : '#fde047',
        3,
      );
    }
  }
  if (s.djHypeTimer > 0) s.djHypeTimer = Math.max(0, s.djHypeTimer - dt);

  if (s.comedyDisguiseTimer > 0) {
    s.comedyDisguiseTimer = Math.max(0, s.comedyDisguiseTimer - dt);
    if (s.comedyDisguiseTimer <= 0 && s.comedyDisguise !== 'none') {
      s.comedyDisguise = 'none';
      sink.setComedyDisguiseVisual('none');
    }
  }
  if (s.comboTimer > 0) {
    const comboDecay = s.djHypeTimer > 0 ? 0.5 : 1.0;
    s.comboTimer = Math.max(0, s.comboTimer - dt * comboDecay);
    if (s.comboTimer <= 0) s.comboCount = 0;
  }
  if (s.blackoutTimer > 0) {
    s.blackoutTimer = Math.max(0, s.blackoutTimer - dt);
    if (s.blackoutTimer <= 0 && isBlackoutVisual) {
      sink.setIsBlackoutVisual(false);
      sink.onBlackoutVisualChange(false);
    }
  }
  if (s.breakerCooldown > 0) {
    s.breakerCooldown = Math.max(0, s.breakerCooldown - dt);
    if (s.breakerCooldown <= 0 && !breakerReadyVisual) {
      sink.setBreakerReadyVisual(true);
    }
  }
  if (s.broadcastTimer > 0) {
    s.broadcastTimer = Math.max(0, s.broadcastTimer - dt);
    if (s.broadcastTimer <= 0 && isBroadcastingVisual) {
      sink.setIsBroadcastingVisual(false);
    }
  }
  if (s.micCooldown > 0) {
    s.micCooldown = Math.max(0, s.micCooldown - dt);
    if (s.micCooldown <= 0 && !micReadyVisual) {
      sink.setMicReadyVisual(true);
    }
  }
  if (s.ductCooldown > 0) {
    s.ductCooldown = Math.max(0, s.ductCooldown - dt);
    if (s.ductCooldown <= 0 && !ductReadyVisual) {
      sink.setDuctReadyVisual(true);
    }
  }
  if (s.tunnelCooldown > 0) s.tunnelCooldown = Math.max(0, s.tunnelCooldown - dt);
  if (s.flashCooldown > 0) s.flashCooldown = Math.max(0, s.flashCooldown - dt);
  if (s.laserHitCooldown > 0) s.laserHitCooldown = Math.max(0, s.laserHitCooldown - dt);
  if (s.luckyCatTimer > 0) s.luckyCatTimer = Math.max(0, s.luckyCatTimer - dt);
  if (s.goldenTimeCooldown > 0) s.goldenTimeCooldown = Math.max(0, s.goldenTimeCooldown - dt);
  if (s.goldenTimeTimer > 0) s.goldenTimeTimer = Math.max(0, s.goldenTimeTimer - dt);
  if (s.cloakTimer > 0) s.cloakTimer = Math.max(0, s.cloakTimer - dt);
  if (s.mirrorShieldTimer > 0) s.mirrorShieldTimer = Math.max(0, s.mirrorShieldTimer - dt);
  if (s.poseCooldown > 0) s.poseCooldown = Math.max(0, s.poseCooldown - dt);
  if (s.hackTimer > 0) s.hackTimer = Math.max(0, s.hackTimer - dt);
  if (s.rollCooldown > 0) s.rollCooldown = Math.max(0, s.rollCooldown - dt);
  if (s.whistleCooldown > 0) s.whistleCooldown = Math.max(0, s.whistleCooldown - dt);
  if (s.pianoCooldown > 0) s.pianoCooldown = Math.max(0, s.pianoCooldown - dt);
  if (s.slowMoTimer > 0) s.slowMoTimer = Math.max(0, s.slowMoTimer - dt);
  if (s.shutterTimer > 0) s.shutterTimer = Math.max(0, s.shutterTimer - dt);
  if (s.gimmickCooldown > 0) s.gimmickCooldown = Math.max(0, s.gimmickCooldown - dt);
  if (s.binoWideTimer > 0) s.binoWideTimer = Math.max(0, s.binoWideTimer - dt);
  if (s.tvLiveTimer > 0) s.tvLiveTimer = Math.max(0, s.tvLiveTimer - dt);
  if (s.poetBuffTimer > 0) s.poetBuffTimer = Math.max(0, s.poetBuffTimer - dt);
  if (s.rumorChainTimer > 0) {
    s.rumorChainTimer = Math.max(0, s.rumorChainTimer - dt);
    if (s.rumorChainTimer <= 0) s.rumorChainCount = 0;
  }
  if (s.chaosCarnivalTimer > 0) {
    s.chaosCarnivalTimer = Math.max(0, s.chaosCarnivalTimer - dt);
    if (Math.random() < 0.16) {
      sink.spawnBurst(
        s.px + (Math.random() - 0.5) * 5,
        2.6,
        s.pz + (Math.random() - 0.5) * 5,
        Math.random() > 0.5 ? '#f472b6' : '#facc15',
        3,
      );
    }
  }
  if (s.standoffCooldown > 0) s.standoffCooldown = Math.max(0, s.standoffCooldown - dt);
  if (s.boxCoffeeCooldown > 0) s.boxCoffeeCooldown = Math.max(0, s.boxCoffeeCooldown - dt);
  if (s.horsePetCooldown > 0) s.horsePetCooldown = Math.max(0, s.horsePetCooldown - dt);
  if (s.catPetCooldown > 0) s.catPetCooldown = Math.max(0, s.catPetCooldown - dt);
  if (s.secretGateTimer > 0) {
    s.secretGateTimer = Math.max(0, s.secretGateTimer - dt);
    if (s.secretGateTimer <= 0 && secretGateOpenVisual) {
      sink.setSecretGateOpenVisual(false);
    }
  }
  if (s.disguiseTimer > 0) {
    s.disguiseTimer = Math.max(0, s.disguiseTimer - dt);
    if (s.disguiseTimer <= 0 && s.disguiseRank !== 0) {
      s.disguiseRank = 0;
      sink.setDisguiseRankVisual(0);
    }
  }
  if (s.batonTimer > 0) {
    s.batonTimer = Math.max(0, s.batonTimer - dt);
    if (s.batonTimer <= 0) sink.setHasBatonVisual(false);
  }
  if (s.speedBoostTimer > 0) s.speedBoostTimer = Math.max(0, s.speedBoostTimer - dt);

  if (s.wantedLevel > 0) {
    s.wantedDecayTimer += dt;
    if (s.wantedDecayTimer >= 22) {
      s.wantedDecayTimer = 0;
      s.wantedLevel = Math.max(0, s.wantedLevel - 1);
    }
  }

  // Low-Health Heartbeat Pulse
  if (
    s.lives === 1 &&
    !s.isHiding &&
    playMode !== 'free_chaos' &&
    playMode !== 'dojo' &&
    playMode !== 'paparazzi_safari'
  ) {
    s.heartbeatAccum += dt;
    if (s.heartbeatAccum >= 1.35) {
      s.heartbeatAccum = 0;
      gameAudio.playHeartbeatPulse();
    }
  } else {
    s.heartbeatAccum = 0;
  }

  // Mid-Stage Dynamic Weather Shift (disabled in Dojo & Action Gym for clean testing)
  if (
    !s.weatherShiftDone &&
    s.elapsedSec > 48 &&
    playMode !== 'dojo' &&
    playMode !== 'action_gym'
  ) {
    s.weatherShiftDone = true;
    s.speedBoostTimer = Math.max(s.speedBoostTimer, 6.0);
    gameAudio.playPowerupChime();
    sink.spawnBurst(s.px, 2.5, s.pz, '#38bdf8', 18);
    s.lastHeadline = isEn
      ? '[🌦️ WEATHER SHIFT!] Sudden midnight squall! Wind boosts your speed +24% for 6s!'
      : '【🌦️突発天候変化!!】深夜のスコール＆突風発生！追い風で移動速度+24%!!';
    s.lastHeadlineTone = 'goal';
  }

  // Giant Bell Clock Chime every 30s
  const hasBellClock = (stage.gimmicks ?? []).some((g) => g.kind === 'bell_clock');
  if (hasBellClock) {
    s.bellClockAccum += dt;
    if (s.bellClockAccum >= 30.0) {
      s.bellClockAccum = 0;
      gameAudio.playBroadcastChime();
      s.shakeTimer = Math.max(s.shakeTimer, 0.25);
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.mood === 'patrol' || n.mood === 'suspicious') {
          n.mood = 'stunned';
          n.moodTimer = 2.2;
          n.detectGauge = 0;
        }
      }
      sink.spawnPopup(
        0,
        2.8,
        0,
        isEn ? '🔔 GRAND BELL CHIME!' : '🔔 大時計の鐘・全員硬直!!',
        'text-amber-100 bg-amber-900 border-yellow-300',
      );
    }
  }
}

export function stepWorldEventsAndDrops(params: {
  dt: number;
  realDt: number;
  s: SimRuntime;
  stage: StageDefinition;
  extraWalls?: import('../types').WallBox[];
  onRefillFilm?: (count: number) => void;
  input: NormalizedFrameInput;
  npcs: RuntimeNpc[];
  dogs: RuntimeDog[];
  pools: GadgetEntityPools;
  dirty: VisualDirtyFlags;
  droneGroup: THREE.Group | null;
  crateGroup: THREE.Group | null;
  coffeeBreakVisual: boolean;
  playMode: PlayMode;
  extraAssist: boolean;
  lang: Lang;
  sink: SimEventSink;
}): void {
  const {
    dt,
    realDt,
    s,
    stage,
    extraWalls,
    onRefillFilm,
    input,
    npcs,
    dogs,
    pools,
    dirty,
    droneGroup,
    crateGroup,
    coffeeBreakVisual,
    playMode,
    extraAssist,
    lang,
    sink,
  } = params;
  const isEn = lang === 'en';

  // 1. Secret Star Floor Switch
  if (
    !s.isHiding &&
    s.secretGateTimer <= 0 &&
    Math.hypot(s.secretSwitchPos[0] - s.px, s.secretSwitchPos[1] - s.pz) <
      FEEL_TUNING.secretSwitchRadius
  ) {
    s.secretGateTimer = 14.0;
    s.speedBoostTimer = Math.max(s.speedBoostTimer, 6.0);
    sink.setSecretGateOpenVisual(true);
    gameAudio.playSecretSwitch();
    sink.spawnBurst(s.secretSwitchPos[0], 0.8, s.secretSwitchPos[1], '#34d399', 20);
    if (!s.secretSwitchScored) {
      s.secretSwitchScored = true;
      sink.awardScoop(
        120,
        '【⭐秘密スイッチ起動!!】隠しショートカット開放＆レーザー網14秒停止＆俊足UP!!',
        '[⭐SECRET SWITCH!!] Lasers disabled for 14s & Speed Boost activated!!',
        'justice',
        {
          countsCombo: false,
          popupPos: [s.secretSwitchPos[0], 2.0, s.secretSwitchPos[1]],
          popupSuffix: '⭐OPEN!',
        },
      );
    }
  }

  // 2. Aerial Press Drone Supply Drop (disabled in Dojo & Action Gym)
  if (playMode !== 'dojo' && playMode !== 'action_gym' && s.launchTimer <= 0) {
    const dd = s.droneDrop;
    if (!dd.active) {
      s.droneCooldown -= dt;
      if (s.droneCooldown <= 0) {
        s.droneCooldown = 28.0;
        dd.active = true;
        dd.phase = 'flying';
        dd.droneX = -stage.arenaHalfSize - 2;
        let cx = (Math.random() - 0.5) * 6.0;
        let cz = (Math.random() - 0.5) * stage.arenaHalfSize * 0.7;
        for (let attempt = 0; attempt < 8; attempt++) {
          if (!isBlockedByWalls(cx, cz, stage.walls, 0.95, extraWalls)) break;
          cx = (Math.random() - 0.5) * (stage.arenaHalfSize * 1.1);
          cz = (Math.random() - 0.5) * (stage.arenaHalfSize * 0.9);
        }
        dd.droneZ = cz;
        dd.crateX = cx;
        dd.crateZ = cz;
        dd.crateY = 6.0;
        gameAudio.playDroneDrop();
        dirty.droneDirty = true;
      }
    } else if (dd.phase === 'flying') {
      dd.droneX += 9.5 * dt;
      if (droneGroup) droneGroup.position.set(dd.droneX, 6.2, dd.droneZ);
      if (dd.droneX >= dd.crateX) {
        dd.phase = 'falling';
        dirty.droneDirty = true;
      }
    } else if (dd.phase === 'falling') {
      dd.droneX += 8.0 * dt;
      dd.crateY = Math.max(0.05, dd.crateY - 3.2 * dt);
      if (droneGroup) droneGroup.position.set(dd.droneX, 6.2, dd.droneZ);
      if (crateGroup) crateGroup.position.set(dd.crateX, dd.crateY, dd.crateZ);
      if (dd.crateY <= 0.08) {
        dd.phase = 'landed';
        sink.spawnBurst(dd.crateX, 0.7, dd.crateZ, '#facc15', 16);
        dirty.droneDirty = true;
      }
    } else if (
      dd.phase === 'landed' &&
      !s.isHiding &&
      s.py < 1.3 &&
      Math.hypot(dd.crateX - s.px, dd.crateZ - s.pz) < FEEL_TUNING.droneCrateRadius
    ) {
      dd.active = false;
      dirty.droneDirty = true;
      s.roses += 1;
      s.magnets += 1;
      s.megaphones += 1;
      s.firecrackers += 1;
      gameAudio.playLevelUpStinger();
      sink.spawnBurst(dd.crateX, 1.1, dd.crateZ, '#f472b6', 22);
      sink.onHapticPulse([30, 20, 30]);
      sink.onAchievementEvent('drone_hunter');
      sink.awardScoop(
        130,
        '【🎁怪盗ドローン補給便受取!!】バラ🌹・磁石🧲・愛メガホン📣・爆竹🧨を一挙補充!!',
        '[🎁DRONE SUPPLY CLAIMED!!] Restocked Rose 🌹, Magnet 🧲, Megaphone 📣 & Firecracker 🧨!!',
        'justice',
        {
          majorFlash: true,
          cardId: 'drone_supply_heist',
          countsCombo: false,
          popupPos: [dd.crateX, 2.0, dd.crateZ],
          popupSuffix: '🎁REFILL!',
        },
      );
    }
  }

  // 3. Rival Paparazzi Shutter Duel QTE
  if (s.duelActive) {
    s.duelTimer -= realDt;
    if (input.duelTapWin) {
      s.duelActive = false;
      s.duelTimer = 0;
      const rival = npcs.find((n) => n.spec.id === s.duelRivalId);
      if (rival) {
        rival.mood = 'stunned';
        rival.moodTimer = 11;
        rival.poachTimer = 0;
        dirty.moodsDirty = true;
        sink.spawnBurst(rival.x, 1.8, rival.z, '#fef08a', 24);
        sink.spawnDialogue(
          rival.x,
          2.95,
          rival.z,
          '「ぐわっシャッター速度で負けたァ!!」',
          '"GAH! YOUR SHUTTER WAS FASTER!!"',
          'bg-emerald-100 text-stone-950 border-emerald-500',
        );
      }
      gameAudio.playCameraShutter();
      sink.awardScoop(
        320,
        `【📸早押し決闘勝利!!】宿敵${s.duelRivalName}とのカメラ一騎打ちを制しネタを完全強奪!!`,
        `[📸DUEL WON!!] Out-snapped ${s.duelRivalName} in the shutter showdown! +320pt!!`,
        'justice',
        {
          majorFlash: true,
          cardId: 'shutter_duel_win',
          popupPos: [s.px, 2.6, s.pz],
          popupSuffix: '📸WIN!',
        },
      );
    } else if (s.duelTimer <= 0) {
      s.duelActive = false;
      s.stageScoop = Math.max(0, s.stageScoop - 120);
      gameAudio.playErrorBuzz();
      s.lastHeadline = isEn
        ? `[DUEL LOST] ${s.duelRivalName} snapped faster! -120pt!`
        : `【早押し敗北】${s.duelRivalName}に先を越された！-120pt！`;
      s.lastHeadlineTone = 'alert';
    }
  }

  // 4. Coffee Break Gossip Cycle (disabled in Action Gym)
  if (s.coffeeTimer > 0) {
    s.coffeeTimer = Math.max(0, s.coffeeTimer - dt);
    if (s.coffeeTimer <= 0 && coffeeBreakVisual) {
      sink.setCoffeeBreakVisual(false);
    }
  } else if (s.launchTimer <= 0 && playMode !== 'action_gym') {
    s.coffeeCooldown -= dt;
    if (s.coffeeCooldown <= 0) {
      s.coffeeCooldown = 26.0;
      s.coffeeTimer = 13.0;
      s.coffeeEavesdropped = false;
      sink.setCoffeeBreakVisual(true);
      const breakNpc = npcs.find(
        (n) =>
          (n.spec.role === 'guard' ||
            n.spec.role === 'warden' ||
            n.spec.role === 'director') &&
          n.mood === 'patrol',
      );
      if (breakNpc) {
        breakNpc.mood = 'lured';
        breakNpc.lureTargetX = stage.breakSpotPos[0];
        breakNpc.lureTargetZ = stage.breakSpotPos[1];
        dirty.moodsDirty = true;
        sink.spawnDialogue(
          stage.breakSpotPos[0],
          2.9,
          stage.breakSpotPos[1],
          '「ふぅ☕ 所長には内緒だけど、実は…」',
          '"*sip* ☕ Don’t tell the Director, but..."',
          'bg-amber-100 text-stone-950 border-pink-400',
        );
      }
    }
  }

  // 4b. Behind-Cover Secret Rendezvous Scandal Spot Event (物陰の秘密の密会スポット — Prime [P] Photo Target!)
  if (s.secretSpotActive) {
    s.secretSpotTimer = Math.max(0, s.secretSpotTimer - dt);
    if (Math.random() < 0.16) {
      sink.spawnBurst(
        s.secretSpotX + (Math.random() - 0.5) * 1.4,
        1.75,
        s.secretSpotZ + (Math.random() - 0.5) * 1.4,
        '#f472b6',
        2,
      );
    }
    if (s.secretSpotTimer <= 0) {
      s.secretSpotActive = false;
      s.secretSpotPairIds = null;
    }
  } else if (s.launchTimer <= 0 && playMode !== 'dojo') {
    s.secretSpotCooldown -= dt;
    if (s.secretSpotCooldown <= 0) {
      s.secretSpotCooldown = 28.0;
      const candidates = npcs.filter(
        (n) =>
          (n.mood === 'patrol' || n.mood === 'charmed') &&
          n.spec.role !== 'clean_bot',
      );
      if (candidates.length >= 2) {
        const a = candidates[0];
        const b = candidates[1];
        // Pick a tucked-away alcove spot right behind a cover locker/pillar/table!
        const cover =
          stage.walls.find(
            (w) =>
              w.kind === 'locker' || w.kind === 'pillar' || w.kind === 'crate',
          ) ?? stage.walls[0];
        const spotX = cover
          ? Math.max(
              -stage.arenaHalfSize + 2.4,
              Math.min(stage.arenaHalfSize - 2.4, cover.x + (cover.x >= 0 ? -2.0 : 2.0)),
            )
          : stage.breakSpotPos[0];
        const spotZ = cover
          ? Math.max(
              -stage.arenaHalfSize + 2.4,
              Math.min(stage.arenaHalfSize - 2.4, cover.z - 1.7),
            )
          : stage.breakSpotPos[1];

        s.secretSpotActive = true;
        s.secretSpotX = spotX;
        s.secretSpotZ = spotZ;
        s.secretSpotTimer = 18.0;
        s.secretSpotPairIds = [a.spec.id, b.spec.id];

        // Validate spot against solid walls & closed rooms so neither NPC ever clips inside a wall!
        const safeSpot =
          !isBlockedByWalls(spotX - 0.65, spotZ, stage.walls, 0.45, extraWalls) &&
          !isBlockedByWalls(spotX + 0.65, spotZ, stage.walls, 0.45, extraWalls);
        const fx = safeSpot ? spotX : stage.breakSpotPos[0];
        const fz = safeSpot ? spotZ : stage.breakSpotPos[1];
        s.secretSpotX = fx;
        s.secretSpotZ = fz;

        a.x = fx - 0.62;
        a.y = 0;
        a.vy = 0;
        a.z = fz;
        a.rotY = -Math.PI / 2;
        a.mood = 'rendezvous';
        a.moodTimer = 18.0;
        a.partnerId = b.spec.id;
        a.detectGauge = 0;

        b.x = fx + 0.62;
        b.y = 0;
        b.vy = 0;
        b.z = fz;
        b.rotY = Math.PI / 2;
        b.mood = 'rendezvous';
        b.moodTimer = 18.0;
        b.partnerId = a.spec.id;
        b.detectGauge = 0;

        dirty.moodsDirty = true;
        // Dedicated layered romance harp glissando for secret behind-cover rendezvous scandal
        gameAudio.playRomanceChime();
        sink.spawnBurst(spotX, 1.8, spotZ, '#f472b6', 16);
        sink.spawnDialogue(
          spotX,
          2.95,
          spotZ,
          '「しっ…物陰なら誰も見てないわ♡ 秘密の密会よ…💓」',
          '"Shh… nobody can see us behind cover ♡ Secret rendezvous… 💓"',
          'bg-pink-100 text-rose-950 border-pink-400',
        );
        s.lastHeadline = isEn
          ? '[💋 SECRET SPOT EVENT!!] Two guards snuck behind cover for a forbidden rendezvous! Snap them with [P]!!'
          : '【💋物陰スキャンダル発生!!】物陰で秘密の密会が始まった！[P]カメラで決定的瞬間を激写せよ!!';
        s.lastHeadlineTone = 'romance';
      }
    }
  }

  // 5. 15 Midnight Dynamic Happenings (disabled in Action Gym for deterministic testing)
  if (s.happeningTimer > 0) {
    s.happeningTimer = Math.max(0, s.happeningTimer - dt);
    if (s.happeningTimer <= 0) {
      s.activeHappening = '';
      s.vipBonusActive = false;
      s.eventRomanceBonus = false;
      s.eventSnapBonus = false;
    }
  } else if (s.launchTimer <= 0 && playMode !== 'action_gym') {
    s.happeningCooldown -= dt;
    if (s.happeningCooldown <= 0) {
      s.happeningCooldown = 32.0;
      triggerRandomMidnightHappening(s, stage, npcs, dogs, pools, dirty, isEn, sink);
    }
  }

  // 5b. Wave 2 #5: Chief Editor Live Urgent Radio Orders (Dynamic Timed Mini-Requests!)
  if (playMode !== 'dojo' && playMode !== 'action_gym' && s.launchTimer <= 0) {
    if (s.urgentOrderKind) {
      s.urgentOrderTimer = Math.max(0, s.urgentOrderTimer - dt);
      const curMetric =
        s.urgentOrderKind === 'romance'
          ? s.romanceCount
          : s.urgentOrderKind === 'ambush'
            ? s.ambushCount
            : s.urgentOrderKind === 'photo'
              ? s.bestShotCount
              : s.urgentOrderKind === 'hide_body'
                ? s.bodiesHiddenCount
                : s.lureCount + s.bribeCount;
      if (curMetric > s.urgentOrderBaseline) {
        const doneKind = s.urgentOrderKind;
        const bonusPts =
          doneKind === 'hide_body'
            ? 300
            : doneKind === 'photo'
              ? 280
              : doneKind === 'lure'
                ? 240
                : 260;
        s.urgentOrderKind = null;
        s.urgentOrderLabelJa = '';
        s.urgentOrderLabelEn = '';
        s.urgentOrderTimer = 0;
        s.urgentOrderCooldown = 24.0;
        s.urgentOrdersDone += 1;
        gameAudio.playLevelUpStinger();
        sink.onHapticPulse([25, 18, 40]);
        sink.spawnBurst(s.px, s.py + 2.1, s.pz, '#facc15', 24);
        sink.awardScoop(
          bonusPts,
          `【📻編集長特命クリア!!】緊急リクエストを時間内達成！号外ボーナス+${bonusPts}pt!!`,
          `[📻EDITOR ORDER CLEAR!!] Completed the Chief Editor's urgent request in time! +${bonusPts}pt!!`,
          'goal',
          {
            majorFlash: true,
            popupPos: [s.px, s.py + 2.6, s.pz],
            popupSuffix: `📻特命+${bonusPts}!`,
          },
        );
      } else if (s.urgentOrderTimer <= 0) {
        s.urgentOrderKind = null;
        s.urgentOrderLabelJa = '';
        s.urgentOrderLabelEn = '';
        s.urgentOrderCooldown = 22.0;
        sink.onRadioBroadcast(
          isEn
            ? '📻 Editor: "Too late on that scoop! Stay sharp for the next call!"'
            : '📻 編集長「おっと締切切れだ！次の特命チャンスは逃すなよ！」',
        );
      }
    } else {
      s.urgentOrderCooldown -= dt;
      if (s.urgentOrderCooldown <= 0) {
        const hasStunnedOnFloor = npcs.some(
          (n) => n.mood === 'stunned' && !n.hiddenInLocker,
        );
        const pool: Array<{
          kind: NonNullable<SimRuntime['urgentOrderKind']>;
          ja: string;
          en: string;
          base: number;
        }> = [
          {
            kind: 'romance',
            ja: '💘 恋文・バラで誰かをメロメロにせよ！ (+260pt)',
            en: '💘 Charm anyone with Love Letter/Rose! (+260pt)',
            base: s.romanceCount,
          },
          {
            kind: 'ambush',
            ja: '💥 看守を不意打ち/格闘KOせよ！ (+260pt)',
            en: '💥 Ambush or KO a patrolling guard! (+260pt)',
            base: s.ambushCount,
          },
          {
            kind: 'photo',
            ja: '📸 [P]カメラでスクープ生激写せよ！ (+280pt)',
            en: '📸 Snap a live 3D scoop photo with [P]! (+280pt)',
            base: s.bestShotCount,
          },
          {
            kind: 'lure',
            ja: '📣 お菓子買収・口笛・ウソ指示で看守を動かせ！ (+240pt)',
            en: '📣 Lure, bribe, or bluff a guard away! (+240pt)',
            base: s.lureCount + s.bribeCount,
          },
        ];
        if (hasStunnedOnFloor) {
          pool.push({
            kind: 'hide_body',
            ja: '📦 気絶看守をロッカーに引きずって隠せ！ (+300pt)',
            en: '📦 Drag & stash a KO guard in a Locker! (+300pt)',
            base: s.bodiesHiddenCount,
          });
        }
        const chosen =
          pool[(s.urgentOrdersDone + stage.level + Math.floor(s.elapsedSec)) % pool.length];
        s.urgentOrderKind = chosen.kind;
        s.urgentOrderLabelJa = chosen.ja;
        s.urgentOrderLabelEn = chosen.en;
        s.urgentOrderBaseline = chosen.base;
        s.urgentOrderTimer = 24.0;
        gameAudio.playRadioJingle();
        sink.onRadioBroadcast(
          isEn
            ? `📻 URGENT ORDER (24s): ${chosen.en}`
            : `📻 編集長からの緊急特命(24秒): ${chosen.ja}`,
        );
      }
    }
  }

  // 6. Pickups & Respawn
  if (
    playMode === 'free_chaos' ||
    playMode === 'boss_rush' ||
    playMode === 'sprint_60' ||
    playMode === 'action_gym'
  ) {
    for (let i = 0; i < pools.pickups.length; i++) {
      const pk = pools.pickups[i];
      if (!pk.collected) continue;
      pk.respawnTimer -= dt;
      if (pk.respawnTimer <= 0) {
        pk.collected = false;
        dirty.pickupsDirty = true;
      }
    }
  }

  if (!s.isHiding && s.py < 1.35) {
    const pickupRadius = extraAssist
      ? FEEL_TUNING.pickupRadiusAssist
      : FEEL_TUNING.pickupRadiusNormal;
    for (let i = 0; i < pools.pickups.length; i++) {
      const pk = pools.pickups[i];
      if (pk.collected) continue;
      if (Math.hypot(pk.x - s.px, pk.z - s.pz) < pickupRadius) {
        pk.collected = true;
        pk.respawnTimer = 14.0;
        dirty.pickupsDirty = true;
        gameAudio.playCoinPickup();
        if (pk.kind === 'snack') {
          s.snacks += 1;
          sink.spawnBurst(pk.x, 0.8, pk.z, '#facc15', 10);
          sink.awardScoop(
            60,
            '【差し入れ】極上お菓子ゲット！買収・おびき寄せ・番犬懐柔に使えるぞ',
            '[SNACK] Got luxury treats! Bribe guards, lure crowds, or tame K9s!',
            'bribe',
            {countsCombo: false, popupPos: [pk.x, 1.5, pk.z], popupSuffix: '🍪'},
          );
        } else if (pk.kind === 'rose') {
          s.roses += 1;
          sink.spawnBurst(pk.x, 0.9, pk.z, '#f43f5e', 14);
          sink.awardScoop(
            80,
            '【バラの花束🌹】周囲の2人を一発で同時メロメロ＆即密会にできるぞ♡',
            '[ROSE BOUQUET 🌹] Instant AoE double-charm for immediate Rendezvous ♡',
            'romance',
            {countsCombo: false, popupPos: [pk.x, 1.6, pk.z], popupSuffix: '🌹'},
          );
        } else if (pk.kind === 'golden_spoon') {
          s.hasGoldenSpoon = true;
          sink.spawnBurst(pk.x, 0.9, pk.z, '#facc15', 22);
          gameAudio.playLevelUpStinger();
          sink.awardScoop(
            150,
            '【✨伝説の黄金スプーン発見!!】脱獄トンネルを1発で即開通できるぞ!!',
            '[✨GOLDEN SPOON FOUND!!] Opens the Escape Tunnel in a SINGLE dig!!',
            'justice',
            {
              majorFlash: true,
              countsCombo: false,
              popupPos: [pk.x, 1.8, pk.z],
              popupSuffix: '🥄✨',
            },
          );
        } else if (pk.kind === 'platinum_letter') {
          s.platinumLetterBuff = true;
          sink.spawnBurst(pk.x, 0.9, pk.z, '#38bdf8', 22);
          gameAudio.playLevelUpStinger();
          sink.awardScoop(
            150,
            '【💎プラチナ恋文発見!!】次のロマンス恋文・バラの花束スクープが3.0倍♡!!',
            '[💎PLATINUM LOVE LETTER!!] Your next Romance scoop pays TRIPLE (3.0x) ♡!!',
            'romance',
            {
              majorFlash: true,
              countsCombo: false,
              popupPos: [pk.x, 1.8, pk.z],
              popupSuffix: '💎3x!',
            },
          );
        } else if (pk.kind === 'banana') {
          s.bananas += 1;
          sink.spawnBurst(pk.x, 0.8, pk.z, '#fde047', 12);
          sink.awardScoop(
            70,
            '【バナナの皮🍌】空き地でE/Kを押して設置！追っ手やライバルを大転倒させろ！',
            '[BANANA PEEL 🍌] Drop in open space with E/K to trip chasing guards & rivals!',
            'bribe',
            {countsCombo: false, popupPos: [pk.x, 1.6, pk.z], popupSuffix: '🍌'},
          );
        } else {
          s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
          onRefillFilm?.(1);
          sink.spawnBurst(pk.x, 0.8, pk.z, '#facc15', 14);
          const clueReady = s.safeClues >= s.safeCluesNeeded && !s.safeOpened;
          sink.awardScoop(
            90,
            clueReady
              ? '【📸報道カメラ＆暗証番号コンプ🔓】フィルム+1補充＆秘密金庫が開錠可能に！金庫へ急げ！'
              : `【📸報道カメラ回収＆金庫ヒント】フィルム+1補充＆暗証番号 (${s.safeClues}/${s.safeCluesNeeded})!!`,
            clueReady
              ? '[📸PRESS CAMERA + SAFE CODE READY 🔓] +1 Film & Safe unlocked!'
              : `[📸PRESS CAMERA FOUND] +1 Film & Safe Clue (${s.safeClues}/${s.safeCluesNeeded})!`,
            'justice',
            {countsCombo: false, popupPos: [pk.x, 1.5, pk.z], popupSuffix: '📸+1🎞️'},
          );
        }
      }
    }
  }
}

function triggerRandomMidnightHappening(
  s: SimRuntime,
  stage: StageDefinition,
  npcs: RuntimeNpc[],
  dogs: RuntimeDog[],
  pools: GadgetEntityPools,
  dirty: VisualDirtyFlags,
  isEn: boolean,
  sink: SimEventSink,
): void {
  const pick = Math.floor(Math.random() * 15);
  if (pick === 14) {
    s.happeningTimer = 11.0;
    s.roses += 1;
    s.activeHappening = isEn
      ? '🎰 MIDNIGHT RAFFLE JACKPOT (+1🌹 & +220pt)!'
      : '🎰 深夜の大福引き抽選会(+🌹1＆+220pt)!!';
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(s.px, 2.5, s.pz, '#facc15', 24);
    sink.awardScoop(
      220,
      '【突発イベント🎰】監獄大福引きで特賞当選！バラ🌹+1＆+220pt獲得!!',
      '[EVENT 🎰] Won the Midnight Prison Raffle! +1 Rose 🌹 & +220pt!!',
      'goal',
      {countsCombo: false},
    );
  } else if (pick === 13) {
    s.happeningTimer = 15.0;
    s.luckyCatTimer = Math.max(s.luckyCatTimer, 15.0);
    for (const d of dogs) {
      d.mood = 'tamed';
      d.moodTimer = 15.0;
      d.detectGauge = 0;
    }
    dirty.dogsDirty = true;
    s.activeHappening = isEn
      ? '🐾 CAT RALLY TIME (+25% & K9s CALMED)!'
      : '🐾 看板猫ミケの猫集会タイム(+25%＆番犬和み)!!';
    gameAudio.playMeowChime();
    sink.spawnBurst(s.px, 2.2, s.pz, '#fb923c', 22);
    s.lastHeadline = isEn
      ? '[EVENT 🐾] Midnight Cat Rally! Lucky +25% active & all K9s calmed for 15s ♡!'
      : '【突発イベント🐾】看板猫の猫集会が開幕！幸運+25%＆全番犬がほっこり停戦♡';
    s.lastHeadlineTone = 'romance';
  } else if (pick === 12) {
    s.happeningTimer = 14.0;
    s.eventSnapBonus = true;
    for (const n of npcs) {
      if (n.mood === 'patrol') {
        n.mood = 'dancing';
        n.moodTimer = 10.0;
        n.detectGauge = 0;
      }
    }
    dirty.moodsDirty = true;
    s.activeHappening = isEn
      ? '🎭 STAR AUDITION (LIVE SNAP 2x!)'
      : '🎭 朝刊スター公開オーディション(生激写2倍)!!';
    gameAudio.playCameraShutter();
    s.lastHeadline = isEn
      ? '[EVENT 🎭] Front-Page Star Audition! Guards are posing—Live Snaps pay 2x!!'
      : '【突発イベント🎭】朝刊スター公開オーディション開幕！生激写スコア2倍!!';
    s.lastHeadlineTone = 'goal';
  } else if (pick === 11) {
    s.happeningTimer = 12.0;
    s.snacks += 2;
    for (const n of npcs) {
      if (n.mood === 'patrol') {
        n.mood = 'lured';
        n.lureTargetX = stage.breakSpotPos[0];
        n.lureTargetZ = stage.breakSpotPos[1];
      }
    }
    dirty.moodsDirty = true;
    s.activeHappening = isEn
      ? '🍳 IRON CHEF COOK-OFF (+2 SNACKS!)'
      : '🍳 鉄人シェフ監獄料理対決(+菓子2個)!!';
    gameAudio.playCoinPickup();
    s.lastHeadline = isEn
      ? '[EVENT 🍳] Midnight Cooking Duel! Guards flocked to the aroma +2 Snacks!'
      : '【突発イベント🍳】鉄人シェフ監獄料理対決！看守が試食に殺到＆極上お菓子+2!!';
    s.lastHeadlineTone = 'bribe';
  } else if (pick === 10) {
    s.happeningTimer = 10.0;
    let pfCnt = 0;
    for (const n of npcs) {
      if (!isFriendlyNpcRole(n.spec.role) && n.mood === 'patrol') {
        n.mood = 'stunned';
        n.moodTimer = 8.5;
        n.detectGauge = 0;
        pfCnt++;
        if (pfCnt >= 3) break;
      }
    }
    dirty.moodsDirty = true;
    s.activeHappening = isEn
      ? '🛏️ LIGHTS-OUT PILLOW FIGHT CHAOS!!'
      : '🛏️ 消灯後の大枕投げ大会勃発!!';
    gameAudio.playConfettiPop();
    sink.spawnBurst(s.px, 2.3, s.pz, '#ffffff', 24);
    s.lastHeadline = isEn
      ? '[EVENT 🛏️] Slapstick Midnight Pillow Fight! Feathers flying & guards stunned!'
      : '【突発イベント🛏️】消灯後の大枕投げ大会が勃発！羽毛が舞って看守が大混乱!!';
    s.lastHeadlineTone = 'bribe';
  } else if (pick === 9) {
    s.happeningTimer = 12.0;
    s.snsBuzz = Math.min(100, s.snsBuzz + 40);
    let gsCnt = 0;
    for (const n of npcs) {
      if (!isFriendlyNpcRole(n.spec.role) && n.mood === 'patrol') {
        n.mood = 'charmed';
        n.moodTimer = 12.0;
        n.detectGauge = 0;
        gsCnt++;
        if (gsCnt >= 3) break;
      }
    }
    dirty.moodsDirty = true;
    s.activeHappening = isEn
      ? '🌪️ MEGA GOSSIP RUMOR STORM!!'
      : '🌪️ 特大ゴシップ噂の嵐(SNS+40%)!!';
    gameAudio.playGossipChatter();
    s.lastHeadline = isEn
      ? '[EVENT 🌪️] Mega Gossip Storm swept the cellblock! 3 guards charmed + SNS Buzz +40%!'
      : '【突発イベント🌪️】特大ゴシップ噂の嵐！看守3人が一気にメロメロ＆SNSバズ+40%!!';
    s.lastHeadlineTone = 'romance';
  } else if (pick === 8) {
    s.happeningTimer = 12.0;
    for (const n of npcs) {
      if (!isFriendlyNpcRole(n.spec.role) && n.mood === 'patrol') {
        n.mood = 'lured';
        n.lureTargetX = stage.micRallyPos[0];
        n.lureTargetZ = stage.micRallyPos[1];
      }
    }
    dirty.moodsDirty = true;
    s.activeHappening = isEn
      ? '🚒 MIDNIGHT FIRE DRILL EVACUATION!'
      : '🚒 真夜中の防災避難訓練(外周ガラ空き)!!';
    gameAudio.playBroadcastChime();
    s.lastHeadline = isEn
      ? '[EVENT 🚒] Surprise Fire Drill! Patrols rushed to center rally—outer paths clear!'
      : '【突発イベント🚒】真夜中の防災避難訓練！全看守が中央へ避難し外周が完全フリー!!';
    s.lastHeadlineTone = 'justice';
  } else if (pick === 7) {
    s.happeningTimer = 14.0;
    s.eventRomanceBonus = true;
    s.activeHappening = isEn
      ? '💒 PRISON CHAPEL MOCK WEDDING (LOVE 2x!)'
      : '💒 監獄チャペル模擬挙式(恋愛スコア2倍♡)!!';
    gameAudio.playVictoryFanfare();
    sink.spawnBurst(s.px, 2.5, s.pz, '#f472b6', 28);
    s.lastHeadline = isEn
      ? '[EVENT 💒] Surprise Chapel Mock Wedding! Bouquets flying—ALL Romance Scoops 2.0x ♡!'
      : '【突発イベント💒】監獄チャペル模擬挙式が開幕！14秒間すべての恋愛スクープ2.0倍♡';
    s.lastHeadlineTone = 'romance';
  } else if (pick === 6) {
    s.happeningTimer = 12.0;
    s.speedBoostTimer = Math.max(s.speedBoostTimer, 12.0);
    s.activeHappening = isEn
      ? '🏃 PRISON SPORTS FESTIVAL (SPEED UP!)'
      : '🏃 監獄大運動会・玉入れ競争(12秒超加速)!!';
    gameAudio.playPowerupChime();
    sink.spawnBurst(s.px, 2.1, s.pz, '#38bdf8', 20);
    s.lastHeadline = isEn
      ? '[EVENT 🏃] Midnight Prison Sports Fest! Sprint boost active for 12s!'
      : '【突発イベント🏃】監獄大運動会スタート！お祭りテンションで12秒間移動速度UP!!';
    s.lastHeadlineTone = 'justice';
  } else if (pick === 5) {
    s.happeningTimer = 13.0;
    s.eventSnapBonus = true;
    for (const n of npcs) {
      if (n.mood === 'patrol' || n.mood === 'suspicious') {
        n.mood = 'dancing';
        n.moodTimer = 11.0;
        n.detectGauge = 0;
      }
    }
    dirty.moodsDirty = true;
    s.activeHappening = isEn
      ? '👗 PRISON FASHION SHOW (2x SNAP!)'
      : '👗 監獄コレクション・ファッションショー!!';
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(s.px, 2.4, s.pz, '#e879f9', 24);
    s.lastHeadline = isEn
      ? '[EVENT 👗] Prison Runway Fashion Show! Guards strutting & Live Snaps 2.0x!'
      : '【突発イベント👗】監獄コレクション開幕！看守がランウェイ歩行＆生激写2.0倍!!';
    s.lastHeadlineTone = 'romance';
  } else if (pick === 4) {
    s.happeningTimer = 15.0;
    s.activeHappening = isEn
      ? '🎤 PRISON KARAOKE CONTEST!! (15s)'
      : '🎤 突発・監獄のど自慢大会(15秒)!!';
    for (const n of npcs) {
      if (n.mood === 'patrol' || n.mood === 'suspicious' || n.mood === 'lured') {
        n.mood = 'dancing';
        n.moodTimer = 12.0;
        n.detectGauge = 0;
      }
    }
    dirty.moodsDirty = true;
    gameAudio.playLevelUpStinger();
    sink.spawnBurst(s.px, 2.4, s.pz, '#f472b6', 24);
    s.lastHeadline = isEn
      ? '[HAPPENING 🎤] Surprise Prison Karaoke Contest! Every guard is singing & dancing for 12s!'
      : '【突発ハプニング🎤】監獄のど自慢大会が緊急開幕！全看守がノリノリ熱唱＆ダンス中♪';
    s.lastHeadlineTone = 'romance';
  } else if (pick === 3) {
    s.happeningTimer = 10.0;
    s.snacks += 3;
    s.activeHappening = isEn
      ? '🍮 PUDDING RAIN FAIR (+3 SNACKS!)'
      : '🍮 突発・プリンの日フェア(+菓子3個!!)';
    gameAudio.playCoinPickup();
    sink.spawnBurst(s.px, 2.5, s.pz, '#fde047', 22);
    s.lastHeadline = isEn
      ? '[HAPPENING 🍮] Prison Pudding Fair! +3 Luxury Snacks delivered to your pockets!'
      : '【突発ハプニング🍮】プリンの日フェア開催！極上お菓子+3個ゲット！';
    s.lastHeadlineTone = 'bribe';
  } else if (pick === 0) {
    s.happeningTimer = 11.0;
    s.activeHappening = isEn ? '📣 SURPRISE ROLL CALL!' : '📣 突発・抜き打ち点呼！';
    let slot = 0;
    for (const n of npcs) {
      if (n.mood === 'patrol' || n.mood === 'suspicious' || n.mood === 'lured') {
        n.mood = 'lured';
        n.lureTargetX = -4.5 + (slot % 5) * 2.25;
        n.lureTargetZ = stage.micRallyPos[1];
        slot++;
      }
    }
    dirty.moodsDirty = true;
    gameAudio.playPowerupChime();
    s.lastHeadline = isEn
      ? '[HAPPENING 📣] Surprise Roll Call! Everyone is lining up in the middle!'
      : '【突発ハプニング📣】抜き打ち点呼発生！全員が一列に整列中、絶好のチャンス！';
    s.lastHeadlineTone = 'bribe';
  } else if (pick === 1) {
    s.happeningTimer = 9.5;
    s.blackoutTimer = Math.max(s.blackoutTimer, 9.5);
    sink.setIsBlackoutVisual(true);
    sink.onBlackoutVisualChange(true);
    s.activeHappening = isEn ? '⛈️ THUNDER BLACKOUT!' : '⛈️ 雷雨の突発停電！';
    s.shakeTimer = 0.25;
    gameAudio.playLevelUpStinger();
    s.lastHeadline = isEn
      ? '[HAPPENING ⛈️] Thunderstorm cut the power! 9.5s Blackout Romance Bonus!'
      : '【突発ハプニング⛈️】雷雨で自動停電発生！監視カメラ停止＆ロマンス得点+35%！';
    s.lastHeadlineTone = 'blackout';
  } else {
    s.happeningTimer = 12.0;
    s.vipBonusActive = true;
    s.activeHappening = isEn ? '✨ VIP PRESS RUSH (+25%)' : '✨ VIP視察ラッシュ(+25%)';
    for (const pk of pools.pickups) {
      if (pk.collected) {
        pk.collected = false;
        dirty.pickupsDirty = true;
      }
    }
    gameAudio.playVictoryFanfare();
    s.lastHeadline = isEn
      ? '[HAPPENING ✨] VIP Press arrived! All pickups restocked & +25% Scoop Bonus!'
      : '【突発ハプニング✨】VIP視察団が来訪！アイテム全復活＆全スクープ+25%！';
    s.lastHeadlineTone = 'goal';
  }
}

export function checkMailboxGoalReached(params: {
  s: SimRuntime;
  stage: StageDefinition;
  npcs: RuntimeNpc[];
  pVisual: THREE.Group;
  playMode: PlayMode;
  infiniteFloor: number;
  currentScore: number;
  mvpCounts: Record<
    string,
    {nameJa: string; nameEn: string; role: NpcSpec['role'] | 'k9'; count: number}
  >;
  lang: Lang;
  sink: SimEventSink;
}): boolean {
  const {
    s,
    stage,
    npcs,
    pVisual,
    playMode,
    infiniteFloor,
    currentScore,
    mvpCounts,
    lang,
    sink,
  } = params;
  if (!s.mailboxUnlocked || s.isHiding || isSurvivalScoreMode(playMode)) {
    return false;
  }
  const mbDist = Math.hypot(stage.mailboxPos[0] - s.px, stage.mailboxPos[1] - s.pz);
  if (mbDist >= getGoalCaptureRadius(stage.floorType)) return false;

  if (playMode === 'dojo') {
    s.finished = true;
    gameAudio.playVictoryFanfare();
    sink.onDojoComplete();
    return true;
  }

  const isEn = lang === 'en';
  const buzzerBeater =
    (playMode === 'story' ||
      playMode === 'weekly_seed' ||
      playMode === 'boss_rush') &&
    s.timer > 0 &&
    s.timer <= 10;
  const buzzerBonus = buzzerBeater ? 300 : 0;
  const megaReprintBonus = s.stageScoop >= stage.targetScoop * 2 ? 350 : 0;
  const timeBonus = playMode === 'story' ? Math.ceil(s.timer) * 5 : 0;
  const finalStageScore =
    currentScore + timeBonus + buzzerBonus + megaReprintBonus;

  sink.onDailyMissionEvent('clear_night');
  if (buzzerBeater) {
    sink.onAchievementEvent('buzzer_miracle');
    sink.onHapticPulse([40, 30, 60]);
    sink.onScoopFlash(
      isEn
        ? '[⏱️ BUZZER BEATER +300pt!!] Delivered the front page with seconds to spare!!'
        : '【⏱️ギリギリ入稿ブザービート +300pt!!】残り10秒以内の奇跡の大逆転ゴール!!',
      300,
      'goal',
      'buzzer_beater_scoop',
      true,
      Math.floor(s.elapsedSec),
    );
  }

  const mvpEntries = Object.values(mvpCounts).sort((a, b) => b.count - a.count);
  const topMvp = mvpEntries[0];
  if (topMvp) {
    sink.onMvpReady(
      buildMvpInterview(topMvp.nameJa, topMvp.nameEn, topMvp.role, topMvp.count),
    );
  } else if (stage.npcs[0]) {
    sink.onMvpReady(
      buildMvpInterview(
        stage.npcs[0].name,
        stage.npcs[0].nameEn,
        stage.npcs[0].role,
        1,
      ),
    );
  }

  sink.onStageClearedStats(
    stage.level,
    s.stageScoop + timeBonus + buzzerBonus + megaReprintBonus,
    stage.targetScoop,
    s.elapsedSec,
    !s.everAlerted,
  );
  sink.onCareerDelta({totalClears: 1});
  sink.spawnBurst(stage.mailboxPos[0], 2.0, stage.mailboxPos[1], '#34d399', 26);

  const floorScoop = getFloorEscapeScoop(stage.floorType);
  if (floorScoop) {
    sink.onScoopFlash(
      isEn ? floorScoop.headlineEn : floorScoop.headlineJa,
      floorScoop.points,
      'goal',
      floorScoop.cardId,
      floorScoop.isFoil,
      Math.floor(s.elapsedSec),
    );
  }
  if (playMode === 'infinite_dungeon') {
    sink.onScoopFlash(
      isEn
        ? `[UR INFINITE B${infiniteFloor}F CLEAR!!] Descending deeper into the procedural prison!!`
        : `【UR無限監獄B${infiniteFloor}F突破!!】自動生成フロアを完全攻略!!`,
      450,
      'goal',
      'infinite_dungeon_king',
      true,
      Math.floor(s.elapsedSec),
    );
  }
  if (playMode === 'boss_rush') {
    sink.onScoopFlash(
      isEn
        ? '[UR GRAND CHAMPION!!] Conquered the Boss Rush Grand Arena!!'
        : '【URボスラッシュ完全制覇!!】全ボス集結アリーナを華麗に完全攻略!!',
      500,
      'goal',
      'boss_rush_champion',
      true,
      Math.floor(s.elapsedSec),
    );
  }

  const isFinalWin = isFinalWinCondition(playMode, stage.level);
  if (isFinalWin) gameAudio.playVictoryFanfare();
  else gameAudio.playLevelUpStinger();

  // v8.8 Idea #6: Dramatic 0.48s Postbox Escape Climax Burst + Speedlines + Rapid Double Shutter!
  gameAudio.playCameraShutter();
  sink.onHapticPulse([30, 15, 45]);
  sink.onSpeedlineFlash?.('viral');
  const climaxCols = ['#f472b6', '#facc15', '#34d399', '#38bdf8'];
  for (let ci = 0; ci < climaxCols.length; ci++) {
    sink.spawnBurst(
      stage.mailboxPos[0] + (ci - 1.5) * 0.6,
      2.2 + (ci % 2) * 0.5,
      stage.mailboxPos[1],
      climaxCols[ci],
      14,
    );
  }
  sink.spawnPopup(
    stage.mailboxPos[0],
    2.9,
    stage.mailboxPos[1],
    isEn ? '📮 SCOOP FILED!! EXTRA!!' : '📮 朝刊入稿完了!! 号外!!',
    'text-stone-950 bg-amber-300 border-white',
  );

  s.celebrating = true;
  s.celebrationTimer = isFinalWin ? 2.4 : 1.55;
  s.shutterPulseTimer = 0.16;
  s.pendingVictoryScore = finalStageScore;
  s.pendingNextStatus = isFinalWin ? 'VICTORY' : 'LEVEL_COMPLETE';
  sink.setCelebratingVisual(true);
  sink.setPlayerAnim('action');
  if (isFinalWin) pVisual.visible = false;

  const charmedMap: Record<string, 'charmed'> = {};
  for (let i = 0; i < npcs.length; i++) {
    npcs[i].mood = 'charmed';
    npcs[i].moodTimer = 99;
    charmedMap[npcs[i].spec.id] = 'charmed';
  }
  sink.setNpcMoodsMap(charmedMap);
  return true;
}
