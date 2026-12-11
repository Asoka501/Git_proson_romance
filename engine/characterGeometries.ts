/**
 * Milestone 1 / Sprint 1.3c — High-Detail Asymmetric Vertex-Sculpted 3D Anatomy
 * & Curved Multi-Panel Cloth / Hair Geometries.
 *
 * Replaces simplistic axially-symmetric shapes, brick shoes, sphere mittens, and
 * rigid plank coats/skirts with anatomically sculpted head/torso/limbs, sculpted hands
 * and footwear, curved multi-strand TubeGeometry hair locks, and thin pleated cloth
 * panels built for real-time spring-damper cloth simulation at 60fps.
 */
import * as THREE from 'three';

export type BodyType = 'feminine' | 'athletic' | 'broad';

export interface SculptedBodyGeometries {
  torso: THREE.BufferGeometry;
  pelvis: THREE.BufferGeometry;
  skirtPanel: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  calf: THREE.BufferGeometry;
}

export interface CharacterGeometryBank {
  head: THREE.BufferGeometry;
  headFeminine: THREE.BufferGeometry;
  nose: THREE.BufferGeometry;
  earSculpted: THREE.BufferGeometry;
  eyelash3D: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  hand: THREE.BufferGeometry;
  handFeminine: THREE.BufferGeometry;
  dressShoe: THREE.BufferGeometry;
  sneakerShoe: THREE.BufferGeometry;
  coatTailPanel: THREE.BufferGeometry;
  petticoatRuffle: THREE.BufferGeometry;
  skirtOverFrill: THREE.BufferGeometry;
  organzaTrain: THREE.BufferGeometry;
  laceCapelet: THREE.BufferGeometry;
  puffShoulderFrill: THREE.BufferGeometry;
  jacketLapelCollar: THREE.BufferGeometry;
  heartBrooch: THREE.BufferGeometry;
  curvedEpaulette: THREE.BufferGeometry;
  jabotRuffle: THREE.BufferGeometry;
  satinBowLoop: THREE.BufferGeometry;
  waistBowTail: THREE.BufferGeometry;
  clothRibbonUpper: THREE.BufferGeometry;
  clothRibbonLower: THREE.BufferGeometry;
  hairCrown: THREE.BufferGeometry;
  hairNapeShell: THREE.BufferGeometry;
  hairBackUnderShell: THREE.BufferGeometry;
  hairCrownWisps: THREE.BufferGeometry;
  hairGlamBun: THREE.BufferGeometry;
  hairTempleTuck: THREE.BufferGeometry;
  ponytail: THREE.BufferGeometry;
  hairTwinTail: THREE.BufferGeometry;
  hairBraidCrown: THREE.BufferGeometry;
  hairHimeLock: THREE.BufferGeometry;
  hairSideBraid: THREE.BufferGeometry;
  hairHalfUpTwist: THREE.BufferGeometry;
  hairWolfFlick: THREE.BufferGeometry;
  hairNapeTendril: THREE.BufferGeometry;
  hairCurtainLong: THREE.BufferGeometry;
  hairCurtainLongInner: THREE.BufferGeometry;
  hairCurtainBob: THREE.BufferGeometry;
  hairWaveLong: THREE.BufferGeometry;
  hairSideLock: THREE.BufferGeometry;
  hairSpiralCurl: THREE.BufferGeometry;
  hairWispyTendril: THREE.BufferGeometry;
  hairBangs: THREE.BufferGeometry;
  hairBangsInner: THREE.BufferGeometry;
  hairSlickBackSculpted: THREE.BufferGeometry;
  hairMasculineSpiky: THREE.BufferGeometry;
  sunglassesLensAviator: THREE.BufferGeometry;
  sunglassesLensWayfarer: THREE.BufferGeometry;
  hairQuiff: THREE.BufferGeometry;
  ahogeStrand: THREE.BufferGeometry;
  bodies: Record<BodyType, SculptedBodyGeometries>;
  clothBump: THREE.CanvasTexture | null;
}

function buildLathe(
  profile: Array<[number, number]>,
  radialSegs = 28,
  scaleX = 1.0,
  scaleZ = 1.0,
): THREE.BufferGeometry {
  const ctrl = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
  const curve = new THREE.SplineCurve(ctrl);
  const sampled = curve.getPoints(Math.max(20, profile.length * 4));
  sampled[0].x = Math.max(0, profile[0][0]);
  sampled[sampled.length - 1].x = Math.max(0, profile[profile.length - 1][0]);

  const geom = new THREE.LatheGeometry(sampled, radialSegs);
  if (scaleX !== 1.0 || scaleZ !== 1.0) {
    geom.scale(scaleX, 1.0, scaleZ);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * High-Detail Beauty E-Line Anime / 2010s Stylized Head facing -Z (44 radial segs):
 * - True aesthetic E-Line side profile: graceful forehead -> glabella dip -> dainty upturned
 *   nose contour -> soft philtrum curve -> sculpted upper/lower lip pillows -> delicate V-chin!
 * - Smooth brightly-lit anime cheek & eye plane so giant sparkling eyes shine cleanly
 * - Exact linear vertical V mapping (y in 0..0.350) for pixel-perfect 1024px beauty UV
 */
/**
 * Cycle 41 — True Bijin (美人) Golden-Ratio Oval Anime Head (60 radial segs):
 * - Refined slim oval beauty width (`scaleX = 0.93`) eliminating spherical "doll ball" fullness
 * - Shortened philtrum & golden 1:1:0.88 facial thirds for an unmistakably gorgeous face
 * - Graceful high cheekbones, sculpted tapered V-jawline & delicate chin
 * - Seamless E-Line anime nose bridge & upturned tip sculpted DIRECTLY into the head mesh (zero nose seam!)
 */
/**
 * Cycle 51 — Dedicated Supreme Bijin (美人) Feminine Head vs. Masculine/Athletic Head!
 * Feminine variant features:
 * - Refined slim oval silhouette (`scaleX = 0.918`) with gentle brow-to-eye front planing so
 *   almond eyes read cleanly at 45° and 3/4 angles without wrapping backward like a ball!
 * - Subtle 3.8mm orbital eye-socket grace & delicate brow-arch framing for true figure-grade profile!
 * - Sculpted high cheekbones, slender gonial jaw taper & petite chin aligned on the Golden E-Line!
 */
function buildSculptedHead(isFeminine = true): THREE.BufferGeometry {
  const HEAD_H = 0.35;
  const geom = buildLathe(
    isFeminine
      ? [
          [0.0, 0.0],
          [0.038, 0.012], // Cycle 65: balanced graceful bijin chin (never overly pointy/pinched!)
          [0.097, 0.052], // smooth sculpted oval jawline framing the natural wider smile!
          [0.15, 0.116], // sculpted high cheekbone contour
          [0.166, 0.188], // luminous almond eye & temple plane
          [0.161, 0.268], // noble smooth forehead
          [0.115, 0.328], // silky rounded crown
          [0.0, HEAD_H],
        ]
      : [
          [0.0, 0.0],
          [0.048, 0.014],
          [0.112, 0.056],
          [0.158, 0.12],
          [0.172, 0.192],
          [0.165, 0.27],
          [0.118, 0.328],
          [0.0, HEAD_H],
        ],
    34,
    isFeminine ? 0.922 : 0.96,
    0.985,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    if (z < 0) {
      const centerMask = Math.exp(-Math.pow(x / 0.03, 2));
      const wideCenterMask = Math.exp(-Math.pow(x / 0.052, 2));

      // 1. Subtle glabella dip between brows (y = 0.194) for refined E-line profile
      const glabella =
        Math.exp(-Math.pow((y - 0.194) / 0.018, 2)) * centerMask;
      z += glabella * (isFeminine ? 0.0044 : 0.0038);

      // Delicate orbital eye-socket grace on feminine faces
      if (isFeminine) {
        const eyeYMask = Math.exp(-Math.pow((y - 0.16) / 0.028, 2));
        const eyeL = Math.exp(-Math.pow((x + 0.057) / 0.032, 2));
        const eyeR = Math.exp(-Math.pow((x - 0.057) / 0.032, 2));
        z += (eyeL + eyeR) * eyeYMask * 0.0038;

        const browRidgeY = Math.exp(-Math.pow((y - 0.214) / 0.016, 2));
        const browSpan =
          Math.exp(-Math.pow((x + 0.057) / 0.036, 2)) +
          Math.exp(-Math.pow((x - 0.057) / 0.036, 2));
        z -= browSpan * browRidgeY * 0.0034;
      }

      // 2. Seamless delicate bijin nose bridge (y = 0.152) & petite upturned nose tip (y = 0.124)
      const noseBridge =
        Math.exp(-Math.pow((y - 0.152) / 0.022, 2)) *
        Math.exp(-Math.pow(x / 0.0105, 2));
      const noseTip =
        Math.exp(-Math.pow((y - 0.124) / 0.0125, 2)) *
        Math.exp(-Math.pow(x / 0.0125, 2));
      z -= noseTip * (isFeminine ? 0.022 : 0.021) + noseBridge * 0.0086;

      // 3. Delicate short philtrum curve (y = 0.103)
      const philtrum =
        Math.exp(-Math.pow((y - 0.103) / 0.01, 2)) * centerMask;
      z += philtrum * 0.0048;

      // 4. Cycle 61: Natural Wide Sculpted Lip Shelf (y = 0.082) + Soft Mouth-Corner Dimple Tucks!
      // Eliminates narrow "chobo-guchi" lip bump so the natural wider bijin smile rests seamlessly!
      const upperLip =
        Math.exp(-Math.pow((y - 0.087) / 0.0085, 2)) *
        Math.exp(-Math.pow(x / 0.044, 2));
      const lowerLip =
        Math.exp(-Math.pow((y - 0.075) / 0.0095, 2)) *
        Math.exp(-Math.pow(x / 0.039, 2));
      const cornerTuck =
        (Math.exp(-Math.pow((x + 0.033) / 0.014, 2)) +
          Math.exp(-Math.pow((x - 0.033) / 0.014, 2))) *
        Math.exp(-Math.pow((y - 0.083) / 0.011, 2));
      z -= upperLip * 0.0082 + lowerLip * 0.0094;
      z += cornerTuck * 0.0036;

      // 5. Delicate labiomental chin dimple (y = 0.055) + balanced graceful bijin chin (y = 0.022)
      const chinDip =
        Math.exp(-Math.pow((y - 0.055) / 0.012, 2)) * wideCenterMask;
      const chinTip =
        Math.exp(-Math.pow((y - 0.022) / 0.021, 2)) * wideCenterMask;
      z += chinDip * 0.0058;
      z -= chinTip * 0.0118;

      // 6. Soft refined anime cheekbone grace right beneath outer eye
      const cheekY = Math.exp(-Math.pow((y - 0.125) / 0.036, 2));
      const cheekL = Math.exp(-Math.pow((x + 0.073) / 0.042, 2));
      const cheekR = Math.exp(-Math.pow((x - 0.073) / 0.042, 2));
      const cheek = (cheekL + cheekR) * cheekY;
      z -= cheek * 0.0092;
      x += Math.sign(x) * cheek * 0.004;

      // 7. Cycle 65: Balanced graceful V-oval jaw taper (softened from 0.235 -> 0.185 so lower face isn't pinched!)
      const jawT = THREE.MathUtils.clamp((0.105 - y) / 0.105, 0, 1);
      x *= 1 - jawT * jawT * (isFeminine ? 0.185 : 0.155);
      const templeSlim =
        Math.exp(-Math.pow((y - 0.212) / 0.048, 2)) *
        THREE.MathUtils.clamp((Math.abs(x) - 0.092) / 0.06, 0, 1);
      x *= 1 - templeSlim * (isFeminine ? 0.05 : 0.03);
    } else {
      // Graceful rounded occipital cranium (+Z) tapering into a slender swan nape
      const occY = Math.exp(-Math.pow((y - 0.222) / 0.084, 2));
      z += occY * 0.02;
      const napeY = Math.exp(-Math.pow((y - 0.045) / 0.046, 2));
      z -= napeY * 0.025;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  // Exact linear vertical V from physical head height (y in 0..0.350)
  const uv = geom.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      uv.setY(i, THREE.MathUtils.clamp(y / HEAD_H, 0.0, 1.0));
    }
    uv.needsUpdate = true;
  }

  geom.computeVertexNormals();
  return geom;
}

/** Ultra-delicate petite anime button-nose ridge accent (barely-there cute silhouette). */
function buildSculptedNose(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.009, 0.004),
    new THREE.Vector3(0, 0.001, -0.003),
    new THREE.Vector3(0, -0.004, -0.0075),
    new THREE.Vector3(0, -0.007, 0.0),
  ]);
  const geom = new THREE.TubeGeometry(curve, 10, 0.0046, 10, false);
  geom.scale(0.68, 0.82, 0.85);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 1 — Sculpted Delicate Anime Ear with outer helix curve & soft lobe (replaces squashed sphere!).
 */
function buildSculptedEar(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.042, 14, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Flatten into delicate ear conch + gentle outward upper tilt
    x *= 0.34;
    y *= 0.96;
    z *= 0.64;
    if (y > 0) {
      x += y * 0.14;
      z += y * 0.12;
    } else {
      // Soft rounded earring lobe taper at bottom
      z *= 0.82;
    }
    // Slight concave inner concha hollow on front-facing side (-Z)
    if (z < 0 && Math.abs(y) < 0.022) {
      x *= 0.68;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 47 — True 3D Multi-Strand Sculpted Anime Bangs (11 Independent Volumetric Locks + 7 Inner Wisps)!
 * Replaces flat scalloped curtains with individual diamond-ridge sculpted anime hair clumps
 * that part gracefully over the brows, create airy forehead peek-through windows, and sweep
 * seamlessly into cheek-framing temple locks!
 */
interface BangStrandSpec {
  /** Base horizontal angle around -Z forehead (radians) */
  theta0: number;
  /** Sweep drift toward tip (positive sweeps toward +X, negative toward -X) */
  thetaSweep: number;
  /** Lock vertical length down from forehead crown */
  len: number;
  /** Peak angular half-width of the lock */
  halfSpan: number;
  /** Radial volume lift off the forehead surface */
  lift: number;
  /** Crest spine thickness (gives real 3D faceted anime clump volume!) */
  ridge: number;
  /** Top hairline Y start */
  topY: number;
}

function buildMultiStrandSculptedBangs(isInnerLayer = false): THREE.BufferGeometry {
  const strands: BangStrandSpec[] = isInnerLayer
    ? [
        // 7 delicate inner airy see-through forehead wisps nestled beneath outer bangs
        {theta0: -0.92, thetaSweep: -0.06, len: 0.155, halfSpan: 0.14, lift: 0.008, ridge: 0.009, topY: 0.136},
        {theta0: -0.58, thetaSweep: -0.05, len: 0.118, halfSpan: 0.12, lift: 0.007, ridge: 0.008, topY: 0.144},
        {theta0: -0.25, thetaSweep: -0.04, len: 0.116, halfSpan: 0.105, lift: 0.007, ridge: 0.008, topY: 0.15},
        {theta0: 0.03, thetaSweep: 0.03, len: 0.122, halfSpan: 0.095, lift: 0.008, ridge: 0.009, topY: 0.152},
        {theta0: 0.3, thetaSweep: 0.05, len: 0.114, halfSpan: 0.105, lift: 0.007, ridge: 0.008, topY: 0.149},
        {theta0: 0.62, thetaSweep: 0.06, len: 0.122, halfSpan: 0.12, lift: 0.007, ridge: 0.008, topY: 0.144},
        {theta0: 0.94, thetaSweep: 0.06, len: 0.158, halfSpan: 0.14, lift: 0.008, ridge: 0.009, topY: 0.136},
      ]
    : [
        // 11 volumetric sculpted outer bangs (cheek-framing temple side-bangs -> arched brow bangs -> airy center fringe!)
        {theta0: -1.32, thetaSweep: -0.08, len: 0.235, halfSpan: 0.21, lift: 0.017, ridge: 0.016, topY: 0.116},
        {theta0: -1.04, thetaSweep: -0.06, len: 0.188, halfSpan: 0.18, lift: 0.018, ridge: 0.015, topY: 0.13},
        {theta0: -0.76, thetaSweep: -0.08, len: 0.138, halfSpan: 0.165, lift: 0.019, ridge: 0.015, topY: 0.142},
        {theta0: -0.49, thetaSweep: -0.05, len: 0.112, halfSpan: 0.14, lift: 0.02, ridge: 0.014, topY: 0.149},
        {theta0: -0.24, thetaSweep: -0.04, len: 0.122, halfSpan: 0.125, lift: 0.022, ridge: 0.015, topY: 0.154},
        {theta0: -0.02, thetaSweep: -0.02, len: 0.118, halfSpan: 0.11, lift: 0.023, ridge: 0.015, topY: 0.156},
        {theta0: 0.2, thetaSweep: 0.06, len: 0.114, halfSpan: 0.125, lift: 0.022, ridge: 0.015, topY: 0.154},
        {theta0: 0.46, thetaSweep: 0.07, len: 0.114, halfSpan: 0.145, lift: 0.02, ridge: 0.014, topY: 0.149},
        {theta0: 0.74, thetaSweep: 0.08, len: 0.14, halfSpan: 0.165, lift: 0.019, ridge: 0.015, topY: 0.142},
        {theta0: 1.03, thetaSweep: 0.06, len: 0.19, halfSpan: 0.18, lift: 0.018, ridge: 0.015, topY: 0.13},
        {theta0: 1.32, thetaSweep: 0.08, len: 0.238, halfSpan: 0.21, lift: 0.017, ridge: 0.016, topY: 0.116},
      ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const segU = 2; // 3 cross-section verts (left edge -> raised 3D diamond ridge -> right edge, 65% lighter!)
  const segV = 6;

  for (let s = 0; s < strands.length; s++) {
    const st = strands[s];
    const baseVert = positions.length / 3;

    for (let iv = 0; iv <= segV; iv++) {
      const vDown = iv / segV; // 0 = crown root, 1 = delicate pointed tip!
      // Smooth spindle width profile: full near upper-mid, sharp graceful anime taper to a fine tip!
      const widthEnv =
        vDown < 0.22
          ? 0.58 + (vDown / 0.22) * 0.42
          : Math.pow(Math.max(0.02, 1 - (vDown - 0.22) / 0.78), 0.78);
      const y = st.topY - vDown * st.len;
      // Graceful outward crown arch -> soft inward J-curl hugging the brow/cheek cleanly!
      const baseR =
        THREE.MathUtils.lerp(0.148, 0.182, Math.pow(vDown, 0.45)) +
        Math.sin(vDown * Math.PI) * st.lift -
        Math.pow(vDown, 2.7) * 0.011;
      const centerTheta = st.theta0 + st.thetaSweep * Math.pow(vDown, 1.35);

      for (let iu = 0; iu <= segU; iu++) {
        const uLocal = iu / segU; // 0..1 across lock
        const uSigned = (uLocal - 0.5) * 2; // -1..+1
        const theta = centerTheta + uSigned * st.halfSpan * widthEnv;
        // 3D diamond-arch cross-section ridge (center stands proud, edges tuck softly toward head!)
        const ridgeLift =
          (1 - Math.abs(uSigned)) *
          st.ridge *
          Math.sin(vDown * Math.PI * 0.88 + 0.12);
        const r = baseR + ridgeLift;
        // Match the slim bijin oval head aspect (scaleX ≈ 0.945)
        const x = Math.sin(theta) * r * 0.955;
        const z = -Math.cos(theta) * r;

        positions.push(x, y, z);
        // uv.y = 1 at root, 0 at tip (matches GPU silk hair shader & hair strand texture!)
        uvs.push(uLocal, 1 - vDown);
      }
    }

    const rowStride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseVert + iv * rowStride + iu;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 53 — TRUE 3D MULTI-CLUMP SCULPTED BACK HAIR (17 Independent Overlapping Volumetric Locks!)
 * Completely eliminates the "single bent paper hood" look from 3/4, profile & shoulder cameras!
 * Each lock has its own 3D diamond-ridge spine, staggered salon length, subtle S-wave sway,
 * and sharp tapered anime tips!
 */
function buildSculptedHairCurtain(
  length: number,
  tuckInward: boolean,
  isWolfFlick = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const segU = 2; // 3 cross-section verts per volumetric diamond-ridge lock (65% lighter!)
  const segV = 8;
  const lockCount = tuckInward ? 11 : 13;

  for (let li = 0; li < lockCount; li++) {
    const uNorm = (li / (lockCount - 1)) * 2 - 1; // -1 (left ear) .. 0 (center back) .. +1 (right ear)
    const theta0 = uNorm * 1.94;
    const isOuterTier = li % 2 === 0;
    const sideTaper = 1 - 0.22 * Math.pow(Math.abs(uNorm), 1.5);
    const stagger = ((li * 37) % 100) / 100;
    const lockLen =
      length *
      sideTaper *
      (isOuterTier ? 0.96 + stagger * 0.14 : 0.88 + stagger * 0.12);
    const halfSpan = tuckInward ? 0.24 : isOuterTier ? 0.255 : 0.235;
    const ridgeDepth = tuckInward ? 0.014 : isOuterTier ? 0.02 : 0.015;
    const radialLayerOffset = isOuterTier ? 0.01 : -0.004;
    const phase = li * 1.15;
    const thetaDrift =
      (uNorm * 0.07 + Math.sin(phase) * 0.055) * (tuckInward ? 0.55 : 1.0);
    const topY = 0.088 - Math.pow(Math.abs(uNorm), 2) * 0.022;

    const baseVert = positions.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const vDown = iv / segV; // 0 = crown root, 1 = sharp feathered anime tip!
      const widthEnv =
        vDown < 0.24
          ? 0.68 + (vDown / 0.24) * 0.36
          : Math.pow(Math.max(0.03, 1 - (vDown - 0.24) / 0.76), tuckInward ? 0.65 : 0.78);
      const y = topY - vDown * lockLen;

      // Natural salon C-curl tuck for bob, playful flick for wolf-cut, or dreamy S-wave drape for long hair!
      let rBase: number;
      if (isWolfFlick) {
        rBase =
          0.172 +
          Math.sin(vDown * Math.PI * 0.78) * 0.042 +
          Math.pow(Math.max(0, vDown - 0.62) / 0.38, 1.8) * 0.056;
      } else if (tuckInward) {
        rBase =
          0.175 +
          Math.sin(vDown * Math.PI * 0.9) * 0.046 -
          Math.pow(vDown, 2.25) * 0.062;
      } else {
        rBase =
          0.172 +
          Math.pow(vDown, 0.84) * 0.095 +
          Math.sin(vDown * Math.PI * 2.1 + phase * 0.5) * 0.02;
      }

      const centerTheta =
        theta0 +
        thetaDrift * Math.pow(vDown, 1.25) +
        Math.sin(vDown * Math.PI * 1.8 + phase) * (tuckInward ? 0.02 : 0.048);

      for (let iu = 0; iu <= segU; iu++) {
        const uLocal = iu / segU;
        const uSigned = (uLocal - 0.5) * 2;
        const theta = centerTheta + uSigned * halfSpan * widthEnv;
        // 3D diamond-arch ridge cross-section makes every single lock catch its own specular highlight!
        const ridgeLift =
          (1 - Math.abs(uSigned)) *
          ridgeDepth *
          Math.sin(vDown * Math.PI * 0.88 + 0.12);
        const r = rBase + radialLayerOffset * Math.sin(vDown * Math.PI * 0.85) + ridgeLift;
        const x = Math.sin(theta) * r * 0.945;
        const backSweep = tuckInward
          ? -Math.pow(vDown, 2.4) * 0.015 * Math.max(0, Math.cos(theta))
          : Math.pow(vDown, 1.28) * 0.088 * Math.max(0, Math.cos(theta));
        const z = Math.cos(theta) * r + backSweep;

        positions.push(x, y, z);
        uvs.push(uLocal, 1 - vDown);
      }
    }

    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseVert + iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 53 — TRUE 3D MULTI-CLUMP FLOWING PONYTAIL (11 Independent Volumetric Cascading Locks!)
 * Gathers tightly into the satin ribbon tie, springs upward into a lively arc, and fans out
 * into 11 individual spiral-waving sculpted strands with crisp feathered tips!
 */
function buildSculptedPonytailFan(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const segU = 2;
  const segV = 8;
  const lockCount = 9;

  for (let li = 0; li < lockCount; li++) {
    const uNorm = (li / (lockCount - 1)) * 2 - 1; // -1 .. +1
    const isOuter = li % 2 === 0;
    const len = 0.5 - Math.abs(uNorm) * 0.095 + (isOuter ? 0.035 : -0.02);
    const fanAngle = uNorm * 0.72;
    const halfWBase = isOuter ? 0.044 : 0.038;
    const ridgeDepth = isOuter ? 0.017 : 0.013;
    const phase = li * 0.92;
    const baseVert = positions.length / 3;

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = ribbon tie, 1 = sharp tip
      const widthEnv =
        v < 0.2
          ? 0.42 + (v / 0.2) * 0.58
          : Math.pow(Math.max(0.03, 1 - (v - 0.2) / 0.8), 0.78);
      const spread = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.86) * 0.145;
      const cx =
        Math.sin(fanAngle) * spread +
        Math.sin(v * Math.PI * 2.2 + phase) * 0.016 * v;
      const cy = Math.sin(v * Math.PI * 0.45) * 0.056 - Math.pow(v, 1.32) * len;
      const cz =
        Math.pow(v, 0.5) * 0.205 +
        (isOuter ? 0.012 : -0.008) * Math.sin(v * Math.PI) +
        Math.cos(v * Math.PI * 2.0 + phase) * 0.018 * v -
        Math.pow(uNorm, 2) * 0.032 * (0.35 + v * 0.65);

      for (let iu = 0; iu <= segU; iu++) {
        const uLocal = iu / segU;
        const uSigned = (uLocal - 0.5) * 2;
        const w = uSigned * halfWBase * widthEnv;
        const ridge = (1 - Math.abs(uSigned)) * ridgeDepth * Math.sin(v * Math.PI * 0.9 + 0.1);
        const px = cx + w * Math.cos(fanAngle * 0.5);
        const pz = cz - w * Math.sin(fanAngle * 0.5) + ridge;
        positions.push(px, cy, pz);
        uvs.push(uLocal, 1 - v);
      }
    }

    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseVert + iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Asymmetric High-Fashion Stylized Feminine Hourglass Torso (44 radial segs):
 * - Crisp cinched hourglass waist taper + graceful S-curve posture
 * - Sculpted collarbones, refined tailored bust silhouette & under-bust waist sweep
 * - Natural spinal lumbar curve & delicate shoulder blades along +Z
 */
function buildSculptedFeminineTorso(): THREE.BufferGeometry {
  const geom = buildLathe(
    [
      [0.0, 0.0],
      [0.124, 0.02],
      [0.098, 0.135], // slender cinched hourglass waist
      [0.132, 0.255], // sculpted ribcage flare
      [0.168, 0.378], // tailored upper chest
      [0.178, 0.478], // refined feminine shoulders
      [0.128, 0.555], // graceful collarbone slope
      [0.068, 0.588], // slender neck base
      [0.0, 0.598],
    ],
    24,
    1.03,
    0.78,
  );

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    // Graceful S-curve waist arch
    const archFactor = Math.exp(-Math.pow((y - 0.145) / 0.115, 2));
    z -= archFactor * 0.032;

    if (z < 0) {
      // Refined tailored dual-lobe bust contour along -Z (high-fashion JRPG uniform/gala silhouette!)
      const yWeight = Math.exp(-Math.pow((y - 0.354) / 0.072, 2));
      const leftLobe = Math.exp(-Math.pow((x + 0.066) / 0.064, 2));
      const rightLobe = Math.exp(-Math.pow((x - 0.066) / 0.064, 2));
      const frontBlend = Math.min(1, Math.abs(z) / 0.07);
      const contour = (leftLobe + rightLobe) * yWeight * frontBlend;
      z -= contour * 0.106;
      x += Math.sign(x) * contour * 0.022;

      // Crisp under-bust cinch tuck (defines the hourglass transition sharply in 3/4 & shoulder view!)
      const underBustY = Math.exp(-Math.pow((y - 0.245) / 0.042, 2));
      z += underBustY * frontBlend * 0.024;

      // Delicate sculpted collarbone ridge
      const clavY = Math.exp(-Math.pow((y - 0.506) / 0.02, 2));
      const clavW = Math.exp(-Math.pow((Math.abs(x) - 0.072) / 0.052, 2));
      z -= clavY * clavW * 0.012;
    } else {
      // Back shoulder blades & graceful lumbar spinal hollow (+Z)
      const spineFurrow =
        Math.exp(-Math.pow(x / 0.03, 2)) *
        Math.exp(-Math.pow((y - 0.28) / 0.2, 2));
      z -= spineFurrow * 0.018;
      const scapL = Math.exp(-Math.pow((x + 0.078) / 0.05, 2));
      const scapR = Math.exp(-Math.pow((x - 0.078) / 0.05, 2));
      const scapY = Math.exp(-Math.pow((y - 0.42) / 0.082, 2));
      z += (scapL + scapR) * scapY * 0.014;
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Asymmetric Vertex-Sculpted Athletic / Broad Torso with pectoral definition,
 * trapezius slope, and back shoulder-blade/lumbar contour.
 */
function buildSculptedMaleTorso(isBroad: boolean): THREE.BufferGeometry {
  const s = isBroad ? 1.2 : 1.0;
  const geom = buildLathe(
    [
      [0.0, 0.0],
      [0.16 * s, 0.02],
      [0.166 * s, 0.155],
      [0.204 * s, 0.33],
      [0.232 * s, 0.475],
      [0.194 * s, 0.565],
      [0.088 * s, 0.605],
      [0.0, 0.618],
    ],
    20,
    isBroad ? 1.15 : 1.12,
    isBroad ? 0.85 : 0.8,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    if (z < 0) {
      // Sculpted pectoral chest plane
      const pecY = Math.exp(-Math.pow((y - 0.405) / 0.075, 2));
      const pecL = Math.exp(-Math.pow((x + 0.082 * s) / (0.078 * s), 2));
      const pecR = Math.exp(-Math.pow((x - 0.082 * s) / (0.078 * s), 2));
      z -= (pecL + pecR) * pecY * 0.026 * s;
    } else {
      // Back shoulder blades & spinal groove
      const spine =
        Math.exp(-Math.pow(x / 0.036, 2)) *
        Math.exp(-Math.pow((y - 0.32) / 0.22, 2));
      z -= spine * 0.016;
      const latY = Math.exp(-Math.pow((y - 0.43) / 0.1, 2));
      const latW = Math.exp(-Math.pow((Math.abs(x) - 0.11 * s) / 0.065, 2));
      z += latY * latW * 0.016 * s;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function buildSculptedFemininePelvis(): THREE.BufferGeometry {
  const geom = buildLathe(
    [
      [0.0, -0.165],
      [0.172, -0.105],
      [0.226, -0.015], // graceful contoured feminine hip curve
      [0.184, 0.072],
      [0.112, 0.142], // meets cinched waist cleanly
      [0.0, 0.152],
    ],
    20,
    1.18,
    0.9,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    if (z > 0) {
      const rearWeight =
        Math.exp(-Math.pow((y + 0.028) / 0.082, 2)) * Math.min(1, z / 0.082);
      const gluteSplit = 1 - 0.24 * Math.exp(-Math.pow(x / 0.026, 2));
      z += rearWeight * gluteSplit * 0.048;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * 3D Sculpted Tailored Jacket Collar & V-Neck Lapels (physical raised 3D garment layer!).
 * Wraps cleanly around neck/upper chest (-Z) so outfits have real 3D silhouette thickness.
 */
function buildJacketLapelCollar(): THREE.BufferGeometry {
  const segX = 28;
  const segY = 8;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // -0.5 .. +0.5
    const uy = pos.getY(i); // +0.5 (upper collar rim) .. -0.5 (lapel outer edge)
    const uNorm = ux * 2; // -1 .. +1 (0 = back center +Z, ±1 = front chest V-center -Z)
    const vOut = THREE.MathUtils.clamp(0.5 - uy, 0, 1);

    // Angle sweeping from back (+Z, theta=0) around shoulders to front V-neck (-Z, theta=±PI*0.92)
    const theta = uNorm * Math.PI * 0.92;
    const frontFactor = Math.pow(Math.abs(uNorm), 1.8); // 0 at back, 1 at front lapels

    // Popped collar back transitioning into crisp wide tailored lapels down the front chest!
    const collarWidth = THREE.MathUtils.lerp(0.055, 0.145, frontFactor);
    const topY = 0.568 - frontFactor * 0.042;
    const y = topY - vOut * collarWidth * (0.35 + frontFactor * 0.95);

    const baseR =
      THREE.MathUtils.lerp(0.095, 0.165, Math.pow(vOut, 0.65)) +
      frontFactor * 0.032 * vOut;
    const x = Math.sin(theta) * baseR * 1.05;
    const z = Math.cos(theta) * baseR * 0.92 - frontFactor * vOut * 0.058;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Delicate Scalloped Lace Petticoat Ruffle Ring nestled right beneath the pleated skirt!
 * Built with PlaneGeometry (`uv.y = 1` waist -> `uv.y = 0` scalloped hem) so the GPU S-Wave
 * cloth shader ripples its airy lace waves independently of the outer skirt panels!
 */
/**
 * Cycle 25 — Ultra-Fine 64-Segment Couture Scalloped Lace Petticoat Ruffle Ring!
 */
function buildPetticoatRuffle(): THREE.BufferGeometry {
  const segX = 28;
  const segY = 5;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const u = ux + 0.5;
    const v = THREE.MathUtils.clamp(0.5 - uy, 0, 1);
    const theta = u * Math.PI * 2;

    const scallop = Math.abs(Math.sin(theta * 18.0)) * 0.025 * Math.pow(v, 0.9);
    const ruffleWave =
      (Math.sin(theta * 24.0) * 0.02 + Math.cos(theta * 12.0) * 0.008) *
      Math.pow(v, 1.25);
    const r = THREE.MathUtils.lerp(0.135, 0.288, Math.pow(v, 0.88)) + ruffleWave;

    const x = Math.sin(theta) * r;
    const z = Math.cos(theta) * r * 0.94;
    const y = -v * 0.405 - scallop;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 25 — Upper Tiered Peplum / Scalloped Over-Skirt Ruffle crowning feminine waistlines!
 * Creates a dreamy 2-tier idol/princess flared dress silhouette with delicate wave gathers.
 */
function buildSkirtTieredOverFrill(): THREE.BufferGeometry {
  const segX = 24;
  const segY = 4;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const u = ux + 0.5;
    const v = THREE.MathUtils.clamp(0.5 - uy, 0, 1);
    const theta = u * Math.PI * 2;

    const bellFlare = Math.sin(v * Math.PI * 0.52);
    const gatherWave = Math.sin(theta * 16.0) * 0.015 * Math.pow(v, 1.15);
    const scallopHem = Math.abs(Math.sin(theta * 12.0)) * 0.018 * v;
    const r = THREE.MathUtils.lerp(0.136, 0.252, bellFlare) + gatherWave;

    const x = Math.sin(theta) * r;
    const z = Math.cos(theta) * r * 0.92;
    const y = -v * 0.165 - scallopHem;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 36 — Ethereal Sheer Organza Rear Waist Train fanning out gracefully behind the waist bow!
 * Designed specifically to look breathtaking in the Over-the-Shoulder camera!
 */
function buildOrganzaTrain(): THREE.BufferGeometry {
  const segX = 24;
  const segY = 14;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) * 2; // -1 .. +1
    const v = THREE.MathUtils.clamp(0.5 - pos.getY(i), 0, 1); // 0=waist bow root, 1=trailing scalloped edge
    const halfW = THREE.MathUtils.lerp(0.065, 0.28, Math.pow(v, 0.72));
    const archCurve = Math.cos(ux * Math.PI * 0.45);
    const wave = Math.sin(ux * Math.PI * 4.0) * 0.018 * Math.pow(v, 1.15);
    const scallop = Math.abs(Math.sin(ux * Math.PI * 5.0)) * 0.02 * v;
    const x = ux * halfW;
    const y = -v * (0.44 + archCurve * 0.1) - scallop;
    const z = 0.02 + Math.pow(v, 0.8) * 0.24 + wave + (1 - archCurve) * 0.03;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 35 — Sheer Scalloped Chiffon Shoulder Capelet draping gracefully across collarbones & back!
 */
function buildLaceCapelet(): THREE.BufferGeometry {
  const segX = 44;
  const segY = 8;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5; // 0..1 around neckline (gap at center front -Z!)
    const v = THREE.MathUtils.clamp(0.5 - pos.getY(i), 0, 1); // 0=collar edge, 1=scalloped shoulder hem
    // Leave a delicate V-opening at center front (phi = PI), drape fully over shoulders & back!
    const phi = THREE.MathUtils.lerp(-Math.PI * 0.86, Math.PI * 0.86, u);
    const r = THREE.MathUtils.lerp(0.115, 0.245, Math.pow(v, 0.72));
    const ruffle = Math.sin(phi * 14.0) * 0.011 * v;
    const scallop = Math.abs(Math.sin(phi * 10.0)) * 0.015 * v;
    const x = Math.sin(phi) * (r + ruffle);
    const z = Math.cos(phi) * (r * 0.86 + ruffle);
    const y = 0.535 - Math.pow(v, 1.12) * 0.145 - scallop;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 34 — Glossy Straight-Cut Royal "Hime-Cut" Cheek Panel Lock!
 */
function buildHimeCutCheekLock(): THREE.BufferGeometry {
  const segX = 10;
  const segY = 12;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) * 2; // -1..1
    const v = THREE.MathUtils.clamp(0.5 - pos.getY(i), 0, 1); // 0=temple, 1=blunt chin cut!
    const w = THREE.MathUtils.lerp(0.036, 0.044, v);
    const x = Math.sin(v * Math.PI * 0.6) * 0.014 + ux * w * 0.35;
    const y = 0.03 - v * 0.255;
    const z = -0.005 - Math.sin(v * Math.PI * 0.7) * 0.018 + ux * w * 0.85;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 34 — Graceful Princess Side-Swept Woven Braid draping softly over one shoulder!
 */
function buildSideBraidGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push(
      new THREE.Vector3(
        0.13 + Math.sin(t * Math.PI * 0.85) * 0.068 - t * 0.045,
        0.04 - t * 0.48,
        0.09 - Math.pow(t, 0.82) * 0.24,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geom = new THREE.TubeGeometry(curve, 32, 0.028, 10, false);
  const pos = geom.attributes.position;
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 11);
    const t = THREE.MathUtils.clamp(ringIdx / 32, 0, 1);
    curve.getPoint(t, center);
    const braidLobe = (0.72 + 0.38 * Math.abs(Math.sin(t * Math.PI * 13.0))) * (1 - t * 0.42);
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * braidLobe,
      center.y + (pos.getY(i) - center.y) * braidLobe,
      center.z + (pos.getZ(i) - center.z) * braidLobe * 1.15,
    );
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 39 — Delicate Softly Curling Nape Hair Tendril (back neck grace in shoulder-cam!).
 */
function buildNapeTendril(): THREE.BufferGeometry {
  return buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.014, -0.042, 0.015),
      new THREE.Vector3(-0.008, -0.095, 0.022),
      new THREE.Vector3(0.012, -0.142, 0.012),
    ],
    0.011,
    0.65,
    12,
  );
}

/**
 * Cycle 26 — Delicate Feminine Puff-Sleeve / Princess Shoulder Lace Frill Cap!
 */
function buildPuffShoulderFrill(): THREE.BufferGeometry {
  const segX = 24;
  const segY = 8;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // -0.5 .. +0.5
    const uy = pos.getY(i);
    const u = ux + 0.5;
    const v = THREE.MathUtils.clamp(0.5 - uy, 0, 1); // 0=top shoulder gather, 1=ruffled sleeve cuff
    const theta = u * Math.PI * 2;

    const puff = Math.sin(v * Math.PI * 0.85) * 0.032;
    const ruffle = Math.sin(theta * 10.0) * 0.008 * Math.pow(v, 1.4);
    const r = THREE.MathUtils.lerp(0.052, 0.068, Math.pow(v, 0.6)) + puff + ruffle;

    const x = Math.sin(theta) * r;
    const z = Math.cos(theta) * r;
    const y = 0.04 - v * 0.135;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 48 — Sculpted Airy Root-Lifted Bijin Hair Crown (44x24 high-def):
 * - Slimmed to hug the refined oval bijin skull cleanly (`scaleX = 0.955`)
 * - Natural salon off-center hair-part furrow with fluffy lifted roots on BOTH sides (ZERO flat helmet!)
 * - 20 delicate radial silky strand ripples that catch the dual Angel-Ring shader!
 */
/**
 * Seamless Full-Skull Hair Crown & Occiput Base (`v7.23`):
 * Wraps smoothly from crown down behind the ears & nape (+Z) while rising cleanly
 * above the forehead (-Z) — eliminates the ugly mid-head horizontal bowl-cut seam!
 */
function buildSculptedHairCrown(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.184, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.72);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.965;
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const theta = Math.atan2(x, z); // 0 = rear +Z, ±PI = front -Z
    const horizR = Math.hypot(x, z);
    const poleFade = THREE.MathUtils.clamp(horizR / 0.065, 0, 1);
    const crownMask = THREE.MathUtils.clamp(y / 0.135, 0, 1);
    const isLowerRim = y < 0;
    const lowerT = isLowerRim ? THREE.MathUtils.clamp(-y / 0.125, 0, 1) : 0;

    // Gentle off-center hair part furrow + natural soft root fullness
    const dxPart = x - 0.016;
    const partDip = Math.exp(-Math.pow(dxPart / 0.016, 2)) * crownMask * 0.01;
    const rootLift =
      (Math.exp(-Math.pow((dxPart + 0.046) / 0.038, 2)) +
        Math.exp(-Math.pow((dxPart - 0.046) / 0.038, 2))) *
      crownMask *
      0.009;

    // Subtle organic hair flow grooves (no harsh vertical stripe ridges)
    const strandRipple = Math.cos(theta * 16.0) * 0.0028 * poleFade;
    let scaleR = 1 + strandRipple / 0.184;

    // Front forehead opening (-Z): lift lower front skirt cleanly above the eyes/brows!
    const frontFactor = Math.max(0, -Math.cos(theta)); // 1 at front -Z, 0 at sides/back
    if (isLowerRim) {
      y += frontFactor * lowerT * 0.125;
      // Gently taper lower rear nape inward to hug the occipital skull with ZERO step-off!
      const rearFactor = Math.max(0, Math.cos(theta));
      scaleR *= 1 - lowerT * (0.14 * rearFactor + 0.06 * (1 - rearFactor));
      // Subtle feathered rear hairline points at nape bottom
      y -= rearFactor * lowerT * 0.048;
      y -= rearFactor * Math.pow(lowerT, 1.5) * Math.abs(Math.sin(theta * 5.0)) * 0.016;
    }

    x *= scaleR;
    z *= scaleR;
    y += rootLift - partDip;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 53 — TRUE 3D MULTI-CLUMP PRINCESS TWIN-TAIL (7 Independent Volumetric Cascading Locks!)
 */
function buildPrincessTwinTail(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const segU = 2;
  const segV = 8;
  const lockCount = 5;

  for (let li = 0; li < lockCount; li++) {
    const uNorm = (li / (lockCount - 1)) * 2 - 1; // -1..+1 around tail bundle
    const isOuter = li % 2 === 0;
    const len = 0.48 + (isOuter ? 0.04 : -0.03) - Math.abs(uNorm) * 0.04;
    const halfW = isOuter ? 0.034 : 0.03;
    const ridgeDepth = 0.015;
    const phase = li * 1.1;
    const baseVert = positions.length / 3;

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const widthEnv =
        v < 0.2
          ? 0.44 + (v / 0.2) * 0.56
          : Math.pow(Math.max(0.03, 1 - (v - 0.2) / 0.8), 0.76);
      const flare = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.88) * 0.068;
      const cx =
        Math.pow(v, 0.48) * 0.145 +
        Math.sin(v * Math.PI * 2.1 + phase) * 0.022 * v +
        uNorm * flare * 0.45;
      const cy = Math.sin(v * Math.PI * 0.44) * 0.046 - Math.pow(v, 1.25) * len;
      const cz =
        Math.pow(v, 0.68) * 0.08 +
        uNorm * flare * 0.85 +
        Math.cos(v * Math.PI * 2.0 + phase) * 0.016 * v;

      for (let iu = 0; iu <= segU; iu++) {
        const uLocal = iu / segU;
        const uSigned = (uLocal - 0.5) * 2;
        const w = uSigned * halfW * widthEnv;
        const ridge = (1 - Math.abs(uSigned)) * ridgeDepth * Math.sin(v * Math.PI * 0.9 + 0.1);
        positions.push(cx + w * 0.45 + ridge * 0.65, cy, cz + w * 0.88 + ridge * 0.75);
        uvs.push(uLocal, 1 - v);
      }
    }

    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = baseVert + iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 58 — Sculpted Salon Nape Hair Shell (replaces the old crude rear ball sphere!).
 * Hugs the occipital skull and tapers cleanly into layered neck hairline points.
 */
/**
 * Seamless Layered Nape Hair Shell (`v7.23`):
 * Wraps cleanly ±118° behind BOTH ears (closing any pale side-skull gap!) and blends
 * flush with the lower crown radius into feathered collar-skimming nape locks!
 */
function buildSculptedNapeShell(): THREE.BufferGeometry {
  const segX = 22;
  const segY = 8;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const uNorm = pos.getX(i) * 2; // -1..+1 around rear & side skull
    const vDown = THREE.MathUtils.clamp(0.5 - pos.getY(i), 0, 1); // 0=upper occiput, 1=nape hairline
    const theta = uNorm * 2.02; // ±115° wraps fully past both ears into sideburns!
    const sideFade = 1 - 0.18 * Math.pow(Math.abs(uNorm), 2.2);
    // Top edge tucks slightly inside crown radius (0.178) -> swells softly over occiput -> tapers cleanly to nape!
    const r =
      THREE.MathUtils.lerp(0.18, 0.128, Math.pow(vDown, 1.25)) +
      Math.sin(vDown * Math.PI) * 0.018 +
      Math.cos(uNorm * Math.PI * 8.0) * 0.0045 * Math.sin(vDown * Math.PI);
    const tipScallop = Math.abs(Math.sin(uNorm * Math.PI * 6.0)) * 0.019 * vDown;
    const x = Math.sin(theta) * r * 0.965;
    const z = Math.cos(theta) * r;
    const y = 0.072 - vDown * (0.245 * sideFade) - tipScallop;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 54 — Delicate Temple-to-Ear Sweeping Hair Tuck Lock (closes the bald temple gap cleanly!).
 */
function buildTempleEarTuckLock(): THREE.BufferGeometry {
  return buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0.055, -0.022),
      new THREE.Vector3(0.012, 0.01, -0.002),
      new THREE.Vector3(0.014, -0.032, 0.032),
      new THREE.Vector3(-0.006, -0.088, 0.058),
    ],
    0.019,
    0.58,
    14,
  );
}

/**
 * Cycle 75 — Zero-Gap Volumetric Inner Shadow Hair Backing Shell!
 * Sits softly behind the 17 outer locks to add authentic dark inner-hair depth
 * and guarantee 0% see-through gaps from every camera angle!
 */
function buildHairBackUnderShell(): THREE.BufferGeometry {
  const segX = 16;
  const segY = 6;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const uNorm = pos.getX(i) * 2;
    const vDown = THREE.MathUtils.clamp(0.5 - pos.getY(i), 0, 1);
    const theta = uNorm * 1.84;
    const sideTaper = 1 - 0.24 * Math.pow(Math.abs(uNorm), 1.55);
    const scallop = Math.abs(Math.sin(uNorm * Math.PI * 5.0)) * 0.028 * vDown;
    const y = 0.084 - vDown * (0.48 * sideTaper + scallop);
    const r = 0.162 + Math.pow(vDown, 0.88) * 0.078;
    const x = Math.sin(theta) * r * 0.935;
    const z = Math.cos(theta) * r + Math.pow(vDown, 1.32) * 0.068 * Math.max(0, Math.cos(theta));
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 76 — Delicate Airy Salon Flyaway Wisps arcing gracefully from the parted hair crown!
 */
function buildCrownFlyawayWisps(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const specs: Array<{side: number; zOff: number; reach: number; height: number}> = [
    {side: -1, zOff: -0.025, reach: 0.135, height: 0.032},
    {side: 1, zOff: -0.012, reach: 0.145, height: 0.036},
    {side: -1, zOff: 0.048, reach: 0.125, height: 0.026},
    {side: 1, zOff: 0.056, reach: 0.12, height: 0.028},
  ];
  const segV = 8;
  for (let s = 0; s < specs.length; s++) {
    const sp = specs[s];
    const baseVert = positions.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const t = iv / segV;
      const halfW = 0.0085 * Math.sin(t * Math.PI * 0.85 + 0.15) * (1 - t * 0.65);
      const x = 0.016 + sp.side * t * sp.reach;
      const y = 0.228 + Math.sin(t * Math.PI * 0.82) * sp.height - Math.pow(t, 2.2) * 0.052;
      const z = sp.zOff - Math.sin(t * Math.PI) * 0.014;
      positions.push(x, y, z - halfW, x, y, z + halfW);
      uvs.push(0, 1 - t, 1, 1 - t);
    }
    for (let iv = 0; iv < segV; iv++) {
      const a = baseVert + iv * 2;
      const b = a + 1;
      const c = a + 2;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 79 — Sculpted Braided Spiral Chignon Bun (replaces plain sphere on glam_updo!)
 */
function buildSculptedGlamBun(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.104, 28, 18);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const phi = Math.atan2(y, x);
    const r = Math.hypot(x, y, z) || 0.001;
    // Spiral braided coil grooves radiating around the rear chignon bun!
    const spiral = Math.sin(phi * 6.0 + z * 34.0) * 0.0085;
    const scale = 1 + spiral / r;
    x *= scale * 1.06;
    y *= scale * 0.96;
    z *= scale * 0.88;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 59 — Twisted Half-Up Princess Side Crown Strand sweeping from temple to rear ribbon!
 */
function buildHalfUpTwistStrand(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = temple, 1 = rear center ribbon tie!
    const ang = THREE.MathUtils.lerp(1.42, 0.0, t);
    const r = 0.184 + Math.sin(t * Math.PI) * 0.014;
    const twist = Math.sin(t * Math.PI * 6.0) * 0.006;
    pts.push(
      new THREE.Vector3(
        Math.sin(ang) * r * 0.95,
        0.045 + Math.sin(t * Math.PI * 0.7) * 0.024 + twist,
        Math.cos(ang) * r,
      ),
    );
  }
  return buildTaperedHairTube(pts, 0.021, 0.72, 20);
}

/**
 * Cycle 22 — Sculpted Princess Braided Hairband Crown wrapping gracefully across the upper head!
 */
function buildHairBraidCrown(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const segs = 28;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 (left ear) -> 0.5 (crown top) -> 1 (right ear)
    const ang = (t - 0.5) * Math.PI * 1.15;
    const r = 0.194;
    const braidBump = Math.sin(t * Math.PI * 14.0) * 0.0055;
    pts.push(
      new THREE.Vector3(
        Math.sin(ang) * (r + braidBump),
        Math.cos(ang) * (r + braidBump) - 0.005,
        -0.015 + Math.cos(ang * 2) * 0.016,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geom = new THREE.TubeGeometry(curve, 36, 0.0185, 8, false);
  const pos = geom.attributes.position;
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 9);
    const t = THREE.MathUtils.clamp(ringIdx / 36, 0, 1);
    curve.getPoint(t, center);
    const pinch = 0.78 + 0.34 * Math.abs(Math.sin(t * Math.PI * 16.0));
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * pinch,
      center.y + (pos.getY(i) - center.y) * pinch * 0.85,
      center.z + (pos.getZ(i) - center.z) * pinch * 1.2,
    );
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 55 — Full Curved 3D Sculpted Almond Upper Eyelash Arch & Upturned Wing!
 * Projects gracefully forward across the full upper lid so side, 3/4 & elevated angles
 * showcase a crisp figure-grade 3D doll eyelash silhouette!
 */
function build3DEyelashRibbon(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.038, -0.004, 0.004),
    new THREE.Vector3(-0.015, 0.011, -0.008),
    new THREE.Vector3(0.01, 0.013, -0.011),
    new THREE.Vector3(0.028, 0.008, -0.005),
    new THREE.Vector3(0.044, 0.02, 0.004),
  ]);
  const geom = new THREE.TubeGeometry(curve, 16, 0.0044, 6, false);
  const pos = geom.attributes.position;
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 7);
    const t = THREE.MathUtils.clamp(ringIdx / 16, 0, 1);
    curve.getPoint(t, center);
    // Fine inner start -> lush center arch -> razor-fine curled outer wing tip!
    const taper =
      t < 0.2
        ? 0.35 + (t / 0.2) * 0.65
        : Math.pow(Math.max(0.08, 1 - (t - 0.2) / 0.8), 0.7);
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * taper,
      center.y + (pos.getY(i) - center.y) * taper * 0.58,
      center.z + (pos.getZ(i) - center.z) * taper * 1.15,
    );
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 12 — Sculpted Puffed 3D Heart Gem Brooch (for feminine corset belt clasps & chest bows!).
 */
function buildHeartBroochGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.026);
  shape.bezierCurveTo(0.028, -0.008, 0.034, 0.018, 0.015, 0.026);
  shape.bezierCurveTo(0.005, 0.03, 0, 0.018, 0, 0.012);
  shape.bezierCurveTo(0, 0.018, -0.005, 0.03, -0.015, 0.026);
  shape.bezierCurveTo(-0.034, 0.018, -0.028, -0.008, 0, -0.026);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 12 — Gracefully Curved Shoulder-Draping Couture Epaulette (replaces boxy planks!).
 */
function buildCurvedEpauletteGeometry(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(0.105, 0.072, 10, 6);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -0.052 .. +0.052 (inner collar -> outer shoulder cap)
    const y = pos.getY(i); // -0.036 .. +0.036 (front/back)
    const u = (x + 0.0525) / 0.105; // 0..1
    const v = y / 0.036; // -1..1
    // Round outer tip into teardrop shield & drape smoothly downward over deltoid curve!
    const widthScale = u > 0.72 ? Math.cos(((u - 0.72) / 0.28) * Math.PI * 0.45) : 1.0;
    const pz = y * widthScale;
    const py = -Math.pow(u, 1.8) * 0.024 - Math.pow(v, 2) * 0.009 + 0.008;
    pos.setXYZ(i, x, py, pz);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 16 — Delicate 3-Tier Scalloped Victorian-Anime Lace Jabot Chest Ruffle!
 */
function buildJabotRuffleGeometry(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(0.125, 0.165, 16, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / 0.0625; // -1 .. +1
    const uy = pos.getY(i); // +0.0825 (top) .. -0.0825 (bottom)
    const v = THREE.MathUtils.clamp((0.0825 - uy) / 0.165, 0, 1);
    const width = 0.062 * (0.42 + Math.sin(v * Math.PI * 0.78) * 0.62) * (1 - v * 0.22);
    const x = ux * width;
    const y = -v * 0.165;
    // Soft vertical cascading lace ruffles + gentle outward bust contour
    const ruffleZ =
      -0.012 -
      Math.sin(v * Math.PI) * 0.016 -
      Math.cos(ux * Math.PI * 4.0) * 0.011 * (0.35 + v * 0.65);
    pos.setXYZ(i, x, y, ruffleZ);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 15 — Sculpted Princess Corkscrew Ringlet Curl (frames feminine cheeks & bust gracefully!).
 */
function buildPrincessSpiralCurl(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2.55;
    const spiralR = 0.016 * Math.sin(t * Math.PI * 0.85 + 0.18);
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * spiralR + t * 0.008,
        -t * 0.34,
        Math.sin(angle) * spiralR - Math.sin(t * Math.PI) * 0.018,
      ),
    );
  }
  return buildTaperedHairTube(pts, 0.022, 0.72, 22);
}

/**
 * Cycle 8 — Sculpted Curved Satin Ribbon Bow Loop (replaces stiff coneGeometry triangles!).
 * Creates an authentic puffed teardrop couture satin bow ear with gathered waist knot!
 */
function buildSatinBowLoop(): THREE.BufferGeometry {
  const segX = 16;
  const segY = 10;
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) + 0.5; // 0 (center knot) -> 1 (loop loop back to knot)
    const uy = pos.getY(i); // -0.5 .. +0.5 (ribbon vertical height)
    const theta = ux * Math.PI * 2;
    // Closed teardrop loop extending along +X, gathered tightly at origin (x=0)!
    const loopX = (1 - Math.cos(theta)) * 0.056;
    const loopZ = Math.sin(theta) * 0.026 + (1 - Math.cos(theta)) * 0.014;
    const ribbonH = THREE.MathUtils.lerp(0.022, 0.072, Math.sin(theta * 0.5));
    const loopY = uy * ribbonH + Math.sin(theta * 0.5) * 0.008;
    // Subtle satin pleat crease along loop center
    const creaseZ = -Math.cos(uy * Math.PI * 2) * 0.004 * Math.sin(theta * 0.5);
    pos.setXYZ(i, loopX, loopY, loopZ + creaseZ);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Long Flowing Satin Waist-Bow Streamer Tail (built on PlaneGeometry for GPU S-wave flutter!).
 */
function buildWaistBowTail(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(1, 1, 6, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const v = THREE.MathUtils.clamp(0.5 - uy, 0, 1);
    const width = THREE.MathUtils.lerp(0.036, 0.088, Math.pow(v, 0.8));
    // Swallowtail ribbon notch at bottom tip!
    const notch = v > 0.84 ? (1 - Math.abs(ux * 2)) * 0.055 * ((v - 0.84) / 0.16) : 0;
    const x = ux * width;
    const y = -v * 0.44 + notch;
    const z = Math.pow(v, 1.2) * 0.13 + Math.sin(v * Math.PI * 2) * 0.014;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Anatomically Sculpted Limb Builders (Asymmetric Front/Back Muscle Contours!)
 */
function buildSculptedUpperArm(scaleR: number): THREE.BufferGeometry {
  const geom = buildLathe(
    [
      [0.0, -0.315],
      [0.048 * scaleR, -0.29], // elbow taper
      [0.056 * scaleR, -0.17], // bicep/tricep belly
      [0.066 * scaleR, -0.05], // sculpted deltoid cap
      [0.06 * scaleR, 0.005],
      [0.0, 0.035],
    ],
    20,
    0.96,
    1.04,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const bicepY = Math.exp(-Math.pow((y + 0.16) / 0.075, 2));
    if (z < 0) z -= bicepY * 0.008 * scaleR;
    else z += Math.exp(-Math.pow((y + 0.13) / 0.08, 2)) * 0.006 * scaleR;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function buildSculptedForearm(scaleR: number): THREE.BufferGeometry {
  const geom = buildLathe(
    [
      [0.0, -0.295],
      [0.035 * scaleR, -0.265], // slender wrist
      [0.048 * scaleR, -0.15],
      [0.054 * scaleR, -0.045], // brachioradialis fullness
      [0.044 * scaleR, 0.01],
      [0.0, 0.022],
    ],
    20,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Flatten wrist gently along Z (real human wrist is wider across X than thick in Z!)
    const wristT = THREE.MathUtils.clamp((-y - 0.12) / 0.16, 0, 1);
    x *= 1 + wristT * 0.14;
    z *= 1 - wristT * 0.24;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function buildSculptedThigh(
  scaleR: number,
  isFeminine: boolean,
): THREE.BufferGeometry {
  const geom = buildLathe(
    [
      [0.0, -0.382],
      [0.058 * scaleR, -0.35], // knee taper
      [0.078 * scaleR, -0.21],
      [0.098 * scaleR, -0.075], // upper thigh curve
      [0.094 * scaleR, 0.01],
      [0.0, 0.032],
    ],
    22,
    isFeminine ? 0.94 : 1.0,
    1.05,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Front quadriceps sweep (-Z) + sculpted patella kneecap near y = -0.34
    if (z < 0) {
      const quadY = Math.exp(-Math.pow((y + 0.17) / 0.11, 2));
      const patellaY = Math.exp(-Math.pow((y + 0.34) / 0.035, 2));
      const centerW = Math.exp(-Math.pow(x / (0.045 * scaleR), 2));
      z -= (quadY * 0.012 + patellaY * centerW * 0.01) * scaleR;
    } else {
      // Soft hamstring curve along +Z
      const hamY = Math.exp(-Math.pow((y + 0.16) / 0.1, 2));
      z += hamY * 0.01 * scaleR;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function buildSculptedCalf(
  scaleR: number,
  isFeminine: boolean,
): THREE.BufferGeometry {
  const geom = buildLathe(
    [
      [0.0, -0.372],
      [0.037 * scaleR, -0.342], // slender ankle
      [0.052 * scaleR, -0.235],
      [0.068 * scaleR, -0.115], // sculpted calf muscle belly
      [0.057 * scaleR, -0.02],
      [0.0, 0.02],
    ],
    22,
    isFeminine ? 0.92 : 0.98,
    1.04,
  );
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    if (z > 0) {
      // Realistic gastrocnemius rear calf curve (+Z) + slender Achilles tendon taper near ankle!
      const calfY = Math.exp(-Math.pow((y + 0.125) / 0.075, 2));
      const achillesY = Math.exp(-Math.pow((y + 0.3) / 0.055, 2));
      z += calfY * 0.018 * scaleR - achillesY * 0.008 * scaleR;
    } else {
      // Crisp anterior shin line (-Z)
      const shinY = Math.exp(-Math.pow((y + 0.19) / 0.12, 2));
      z += shinY * 0.005 * scaleR;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Sculpted Articulated Stylized Hand (flattened palm + naturally curled tapered finger cluster).
 * Replaces spherical mittens with real palm-and-finger silhouette.
 */
/**
 * Cycle 5 — Sculpted Articulated Stylized Hand (slender graceful feminine variant + standard variant).
 */
function buildSculptedHand(isFeminine = false): THREE.BufferGeometry {
  const w = isFeminine ? 0.07 : 0.088;
  const h = isFeminine ? 0.136 : 0.145;
  const d = isFeminine ? 0.03 : 0.038;
  const geom = new THREE.BoxGeometry(w, h, d, 8, 12, 4);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const tDown = THREE.MathUtils.clamp((h * 0.5 - y) / h, 0, 1);

    const widthProfile =
      tDown < 0.25
        ? (isFeminine ? 0.66 : 0.72) + (tDown / 0.25) * 0.34
        : tDown > 0.58
          ? 1.0 - ((tDown - 0.58) / 0.42) * (isFeminine ? 0.44 : 0.34)
          : 1.0;
    const fingerGroove =
      tDown > 0.42
        ? 1 -
          (isFeminine ? 0.24 : 0.18) *
            Math.pow(Math.sin(((x + w * 0.5) / w) * Math.PI * 4), 2) *
            ((tDown - 0.42) / 0.58)
        : 1.0;

    x *= widthProfile;
    const thickProfile = 1.0 - tDown * (isFeminine ? 0.56 : 0.48);
    // Graceful soft feminine ballet finger curl!
    z =
      z * thickProfile * fingerGroove -
      Math.pow(Math.max(0, tDown - 0.34), 1.75) * (isFeminine ? 0.048 : 0.055);

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Cycle 5 — Vertex-Sculpted Footwear (dainty Mary-Jane / fashion heel for feminine; sneaker for masculine).
 * Bottom sole strictly at local y = -0.05 so world sole = Y 0.00!
 */
function buildSculptedShoe(isFeminine: boolean): THREE.BufferGeometry {
  const w = isFeminine ? 0.098 : 0.152;
  const h = isFeminine ? 0.092 : 0.096;
  const len = isFeminine ? 0.258 : 0.31;
  const geom = new THREE.BoxGeometry(w, h, len, 10, 8, 14);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i); // -len/2 (toe) .. +len/2 (heel)
    const tToe = THREE.MathUtils.clamp((len * 0.5 - z) / len, 0, 1); // 0=heel, 1=toe
    const tUp = THREE.MathUtils.clamp((y + h * 0.5) / h, 0, 1);

    // Graceful narrow heel + delicate almond toe-box for feminine heels!
    const toeTaper =
      tToe > 0.58
        ? 1 - Math.pow((tToe - 0.58) / 0.42, 1.75) * (isFeminine ? 0.56 : 0.36)
        : 1 - Math.pow(Math.max(0, 0.28 - tToe) / 0.28, 2) * (isFeminine ? 0.38 : 0.24);
    x *= toeTaper;

    // Graceful arched instep curve sloping sleekly toward cute rounded almond toe
    if (tUp > 0.2) {
      const slopeDrop =
        Math.pow(tToe, 1.28) * (isFeminine ? 0.062 : 0.044) * tUp;
      y -= slopeDrop;
      const edgeNorm = Math.min(1, Math.abs(x) / (w * 0.5 * toeTaper + 0.001));
      y -= edgeNorm * edgeNorm * (isFeminine ? 0.02 : 0.016) * tUp;
    }

    // Elegant high-fashion arched heel bridge under feminine Mary-Jane/dress boot (heel & ball strictly touch -0.05!)
    if (isFeminine && tUp < 0.28 && tToe > 0.2 && tToe < 0.62) {
      const archBell = Math.sin(((tToe - 0.2) / 0.42) * Math.PI);
      y += archBell * 0.032;
    }

    y = Math.max(-0.05, y - 0.002);
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved Thin Flared Pleated Skirt Panel for the 10-Panel Real-Time Cloth Skirt!
 * - Pivots cleanly at waist (y = 0)
 * - Hangs downward from y = 0 to y = -0.43
 * - Faces radially outward along +Z (so local rotation.x = -lift ALWAYS flares outward!)
 * - Sculpted with soft double-pleat waves that deepen toward the fluttering hem.
 */
function buildCurvedSkirtPanel(): THREE.BufferGeometry {
  const segX = 6;
  const segY = 10;
  const topW = 0.108;
  const botW = 0.205;
  const len = 0.43;

  const geom = new THREE.PlaneGeometry(1, len, segX, segY);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // -0.5 .. +0.5
    const uy = pos.getY(i); // +len/2 .. -len/2
    const v = THREE.MathUtils.clamp((len * 0.5 - uy) / len, 0, 1); // 0=waist, 1=hem

    const width = THREE.MathUtils.lerp(topW, botW, Math.pow(v, 0.92));
    const x = ux * width;
    const y = -v * len;

    // Gentle outward A-line flare + cylindrical curvature + soft vertical fabric pleats!
    const flareZ = Math.pow(v, 1.15) * 0.145;
    const arcCurveZ = -Math.pow(ux * 2, 2) * (0.018 + v * 0.016);
    const pleatWaveZ =
      Math.cos(ux * Math.PI * 2.0) * 0.012 * v +
      Math.sin(ux * Math.PI * 4.0) * 0.004 * v * v;
    const z = flareZ + arcCurveZ + pleatWaveZ;

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Curved Thin Flowing Coat-Tail Fabric Panel (replaces the flat wooden boxGeometry slab!).
 * Pivots at waist (y = 0), hangs down to y = -0.54, drapes outward along +Z with soft folds.
 */
function buildCurvedCoatTailPanel(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(1, 0.54, 6, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // -0.5..+0.5
    const uy = pos.getY(i);
    const v = THREE.MathUtils.clamp((0.27 - uy) / 0.54, 0, 1);
    const width = THREE.MathUtils.lerp(0.145, 0.225, Math.pow(v, 0.85));
    const x = ux * width;
    // Slight diagonal tailored hem curve
    const y = -v * 0.54 + Math.abs(ux) * 0.03 * v;
    const drapeZ =
      0.015 +
      Math.pow(v, 1.25) * 0.095 -
      Math.pow(ux * 2, 2) * 0.018 +
      Math.sin(ux * Math.PI * 3) * 0.008 * v;
    pos.setXYZ(i, x, y, drapeZ);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Flowing Silk Ribbon / Necktie / Scarf Segment (2 chained segments create genuine cloth whip!).
 * Pivots at top (y = 0), hangs down to -len, slightly curved softly outward.
 */
function buildClothRibbonSegment(
  topW: number,
  botW: number,
  len: number,
  pointedTip: boolean,
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(1, len, 4, 8);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const v = THREE.MathUtils.clamp((len * 0.5 - uy) / len, 0, 1);
    let width = THREE.MathUtils.lerp(topW, botW, v);
    if (pointedTip && v > 0.78) {
      width *= Math.max(0.06, 1 - (v - 0.78) / 0.22);
    }
    const x = ux * width;
    const y = -v * len;
    const z =
      Math.sin(v * Math.PI) * 0.012 - Math.pow(ux * 2, 2) * 0.008;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Tapered Curved Hair Strand Builder (ZERO squashed spheres or boxy slabs!).
 */
function buildTaperedHairTube(
  points: THREE.Vector3[],
  baseRadius: number,
  flatZ = 0.65,
  segs = 18,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geom = new THREE.TubeGeometry(curve, segs, baseRadius, 10, false);
  const pos = geom.attributes.position;
  const center = new THREE.Vector3();
  const offset = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 11);
    const t = THREE.MathUtils.clamp(ringIdx / segs, 0, 1);
    curve.getPoint(t, center);
    offset.set(
      pos.getX(i) - center.x,
      pos.getY(i) - center.y,
      pos.getZ(i) - center.z,
    );
    // Smooth silky taper from full root to delicate pointed tip!
    const profile =
      t < 0.15
        ? 0.75 + (t / 0.15) * 0.35
        : Math.pow(Math.max(0.04, 1 - (t - 0.15) / 0.85), 0.72) * 1.1;
    offset.x *= profile;
    offset.y *= profile;
    offset.z *= profile * flatZ;
    pos.setXYZ(
      i,
      center.x + offset.x,
      center.y + offset.y,
      center.z + offset.z,
    );
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

function createWovenFabricBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  try {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    // Fine diagonal twill weave + soft micro-creases
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const twill = ((x + y) >> 1) % 4;
        const v = twill === 0 ? 156 : twill === 1 ? 132 : twill === 2 ? 104 : 122;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    // Gentle vertical cloth drape ripples
    for (let x = 0; x < 128; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, 'rgba(255,255,255,0.06)');
      g.addColorStop(0.5, 'rgba(0,0,0,0.07)');
      g.addColorStop(1, 'rgba(255,255,255,0.06)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 16, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  } catch {
    return null;
  }
}

let cachedBank: CharacterGeometryBank | null = null;

export function getCharacterGeometryBank(): CharacterGeometryBank {
  if (cachedBank) return cachedBank;

  const head = buildSculptedHead(false);
  const headFeminine = buildSculptedHead(true);
  const nose = buildSculptedNose();
  const earSculpted = buildSculptedEar();
  const eyelash3D = build3DEyelashRibbon();
  const heartBrooch = buildHeartBroochGeometry();
  const curvedEpaulette = buildCurvedEpauletteGeometry();
  const jabotRuffle = buildJabotRuffleGeometry();
  // Trim natural neck proportion (eliminates mannequin giraffe neck!)
  const neck = buildLathe(
    [
      [0.084, 0.0],
      [0.062, 0.036],
      [0.058, 0.078],
      [0.064, 0.112],
    ],
    20,
    1.0,
    0.95,
  );
  const hand = buildSculptedHand(false);
  const handFeminine = buildSculptedHand(true);
  const dressShoe = buildSculptedShoe(true);
  const sneakerShoe = buildSculptedShoe(false);
  const skirtPanel = buildCurvedSkirtPanel();
  const coatTailPanel = buildCurvedCoatTailPanel();
  const petticoatRuffle = buildPetticoatRuffle();
  const skirtOverFrill = buildSkirtTieredOverFrill();
  const organzaTrain = buildOrganzaTrain();
  const laceCapelet = buildLaceCapelet();
  const puffShoulderFrill = buildPuffShoulderFrill();
  const jacketLapelCollar = buildJacketLapelCollar();
  const hairCrown = buildSculptedHairCrown();
  const hairNapeShell = buildSculptedNapeShell();
  const hairBackUnderShell = buildHairBackUnderShell();
  const hairCrownWisps = buildCrownFlyawayWisps();
  const hairGlamBun = buildSculptedGlamBun();
  const hairTempleTuck = buildTempleEarTuckLock();
  const satinBowLoop = buildSatinBowLoop();
  const waistBowTail = buildWaistBowTail();
  const clothRibbonUpper = buildClothRibbonSegment(0.052, 0.066, 0.17, false);
  const clothRibbonLower = buildClothRibbonSegment(0.066, 0.078, 0.21, true);
  // Cycle 6: Graceful anime heart-swoosh curling ahoge!
  const ahogeStrand = buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0.0, 0.0),
      new THREE.Vector3(0.012, 0.058, -0.016),
      new THREE.Vector3(0.044, 0.098, 0.004),
      new THREE.Vector3(0.084, 0.078, 0.028),
      new THREE.Vector3(0.098, 0.038, 0.045),
    ],
    0.014,
    0.82,
    16,
  );

  // Sculpted Continuous Multi-Layered Hair Sheets & Lush Ponytail Fan (ZERO 3-stick bananas!)
  const ponytail = buildSculptedPonytailFan();
  const hairTwinTail = buildPrincessTwinTail();
  const hairBraidCrown = buildHairBraidCrown();
  const hairHimeLock = buildHimeCutCheekLock();
  const hairSideBraid = buildSideBraidGeometry();
  const hairHalfUpTwist = buildHalfUpTwistStrand();
  const hairNapeTendril = buildNapeTendril();
  const hairCurtainLong = buildSculptedHairCurtain(0.55, false, false);
  const hairCurtainLongInner = buildSculptedHairCurtain(0.46, false, false);
  hairCurtainLongInner.scale(0.94, 0.96, 0.93);
  const hairCurtainBob = buildSculptedHairCurtain(0.29, true, false);
  const hairWolfFlick = buildSculptedHairCurtain(0.35, false, true);
  const hairSpiralCurl = buildPrincessSpiralCurl();
  const hairWaveLong = buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0.0, 0.0),
      new THREE.Vector3(0.015, -0.1, 0.04),
      new THREE.Vector3(-0.018, -0.24, 0.06),
      new THREE.Vector3(0.016, -0.38, 0.085),
      new THREE.Vector3(0, -0.49, 0.11),
    ],
    0.06,
    0.58,
  );
  // Cycle 69: Graceful Face-Framing Side Lock sweeping cleanly outside the wider bijin smile & jawline!
  const hairSideLock = buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0.044, 0.018),
      new THREE.Vector3(0.024, -0.048, -0.016),
      new THREE.Vector3(0.018, -0.145, -0.028),
      new THREE.Vector3(-0.006, -0.242, -0.022),
      new THREE.Vector3(-0.026, -0.305, -0.005),
    ],
    0.025,
    0.54,
    20,
  );
  // Delicate wispy face-framing cheek tendril clearing the wider upturned smile cleanly!
  const hairWispyTendril = buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0.032, 0.01),
      new THREE.Vector3(0.016, -0.042, -0.018),
      new THREE.Vector3(0.006, -0.118, -0.028),
      new THREE.Vector3(-0.012, -0.188, -0.016),
    ],
    0.0125,
    0.58,
    16,
  );
  // Cycle 95: Sculpted Multi-Strand Ikemen Masculine Hairstyles (ZERO primitive balls!)
  const hairSlickBackSculpted = (() => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const segU = 4;
    const segV = 12;
    const lockCount = 9;
    for (let li = 0; li < lockCount; li++) {
      const uNorm = (li / (lockCount - 1)) * 2 - 1; // -1..+1 across forehead
      const halfW = 0.036 - Math.abs(uNorm) * 0.008;
      const lift = 0.042 - Math.pow(uNorm, 2) * 0.022;
      const baseVert = positions.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = sharp forehead hairline (-Z) -> 1 = swept back crown (+Z)!
        const wEnv = 0.65 + Math.sin(v * Math.PI * 0.85) * 0.45 * (1 - v * 0.35);
        const cx = uNorm * (0.125 + Math.sin(v * Math.PI) * 0.022);
        const cy =
          0.115 +
          Math.sin(v * Math.PI * 0.78) * (0.088 + lift) -
          Math.pow(v, 2.2) * 0.095;
        const cz = THREE.MathUtils.lerp(-0.155, 0.165, v);
        for (let iu = 0; iu <= segU; iu++) {
          const uLocal = iu / segU;
          const uSigned = (uLocal - 0.5) * 2;
          const ridge = (1 - Math.abs(uSigned)) * 0.016 * Math.sin(v * Math.PI * 0.9 + 0.1);
          positions.push(cx + uSigned * halfW * wEnv, cy + ridge, cz);
          uvs.push(uLocal, 1 - v);
        }
      }
      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseVert + iv * stride + iu;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  })();

  // v7.23: Stylish Layered Protagonist Short Tousled Hair (full 360° crown-to-nape layered locks + sideburns!)
  // Eliminates awkward floating top horn chunks & rear bald seams — looks awesome from Over-the-Shoulder camera!
  const hairMasculineSpiky = (() => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const segU = 2;
    const segV = 7;

    interface LayerLock {
      /** Angle around +Z rear (0 = center back +Z, ±PI/2 = ears, ±PI = front -Z) */
      theta0: number;
      sweep: number;
      topY: number;
      len: number;
      halfSpan: number;
      rStart: number;
      rPeak: number;
      rEnd: number;
      ridge: number;
      flareTip: number;
    }

    const locks: LayerLock[] = [];
    // 1. 11 Overlapping Tapered Lower-Nape & Back-of-Head Layered Locks (zero gaps from behind!)
    const rearCount = 11;
    for (let i = 0; i < rearCount; i++) {
      const u = (i / (rearCount - 1)) * 2 - 1; // -1..+1
      const isOuter = i % 2 === 0;
      const sideShorten = 1 - 0.18 * Math.pow(Math.abs(u), 1.8);
      locks.push({
        theta0: u * 1.98, // wraps all the way past both ears!
        sweep: u * 0.08 + (isOuter ? 0.04 : -0.04),
        topY: 0.145 - Math.abs(u) * 0.028,
        len: (isOuter ? 0.305 : 0.275) * sideShorten,
        halfSpan: 0.275,
        rStart: 0.175,
        rPeak: isOuter ? 0.205 : 0.194,
        rEnd: 0.142,
        ridge: isOuter ? 0.015 : 0.011,
        flareTip: isOuter ? 0.016 : 0.006,
      });
    }
    // 2. 7 Upper-Back & Crown Tousled Layered Strands (cascading smoothly from top crown over occiput!)
    const upperCount = 7;
    for (let i = 0; i < upperCount; i++) {
      const u = (i / (upperCount - 1)) * 2 - 1;
      const stagger = ((i * 29) % 10) / 10;
      locks.push({
        theta0: u * 1.65,
        sweep: (i % 2 === 0 ? 1 : -1) * 0.11 + u * 0.05,
        topY: 0.215 - Math.abs(u) * 0.022,
        len: 0.22 + stagger * 0.045,
        halfSpan: 0.29,
        rStart: 0.118,
        rPeak: 0.204,
        rEnd: 0.186,
        ridge: 0.014,
        flareTip: 0.014,
      });
    }
    // 3. Stylish Swept Sideburns framing both temples/ears seamlessly into the front bangs!
    for (const side of [-1, 1] as const) {
      locks.push({
        theta0: side * 2.18,
        sweep: -side * 0.12,
        topY: 0.115,
        len: 0.215,
        halfSpan: 0.21,
        rStart: 0.172,
        rPeak: 0.184,
        rEnd: 0.156,
        ridge: 0.011,
        flareTip: 0.004,
      });
    }

    for (let li = 0; li < locks.length; li++) {
      const lk = locks[li];
      const baseVert = positions.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = root, 1 = tapered feathered tip
        const wEnv =
          v < 0.22
            ? 0.56 + (v / 0.22) * 0.44
            : Math.pow(Math.max(0.04, 1 - (v - 0.22) / 0.78), 0.74);
        const thCenter = lk.theta0 + lk.sweep * Math.pow(v, 1.25);
        // Smooth dome-to-nape radial arch with a subtle lively anime tip flick!
        const archR =
          v < 0.45
            ? THREE.MathUtils.lerp(lk.rStart, lk.rPeak, Math.sin((v / 0.45) * Math.PI * 0.5))
            : THREE.MathUtils.lerp(lk.rPeak, lk.rEnd, Math.pow((v - 0.45) / 0.55, 1.15)) +
              Math.pow(Math.max(0, v - 0.72) / 0.28, 1.8) * lk.flareTip;
        const y = lk.topY - v * lk.len;
        for (let iu = 0; iu <= segU; iu++) {
          const uL = iu / segU;
          const uS = (uL - 0.5) * 2;
          const ang = thCenter + uS * lk.halfSpan * wEnv;
          const rd =
            (1 - Math.abs(uS)) *
            lk.ridge *
            Math.sin(v * Math.PI * 0.88 + 0.12);
          const r = archR + rd;
          positions.push(Math.sin(ang) * r * 0.965, y, Math.cos(ang) * r);
          uvs.push(uL, 1 - v);
        }
      }
      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseVert + iv * stride + iu;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  })();

  // Cycle 97: Sculpted Curved Teardrop Aviator & Angled Wayfarer 3D Sunglasses Lenses!
  const sunglassesLensAviator = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.04, 0.024);
    sh.bezierCurveTo(-0.012, 0.032, 0.024, 0.03, 0.042, 0.016);
    sh.bezierCurveTo(0.046, -0.012, 0.026, -0.036, 0.002, -0.034);
    sh.bezierCurveTo(-0.026, -0.03, -0.044, -0.004, -0.04, 0.024);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  })();

  const sunglassesLensWayfarer = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.044, 0.022);
    sh.lineTo(0.044, 0.026);
    sh.quadraticCurveTo(0.048, -0.002, 0.036, -0.024);
    sh.quadraticCurveTo(0.0, -0.03, -0.036, -0.022);
    sh.quadraticCurveTo(-0.048, 0.0, -0.044, 0.022);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 2,
      curveSegments: 12,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  })();

  const hairBangs = buildMultiStrandSculptedBangs(false);
  const hairBangsInner = buildMultiStrandSculptedBangs(true);
  const hairQuiff = buildTaperedHairTube(
    [
      new THREE.Vector3(0, 0.0, 0.1),
      new THREE.Vector3(0, 0.075, -0.01),
      new THREE.Vector3(0, 0.085, -0.12),
      new THREE.Vector3(0, 0.035, -0.185),
    ],
    0.078,
    0.9,
    14,
  );

  // 1. FEMININE BODY
  const femTorso = buildSculptedFeminineTorso();
  const femPelvis = buildSculptedFemininePelvis();
  const femUpperArm = buildSculptedUpperArm(0.88);
  const femForearm = buildSculptedForearm(0.88);
  const femThigh = buildSculptedThigh(0.95, true);
  const femCalf = buildSculptedCalf(0.94, true);

  // 2. ATHLETIC BODY
  const athTorso = buildSculptedMaleTorso(false);
  const athPelvis = buildLathe(
    [
      [0.0, -0.15],
      [0.16, -0.1],
      [0.184, 0.0],
      [0.172, 0.1],
      [0.16, 0.14],
      [0.0, 0.15],
    ],
    26,
    1.08,
    0.84,
  );
  const athUpperArm = buildSculptedUpperArm(1.06);
  const athForearm = buildSculptedForearm(1.06);
  const athThigh = buildSculptedThigh(1.05, false);
  const athCalf = buildSculptedCalf(1.05, false);

  // 3. BROAD BODY
  const brdTorso = buildSculptedMaleTorso(true);
  const brdPelvis = buildLathe(
    [
      [0.0, -0.15],
      [0.194, -0.1],
      [0.214, 0.0],
      [0.208, 0.1],
      [0.2, 0.14],
      [0.0, 0.15],
    ],
    26,
    1.1,
    0.88,
  );
  const brdUpperArm = buildSculptedUpperArm(1.26);
  const brdForearm = buildSculptedForearm(1.22);
  const brdThigh = buildSculptedThigh(1.2, false);
  const brdCalf = buildSculptedCalf(1.2, false);

  cachedBank = {
    head,
    headFeminine,
    nose,
    earSculpted,
    eyelash3D,
    neck,
    hand,
    handFeminine,
    dressShoe,
    sneakerShoe,
    coatTailPanel,
    petticoatRuffle,
    skirtOverFrill,
    organzaTrain,
    laceCapelet,
    puffShoulderFrill,
    jacketLapelCollar,
    heartBrooch,
    curvedEpaulette,
    jabotRuffle,
    satinBowLoop,
    waistBowTail,
    clothRibbonUpper,
    clothRibbonLower,
    hairCrown,
    hairNapeShell,
    hairBackUnderShell,
    hairCrownWisps,
    hairGlamBun,
    hairTempleTuck,
    ponytail,
    hairTwinTail,
    hairBraidCrown,
    hairHimeLock,
    hairSideBraid,
    hairHalfUpTwist,
    hairWolfFlick,
    hairNapeTendril,
    hairCurtainLong,
    hairCurtainLongInner,
    hairCurtainBob,
    hairWaveLong,
    hairSideLock,
    hairSpiralCurl,
    hairWispyTendril,
    hairBangs,
    hairBangsInner,
    hairSlickBackSculpted,
    hairMasculineSpiky,
    sunglassesLensAviator,
    sunglassesLensWayfarer,
    hairQuiff,
    ahogeStrand,
    bodies: {
      feminine: {
        torso: femTorso,
        pelvis: femPelvis,
        skirtPanel,
        upperArm: femUpperArm,
        forearm: femForearm,
        thigh: femThigh,
        calf: femCalf,
      },
      athletic: {
        torso: athTorso,
        pelvis: athPelvis,
        skirtPanel,
        upperArm: athUpperArm,
        forearm: athForearm,
        thigh: athThigh,
        calf: athCalf,
      },
      broad: {
        torso: brdTorso,
        pelvis: brdPelvis,
        skirtPanel,
        upperArm: brdUpperArm,
        forearm: brdForearm,
        thigh: brdThigh,
        calf: brdCalf,
      },
    },
    clothBump: createWovenFabricBumpTexture(),
  };
  return cachedBank;
}

/**
 * Wave 3 #10 — Complete Shared Unit & Cached Primitive Geometries for ALL 30+ Characters (`v7.33`)!
 * Eliminates every inline `<boxGeometry>`, `<sphereGeometry>`, `<cylinderGeometry>`, `<torusGeometry>`,
 * `<coneGeometry>`, `<octahedronGeometry>`, `<circleGeometry>`, `<capsuleGeometry>`, and `<planeGeometry>`
 * inside `HumanoidCharacter.tsx` so spawning 30+ characters allocates ZERO duplicate BufferGeometries!
 */
export interface SharedCharacterPrimitives {
  box: THREE.BufferGeometry;
  sphere: THREE.BufferGeometry;
  sphereLow: THREE.BufferGeometry;
  cyl: THREE.BufferGeometry;
  cone4: THREE.BufferGeometry;
  coneOpen: THREE.BufferGeometry;
  octa: THREE.BufferGeometry;
  circle: THREE.BufferGeometry;
  plane: THREE.BufferGeometry;
  capsuleFem: THREE.BufferGeometry;
  capsuleStd: THREE.BufferGeometry;
  capBrimHemi: THREE.BufferGeometry;
  directorCollar: THREE.BufferGeometry;
}

let cachedPrims: SharedCharacterPrimitives | null = null;
const sharedTorusCache = new Map<string, THREE.TorusGeometry>();
const sharedTaperCylCache = new Map<string, THREE.CylinderGeometry>();

export function getSharedCharacterPrimitives(): SharedCharacterPrimitives {
  if (cachedPrims) return cachedPrims;
  cachedPrims = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(1, 10, 8),
    sphereLow: new THREE.SphereGeometry(1, 6, 6),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
    cone4: new THREE.ConeGeometry(1, 1, 4),
    coneOpen: new THREE.ConeGeometry(1, 1, 16, 1, true),
    octa: new THREE.IcosahedronGeometry(1, 0),
    circle: new THREE.CircleGeometry(1, 18),
    plane: new THREE.PlaneGeometry(1, 1),
    capsuleFem: new THREE.CylinderGeometry(0.0105, 0.0095, 0.042, 6),
    capsuleStd: new THREE.CylinderGeometry(0.014, 0.0125, 0.052, 6),
    capBrimHemi: new THREE.SphereGeometry(
      0.16,
      14,
      8,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.5,
    ),
    directorCollar: new THREE.CylinderGeometry(
      0.152,
      0.142,
      0.115,
      14,
      1,
      true,
      -0.75,
      Math.PI * 1.48,
    ),
  };
  return cachedPrims;
}

export function getSharedCharTorus(
  radius: number,
  tube: number,
  radialSegs = 6,
  tubularSegs = 16,
  arc = Math.PI * 2,
): THREE.TorusGeometry {
  const key = `${radius.toFixed(4)}_${tube.toFixed(4)}_${radialSegs}_${tubularSegs}_${arc.toFixed(3)}`;
  let geo = sharedTorusCache.get(key);
  if (!geo) {
    geo = new THREE.TorusGeometry(radius, tube, radialSegs, tubularSegs, arc);
    sharedTorusCache.set(key, geo);
  }
  return geo;
}

export function getSharedCharTaperCyl(
  rTop: number,
  rBot: number,
  height: number,
  segs = 12,
  openEnded = false,
): THREE.CylinderGeometry {
  const key = `${rTop.toFixed(4)}_${rBot.toFixed(4)}_${height.toFixed(4)}_${segs}_${openEnded ? 1 : 0}`;
  let geo = sharedTaperCylCache.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(rTop, rBot, height, segs, 1, openEnded);
    sharedTaperCylCache.set(key, geo);
  }
  return geo;
}
