/**
 * Milestone 2/3 Craftsmanship Pass — Shared High-Detail 3D Prop Geometries,
 * Procedural Fur/Feather/Cardboard Textures & Reusable Hero Prop Components.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';

const texCache = new Map<string, THREE.CanvasTexture>();

function makeSeededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates cached organic fur / feather / brushed-coat CanvasTextures for animals
 * so dogs, cats, horses, chickens, pandas, capybaras & bunnies read with rich tactile depth!
 */
export function getAnimalCoatTexture(
  kind: 'dog' | 'cat_calico' | 'chicken' | 'horse' | 'capybara' | 'panda' | 'bunny',
  baseColor: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `coat|${kind}|${baseColor}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    const rand = makeSeededRand(
      key.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 73),
    );
    const col = new THREE.Color(baseColor);
    const dark = col.clone().multiplyScalar(0.65).getStyle();
    const light = col.clone().lerp(new THREE.Color('#fffbeb'), 0.42).getStyle();
    const base = col.getStyle();

    ctx.fillStyle = kind === 'cat_calico' ? '#fffbeb' : base;
    ctx.fillRect(0, 0, W, H);

    if (kind === 'cat_calico') {
      // Soft organic calico patches (warm ginger + charcoal slate)
      const patches: Array<[number, number, number, string]> = [
        [68, 86, 56, base],
        [192, 74, 48, '#27272a'],
        [144, 186, 54, base],
        [44, 200, 42, '#27272a'],
      ];
      for (const [px, py, pr, pcol] of patches) {
        const g = ctx.createRadialGradient(px, py, pr * 0.25, px, py, pr);
        g.addColorStop(0, pcol);
        g.addColorStop(0.82, pcol);
        g.addColorStop(1, 'rgba(255,251,235,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'dog') {
      // Shepherd/Shiba saddle & lighter belly gradient
      const saddle = ctx.createLinearGradient(0, 0, 0, H);
      saddle.addColorStop(0.0, dark);
      saddle.addColorStop(0.45, base);
      saddle.addColorStop(0.85, light);
      saddle.addColorStop(1.0, light);
      ctx.fillStyle = saddle;
      ctx.fillRect(0, 0, W, H);
    } else if (kind === 'horse') {
      // Subtle glossy royal dapple coat sheen
      for (let i = 0; i < 42; i++) {
        const x = rand() * W;
        const y = rand() * H;
        const r = 10 + rand() * 16;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, 'rgba(226,232,240,0.22)');
        g.addColorStop(1, 'rgba(226,232,240,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'chicken') {
      // Layered scalloped feather scale pattern
      ctx.strokeStyle = 'rgba(180, 120, 40, 0.22)';
      ctx.lineWidth = 2;
      for (let r = 0; r < 16; r++) {
        const y = r * 18;
        const off = (r % 2) * 14;
        for (let x = -14; x < W + 14; x += 28) {
          ctx.beginPath();
          ctx.arc(x + off, y, 13, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    }

    // Fine directional fur / plumage strokes across entire coat
    const strokeCount = kind === 'chicken' ? 450 : 950;
    ctx.lineCap = 'round';
    for (let i = 0; i < strokeCount; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const len = 6 + rand() * 10;
      const ang = (rand() - 0.5) * 0.28;
      ctx.strokeStyle =
        rand() > 0.48
          ? `rgba(255,255,255,${(0.06 + rand() * 0.12).toFixed(3)})`
          : `rgba(20,12,8,${(0.06 + rand() * 0.14).toFixed(3)})`;
      ctx.lineWidth = 1.2 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(ang) * len, y + Math.cos(ang) * len);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a realistic corrugated cardboard texture with kraft grain,
 * caution arrows, shipping barcode label & flap crease lines.
 */
export function getCardboardBoxTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'cardboard_box_v1';
  const hit = texCache.get(key);
  if (hit) return hit;

  try {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#b9834c';
    ctx.fillRect(0, 0, S, S);

    // Subtle horizontal corrugation ribs
    for (let y = 0; y < S; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,240,210,0.05)';
      ctx.fillRect(0, y, S, 2);
    }

    // Center packing tape band along top & middle seam
    ctx.fillStyle = 'rgba(254, 240, 180, 0.55)';
    ctx.fillRect(0, 0, S, 26);
    ctx.fillStyle = 'rgba(92, 52, 22, 0.32)';
    ctx.fillRect(0, 26, S, 3);

    // Printed white shipping label with barcode lines
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(24, 52, 86, 56);
    ctx.fillStyle = '#0f172a';
    for (let bx = 32; bx < 102; bx += 5) {
      ctx.fillRect(bx, 74, (bx % 3) + 1.5, 26);
    }
    ctx.fillRect(32, 60, 44, 6);

    // Printed "THIS SIDE UP" crimson stencil arrows
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(168, 178, 60, 6);
    for (const ax of [184, 212]) {
      ctx.beginPath();
      ctx.moveTo(ax, 146);
      ctx.lineTo(ax - 10, 160);
      ctx.lineTo(ax - 4, 160);
      ctx.lineTo(ax - 4, 174);
      ctx.lineTo(ax + 4, 174);
      ctx.lineTo(ax + 4, 160);
      ctx.lineTo(ax + 10, 160);
      ctx.closePath();
      ctx.fill();
    }

    // Dark recessed carry handle slots
    ctx.fillStyle = '#3b200c';
    ctx.beginPath();
    ctx.roundRect(96, 120, 64, 16, 8);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a vibrant 512x384 Street-Art Graffiti Mural CanvasTexture for Hidden Graffiti Art!
 * Features brick backdrop, spray-paint neon gradient clouds, pop-art crown & winged heart,
 * halftone pop dots, spray drips, and bold "SCOOP!" tag.
 */
export function getGraffitiMuralTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'graffiti_mural_v1';
  const hit = texCache.get(key);
  if (hit) return hit;

  try {
    const W = 512;
    const H = 384;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    // Dark weathered concrete brick canvas base
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(15,23,42,0.7)';
    ctx.lineWidth = 4;
    for (let r = 0; r < 8; r++) {
      const y = r * 48;
      const off = (r % 2) * 44;
      for (let x = -44; x < W + 44; x += 88) {
        ctx.fillStyle = (r + x) % 3 === 0 ? '#334155' : '#293548';
        ctx.fillRect(x + off + 3, y + 3, 82, 42);
      }
    }

    // Vibrant spray-paint aerosol nebula clouds (magenta, cyan, amber)
    for (const [gx, gy, gr, col] of [
      [140, 190, 140, 'rgba(236,72,153,0.75)'],
      [360, 175, 135, 'rgba(56,189,248,0.72)'],
      [256, 200, 130, 'rgba(250,204,21,0.78)'],
    ] as const) {
      const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, gr);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bold Pop-Art Comic Heart Emblem with Black Ink Outline + Paint Drips!
    ctx.save();
    ctx.translate(256, 205);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.bezierCurveTo(-115, 25, -110, -78, -42, -78);
    ctx.bezierCurveTo(-12, -78, 0, -45, 0, -45);
    ctx.bezierCurveTo(0, -45, 12, -78, 42, -78);
    ctx.bezierCurveTo(110, -78, 115, 25, 0, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy white pop-art highlight inside heart
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-48, -32, 18, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Golden Spray-Painted Street Crown tilted atop the heart!
    ctx.translate(0, -86);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-58, 22);
    ctx.lineTo(-68, -28);
    ctx.lineTo(-24, -4);
    ctx.lineTo(0, -42);
    ctx.lineTo(24, -4);
    ctx.lineTo(68, -28);
    ctx.lineTo(58, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Spray-paint drips running down from artwork
    for (const [dx, dy, len, col] of [
      [152, 240, 68, '#ec4899'],
      [212, 265, 82, '#f43f5e'],
      [304, 252, 74, '#facc15'],
      [355, 232, 62, '#38bdf8'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.fillRect(dx - 3, dy, 6, len);
      ctx.beginPath();
      ctx.arc(dx, dy + len, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bold Graffiti Tag Banner "SCOOP!"
    ctx.save();
    ctx.translate(256, 336);
    ctx.rotate(-0.05);
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 10;
    ctx.strokeText('SCOOP!!', 0, 0);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('SCOOP!!', 0, 0);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates an illuminated 256x512 Japanese Retro Beverage Vending Machine Display Texture
 * with 3 rows of colorful canned drinks, red/blue HOT & COLD bars, price labels & glowing marquee!
 */
export function getVendingMachineDisplayTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'vending_display_v1';
  const hit = texCache.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 320;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    // Bright backlit display case interior
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const rowColors = [
      ['#ef4444', '#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8'],
      ['#0284c7', '#38bdf8', '#a855f7', '#ec4899', '#f43f5e', '#10b981'],
      ['#78350f', '#92400e', '#d97706', '#1e293b', '#be123c', '#0f766e'],
    ];

    for (let r = 0; r < 3; r++) {
      const sy = 16 + r * 98;
      // Backlit shelf shadow
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(8, sy, W - 16, 62);
      // 6 Colorful Beverage Cans / Bottles per shelf
      for (let col = 0; col < 6; col++) {
        const cx = 16 + col * 38;
        ctx.fillStyle = rowColors[r][col];
        ctx.beginPath();
        ctx.roundRect(cx, sy + 10, 28, 48, 5);
        ctx.fill();
        // Metallic silver can top & white label band
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx + 2, sy + 10, 24, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(cx + 3, sy + 26, 22, 12);
      }
      // Illuminated COLD (blue) / HOT (red) shelf strip + selection push-buttons!
      const isHot = r === 2;
      ctx.fillStyle = isHot ? '#dc2626' : '#0284c7';
      ctx.fillRect(8, sy + 64, W - 16, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(8, sy + 76, W - 16, 16);
      for (let col = 0; col < 6; col++) {
        const bx = 18 + col * 38;
        ctx.fillStyle = col % 2 === 0 ? '#fef08a' : '#f8fafc';
        ctx.fillRect(bx, sy + 79, 24, 10);
      }
    }

    // Subtle glass glare diagonal sheen
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(110, 0);
    ctx.lineTo(35, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Generates a crisp 256x256 Printed Morning Tabloid Newspaper Sheet Texture
 * for the Rotary Printing Press web & stacked fresh editions!
 */
export function getNewsprintWebTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'newsprint_web_v1';
  const hit = texCache.get(key);
  if (hit) return hit;

  try {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#f6eedc';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, S - 16, S - 16);

    // Crimson Masthead bar
    ctx.fillStyle = '#be123c';
    ctx.fillRect(14, 14, S - 28, 34);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRISON DAILY', S * 0.5, 37);

    // Printed halftone photo box & article text columns
    ctx.fillStyle = '#334155';
    ctx.fillRect(18, 60, 128, 92);
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(82, 106, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c1917';
    for (let y = 62; y < 152; y += 12) {
      ctx.fillRect(156, y, 80, 6);
    }
    for (let y = 166; y < 238; y += 11) {
      ctx.fillRect(18, y, 102, 5);
      ctx.fillRect(132, y, 104, 5);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

/**
 * Reusable High-Detail Vintage-Pro DSLR Press Camera (used by Player right hand,
 * Junior Reporter Haru, Rival Paparazzi & Legend Paparazzi chest rig!).
 * Features: leatherette grip body, brushed metallic top plate, pentaprism viewfinder hump,
 * 3-stage telescoping telephoto lens barrel, rubber focus ring, gold/crimson accent ring,
 * recessed multi-coated sapphire glass element, hot-shoe xenon flash, mode dial & red REC LED!
 */
export function DetailedPressCamera({
  bodyColor = '#18181b',
  topPlateColor = '#cbd5e1',
  accentRingColor = '#ef4444',
  lensGlassColor = '#0284c7',
  scale = 1,
  castShadow = true,
}: {
  bodyColor?: string;
  topPlateColor?: string;
  accentRingColor?: string;
  lensGlassColor?: string;
  scale?: number;
  castShadow?: boolean;
}) {
  return (
    <group scale={[scale, scale, scale]}>
      {/* Main Leatherette DSLR Chassis */}
      <mesh castShadow={castShadow}>
        <boxGeometry args={[0.21, 0.125, 0.095]} />
        <meshStandardMaterial color={bodyColor} roughness={0.72} metalness={0.22} />
      </mesh>
      {/* Ergonomic Sculpted Right Hand Grip Bulge */}
      <mesh position={[0.088, -0.005, -0.022]} castShadow={castShadow}>
        <cylinderGeometry args={[0.036, 0.038, 0.122, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.12} />
      </mesh>
      {/* Brushed Chrome/Titanium Top Deck Plate */}
      <mesh position={[0, 0.068, 0]} castShadow={castShadow}>
        <boxGeometry args={[0.206, 0.024, 0.092]} />
        <meshStandardMaterial color={topPlateColor} metalness={0.78} roughness={0.26} />
      </mesh>
      {/* Trapezoidal Pentaprism Viewfinder Hump */}
      <mesh position={[-0.005, 0.098, -0.004]} castShadow={castShadow}>
        <cylinderGeometry args={[0.042, 0.056, 0.045, 4]} />
        <meshStandardMaterial color={bodyColor} metalness={0.55} roughness={0.35} />
      </mesh>
      {/* Rear Rubber Eyecup & Glowing Live-View LCD Screen (+Z) */}
      <mesh position={[-0.005, 0.092, 0.048]}>
        <boxGeometry args={[0.048, 0.032, 0.02]} />
        <meshStandardMaterial color="#09090b" roughness={0.9} />
      </mesh>
      <mesh position={[-0.012, -0.006, 0.05]}>
        <boxGeometry args={[0.115, 0.078, 0.008]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.55}
          roughness={0.15}
        />
      </mesh>
      {/* Mode Dial & Chrome Shutter Release Button */}
      <mesh position={[0.064, 0.088, -0.01]}>
        <cylinderGeometry args={[0.022, 0.022, 0.02, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0.088, 0.084, -0.028]}>
        <cylinderGeometry args={[0.011, 0.011, 0.016, 10]} />
        <meshStandardMaterial color="#ef4444" metalness={0.5} roughness={0.25} />
      </mesh>
      {/* Hot-Shoe Mounted Xenon Speedlight Flash Unit */}
      <group position={[-0.005, 0.145, -0.012]}>
        <mesh castShadow={castShadow}>
          <boxGeometry args={[0.072, 0.052, 0.066]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.004, -0.035]}>
          <boxGeometry args={[0.056, 0.034, 0.008]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fde047"
            emissiveIntensity={0.85}
            roughness={0.15}
          />
        </mesh>
      </group>
      {/* Red REC Tally Indicator LED */}
      <mesh position={[-0.072, 0.035, -0.05]}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      {/* 3-Stage Telescoping Pro Telephoto Lens Barrel (-Z) */}
      <group position={[-0.005, -0.005, -0.048]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Lens Mount Base Flange */}
        <mesh position={[0, -0.014, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.054, 0.056, 0.032, 18]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.2} />
        </mesh>
        {/* Knurled Rubber Zoom & Focus Ring */}
        <mesh position={[0, -0.052, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.051, 0.052, 0.054, 18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.88} metalness={0.15} />
        </mesh>
        {/* Signature Pro L-Series Accent Ring */}
        <mesh position={[0, -0.082, 0]}>
          <cylinderGeometry args={[0.052, 0.052, 0.01, 18]} />
          <meshStandardMaterial
            color={accentRingColor}
            emissive={accentRingColor}
            emissiveIntensity={0.45}
            metalness={0.75}
            roughness={0.22}
          />
        </mesh>
        {/* Flared Petal Lens Hood Front Ring */}
        <mesh position={[0, -0.105, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.056, 0.05, 0.038, 18, 1, true]} />
          <meshStandardMaterial
            color="#18181b"
            roughness={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Multi-Coated Sapphire Convex Front Glass Element */}
        <mesh position={[0, -0.095, 0]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.044, 16, 12]} />
          <meshPhysicalMaterial
            color={lensGlassColor}
            emissive={lensGlassColor}
            emissiveIntensity={0.35}
            metalness={0.35}
            roughness={0.06}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
          />
        </mesh>
      </group>
      {/* Left/Right Chrome Strap Lugs */}
      {[-0.108, 0.108].map((lx, i) => (
        <mesh key={i} position={[lx, 0.048, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.012, 0.0035, 6, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Shared Curved Sculpted Banana Geometry (tapered multi-point TubeGeometry instead of flat torus/box!).
 */
let cachedBananaGeo: THREE.BufferGeometry | null = null;
let cachedPeelPetalGeo: THREE.BufferGeometry | null = null;

export function getSculptedBananaGeometry(): THREE.BufferGeometry {
  if (cachedBananaGeo) return cachedBananaGeo;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.08, 0),
    new THREE.Vector3(-0.07, -0.02, 0),
    new THREE.Vector3(0.02, -0.05, 0),
    new THREE.Vector3(0.11, -0.01, 0),
    new THREE.Vector3(0.17, 0.09, 0),
  ]);
  const geom = new THREE.TubeGeometry(curve, 16, 0.042, 10, false);
  const pos = geom.attributes.position;
  const center = new THREE.Vector3();
  const off = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 11);
    const t = THREE.MathUtils.clamp(ring / 16, 0, 1);
    curve.getPoint(t, center);
    off.set(pos.getX(i) - center.x, pos.getY(i) - center.y, pos.getZ(i) - center.z);
    // Taper naturally at stem & tip, plump in center!
    const profile = Math.sin(t * Math.PI) * 0.92 + 0.16;
    off.multiplyScalar(profile);
    pos.setXYZ(i, center.x + off.x, center.y + off.y, center.z + off.z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  cachedBananaGeo = geom;
  return geom;
}

export function getCurledBananaPeelPetalGeometry(): THREE.BufferGeometry {
  if (cachedPeelPetalGeo) return cachedPeelPetalGeo;
  const geom = new THREE.PlaneGeometry(0.16, 0.42, 4, 10);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // -0.08..+0.08
    const uy = pos.getY(i); // +0.21.. -0.21
    const v = THREE.MathUtils.clamp((0.21 - uy) / 0.42, 0, 1); // 0=crown stem -> 1=curled tip on floor
    const widthScale = Math.sin(v * Math.PI) * 0.95 + 0.25;
    const x = ux * widthScale;
    // Graceful parabolic peel arch rising from crown then sweeping out & curling up at the tip!
    const z = v * 0.36;
    const y = Math.sin(v * Math.PI * 0.88) * 0.16 + (v > 0.78 ? (v - 0.78) * 0.22 : 0);
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  cachedPeelPetalGeo = geom;
  return geom;
}

/**
 * Reusable Crafted Multi-Petal Rose Blossom + Thorny Stem & Serrated Leaves.
 */
export function CraftedRoseProp({
  scale = 1,
  castShadow = true,
}: {
  scale?: number;
  castShadow?: boolean;
}) {
  return (
    <group scale={[scale, scale, scale]}>
      {/* Slightly curved stem */}
      <mesh castShadow={castShadow}>
        <cylinderGeometry args={[0.011, 0.014, 0.44, 10]} />
        <meshStandardMaterial color="#15803d" roughness={0.55} />
      </mesh>
      {/* Green calyx sepals cupping the blossom */}
      <mesh position={[0, 0.19, 0]}>
        <coneGeometry args={[0.048, 0.06, 8]} />
        <meshStandardMaterial color="#166534" roughness={0.58} />
      </mesh>
      {/* Pair of sculpted rose leaves along stem */}
      {[-1, 1].map((side, idx) => (
        <mesh
          key={idx}
          position={[side * 0.055, 0.02 + idx * 0.05, 0.01]}
          rotation={[0.25, side * 0.4, -side * 0.72]}
          scale={[1.45, 0.22, 0.85]}
          castShadow={castShadow}>
          <sphereGeometry args={[0.042, 10, 8]} />
          <meshStandardMaterial color="#16a34a" roughness={0.52} />
        </mesh>
      ))}
      {/* Layered Spiral Crimson Rose Petals */}
      <group position={[0, 0.245, 0]}>
        <mesh castShadow={castShadow}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#9f1239" roughness={0.38} />
        </mesh>
        {[0, 1, 2, 3, 4].map((pi) => {
          const ang = (pi / 5) * Math.PI * 2;
          return (
            <mesh
              key={pi}
              position={[Math.cos(ang) * 0.038, -0.005, Math.sin(ang) * 0.038]}
              rotation={[0.38, -ang, 0]}
              scale={[1.15, 1.0, 0.35]}
              castShadow={castShadow}>
              <sphereGeometry args={[0.046, 10, 8]} />
              <meshPhysicalMaterial
                color={pi % 2 === 0 ? '#e11d48' : '#f43f5e'}
                emissive="#881337"
                emissiveIntensity={0.22}
                roughness={0.38}
                sheen={0.75}
                sheenColor="#fda4af"
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
