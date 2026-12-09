/**
 * Milestone 1 / Sprint 1.3c — Zero-Allocation Articulated Cloth & Hair Physics Solver.
 * Drives 10-panel pleated skirts, 4-panel split coat-tails, 2-segment silk ties/scarves,
 * and 5-strand flowing hair locks with spring-damper inertia, thigh push-out collision,
 * centrifugal spin flare, and traveling wind-gust ripples at 60fps with zero GC overhead.
 */
import * as THREE from 'three';

export const SKIRT_PANEL_COUNT = 10;
export const COAT_PANEL_COUNT = 4;

export interface ClothPanelRuntime {
  /** Outward lift/flare angle (radians, 0 = resting drape, >0 = flared outward/upward) */
  lift: number;
  liftVel: number;
  /** Sideways sway/twist angle (radians) */
  sway: number;
  swayVel: number;
}

export interface CharacterClothState {
  skirt: ClothPanelRuntime[];
  coat: ClothPanelRuntime[];
  tieUpper: number;
  tieUpperVel: number;
  tieLower: number;
  tieLowerVel: number;
  tieSide: number;
  tieSideVel: number;
  hairBack: [number, number, number];
  hairBackVel: [number, number, number];
  hairSide: [number, number];
  hairSideVel: [number, number];
  /** Dangling earring pendulum sway */
  earringSway: number;
  earringSwayVel: number;
  /** Cute bouncy crown ahoge hair strand */
  ahogeBounce: number;
  ahogeBounceVel: number;
  /** Twin back waist-bow fluttering streamers */
  bowTailLift: number;
  bowTailLiftVel: number;
  bowTailSway: number;
  bowTailSwayVel: number;
  /** Smoothly filtered character wind-gust energy [0..1.4] */
  gustEnergy: number;
}

export function createCharacterClothState(): CharacterClothState {
  const skirt: ClothPanelRuntime[] = [];
  for (let i = 0; i < SKIRT_PANEL_COUNT; i++) {
    skirt.push({lift: 0.06, liftVel: 0, sway: 0, swayVel: 0});
  }
  const coat: ClothPanelRuntime[] = [];
  for (let i = 0; i < COAT_PANEL_COUNT; i++) {
    coat.push({lift: 0.08, liftVel: 0, sway: 0, swayVel: 0});
  }
  return {
    skirt,
    coat,
    tieUpper: 0.04,
    tieUpperVel: 0,
    tieLower: 0.05,
    tieLowerVel: 0,
    tieSide: 0,
    tieSideVel: 0,
    hairBack: [-0.08, -0.08, -0.08],
    hairBackVel: [0, 0, 0],
    hairSide: [0.02, 0.02],
    hairSideVel: [0, 0],
    earringSway: 0,
    earringSwayVel: 0,
    ahogeBounce: 0,
    ahogeBounceVel: 0,
    bowTailLift: 0.14,
    bowTailLiftVel: 0,
    bowTailSway: 0,
    bowTailSwayVel: 0,
    gustEnergy: 0,
  };
}

function stepSpring(
  val: number,
  vel: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): [number, number] {
  const acc = (target - val) * stiffness - vel * damping;
  const nextVel = vel + acc * dt;
  const nextVal = val + nextVel * dt;
  return [nextVal, nextVel];
}

export interface ClothStepInput {
  dt: number;
  time: number;
  /** Normalized forward speed [0..1.2] */
  speedNorm: number;
  /** Stride sine [-1..1] */
  strideSin: number;
  /** Left thigh forward pitch (+X = forward -Z) */
  leftLegX: number;
  /** Right thigh forward pitch (+X = forward -Z) */
  rightLegX: number;
  /** Right leg outward kick abduction */
  rightLegZ: number;
  /** Spin / dance / turn centrifugal energy [0..1.2] */
  spinEnergy: number;
  /** Direct gust / breeze trigger (0 = calm ambient breeze, 1 = strong wind gust) */
  windGust: number;
  /** Optional stage/tutu shorter flare multiplier */
  flareScale?: number;
}

/**
 * Steps all multi-panel cloth & hair physics in-place (zero allocations).
 */
export function stepCharacterCloth(
  st: CharacterClothState,
  inp: ClothStepInput,
): void {
  const dt = Math.min(inp.dt, 0.033);
  const t = inp.time;
  const targetGust = inp.windGust;
  st.gustEnergy += (targetGust - st.gustEnergy) * (1 - Math.exp(-8.5 * dt));
  const gust = st.gustEnergy;
  const spd = inp.speedNorm;
  const flareMul = inp.flareScale ?? 1.0;

  // 1. 10-Panel Articulated Pleated Skirt
  // Panel angle phi: 0 = exact back (+Z), PI = exact front (-Z), +PI/2 = right (+X), -PI/2 = left (-X)
  for (let i = 0; i < SKIRT_PANEL_COUNT; i++) {
    const p = st.skirt[i];
    const phi = (i / SKIRT_PANEL_COUNT) * Math.PI * 2;
    const dirX = Math.sin(phi); // +X = right, -X = left
    const dirZ = Math.cos(phi); // +Z = back, -Z = front

    // Ambient soft silk micro-ripple (always alive so cloth never looks frozen!)
    const ambientWave =
      Math.sin(t * 3.8 + phi * 2.0) * 0.032 +
      Math.cos(t * 2.3 - phi * 3.0) * 0.018;

    // Velocity drag: back panels (+Z) trail outward; front panels (-Z) press gently back unless pushed by knees
    const speedTrail = Math.max(0, dirZ) * spd * 0.34 + Math.abs(dirX) * spd * 0.14;

    // Thigh collision push-out!
    // Left thigh is on -X (dirX < 0); Right thigh is on +X (dirX > 0).
    // Positive legX swings forward (-Z -> dirZ < 0); negative legX swings backward (+Z -> dirZ > 0).
    let thighPush = 0;
    const leftSideWeight = Math.max(0, -dirX * 0.72 + 0.42);
    const rightSideWeight = Math.max(0, dirX * 0.72 + 0.42);

    if (inp.leftLegX > 0.05 && dirZ < 0.25) {
      thighPush = Math.max(
        thighPush,
        inp.leftLegX * Math.max(0, -dirZ + 0.25) * leftSideWeight * 0.92,
      );
    } else if (inp.leftLegX < -0.05 && dirZ > -0.25) {
      thighPush = Math.max(
        thighPush,
        -inp.leftLegX * Math.max(0, dirZ + 0.25) * leftSideWeight * 0.85,
      );
    }

    if (inp.rightLegX > 0.05 && dirZ < 0.25) {
      thighPush = Math.max(
        thighPush,
        inp.rightLegX * Math.max(0, -dirZ + 0.25) * rightSideWeight * 0.92,
      );
    } else if (inp.rightLegX < -0.05 && dirZ > -0.25) {
      thighPush = Math.max(
        thighPush,
        -inp.rightLegX * Math.max(0, dirZ + 0.25) * rightSideWeight * 0.85,
      );
    }
    if (inp.rightLegZ > 0.1 && dirX > 0.2) {
      thighPush = Math.max(thighPush, inp.rightLegZ * dirX * 0.95);
    }

    // Centrifugal spin / gala hip-sway flare
    const spinFlare = inp.spinEnergy * (0.28 + 0.12 * Math.sin(t * 7.5 + phi * 2));

    // Dramatic traveling wind-gust ripple around the hem
    const gustWave =
      gust *
      (0.56 +
        Math.sin(t * 15.0 + phi * 2.0) * 0.2 +
        Math.cos(t * 11.0 - phi * 3.0) * 0.12);

    const targetLift = THREE.MathUtils.clamp(
      (0.065 + ambientWave + speedTrail + thighPush + spinFlare + gustWave) *
        flareMul,
      -0.05,
      1.18,
    );

    const targetSway = THREE.MathUtils.clamp(
      Math.sin(t * 5.2 + phi * 2.0) * (0.04 + spd * 0.08 + gust * 0.24) +
        inp.strideSin * 0.06 * spd,
      -0.38,
      0.38,
    );

    const [nl, nlv] = stepSpring(p.lift, p.liftVel, targetLift, 115, 11.5, dt);
    const [ns, nsv] = stepSpring(p.sway, p.swayVel, targetSway, 95, 10.0, dt);
    p.lift = THREE.MathUtils.clamp(nl, -0.08, 1.24);
    p.liftVel = nlv;
    p.sway = THREE.MathUtils.clamp(ns, -0.42, 0.42);
    p.swayVel = nsv;
  }

  // 2. 4-Panel Split Flowing Coat-Tails: [rear-left, rear-right, side-left, side-right]
  const coatPhis = [-0.42, 0.42, -1.18, 1.18];
  for (let i = 0; i < COAT_PANEL_COUNT; i++) {
    const c = st.coat[i];
    const phi = coatPhis[i];
    const isLeft = phi < 0;
    const legBack = Math.max(0, isLeft ? -inp.leftLegX : -inp.rightLegX);
    const wave =
      Math.sin(t * 4.4 + i * 1.4) * (0.03 + spd * 0.09 + gust * 0.22);
    const targetLift = THREE.MathUtils.clamp(
      0.08 +
        spd * (i < 2 ? 0.52 : 0.34) +
        legBack * 0.55 +
        inp.spinEnergy * 0.38 +
        gust * (0.58 + Math.sin(t * 13 + i * 1.7) * 0.18) +
        wave,
      0.02,
      1.15,
    );
    const targetSway = THREE.MathUtils.clamp(
      (isLeft ? -1 : 1) * (0.04 + spd * 0.12 + gust * 0.22) +
        Math.sin(t * 6.0 + i * 1.9) * (0.04 + gust * 0.16),
      -0.45,
      0.45,
    );
    const [cl, clv] = stepSpring(c.lift, c.liftVel, targetLift, 92, 10.2, dt);
    const [cs, csv] = stepSpring(c.sway, c.swayVel, targetSway, 85, 9.5, dt);
    c.lift = THREE.MathUtils.clamp(cl, 0.0, 1.22);
    c.liftVel = clv;
    c.sway = THREE.MathUtils.clamp(cs, -0.48, 0.48);
    c.swayVel = csv;
  }

  // 3. 2-Segment Chained Necktie / Scarf / Waist-Ribbon Physics
  const targetTieUpper = THREE.MathUtils.clamp(
    0.05 +
      spd * 0.26 +
      gust * (0.62 + Math.sin(t * 16.5) * 0.22) +
      Math.sin(t * 3.4) * 0.035,
    -0.12,
    1.05,
  );
  const [tu, tuv] = stepSpring(
    st.tieUpper,
    st.tieUpperVel,
    targetTieUpper,
    130,
    11.0,
    dt,
  );
  st.tieUpper = tu;
  st.tieUpperVel = tuv;

  // Lower segment whips with delayed phase relative to upper segment!
  const targetTieLower = THREE.MathUtils.clamp(
    tu * 0.65 +
      Math.sin(t * 14.0 - 0.9) * (0.04 + spd * 0.16 + gust * 0.34),
    -0.55,
    1.1,
  );
  const [tl, tlv] = stepSpring(
    st.tieLower,
    st.tieLowerVel,
    targetTieLower,
    90,
    8.5,
    dt,
  );
  st.tieLower = tl;
  st.tieLowerVel = tlv;

  const targetTieSide =
    Math.sin(t * 6.5) * (0.04 + spd * 0.14 + gust * 0.45) +
    inp.strideSin * 0.12 * spd;
  const [ts, tsv] = stepSpring(
    st.tieSide,
    st.tieSideVel,
    targetTieSide,
    88,
    8.8,
    dt,
  );
  st.tieSide = THREE.MathUtils.clamp(ts, -0.68, 0.68);
  st.tieSideVel = tsv;

  // 4. 5-Strand Flowing Hair Locks (3 rear + 2 front side locks)
  // Rear locks trail strictly BACKWARD (+Z -> NEGATIVE rotation.x!)
  for (let i = 0; i < 3; i++) {
    const phase = i * 1.15;
    const targetBack = THREE.MathUtils.clamp(
      -0.06 -
        spd * (0.38 + (i === 1 ? 0.08 : 0)) -
        Math.abs(inp.strideSin) * 0.09 * spd -
        inp.spinEnergy * 0.28 -
        gust * (0.52 + Math.sin(t * 14.5 + phase) * 0.16) -
        Math.sin(t * 3.1 + phase) * 0.028,
      -1.08,
      -0.03,
    );
    const [hb, hbv] = stepSpring(
      st.hairBack[i],
      st.hairBackVel[i],
      targetBack,
      95,
      9.8,
      dt,
    );
    st.hairBack[i] = THREE.MathUtils.clamp(hb, -1.12, -0.03);
    st.hairBackVel[i] = hbv;
  }

  for (let i = 0; i < 2; i++) {
    const dir = i === 0 ? -1 : 1;
    const targetSide = THREE.MathUtils.clamp(
      dir * (0.04 + spd * 0.16 + gust * 0.34 + inp.spinEnergy * 0.22) +
        Math.sin(t * 5.6 + i * 2.1) * (0.025 + gust * 0.14),
      -0.55,
      0.55,
    );
    const [hs, hsv] = stepSpring(
      st.hairSide[i],
      st.hairSideVel[i],
      targetSide,
      105,
      10.5,
      dt,
    );
    st.hairSide[i] = THREE.MathUtils.clamp(hs, -0.58, 0.58);
    st.hairSideVel[i] = hsv;
  }

  // 5. Dangling Pearl/Gold Earrings Pendulum Inertia
  const targetEar = THREE.MathUtils.clamp(
    inp.strideSin * (0.28 + spd * 0.35) +
      Math.sin(t * 6.4) * (0.08 + gust * 0.42 + inp.spinEnergy * 0.36),
    -0.85,
    0.85,
  );
  const [es, esv] = stepSpring(
    st.earringSway,
    st.earringSwayVel,
    targetEar,
    78,
    5.8,
    dt,
  );
  st.earringSway = THREE.MathUtils.clamp(es, -0.92, 0.92);
  st.earringSwayVel = esv;

  // 6. Bouncy Crown Ahoge Hair Strand (reacts playfully to footsteps, spin & breeze!)
  const targetAhoge = THREE.MathUtils.clamp(
    Math.abs(inp.strideSin) * spd * 0.36 +
      Math.sin(t * 4.8) * (0.08 + gust * 0.32 + inp.spinEnergy * 0.25),
    -0.45,
    0.65,
  );
  const [ab, abv] = stepSpring(
    st.ahogeBounce,
    st.ahogeBounceVel,
    targetAhoge,
    115,
    6.4,
    dt,
  );
  st.ahogeBounce = THREE.MathUtils.clamp(ab, -0.52, 0.72);
  st.ahogeBounceVel = abv;

  // 7. Twin Flowing Back Waist-Bow Satin Streamers (trails gracefully behind +Z!)
  const targetBowLift = THREE.MathUtils.clamp(
    0.16 +
      spd * 0.54 +
      inp.spinEnergy * 0.44 +
      gust * (0.72 + Math.sin(t * 14.2) * 0.2) +
      Math.sin(t * 3.8) * 0.05,
    0.06,
    1.28,
  );
  const [bl, blv] = stepSpring(
    st.bowTailLift,
    st.bowTailLiftVel,
    targetBowLift,
    82,
    7.8,
    dt,
  );
  st.bowTailLift = THREE.MathUtils.clamp(bl, 0.04, 1.32);
  st.bowTailLiftVel = blv;

  const targetBowSway = THREE.MathUtils.clamp(
    inp.strideSin * 0.24 * (0.35 + spd) +
      Math.sin(t * 5.8) * (0.08 + gust * 0.36 + inp.spinEnergy * 0.3),
    -0.65,
    0.65,
  );
  const [bs, bsv] = stepSpring(
    st.bowTailSway,
    st.bowTailSwayVel,
    targetBowSway,
    76,
    7.2,
    dt,
  );
  st.bowTailSway = THREE.MathUtils.clamp(bs, -0.7, 0.7);
  st.bowTailSwayVel = bsv;
}
