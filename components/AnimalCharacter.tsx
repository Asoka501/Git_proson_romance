/**
 * Cycle 88, 89, 91, 92 & 93 — Unified 10-Bone `THREE.SkinnedMesh` Quadruped Anatomy,
 * Exact Spine Pivot-Locked Attachments, Sculpted Continuous Animal Heads, Curved Cupped Ears,
 * Warm Plush Fur Rim Shading & Living Blinking Eyes!
 *
 * Orientation: Strictly authored facing -Z. Floor Alignment: Feet/paws/hooves at Y = 0.
 */
import {useFrame} from '@react-three/fiber';
import React, {forwardRef, useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {
  createQuadrupedSkeleton,
  getSculptedAnimalEarGeometry,
  getSculptedAnimalHeadGeometry,
  getUnifiedQuadrupedGeometry,
  QBONE_BL_LOWER,
  QBONE_BL_UPPER,
  QBONE_BR_LOWER,
  QBONE_BR_UPPER,
  QBONE_FL_LOWER,
  QBONE_FL_UPPER,
  QBONE_FR_LOWER,
  QBONE_FR_UPPER,
  QBONE_NECK,
  QBONE_TORSO,
  QMAT_COAT,
  QMAT_PAW,
  QMAT_SOCK,
  type QuadSpecies,
} from '../engine/animalSkinnedBuilder';
import {
  CACHE_KEY_SKIN_RIM,
  makeBeautySkinRimOnBeforeCompile,
} from '../engine/characterShaders';
import {getAnimalCoatTexture} from '../engine/propAssets';

const DEFAULT_POSITION: [number, number, number] = [0, 0, 0];
const DEFAULT_ROTATION: [number, number, number] = [0, 0, 0];

export interface ProceduralAnimalProps {
  type?: 'dog' | 'cat' | 'horse' | 't-rex' | 'chicken';
  color?: string;
  state?: 'idle' | 'walk' | 'run';
  size?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  isPaused?: boolean;
}

interface AnimalAddonGeoBank {
  chickenBody: THREE.BufferGeometry;
  catTailCurve: THREE.BufferGeometry;
  dogTailCurve: THREE.BufferGeometry;
  horseTailCurve: THREE.BufferGeometry;
}

let cachedAddonBank: AnimalAddonGeoBank | null = null;

function buildSmoothLathe(
  pts: Array<[number, number]>,
  segs = 20,
  sx = 1,
  sz = 1,
): THREE.BufferGeometry {
  const curve = new THREE.SplineCurve(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)),
  );
  const sampled = curve.getPoints(Math.max(16, pts.length * 4));
  sampled[0].x = Math.max(0, pts[0][0]);
  sampled[sampled.length - 1].x = Math.max(0, pts[pts.length - 1][0]);
  const g = new THREE.LatheGeometry(sampled, segs);
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  g.computeVertexNormals();
  return g;
}

function buildFluffyTaperedTail(
  pts: THREE.Vector3[],
  baseR: number,
  segs = 18,
  tipFluff = 0.55,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const geom = new THREE.TubeGeometry(curve, segs, baseR, 12, false);
  const pos = geom.attributes.position;
  const center = new THREE.Vector3();
  const off = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 13);
    const t = THREE.MathUtils.clamp(ring / segs, 0, 1);
    curve.getPoint(t, center);
    off.set(
      pos.getX(i) - center.x,
      pos.getY(i) - center.y,
      pos.getZ(i) - center.z,
    );
    const fluff =
      Math.sin(t * Math.PI * 0.85 + 0.15) * (1.12 - t * (1 - tipFluff));
    off.multiplyScalar(Math.max(0.18, fluff));
    pos.setXYZ(i, center.x + off.x, center.y + off.y, center.z + off.z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function getAddonBank(): AnimalAddonGeoBank {
  if (cachedAddonBank) return cachedAddonBank;

  const chickenBody = buildSmoothLathe(
    [
      [0.0, -0.28],
      [0.142, -0.22],
      [0.205, -0.04],
      [0.194, 0.14],
      [0.122, 0.26],
      [0.0, 0.31],
    ],
    22,
    0.92,
    1.05,
  );
  chickenBody.rotateX(Math.PI / 2);

  const catTailCurve = buildFluffyTaperedTail(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.11, 0.12),
      new THREE.Vector3(0, 0.27, 0.16),
      new THREE.Vector3(0, 0.4, 0.09),
      new THREE.Vector3(0, 0.46, 0.15),
    ],
    0.036,
    18,
    0.72,
  );

  const dogTailCurve = buildFluffyTaperedTail(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, 0.13),
      new THREE.Vector3(0, 0.21, 0.22),
      new THREE.Vector3(0, 0.31, 0.19),
    ],
    0.052,
    16,
    0.62,
  );

  const horseTailCurve = buildFluffyTaperedTail(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.08, 0.13),
      new THREE.Vector3(0, -0.34, 0.18),
      new THREE.Vector3(0, -0.62, 0.13),
    ],
    0.088,
    18,
    0.58,
  );

  cachedAddonBank = {
    chickenBody,
    catTailCurve,
    dogTailCurve,
    horseTailCurve,
  };
  return cachedAddonBank;
}

/**
 * Reusable hook creating & updating a unified 10-bone `THREE.SkinnedMesh` quadruped body
 * with warm plush fur rim-light shading (Cycle 93)!
 */
export function useSkinnedQuadruped(params: {
  species: QuadSpecies;
  coatTex: THREE.CanvasTexture | null;
  coatColor: string;
  sockColor: string;
  pawColor: string;
  roughness?: number;
  castShadow: boolean;
}) {
  const {
    species,
    coatTex,
    coatColor,
    sockColor,
    pawColor,
    roughness = 0.72,
    castShadow,
  } = params;

  const skinned = useMemo(() => {
    const geom = getUnifiedQuadrupedGeometry(species);
    const rig = createQuadrupedSkeleton(species);
    const furRim = makeBeautySkinRimOnBeforeCompile('#fff5e6', 0.22);
    const coatMat = new THREE.MeshStandardMaterial({roughness, metalness: 0.02});
    coatMat.onBeforeCompile = furRim;
    coatMat.customProgramCacheKey = CACHE_KEY_SKIN_RIM;
    const sockMat = new THREE.MeshStandardMaterial({roughness, metalness: 0.02});
    sockMat.onBeforeCompile = furRim;
    sockMat.customProgramCacheKey = CACHE_KEY_SKIN_RIM;
    const pawMat = new THREE.MeshStandardMaterial({roughness: 0.44, metalness: 0.06});
    const mats = [coatMat, sockMat, pawMat];
    const mesh = new THREE.SkinnedMesh(geom, mats);
    mesh.add(rig.rootBone);
    rig.rootBone.updateMatrixWorld(true);
    mesh.bind(rig.skeleton);
    mesh.frustumCulled = false;
    return {mesh, mats, ...rig};
  }, [species, roughness]);

  useEffect(() => {
    return () => {
      for (let i = 0; i < skinned.mats.length; i++) skinned.mats[i].dispose();
    };
  }, [skinned]);

  useEffect(() => {
    const {mesh, mats} = skinned;
    mesh.castShadow = castShadow;
    const prevHadMap = Boolean(mats[QMAT_COAT].map);
    const nextHasMap = Boolean(coatTex);
    mats[QMAT_COAT].map = coatTex ?? null;
    mats[QMAT_COAT].color.set(coatTex ? '#ffffff' : coatColor);
    if (prevHadMap !== nextHasMap) mats[QMAT_COAT].needsUpdate = true;

    mats[QMAT_SOCK].color.set(sockColor);
    mats[QMAT_PAW].color.set(pawColor);
  }, [castShadow, coatColor, coatTex, pawColor, skinned, sockColor]);

  return skinned;
}

export const AnimalCharacter = React.memo(
  forwardRef<THREE.Group, ProceduralAnimalProps>(function AnimalCharacter(
    {
      type = 'dog',
      color = '#8b5a2b',
      state = 'idle',
      size = 1,
      position = DEFAULT_POSITION,
      rotation = DEFAULT_ROTATION,
      castShadow = true,
      isPaused = false,
    }: ProceduralAnimalProps,
    ref,
  ) {
    const hasSyncedPausePoseRef = useRef(false);
    useEffect(() => {
      hasSyncedPausePoseRef.current = false;
    }, [state, type, size]);
    const bank = useMemo(() => getAddonBank(), []);
    const coatTex = useMemo(
      () =>
        getAnimalCoatTexture(
          type === 'cat'
            ? 'cat_calico'
            : type === 'chicken'
              ? 'chicken'
              : type === 'horse'
                ? 'horse'
                : 'dog',
          color,
        ),
      [type, color],
    );

    const palette = useMemo(() => {
      const base = new THREE.Color(color);
      const dark = base.clone().multiplyScalar(0.56).getStyle();
      const belly = base.clone().lerp(new THREE.Color('#fffbeb'), 0.62).getStyle();
      return {dark, belly};
    }, [color]);

    const isBiped = type === 't-rex' || type === 'chicken';
    const quadSpecies: QuadSpecies =
      type === 'cat' ? 'cat' : type === 'horse' ? 'horse' : 'dog';

    const headGeo = useMemo(
      () => (isBiped ? null : getSculptedAnimalHeadGeometry(quadSpecies)),
      [isBiped, quadSpecies],
    );
    const earGeo = useMemo(
      () => (isBiped ? null : getSculptedAnimalEarGeometry(quadSpecies)),
      [isBiped, quadSpecies],
    );
    const furRimCompile = useMemo(
      () => makeBeautySkinRimOnBeforeCompile('#fff5e6', 0.22),
      [],
    );

    const skinnedQuad = useSkinnedQuadruped({
      species: quadSpecies,
      coatTex: isBiped ? null : coatTex,
      coatColor: color,
      sockColor:
        type === 'cat'
          ? '#fffbeb'
          : type === 'horse'
            ? color
            : palette.belly,
      pawColor:
        type === 'cat'
          ? '#ffffff'
          : type === 'horse'
            ? '#1e293b'
            : palette.belly,
      roughness: type === 'horse' ? 0.48 : 0.72,
      castShadow,
    });

    const torsoY = skinnedQuad.metrics.torsoY;
    const bodyRef = useRef<THREE.Group>(null);
    const headRef = useRef<THREE.Group>(null);
    const tailRef = useRef<THREE.Group>(null);
    const eyesRef = useRef<THREE.Group>(null);
    const earLRef = useRef<THREE.Group>(null);
    const earRRef = useRef<THREE.Group>(null);
    const leftWingRef = useRef<THREE.Group>(null);
    const rightWingRef = useRef<THREE.Group>(null);
    const backLeftLeg = useRef<THREE.Group>(null);
    const backRightLeg = useRef<THREE.Group>(null);
    const blinkSeedRef = useRef(Math.random() * 4.0);

    useFrame(({clock}) => {
      if (isPaused) {
        if (hasSyncedPausePoseRef.current) return;
        hasSyncedPausePoseRef.current = true;
      } else {
        hasSyncedPausePoseRef.current = false;
      }
      const t = clock.getElapsedTime();
      const speed = state === 'run' ? 14.5 : state === 'walk' ? 8.8 : 2.6;
      const intensity = state === 'idle' ? 0 : state === 'run' ? 0.52 : 0.32;
      const sinA = Math.sin(t * speed);
      const cosA = Math.cos(t * speed);
      const swing = sinA * intensity;
      const bounceY =
        state === 'idle'
          ? Math.sin(t * 2.6) * 0.009
          : Math.abs(sinA) * (state === 'run' ? 0.038 : 0.018);
      const pitchX =
        state === 'run' ? cosA * 0.05 : state === 'walk' ? cosA * 0.018 : 0;

      // Cycle 92: Exact Torso-Y Pivot Synchronization (head/neck/tail/saddle NEVER drift from SkinnedMesh!)
      if (bodyRef.current) {
        bodyRef.current.position.y = (isBiped ? 0 : torsoY) + bounceY;
        bodyRef.current.rotation.x = pitchX;
      }

      if (!isBiped) {
        const b = skinnedQuad.bones;
        const m = skinnedQuad.metrics;
        b[QBONE_TORSO].position.y = m.torsoY + bounceY;
        b[QBONE_TORSO].rotation.x = pitchX;

        b[QBONE_NECK].rotation.x = Math.sin(t * 2.4) * 0.035;
        b[QBONE_NECK].rotation.y = state === 'idle' ? Math.sin(t * 1.4) * 0.14 : 0;

        // Coordinated Diagonal Trot / Gallop with real knee & hock flexion (ZERO detached legs!)
        b[QBONE_FL_UPPER].rotation.x = swing;
        b[QBONE_FR_UPPER].rotation.x = -swing;
        b[QBONE_BL_UPPER].rotation.x = -swing;
        b[QBONE_BR_UPPER].rotation.x = swing;

        const liftA = Math.max(0, cosA) * intensity;
        const liftB = Math.max(0, -cosA) * intensity;
        b[QBONE_FL_LOWER].rotation.x = -liftA * 0.76;
        b[QBONE_FR_LOWER].rotation.x = -liftB * 0.76;
        b[QBONE_BL_LOWER].rotation.x = liftB * 0.66;
        b[QBONE_BR_LOWER].rotation.x = liftA * 0.66;
      } else {
        if (backLeftLeg.current && backRightLeg.current) {
          backLeftLeg.current.rotation.x = swing;
          backRightLeg.current.rotation.x = -swing;
        }
      }

      if (headRef.current) {
        headRef.current.rotation.x =
          type === 'chicken' && state !== 'idle'
            ? sinA * 0.16
            : Math.sin(t * 2.4) * 0.04;
        headRef.current.rotation.y =
          state === 'idle' ? Math.sin(t * 1.4) * 0.18 : 0;
        // Cycle 93: Cute curious pet head tilt when idle!
        headRef.current.rotation.z =
          !isBiped && state === 'idle' ? Math.sin(t * 1.1 + blinkSeedRef.current) * 0.09 : 0;
      }
      // Cycle 93: Living Pet Blinking & Playful Ear Twitching!
      if (eyesRef.current) {
        const bc = (t + blinkSeedRef.current) % 3.8;
        const blinkSquash =
          bc > 3.64 ? Math.max(0.12, 1 - Math.sin(((bc - 3.64) / 0.16) * Math.PI) * 0.88) : 1;
        eyesRef.current.scale.y = blinkSquash;
      }
      if (earLRef.current && earRRef.current) {
        const twitch =
          Math.sin(t * 2.3 + blinkSeedRef.current) > 0.92
            ? Math.sin(t * 26) * 0.14
            : 0;
        earLRef.current.rotation.z = 0.22 + twitch;
        earRRef.current.rotation.z = -0.22 - twitch * 0.5;
      }
      if (tailRef.current) {
        const wagSpeed = type === 'dog' ? (state === 'idle' ? 7.5 : 14) : 3.2;
        const wagAmp = type === 'dog' ? 0.55 : type === 'cat' ? 0.42 : 0.22;
        tailRef.current.rotation.y = Math.sin(t * wagSpeed) * wagAmp;
        if (type === 'cat') {
          tailRef.current.rotation.z = Math.cos(t * 2.4) * 0.18;
        }
      }
      if (leftWingRef.current && rightWingRef.current) {
        const flap =
          state === 'run'
            ? 0.4 + Math.abs(Math.sin(t * 22)) * 0.85
            : 0.08 + Math.sin(t * 3) * 0.04;
        leftWingRef.current.rotation.z = flap;
        rightWingRef.current.rotation.z = -flap;
      }
    });

    // === 1. SCULPTED FEATHERED CHICKEN (Kokekko) ===
    if (type === 'chicken') {
      return (
        <group
          ref={ref}
          position={position}
          rotation={rotation}
          scale={[size, size, size]}>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.26, 16]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <group ref={bodyRef}>
            <mesh geometry={bank.chickenBody} position={[0, 0.42, 0]} castShadow={castShadow}>
              <meshStandardMaterial
                map={coatTex ?? undefined}
                color={coatTex ? '#ffffff' : color}
                roughness={0.78}
              />
            </mesh>
            {[-0.085, 0.085].map((tx, ti) => (
              <mesh key={ti} position={[tx, 0.28, 0.01]} scale={[0.9, 1.1, 1.0]} castShadow={castShadow}>
                <sphereGeometry args={[0.068, 12, 10]} />
                <meshStandardMaterial color={palette.belly} roughness={0.78} />
              </mesh>
            ))}
            {([-1, 1] as const).map((side) => (
              <group
                key={side}
                ref={side < 0 ? leftWingRef : rightWingRef}
                position={[side * 0.18, 0.44, 0.02]}>
                <mesh position={[side * 0.03, -0.02, 0.01]} scale={[0.36, 0.72, 1.18]} castShadow={castShadow}>
                  <sphereGeometry args={[0.14, 14, 10]} />
                  <meshStandardMaterial color={palette.belly} roughness={0.76} />
                </mesh>
                {[0.08, 0.14, 0.19].map((fz, fi) => (
                  <mesh
                    key={fi}
                    position={[side * 0.045, -0.04 + fi * 0.015, fz]}
                    rotation={[0.2, side * 0.12, 0]}
                    scale={[0.25, 0.42, 1.1]}>
                    <sphereGeometry args={[0.065, 8, 6]} />
                    <meshStandardMaterial color={palette.dark} roughness={0.76} />
                  </mesh>
                ))}
              </group>
            ))}
            <group ref={tailRef} position={[0, 0.49, 0.25]}>
              {[-0.32, -0.16, 0, 0.16, 0.32].map((ang, i) => (
                <mesh
                  key={i}
                  position={[ang * 0.34, 0.07 + (2 - Math.abs(i - 2)) * 0.032, 0.09]}
                  rotation={[0.62, ang, 0]}
                  scale={[0.38, 1.48, 0.65]}
                  castShadow={castShadow}>
                  <coneGeometry args={[0.082, 0.22, 8]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? palette.dark : '#d97706'}
                    roughness={0.74}
                  />
                </mesh>
              ))}
            </group>
            <group ref={headRef} position={[0, 0.62, -0.22]}>
              <mesh castShadow={castShadow}>
                <sphereGeometry args={[0.135, 16, 14]} />
                <meshStandardMaterial
                  map={coatTex ?? undefined}
                  color={coatTex ? '#ffffff' : color}
                  roughness={0.74}
                />
              </mesh>
              {[
                [0, 0.135, -0.06, 0.042],
                [0, 0.162, -0.015, 0.052],
                [0, 0.155, 0.035, 0.048],
                [0, 0.125, 0.08, 0.038],
              ].map(([cx, cy, cz, cr], i) => (
                <mesh key={i} position={[cx, cy, cz]} scale={[0.52, 1.32, 0.9]}>
                  <sphereGeometry args={[cr, 8, 8]} />
                  <meshStandardMaterial color="#dc2626" roughness={0.42} />
                </mesh>
              ))}
              <mesh position={[0, 0.005, -0.15]} rotation={[-Math.PI / 2 - 0.12, 0, 0]} castShadow={castShadow}>
                <coneGeometry args={[0.042, 0.13, 8]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.36} />
              </mesh>
              <mesh position={[0, -0.025, -0.135]} rotation={[-Math.PI / 2 + 0.16, 0, 0]}>
                <coneGeometry args={[0.032, 0.1, 8]} />
                <meshStandardMaterial color="#d97706" roughness={0.4} />
              </mesh>
              {[-0.022, 0.022].map((wx, wi) => (
                <mesh key={wi} position={[wx, -0.072, -0.108]} scale={[0.62, 1.25, 0.65]}>
                  <sphereGeometry args={[0.028, 8, 8]} />
                  <meshStandardMaterial color="#dc2626" roughness={0.42} />
                </mesh>
              ))}
              <group ref={eyesRef}>
                {[-0.086, 0.086].map((ex, i) => (
                  <group key={i} position={[ex, 0.035, -0.095]}>
                    <mesh>
                      <sphereGeometry args={[0.03, 10, 8]} />
                      <meshBasicMaterial color="#fef3c7" />
                    </mesh>
                    <mesh position={[ex > 0 ? 0.006 : -0.006, 0, -0.012]}>
                      <sphereGeometry args={[0.022, 8, 8]} />
                      <meshBasicMaterial color="#09090b" />
                    </mesh>
                    <mesh position={[ex > 0 ? 0.002 : -0.01, 0.009, -0.026]}>
                      <sphereGeometry args={[0.0085, 6, 6]} />
                      <meshBasicMaterial color="#ffffff" />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>
          </group>
          <group ref={backLeftLeg} position={[-0.085, 0.25, 0.01]}>
            <ChickenLeg castShadow={castShadow} />
          </group>
          <group ref={backRightLeg} position={[0.085, 0.25, 0.01]}>
            <ChickenLeg castShadow={castShadow} />
          </group>
        </group>
      );
    }

    // === 2. UNIFIED 10-BONE SKINNED CALICO CAT (Mascot Cat Mike — Sculpted Head + Cupped Ears!) ===
    if (type === 'cat') {
      return (
        <group
          ref={ref}
          position={position}
          rotation={rotation}
          scale={[size, size, size]}>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.34, 18]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <primitive object={skinnedQuad.mesh} />

          {/* Exact Torso-Y Pivot Group (Zero head/tail/collar drift at full run!) */}
          <group ref={bodyRef} position={[0, torsoY, 0]}>
            <mesh position={[0, 0.37 - torsoY, -0.26]} scale={[0.78, 0.85, 0.65]}>
              <sphereGeometry args={[0.105, 12, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.43 - torsoY, -0.265]} rotation={[0.48, 0, 0]}>
              <torusGeometry args={[0.092, 0.018, 8, 18]} />
              <meshStandardMaterial color="#e11d48" roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.34 - torsoY, -0.328]}>
              <sphereGeometry args={[0.03, 10, 8]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
            </mesh>

            {/* Cycle 93: Continuous Sculpted Feline Head + Curved Cupped Ears + Blinking Emerald Eyes (-Z) */}
            <group ref={headRef} position={[0, 0.52 - torsoY, -0.34]}>
              <mesh geometry={headGeo ?? undefined} castShadow={castShadow}>
                <meshStandardMaterial
                  color="#fffbeb"
                  roughness={0.72}
                  onBeforeCompile={furRimCompile}
                  customProgramCacheKey={CACHE_KEY_SKIN_RIM}
                />
              </mesh>
              <mesh position={[0.062, 0.062, -0.018]} scale={[0.92, 0.84, 0.9]}>
                <sphereGeometry args={[0.105, 14, 12]} />
                <meshStandardMaterial color={color} roughness={0.76} />
              </mesh>
              <mesh position={[-0.068, 0.056, 0.02]} scale={[0.85, 0.8, 0.88]}>
                <sphereGeometry args={[0.094, 12, 10]} />
                <meshStandardMaterial color="#27272a" roughness={0.76} />
              </mesh>
              {/* Curved Cupped Feline Ears with Inner Pink Concha */}
              {([-1, 1] as const).map((side) => (
                <group
                  key={side}
                  ref={side < 0 ? earLRef : earRRef}
                  position={[side * 0.092, 0.1, 0.01]}
                  rotation={[0.06, -side * 0.24, -side * 0.22]}>
                  <mesh geometry={earGeo ?? undefined} castShadow={castShadow}>
                    <meshStandardMaterial
                      color={side > 0 ? color : '#27272a'}
                      roughness={0.74}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh
                    geometry={earGeo ?? undefined}
                    position={[0, 0.012, -0.008]}
                    scale={[0.68, 0.72, 0.7]}>
                    <meshStandardMaterial
                      color="#fda4af"
                      roughness={0.58}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              ))}
              {/* Cute Pink Button Nose & Whiskers */}
              <mesh position={[0, -0.022, -0.174]}>
                <sphereGeometry args={[0.017, 8, 8]} />
                <meshStandardMaterial color="#fb7185" roughness={0.2} metalness={0.12} />
              </mesh>
              {[-1, 1].map((side) =>
                [-0.18, 0, 0.18].map((ang, wi) => (
                  <mesh
                    key={`${side}_${wi}`}
                    position={[side * 0.105, -0.038 + wi * 0.012, -0.135]}
                    rotation={[0, -side * 0.22, side * (Math.PI / 2 + ang)]}>
                    <cylinderGeometry args={[0.0028, 0.0018, 0.11, 5]} />
                    <meshBasicMaterial color="#e2e8f0" />
                  </mesh>
                )),
              )}
              <group ref={eyesRef} position={[0, 0.024, 0]}>
                {[-0.06, 0.06].map((ex, i) => (
                  <group key={i} position={[ex, 0, -0.132]}>
                    <mesh scale={[1.06, 1.14, 0.45]}>
                      <sphereGeometry args={[0.032, 12, 10]} />
                      <meshBasicMaterial color="#10b981" />
                    </mesh>
                    <mesh position={[0, 0, -0.013]} scale={[0.38, 0.92, 0.45]}>
                      <sphereGeometry args={[0.024, 8, 8]} />
                      <meshBasicMaterial color="#09090b" />
                    </mesh>
                    <mesh position={[-0.009, 0.011, -0.02]}>
                      <sphereGeometry args={[0.009, 6, 6]} />
                      <meshBasicMaterial color="#ffffff" />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>

            <group ref={tailRef} position={[0, 0.4 - torsoY, 0.31]}>
              <mesh geometry={bank.catTailCurve} castShadow={castShadow}>
                <meshStandardMaterial
                  map={coatTex ?? undefined}
                  color={coatTex ? '#ffffff' : color}
                  roughness={0.75}
                />
              </mesh>
            </group>
          </group>
        </group>
      );
    }

    // === 3. UNIFIED 10-BONE SKINNED ROYAL HORSE (Prince — Sculpted Equine Head & Cupped Ears!) ===
    if (type === 'horse') {
      return (
        <group
          ref={ref}
          position={position}
          rotation={rotation}
          scale={[size, size, size]}>
          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.62, 20]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          <primitive object={skinnedQuad.mesh} />

          <group ref={bodyRef} position={[0, torsoY, 0]}>
            <mesh position={[0, 1.12 - torsoY, 0.02]} scale={[1.22, 0.56, 1.18]}>
              <cylinderGeometry args={[0.25, 0.28, 0.32, 16]} />
              <meshStandardMaterial color="#9f1239" roughness={0.62} />
            </mesh>
            <mesh position={[0, 1.02 - torsoY, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.31, 0.024, 8, 22]} />
              <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, 1.24 - torsoY, 0.02]} scale={[0.92, 0.4, 1.05]} castShadow>
              <sphereGeometry args={[0.22, 12, 10]} />
              <meshStandardMaterial color="#451a03" roughness={0.42} />
            </mesh>
            {[-0.29, 0.29].map((sx, i) => (
              <group key={i} position={[sx, 0.88 - torsoY, 0.02]}>
                <mesh position={[0, 0.14, 0]}>
                  <boxGeometry args={[0.022, 0.28, 0.032]} />
                  <meshStandardMaterial color="#451a03" roughness={0.5} />
                </mesh>
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.048, 0.012, 6, 12]} />
                  <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            ))}

            {/* Flowing Silver-Gold Mane + Cycle 93 Continuous Sculpted Equine Head & Cupped Ears (-Z) */}
            <group position={[0, 1.05 - torsoY, -0.42]} rotation={[-0.48, 0, 0]}>
              {[0.08, 0.18, 0.28, 0.38, 0.48].map((my, i) => (
                <mesh key={i} position={[0, my, 0.135]} rotation={[0.25, 0, 0]} scale={[0.52, 1.25, 0.95]}>
                  <sphereGeometry args={[0.075, 10, 8]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.52} />
                </mesh>
              ))}
              <group ref={headRef} position={[0, 0.54, -0.02]} rotation={[0.72, 0, 0]}>
                <mesh geometry={headGeo ?? undefined} castShadow={castShadow}>
                  <meshStandardMaterial
                    color={color}
                    roughness={0.48}
                    onBeforeCompile={furRimCompile}
                    customProgramCacheKey={CACHE_KEY_SKIN_RIM}
                  />
                </mesh>
                {/* Soft Velvet Muzzle Tip & Bridle */}
                <mesh position={[0, -0.058, -0.355]} scale={[0.92, 0.78, 0.72]}>
                  <sphereGeometry args={[0.07, 12, 10]} />
                  <meshStandardMaterial color="#d6c5b8" roughness={0.62} />
                </mesh>
                <mesh position={[0, -0.045, -0.27]}>
                  <torusGeometry args={[0.082, 0.013, 6, 16]} />
                  <meshStandardMaterial color="#451a03" roughness={0.45} />
                </mesh>
                {[-0.085, 0.085].map((bx, bi) => (
                  <mesh key={bi} position={[bx, -0.055, -0.28]} rotation={[0, Math.PI / 2, 0]}>
                    <torusGeometry args={[0.026, 0.006, 6, 12]} />
                    <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
                  </mesh>
                ))}
                {/* Curved Cupped Equine Ears */}
                {([-1, 1] as const).map((side) => (
                  <group
                    key={side}
                    ref={side < 0 ? earLRef : earRRef}
                    position={[side * 0.074, 0.1, 0.035]}
                    rotation={[0.12, -side * 0.2, -side * 0.18]}>
                    <mesh geometry={earGeo ?? undefined} castShadow={castShadow}>
                      <meshStandardMaterial color={color} roughness={0.52} side={THREE.DoubleSide} />
                    </mesh>
                  </group>
                ))}
                <group ref={eyesRef} position={[0, 0.032, 0]}>
                  {[-0.098, 0.098].map((ex, i) => (
                    <group key={i} position={[ex, 0, -0.068]}>
                      <mesh>
                        <sphereGeometry args={[0.028, 10, 8]} />
                        <meshBasicMaterial color="#0f172a" />
                      </mesh>
                      <mesh position={[ex > 0 ? 0.012 : -0.012, 0.01, -0.015]}>
                        <sphereGeometry args={[0.009, 6, 6]} />
                        <meshBasicMaterial color="#ffffff" />
                      </mesh>
                    </group>
                  ))}
                </group>
              </group>
            </group>

            <group ref={tailRef} position={[0, 1.0 - torsoY, 0.62]}>
              <mesh geometry={bank.horseTailCurve} castShadow={castShadow}>
                <meshStandardMaterial color="#f1f5f9" roughness={0.55} />
              </mesh>
            </group>
          </group>
        </group>
      );
    }

    // === 4. UNIFIED 10-BONE SKINNED PRISON K9 GUARD DOG (Sculpted Continuous Canine Head + Cupped Ears!) ===
    return (
      <group
        ref={ref}
        position={position}
        rotation={rotation}
        scale={[size, size, size]}>
        <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.45, 18]} />
          <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <primitive object={skinnedQuad.mesh} />

        {/* Exact Torso-Y Pivot Group (K9 Vest, Sculpted Head & Wagging Tail stay 100% locked to spine!) */}
        <group ref={bodyRef} position={[0, torsoY, 0]}>
          {/* Tactical Navy K9 Harness Vest + Gold Officer Star Badge */}
          <mesh position={[0, 0.5 - torsoY, -0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 1.02, 1.04]}>
            <cylinderGeometry args={[0.184, 0.194, 0.34, 18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.665 - torsoY, -0.05]}>
            <boxGeometry args={[0.07, 0.042, 0.25]} />
            <meshStandardMaterial color="#facc15" metalness={0.75} roughness={0.28} />
          </mesh>
          {[-0.192, 0.192].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0.52 - torsoY, -0.05]}>
              <octahedronGeometry args={[0.042, 0]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
            </mesh>
          ))}
          <mesh position={[0, 0.47 - torsoY, -0.35]} scale={[0.85, 0.95, 0.72]}>
            <sphereGeometry args={[0.145, 14, 12]} />
            <meshStandardMaterial color={palette.belly} roughness={0.78} />
          </mesh>

          {/* Cycle 93: Continuous Sculpted Canine Head + Glossy Wet Nose + Cupped Ears + Blinking Eyes (-Z) */}
          <group ref={headRef} position={[0, 0.69 - torsoY, -0.46]}>
            <mesh geometry={headGeo ?? undefined} castShadow={castShadow}>
              <meshStandardMaterial
                map={coatTex ?? undefined}
                color={coatTex ? '#ffffff' : color}
                roughness={0.7}
                onBeforeCompile={furRimCompile}
                customProgramCacheKey={CACHE_KEY_SKIN_RIM}
              />
            </mesh>
            {/* Soft Cream Muzzle Cheek Blend + Glossy Wet Nose + Happy Pink Tongue */}
            {[-0.036, 0.036].map((jx, ji) => (
              <mesh key={ji} position={[jx, -0.058, -0.175]} scale={[0.92, 0.76, 0.95]}>
                <sphereGeometry args={[0.044, 10, 8]} />
                <meshStandardMaterial color={palette.belly} roughness={0.76} />
              </mesh>
            ))}
            <mesh position={[0, -0.025, -0.278]} scale={[1.18, 0.85, 0.8]}>
              <sphereGeometry args={[0.036, 12, 10]} />
              <meshStandardMaterial color="#09090b" roughness={0.14} metalness={0.25} />
            </mesh>
            <mesh position={[0, -0.086, -0.205]} rotation={[0.35, 0, 0]} scale={[0.68, 0.38, 1.15]}>
              <sphereGeometry args={[0.034, 10, 8]} />
              <meshStandardMaterial color="#fb7185" roughness={0.35} />
            </mesh>
            {/* Curved Cupped Perky Canine Ears with Pink Inner Concha */}
            {([-1, 1] as const).map((side) => (
              <group
                key={side}
                ref={side < 0 ? earLRef : earRRef}
                position={[side * 0.1, 0.1, 0.018]}
                rotation={[0.08, -side * 0.25, -side * 0.22]}>
                <mesh geometry={earGeo ?? undefined} castShadow={castShadow}>
                  <meshStandardMaterial
                    color={palette.dark}
                    roughness={0.74}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh
                  geometry={earGeo ?? undefined}
                  position={[0, 0.012, -0.009]}
                  scale={[0.66, 0.72, 0.7]}>
                  <meshStandardMaterial
                    color="#fda4af"
                    roughness={0.62}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            ))}
            <group ref={eyesRef} position={[0, 0.038, 0]}>
              {[-0.066, 0.066].map((ex, i) => (
                <group key={i} position={[ex, 0, -0.132]}>
                  <mesh scale={[1.05, 1.05, 0.6]}>
                    <sphereGeometry args={[0.032, 10, 8]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0, 0, -0.014]} scale={[0.92, 0.92, 0.55]}>
                    <sphereGeometry args={[0.025, 10, 8]} />
                    <meshBasicMaterial color="#92400e" />
                  </mesh>
                  <mesh position={[0, 0, -0.02]} scale={[0.7, 0.7, 0.5]}>
                    <sphereGeometry args={[0.018, 8, 8]} />
                    <meshBasicMaterial color="#09090b" />
                  </mesh>
                  <mesh position={[-0.008, 0.01, -0.026]}>
                    <sphereGeometry args={[0.009, 6, 6]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0, 0.046, 0.006]} scale={[1.25, 0.65, 0.6]}>
                    <sphereGeometry args={[0.019, 6, 6]} />
                    <meshStandardMaterial color={palette.belly} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>

          <group ref={tailRef} position={[0, 0.53 - torsoY, 0.4]}>
            <mesh geometry={bank.dogTailCurve} castShadow={castShadow}>
              <meshStandardMaterial color={palette.dark} roughness={0.75} />
            </mesh>
          </group>
        </group>
      </group>
    );
  }),
);

function ChickenLeg({castShadow}: {castShadow: boolean}) {
  return (
    <group>
      <mesh position={[0, -0.115, 0]} castShadow={castShadow}>
        <cylinderGeometry args={[0.018, 0.014, 0.23, 8]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>
      {[-0.35, 0, 0.35].map((ang, i) => (
        <mesh
          key={i}
          position={[Math.sin(ang) * 0.03, -0.24, -0.035]}
          rotation={[0, ang, 0]}>
          <boxGeometry args={[0.016, 0.014, 0.075]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}
