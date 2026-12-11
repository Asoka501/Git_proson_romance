/**
 * Milestone 4 (Sprints 4.1 & 4.3) — Live 3D Stealth Spatial Indicators & Arrest Cutscene Spotlight:
 * 1. Expanding 3D Floor Acoustic Sound Propagation Rings (footsteps, wall-knocks, punches, alarms)
 * 2. Last Known Position (LKP) 3D Holographic Ghost Silhouette where chasing guards last spotted you
 * 3. Sweeping Red/Blue Police Arrest Spotlight during the live 3D Game Over Arrest Cutscene
 */
import {useFrame} from '@react-three/fiber';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {SimRuntime} from '../engine/simTypes';
import type {StageDefinition, WeatherPreset} from '../types';

const MAX_SOUND_RINGS = 10;
const SOUND_RING_INDICES = Array.from({length: MAX_SOUND_RINGS}, (_, i) => i);
const MAX_PUDDLES = 4;
const PUDDLE_INDICES = Array.from({length: MAX_PUDDLES}, (_, i) => i);
const MAX_WET_PRINTS = 16;
const WET_PRINT_INDICES = Array.from({length: MAX_WET_PRINTS}, (_, i) => i);
const AMBIENT_MOTE_COUNT = 44;
const SNIPE_ARC_DOTS = 9;
const DRAMA_BEAM_DOTS = 48; // Up to 6 beams x 8 glowing animated beads (1 single draw call!)
const ESCAPE_CHEVRONS = 7; // v8.7 Idea #3: Glowing Emerald Escape Floor Guide Arrows (1 draw call!)
const MAX_FLASH_BEAMS = 8; // v8.7 Idea #5: Volumetric Blackout Guard Flashlight Cones (1 draw call!)
const FLASH_BEAM_INDICES = Array.from({length: MAX_FLASH_BEAMS}, (_, i) => i);
const moteDummy = new THREE.Object3D();
const beamColorScratch = new THREE.Color();

export const StealthFieldIndicators = React.memo(function StealthFieldIndicators({
  simRef,
  isPaused,
  floorType = 'cellblock',
  weather = 'midnight',
  arenaHalfSize = 16,
  mailboxPos = [0, -12],
  lowGraphics = false,
}: {
  simRef: React.MutableRefObject<SimRuntime>;
  isPaused: boolean;
  floorType?: StageDefinition['floorType'];
  weather?: WeatherPreset;
  arenaHalfSize?: number;
  mailboxPos?: [number, number];
  lowGraphics?: boolean;
}) {
  const sharedRingGeo = useMemo(() => new THREE.RingGeometry(0.88, 1.0, 24), []);
  const sharedPuddleGeo = useMemo(() => new THREE.CircleGeometry(1.0, 24), []);
  const sharedPrintGeo = useMemo(() => new THREE.PlaneGeometry(0.18, 0.34), []);
  useEffect(() => {
    return () => {
      sharedRingGeo.dispose();
      sharedPuddleGeo.dispose();
      sharedPrintGeo.dispose();
    };
  }, [sharedRingGeo, sharedPuddleGeo, sharedPrintGeo]);
  const ringRefs = useRef<Array<THREE.Mesh | null>>(
    Array.from({length: MAX_SOUND_RINGS}, () => null),
  );
  const ringMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>(
    Array.from({length: MAX_SOUND_RINGS}, () => null),
  );
  const puddleRefs = useRef<Array<THREE.Group | null>>(
    Array.from({length: MAX_PUDDLES}, () => null),
  );
  const printRefs = useRef<Array<THREE.Mesh | null>>(
    Array.from({length: MAX_WET_PRINTS}, () => null),
  );
  const printMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>(
    Array.from({length: MAX_WET_PRINTS}, () => null),
  );
  const lkpGroupRef = useRef<THREE.Group>(null);
  const lockOnGroupRef = useRef<THREE.Group>(null);
  const lockOnOuterMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const lockOnInnerMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const lockOnGemRef = useRef<THREE.Mesh>(null);
  const lockOnGemMatRef = useRef<THREE.MeshBasicMaterial>(null);
  // v8.9 Idea #8: Dojo Step-by-Step 3D Golden Target Beacon Ring + Hover Arrow!
  const dojoGuideRef = useRef<THREE.Group>(null);
  const dojoArrowRef = useRef<THREE.Mesh>(null);
  const secretSpotRef = useRef<THREE.Group>(null);
  const arrestSpotRef = useRef<THREE.Group>(null);
  const angelBeamRef = useRef<THREE.Group>(null);
  const despairRainRef = useRef<THREE.Group>(null);
  const ambientMotesRef = useRef<THREE.InstancedMesh>(null);
  // v8.2 Twin Dramatic Watchtower Searchlights (Golden-Cyan Stealth -> High-Speed Crimson-Emerald Escape Climax!)
  const searchLRef = useRef<THREE.Group>(null);
  const searchRRef = useRef<THREE.Group>(null);
  const searchLMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const searchRMatRef = useRef<THREE.MeshBasicMaterial>(null);
  // v8.4 Mid-Range 3D Parabolic Love-Letter Snipe Aim Arc (1 single InstancedMesh draw call!)
  const snipeArcRef = useRef<THREE.InstancedMesh>(null);
  // v8.5 Idea #3: Live 3D Red-Thread of Love & Jealousy Lightning Beams (1 single InstancedMesh draw call!)
  const dramaBeamsRef = useRef<THREE.InstancedMesh>(null);
  // v8.7 Idea #3: Escape Climax Pulsing Emerald Floor Chevron Trail!
  const escapeChevronsRef = useRef<THREE.InstancedMesh>(null);
  // v8.7 Idea #5: Volumetric Guard Flashlight Cones during Blackout / Super-Darkness!
  const flashBeamRefs = useRef<Array<THREE.Group | null>>(
    Array.from({length: MAX_FLASH_BEAMS}, () => null),
  );

  const moteSeeds = useMemo(() => {
    return Array.from({length: AMBIENT_MOTE_COUNT}, (_, i) => ({
      rx: Math.sin(i * 12.9898) * 0.85,
      rz: Math.cos(i * 78.233) * 0.85,
      y0: 0.6 + ((i * 0.37) % 4.6),
      spd: 0.25 + (i % 5) * 0.14,
      phase: i * 0.83,
      sz: 0.035 + (i % 4) * 0.016,
    }));
  }, []);

  const moteColor =
    weather === 'storm'
      ? '#93c5fd'
      : weather === 'neon'
        ? '#f472b6'
        : floorType === 'undersea_dome'
          ? '#67e8f9'
          : floorType === 'sakura_spa' || floorType === 'ninja_mansion'
            ? '#fbcfe8'
            : floorType === 'space_station' || floorType === 'lunar_base'
              ? '#e0f2fe'
              : '#fde68a';

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const s = simRef.current;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    // 0. Commercial Polish #4: Single-Draw-Call 3D Atmospheric Motes (Dust / Rain / Bubbles / Petals / Stars!)
    const moteMesh = ambientMotesRef.current;
    if (moteMesh && !lowGraphics) {
      const span = Math.max(8, arenaHalfSize * 0.92);
      const isRain = weather === 'storm';
      const isBubbles = floorType === 'undersea_dome';
      const isPetals =
        floorType === 'sakura_spa' || floorType === 'ninja_mansion';
      for (let i = 0; i < AMBIENT_MOTE_COUNT; i++) {
        const sd = moteSeeds[i];
        let mx = sd.rx * span + Math.sin(t * sd.spd + sd.phase) * (isPetals ? 1.8 : 0.7);
        let mz = sd.rz * span + Math.cos(t * sd.spd * 0.8 + sd.phase) * (isPetals ? 1.4 : 0.7);
        let my = sd.y0;
        if (isRain) {
          my = 5.4 - ((t * 5.8 + sd.phase * 2.1) % 5.2);
          moteDummy.scale.set(0.014, 0.26, 0.014);
          moteDummy.rotation.set(0.08, 0, 0.1);
        } else if (isBubbles) {
          my = 0.35 + ((t * 0.75 + sd.phase) % 4.8);
          moteDummy.scale.setScalar(sd.sz * 1.45);
          moteDummy.rotation.set(0, t, 0);
        } else if (isPetals) {
          my = 5.2 - ((t * 0.52 + sd.phase) % 4.9);
          mx += Math.sin(t * 1.8 + sd.phase) * 0.6;
          moteDummy.scale.set(sd.sz * 1.9, sd.sz * 0.35, sd.sz * 1.3);
          moteDummy.rotation.set(t * 1.6 + sd.phase, t * 1.2, sd.phase);
        } else {
          my = 0.55 + ((sd.y0 + Math.sin(t * 0.55 + sd.phase) * 0.45) % 4.6);
          moteDummy.scale.setScalar(sd.sz);
          moteDummy.rotation.set(t * 0.5, t * 0.7, 0);
        }
        moteDummy.position.set(mx, my, mz);
        moteDummy.updateMatrix();
        moteMesh.setMatrixAt(i, moteDummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;
    }

    // 1. Update & render up to 10 live acoustic sound-propagation waves (Zero-GC!)
    if (!isPaused) {
      for (let i = s.soundWaves.length - 1; i >= 0; i--) {
        s.soundWaves[i].age += dt;
        if (s.soundWaves[i].age >= s.soundWaves[i].duration) {
          s.soundWaves.splice(i, 1);
        }
      }
    }
    for (let i = 0; i < MAX_SOUND_RINGS; i++) {
      const m = ringRefs.current[i];
      const mat = ringMatRefs.current[i];
      if (!m || !mat) continue;
      const w = s.soundWaves[i];
      if (!w) {
        m.visible = false;
        continue;
      }
      const prog = THREE.MathUtils.clamp(w.age / Math.max(0.01, w.duration), 0, 1);
      const rad = 0.45 + prog * w.maxR;
      m.visible = true;
      m.position.set(w.x, 0.045, w.z);
      m.scale.set(rad, rad, 1);
      mat.color.set(w.color);
      mat.opacity = (1 - prog) * 0.62;
    }

    // 1b. Wave 1 #4: Render Reflective Water Puddles & Fading 3D Wet Footprints (Zero-GC!)
    for (let i = 0; i < MAX_PUDDLES; i++) {
      const pg = puddleRefs.current[i];
      if (!pg) continue;
      const pd = s.puddles[i];
      if (!pd) {
        pg.visible = false;
        continue;
      }
      pg.visible = true;
      pg.position.set(pd.x, 0.025, pd.z);
      const pulse = 1.0 + Math.sin(t * 2.2 + i * 1.7) * 0.03;
      pg.scale.set(pd.r * pulse, 1, pd.r * (2 - pulse));
    }
    for (let i = 0; i < MAX_WET_PRINTS; i++) {
      const pm = printRefs.current[i];
      const pmat = printMatRefs.current[i];
      if (!pm || !pmat) continue;
      const fp = s.wetFootprints[i];
      if (!fp) {
        pm.visible = false;
        continue;
      }
      const lifeRatio = 1 - THREE.MathUtils.clamp(fp.age / Math.max(0.1, fp.maxAge), 0, 1);
      pm.visible = lifeRatio > 0.02;
      pm.position.set(fp.x, 0.032, fp.z);
      pm.rotation.set(-Math.PI / 2, 0, fp.rotY);
      pmat.opacity = lifeRatio * 0.72;
    }

    // 0b. v8.2 Dramatic Sweeping Watchtower Searchlights (accelerate & shift crimson-emerald during Postbox Escape Climax!)
    const escapeClimax = s.mailboxUnlocked;
    const beamSpd = escapeClimax ? 1.55 : 0.48;
    const sweepSpan = Math.max(6, arenaHalfSize * 0.56);
    if (searchLRef.current) {
      searchLRef.current.position.set(
        -sweepSpan * 0.5 + Math.sin(t * beamSpd) * sweepSpan,
        0.04,
        Math.cos(t * beamSpd * 0.72) * sweepSpan * 0.8,
      );
      const sc = escapeClimax ? 1.25 + Math.sin(t * 7) * 0.14 : 1.0;
      searchLRef.current.scale.set(sc, 1, sc);
    }
    if (searchRRef.current) {
      searchRRef.current.position.set(
        sweepSpan * 0.5 + Math.cos(t * beamSpd * 0.92) * sweepSpan,
        0.04,
        Math.sin(t * beamSpd * 0.8 + 1.4) * sweepSpan * 0.8,
      );
      const sc = escapeClimax ? 1.25 + Math.cos(t * 7) * 0.14 : 1.0;
      searchRRef.current.scale.set(sc, 1, sc);
    }
    if (searchLMatRef.current) {
      searchLMatRef.current.color.set(escapeClimax ? '#fb7185' : '#fde68a');
      searchLMatRef.current.opacity = escapeClimax ? 0.24 : 0.11;
    }
    if (searchRMatRef.current) {
      searchRMatRef.current.color.set(escapeClimax ? '#34d399' : '#7dd3fc');
      searchRMatRef.current.opacity = escapeClimax ? 0.24 : 0.11;
    }

    // 1b2. v8.4 Mid-Range Love-Letter Snipe + v8.7 Wall-Bounce 2-Segment Ricochet Arc (1 draw call!)
    const arcMesh = snipeArcRef.current;
    if (arcMesh) {
      arcMesh.visible = s.snipeArcActive;
      if (s.snipeArcActive) {
        const sx = s.px;
        const sy = s.py + 1.38;
        const sz = s.pz;
        const ex = s.snipeTargetX;
        const ey = s.snipeTargetY;
        const ez = s.snipeTargetZ;
        const flowOffset = (t * 1.65) % 1;
        for (let di = 0; di < SNIPE_ARC_DOTS; di++) {
          const frac = ((di + flowOffset) / SNIPE_ARC_DOTS) * 0.92 + 0.04;
          let ax: number;
          let ay: number;
          let az: number;
          if (s.snipeBounceActive) {
            if (frac < 0.5) {
              const f2 = frac * 2;
              ax = sx + (s.snipeBounceX - sx) * f2;
              az = sz + (s.snipeBounceZ - sz) * f2;
              ay = sy + Math.sin(f2 * Math.PI) * 0.85;
            } else {
              const f2 = (frac - 0.5) * 2;
              ax = s.snipeBounceX + (ex - s.snipeBounceX) * f2;
              az = s.snipeBounceZ + (ez - s.snipeBounceZ) * f2;
              ay = sy + (ey - sy) * f2 + Math.sin(f2 * Math.PI) * 0.85;
            }
          } else {
            ax = sx + (ex - sx) * frac;
            az = sz + (ez - sz) * frac;
            ay = sy + (ey - sy) * frac + Math.sin(frac * Math.PI) * 1.35;
          }
          const szScale =
            (s.snipeBounceActive ? 0.085 : 0.065 + Math.sin(frac * Math.PI) * 0.045) *
            (1 + Math.sin(t * 9 + di) * 0.14);
          moteDummy.position.set(ax, ay, az);
          moteDummy.rotation.set(t * 3 + di, t * 2, 0);
          moteDummy.scale.setScalar(szScale);
          moteDummy.updateMatrix();
          arcMesh.setMatrixAt(di, moteDummy.matrix);
        }
        arcMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 1b2-2. v8.7 Idea #3: Escape Climax Pulsing Emerald Floor Chevron Guide Trail toward Postbox!
    const chevMesh = escapeChevronsRef.current;
    if (chevMesh) {
      const dx = mailboxPos[0] - s.px;
      const dz = mailboxPos[1] - s.pz;
      const totalD = Math.hypot(dx, dz);
      chevMesh.visible = s.mailboxUnlocked && totalD > 2.4;
      if (chevMesh.visible) {
        const heading = Math.atan2(dx, dz);
        const scroll = (t * 1.45) % 1;
        for (let ci = 0; ci < ESCAPE_CHEVRONS; ci++) {
          const distStep = Math.min(totalD - 0.8, 1.3 + (ci + scroll) * 1.75);
          const frac = distStep / Math.max(0.1, totalD);
          const cx = s.px + dx * frac;
          const cz = s.pz + dz * frac;
          const pulse = 0.88 + Math.sin(t * 8 - ci * 0.9) * 0.22;
          moteDummy.position.set(cx, 0.065, cz);
          moteDummy.rotation.set(Math.PI / 2, 0, -heading);
          moteDummy.scale.set(0.38 * pulse, 0.55 * pulse, 0.38 * pulse);
          moteDummy.updateMatrix();
          chevMesh.setMatrixAt(ci, moteDummy.matrix);
        }
        chevMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 1b2-3. v8.7 Idea #5: Volumetric Guard Flashlight Beams during Blackout / Super-Darkness!
    for (let fi = 0; fi < MAX_FLASH_BEAMS; fi++) {
      const fg = flashBeamRefs.current[fi];
      if (!fg) continue;
      const bm = s.guardFlashBeams[fi];
      if (!bm) {
        fg.visible = false;
        continue;
      }
      fg.visible = true;
      fg.position.set(bm.x, bm.y, bm.z);
      fg.rotation.set(0, bm.rotY, 0);
    }

    // 1b3. v8.5 Idea #3: Live 3D Red-Thread of Love (Pink Arch) & Jealousy Lightning (Crimson-Gold Zigzag)!
    const beamMesh = dramaBeamsRef.current;
    if (beamMesh) {
      const beams = s.dramaBeams;
      beamMesh.visible = beams.length > 0;
      if (beams.length > 0) {
        const dotsPerBeam = 8;
        let idx = 0;
        for (let bi = 0; bi < beams.length && idx < DRAMA_BEAM_DOTS; bi++) {
          const bm = beams[bi];
          const isTri = bm.kind === 'triangle';
          const isFated = bm.kind === 'fated';
          for (let k = 0; k < dotsPerBeam && idx < DRAMA_BEAM_DOTS; k++) {
            const f = isFated
              ? ((k + (t * 0.85) % 1) / dotsPerBeam) * 0.88 + 0.06
              : (k + 0.5) / dotsPerBeam;
            let px = bm.ax + (bm.bx - bm.ax) * f;
            let py = bm.ay + (bm.by - bm.ay) * f;
            let pz = bm.az + (bm.bz - bm.az) * f;
            if (isTri) {
              // Crackling red-gold jealousy lightning zigzag!
              const zig = (k % 2 === 0 ? 1 : -1) * (0.18 + Math.sin(t * 28 + k) * 0.08);
              py += 0.35 + zig;
              px += Math.sin(t * 22 + k * 2) * 0.1;
              beamColorScratch.set(k % 2 === 0 ? '#ef4444' : '#fde047');
            } else if (isFated) {
              // v9.4 Idea #3: Shimmering Golden Dotted Floor Match Hint between Fated Pair!
              py += Math.sin(t * 5 + k) * 0.03;
              beamColorScratch.set(k % 2 === 0 ? '#fde047' : '#f59e0b');
            } else {
              // Glowing romantic red-pink thread catenary arch!
              py += Math.sin(f * Math.PI) * 0.55 + Math.sin(t * 5 + k) * 0.06;
              beamColorScratch.set(k % 2 === 0 ? '#f43f5e' : '#f472b6');
            }
            moteDummy.position.set(px, py, pz);
            moteDummy.rotation.set(t * 4 + k, t * 3, 0);
            moteDummy.scale.setScalar(isTri ? 0.095 : isFated ? 0.068 : 0.085);
            moteDummy.updateMatrix();
            beamMesh.setMatrixAt(idx, moteDummy.matrix);
            beamMesh.setColorAt(idx, beamColorScratch);
            idx++;
          }
        }
        // Hide remaining pooled instances cleanly
        moteDummy.scale.setScalar(0);
        moteDummy.updateMatrix();
        for (; idx < DRAMA_BEAM_DOTS; idx++) {
          beamMesh.setMatrixAt(idx, moteDummy.matrix);
        }
        beamMesh.instanceMatrix.needsUpdate = true;
        if (beamMesh.instanceColor) beamMesh.instanceColor.needsUpdate = true;
      }
    }

    // 1c. Commercial Polish #2: 3D Space Primary Action Lock-On Reticle (zero-GC, crisp 1-target focus!)
    if (lockOnGroupRef.current) {
      lockOnGroupRef.current.visible = s.lockOnActive;
      if (s.lockOnActive) {
        lockOnGroupRef.current.position.set(s.lockOnX, s.lockOnY, s.lockOnZ);
        lockOnGroupRef.current.rotation.y = t * 2.4;
        const pulse = 1.0 + Math.sin(t * 7.5) * 0.1;
        lockOnGroupRef.current.scale.set(pulse, 1, pulse);
        if (lockOnOuterMatRef.current) {
          lockOnOuterMatRef.current.color.set(s.lockOnColor);
        }
        if (lockOnInnerMatRef.current) {
          lockOnInnerMatRef.current.color.set(s.lockOnColor);
        }
        if (lockOnGemRef.current) {
          lockOnGemRef.current.position.y = 2.25 + Math.sin(t * 6.5) * 0.12;
          lockOnGemRef.current.rotation.y = -t * 3.8;
        }
        if (lockOnGemMatRef.current) {
          lockOnGemMatRef.current.color.set(s.lockOnColor);
        }
      }
    }

    // 2. Last Known Position (LKP) Stealth Floor Pin (ONLY visible once you break away > 2.4m — ZERO wireframe hitboxes!)
    if (lkpGroupRef.current) {
      if (!isPaused && s.lkpTimer > 0) {
        s.lkpTimer = Math.max(0, s.lkpTimer - dt);
        if (s.lkpTimer <= 0) s.lkpActive = false;
      }
      const distFromLkp = Math.hypot(s.px - s.lkpX, s.pz - s.lkpZ);
      lkpGroupRef.current.visible =
        s.lkpActive && s.lkpTimer > 0 && distFromLkp > 2.4;
      if (lkpGroupRef.current.visible) {
        lkpGroupRef.current.position.set(s.lkpX, 0.04, s.lkpZ);
        lkpGroupRef.current.rotation.y = t * 1.8;
      }
    }

    // 2a. v8.9 Idea #8: Dojo Step-by-Step 3D Golden Target Beacon Ring & Floating Arrow!
    if (dojoGuideRef.current) {
      const dg = s.dojoGuidePos;
      dojoGuideRef.current.visible = Boolean(dg);
      if (dg) {
        dojoGuideRef.current.position.set(dg[0], 0.06, dg[1]);
        dojoGuideRef.current.rotation.y = t * 2.2;
        const sc = 1.0 + Math.sin(t * 6.5) * 0.14;
        dojoGuideRef.current.scale.set(sc, 1, sc);
        if (dojoArrowRef.current) {
          dojoArrowRef.current.position.y = 2.0 + Math.sin(t * 7.5) * 0.25;
        }
      }
    }

    // 2b. Behind-Cover Secret Rendezvous Scandal Spot Halo (beckons player to sneak & snap with [P]!)
    if (secretSpotRef.current) {
      const spotOn = s.secretSpotActive && s.secretSpotTimer > 0;
      secretSpotRef.current.visible = spotOn;
      if (spotOn) {
        secretSpotRef.current.position.set(s.secretSpotX, 0.04, s.secretSpotZ);
        const pulse = 1.0 + Math.sin(t * 5.2) * 0.14;
        secretSpotRef.current.scale.set(pulse, 1, pulse);
        secretSpotRef.current.rotation.y = t * 1.1;
      }
    }

    // 3. Three Distinct Live 3D Game Over Stage Effects: Arrest / Angel Ascension / Despair Gloom!
    if (arrestSpotRef.current) {
      const active = s.defeatTimer > 0 && s.defeatKind === 'arrest';
      arrestSpotRef.current.visible = active;
      if (active) {
        arrestSpotRef.current.position.set(s.px, 0, s.pz);
        arrestSpotRef.current.rotation.y = t * 5.2;
      }
    }
    if (angelBeamRef.current) {
      const active = s.defeatTimer > 0 && s.defeatKind === 'angel';
      angelBeamRef.current.visible = active;
      if (active) {
        angelBeamRef.current.position.set(s.px, 0, s.pz);
        angelBeamRef.current.rotation.y = t * 1.4;
      }
    }
    if (despairRainRef.current) {
      const active = s.defeatTimer > 0 && s.defeatKind === 'despair';
      despairRainRef.current.visible = active;
      if (active) {
        despairRainRef.current.position.set(s.px, 0, s.pz);
      }
    }
  });

  return (
    <group>
      {/* v8.2 Twin Dramatic Sweeping Watchtower Searchlight Floor Pools & Cones */}
      {!lowGraphics && (
        <>
          <group ref={searchLRef} position={[-4, 0.04, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[2.35, 24]} />
              <meshBasicMaterial
                ref={searchLMatRef}
                color="#fde68a"
                transparent
                opacity={0.11}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 3.4, 0]} rotation={[0.16, 0, 0.12]}>
              <cylinderGeometry args={[0.35, 2.25, 6.8, 16, 1, true]} />
              <meshBasicMaterial
                color="#fde68a"
                transparent
                opacity={0.055}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
          <group ref={searchRRef} position={[4, 0.04, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[2.35, 24]} />
              <meshBasicMaterial
                ref={searchRMatRef}
                color="#7dd3fc"
                transparent
                opacity={0.11}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 3.4, 0]} rotation={[-0.14, 0, -0.15]}>
              <cylinderGeometry args={[0.35, 2.25, 6.8, 16, 1, true]} />
              <meshBasicMaterial
                color="#7dd3fc"
                transparent
                opacity={0.055}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        </>
      )}

      {/* Commercial Polish #4: Single-Draw-Call Stage Atmospheric Floating Particles */}
      {!lowGraphics && (
        <instancedMesh
          ref={ambientMotesRef}
          args={[undefined, undefined, AMBIENT_MOTE_COUNT]}
          frustumCulled={false}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial
            color={moteColor}
            transparent
            opacity={weather === 'storm' ? 0.45 : 0.62}
            depthWrite={false}
          />
        </instancedMesh>
      )}

      {/* Wave 1 #4: Reflective Floor Water Puddles (stepping in without sneaking leaves trackable wet footprints!) */}
      {PUDDLE_INDICES.map((idx) => (
        <group
          key={`puddle_${idx}`}
          ref={(el) => {
            puddleRefs.current[idx] = el;
          }}
          visible={false}>
          <mesh geometry={sharedPuddleGeo} rotation={[-Math.PI / 2, 0, 0]}>
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.28}
              roughness={0.08}
              metalness={0.62}
              transparent
              opacity={0.48}
              depthWrite={false}
            />
          </mesh>
          <mesh
            geometry={sharedRingGeo}
            position={[0, 0.008, 0]}
            rotation={[-Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
              color="#bae6fd"
              transparent
              opacity={0.42}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* Wave 1 #4: Pooled 3D Wet Footprints Trail (16 shared planes) */}
      {WET_PRINT_INDICES.map((idx) => (
        <mesh
          key={`wetfp_${idx}`}
          ref={(el) => {
            printRefs.current[idx] = el;
          }}
          geometry={sharedPrintGeo}
          visible={false}
          rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial
            ref={(el) => {
              printMatRefs.current[idx] = el;
            }}
            color="#38bdf8"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Pooled Expanding Floor Sound-Wave Rings (1 shared RingGeometry across all 10 rings!) */}
      {SOUND_RING_INDICES.map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringRefs.current[idx] = el;
          }}
          geometry={sharedRingGeo}
          visible={false}
          rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial
            ref={(el) => {
              ringMatRefs.current[idx] = el;
            }}
            color="#fbbf24"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* v8.4 3D Parabolic Love-Letter Snipe Aim Arc (Single InstancedMesh Draw Call!) */}
      <instancedMesh
        ref={snipeArcRef}
        args={[undefined, undefined, SNIPE_ARC_DOTS]}
        visible={false}
        frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#f472b6" transparent opacity={0.9} depthWrite={false} />
      </instancedMesh>

      {/* v8.5 Idea #3: Live 3D Red-Thread of Love & Jealousy Lightning Beams (Single Draw Call!) */}
      <instancedMesh
        ref={dramaBeamsRef}
        args={[undefined, undefined, DRAMA_BEAM_DOTS]}
        visible={false}
        frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} />
      </instancedMesh>

      {/* v8.7 Idea #3: Escape Climax Pulsing Emerald Floor Chevron Guide Arrows (Single Draw Call!) */}
      <instancedMesh
        ref={escapeChevronsRef}
        args={[undefined, undefined, ESCAPE_CHEVRONS]}
        visible={false}
        frustumCulled={false}>
        <coneGeometry args={[0.85, 1.35, 3]} />
        <meshBasicMaterial
          color="#34d399"
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* v8.7 Idea #5: Volumetric 3D Guard Flashlight Cones during Blackout / Darkness! */}
      {FLASH_BEAM_INDICES.map((idx) => (
        <group
          key={`fbeam_${idx}`}
          ref={(el) => {
            flashBeamRefs.current[idx] = el;
          }}
          visible={false}>
          <mesh position={[0, -0.25, -3.1]} rotation={[Math.PI / 2 - 0.14, 0, 0]}>
            <coneGeometry args={[1.55, 5.8, 14, 1, true]} />
            <meshBasicMaterial
              color="#fef08a"
              transparent
              opacity={0.18}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* Commercial Polish #2: Crisp 3D Space Primary Action Lock-On Reticle + Floating Diamond Marker */}
      <group ref={lockOnGroupRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.64, 0.78, 8]} />
          <meshBasicMaterial
            ref={lockOnOuterMatRef}
            color="#facc15"
            transparent
            opacity={0.92}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 8]}>
          <ringGeometry args={[0.42, 0.48, 8]} />
          <meshBasicMaterial
            ref={lockOnInnerMatRef}
            color="#facc15"
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={lockOnGemRef} position={[0, 2.25, 0]} scale={[0.14, 0.22, 0.14]}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial
            ref={lockOnGemMatRef}
            color="#facc15"
            transparent
            opacity={0.95}
          />
        </mesh>
      </group>

      {/* Last Known Position (LKP) Sleek Stealth Floor Pin (ZERO wireframe collider capsules!) */}
      <group ref={lkpGroupRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.48, 24]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={1.1}
            transparent
            opacity={0.82}
          />
        </mesh>
      </group>

      {/* v8.9 Idea #8: Dojo Interactive Step-by-Step 3D Golden Target Ring & Floating Arrow */}
      <group ref={dojoGuideRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.92, 1.22, 24]} />
          <meshBasicMaterial
            color="#facc15"
            transparent
            opacity={0.9}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.32, 1.08, 1.8, 16, 1, true]} />
          <meshBasicMaterial
            color="#fde047"
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={dojoArrowRef} position={[0, 2.0, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.32, 0.62, 6]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
      </group>

      {/* Behind-Cover Secret Scandal Spot Soft Rose Spotlight Halo */}
      <group ref={secretSpotRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.75, 28]} />
          <meshBasicMaterial
            color="#f472b6"
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.35, 1.55, 2.7, 18, 1, true]} />
          <meshBasicMaterial
            color="#f472b6"
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Dramatic Arrest Cutscene Sweeping Red/Blue Police Spotlight */}
      <group ref={arrestSpotRef} visible={false}>
        <mesh position={[0, 2.8, 0]}>
          <cylinderGeometry args={[0.35, 2.2, 5.6, 20, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Pattern 2: Radiant Golden Celestial Beam for Angel Ascension Cutscene (😇) */}
      <group ref={angelBeamRef} visible={false}>
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.95, 2.1, 7.2, 20, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.28}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.1, 2.0, 24]} />
          <meshBasicMaterial
            color="#fde047"
            transparent
            opacity={0.62}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Pattern 3: Moody Indigo Spotlight + Cartoon Raincloud for Despair "orz" Cutscene (😱) */}
      <group ref={despairRainRef} visible={false}>
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.5, 1.9, 5.2, 18, 1, true]} />
          <meshBasicMaterial
            color="#60a5fa"
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <group position={[0, 2.55, 0]}>
          {[
            [0, 0.1, 0, 0.52],
            [-0.42, -0.02, 0.08, 0.38],
            [0.42, -0.02, -0.06, 0.38],
            [0.12, 0.04, 0.34, 0.34],
            [-0.14, 0.04, -0.34, 0.34],
          ].map(([cx, cy, cz, cr], ci) => (
            <mesh key={ci} position={[cx, cy, cz]}>
              <sphereGeometry args={[cr, 10, 8]} />
              <meshStandardMaterial color="#334155" roughness={0.95} />
            </mesh>
          ))}
          {[
            [-0.45, -0.95, 0.15],
            [-0.18, -1.25, -0.25],
            [0.14, -0.85, 0.3],
            [0.42, -1.15, -0.1],
            [0.0, -1.45, 0.05],
          ].map(([rx, ry, rz], ri) => (
            <mesh key={ri} position={[rx, ry, rz]}>
              <cylinderGeometry args={[0.014, 0.014, 0.65, 6]} />
              <meshBasicMaterial color="#93c5fd" transparent opacity={0.65} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
});
