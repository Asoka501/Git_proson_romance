/**
 * Milestone 1 / Sprint 1.3h — GPU Vertex-Level S-Wave Flowing Cloth, Silky Hair Angel-Ring
 * & Luminous Anime Rim-Light Shaders (`onBeforeCompile` on MeshPhysicalMaterial).
 *
 * - Zero per-frame allocations: shares module-scoped uniform references ticked once per frame.
 * - Unique `customProgramCacheKey` per variant so WebGL compiles once and shares across all 30+ NPCs.
 * - Root-locked S-curve deformation (`uv.y = 1.0` root stays 100% anchored; `uv.y = 0.0` tips ripple
 *   in traveling 3D S-waves!) so skirts, coats, ribbons & hair flow like real silk instead of hinges.
 */
import * as THREE from 'three';

export interface SharedCharacterShaderUniforms {
  uTime: {value: number};
  uGlobalWind: {value: number};
}

export const SHARED_CHAR_UNIFORMS: SharedCharacterShaderUniforms = {
  uTime: {value: 0},
  uGlobalWind: {value: 0},
};

let lastShaderTickTime = -1;

export function updateCharacterShaderUniforms(
  elapsedTime: number,
  windEnergy: number,
): void {
  if (Math.abs(elapsedTime - lastShaderTickTime) > 0.0001) {
    lastShaderTickTime = elapsedTime;
    SHARED_CHAR_UNIFORMS.uTime.value = elapsedTime;
    SHARED_CHAR_UNIFORMS.uGlobalWind.value = windEnergy;
  } else if (windEnergy > SHARED_CHAR_UNIFORMS.uGlobalWind.value) {
    SHARED_CHAR_UNIFORMS.uGlobalWind.value = windEnergy;
  }
}

/**
 * Applies GPU Vertex-Level S-Wave Flowing Cloth displacement + Soft Fresnel Rim Highlight.
 * Works on any PlaneGeometry-derived cloth (10-panel skirt, coat-tails, lace petticoat, ribbons).
 */
export function makeFlowingClothOnBeforeCompile(
  amplitude = 0.026,
  freq = 5.4,
  rimHex = '#ffd6e7',
  rimStrength = 0.24,
  phaseOffset = 0,
): (shader: THREE.WebGLProgramParametersWithUniforms) => void {
  const rimCol = new THREE.Color(rimHex);
  return (shader) => {
    shader.uniforms.uTime = SHARED_CHAR_UNIFORMS.uTime;
    shader.uniforms.uGlobalWind = SHARED_CHAR_UNIFORMS.uGlobalWind;
    shader.uniforms.uClothAmp = {value: amplitude};
    shader.uniforms.uClothFreq = {value: freq};
    shader.uniforms.uClothPhase = {value: phaseOffset};
    shader.uniforms.uRimColor = {value: rimCol};
    shader.uniforms.uRimStrength = {value: rimStrength};

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uGlobalWind;
uniform float uClothAmp;
uniform float uClothFreq;
uniform float uClothPhase;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float cTip = pow(clamp(1.0 - uv.y, 0.0, 1.0), 1.55);
float cBoost = 1.0 + uGlobalWind * 1.65;
float cWave1 = sin(uTime * uClothFreq - uv.y * 5.2 + uv.x * 6.2831 + uClothPhase);
float cWave2 = cos(uTime * (uClothFreq * 0.68) - uv.y * 3.8 - uv.x * 4.2 + uClothPhase * 1.3);
transformed.z += (cWave1 * 0.72 + cWave2 * 0.28) * uClothAmp * cTip * cBoost;
transformed.x += cWave2 * uClothAmp * 0.42 * cTip * cBoost;
transformed.y += abs(cWave1) * uClothAmp * 0.22 * cTip * uGlobalWind;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uRimColor;
uniform float uRimStrength;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 cViewDir = normalize(vViewPosition);
vec3 cNorm = normalize(normal);
float cNdotV = clamp(abs(dot(cNorm, cViewDir)), 0.0, 1.0);
float cRim = pow(1.0 - cNdotV, 2.25);
// Cycle 20: Ethereal Velvet-Silk Rim + Translucent Backlit Hem Glow!
float cBacklit = smoothstep(0.15, 0.85, 1.0 - cNdotV) * 0.14;
// v8.2 Steam Stylized Comic-Noir Contour Pop (crisp dark ink edge + bright cel rim!)
float cInkEdge = smoothstep(0.28, 0.08, cNdotV);
gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.32, cInkEdge * 0.52);
gl_FragColor.rgb += uRimColor * (cRim * uRimStrength * 1.38 + cBacklit * uRimStrength);
#include <dithering_fragment>`,
      );
  };
}

/**
 * Applies GPU Vertex-Level Silky Hair Tip S-Flow + View-Dependent Angel-Ring Sheen + Rim Glow!
 */
export function makeSilkyHairOnBeforeCompile(
  amplitude = 0.022,
  sheenHex = '#ffffff',
  sheenStrength = 0.26,
  rimStrength = 0.28,
): (shader: THREE.WebGLProgramParametersWithUniforms) => void {
  const sheenCol = new THREE.Color(sheenHex);
  return (shader) => {
    shader.uniforms.uTime = SHARED_CHAR_UNIFORMS.uTime;
    shader.uniforms.uGlobalWind = SHARED_CHAR_UNIFORMS.uGlobalWind;
    shader.uniforms.uHairAmp = {value: amplitude};
    shader.uniforms.uHairSheenColor = {value: sheenCol};
    shader.uniforms.uHairSheenStr = {value: sheenStrength};
    shader.uniforms.uHairRimStr = {value: rimStrength};

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uGlobalWind;
uniform float uHairAmp;
varying vec2 vHairSilkUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vHairSilkUv = uv;
float hTip = pow(clamp(1.0 - uv.y, 0.0, 1.0), 1.65);
float hBoost = 1.0 + uGlobalWind * 1.85;
float hSwayX = sin(uTime * 3.9 - uv.y * 4.8 + uv.x * 5.0);
float hSwayZ = cos(uTime * 4.7 - uv.y * 5.6 + uv.x * 3.14);
transformed.x += hSwayX * uHairAmp * 0.85 * hTip * hBoost;
transformed.z += (hSwayZ * 0.65 + uGlobalWind * 0.45) * uHairAmp * hTip * hBoost;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uHairSheenColor;
uniform float uHairSheenStr;
uniform float uHairRimStr;
varying vec2 vHairSilkUv;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 hViewDir = normalize(vViewPosition);
vec3 hNorm = normalize(normal);
float hNdotV = clamp(abs(dot(hNorm, hViewDir)), 0.0, 1.0);
float hRim = pow(1.0 - hNdotV, 2.35);
// Seamless Normal-Driven Kajiya-Kay Angel-Ring (zero horizontal UV seam between crown, nape & locks!)
float hElev = hNorm.y;
float hTipAiry = smoothstep(0.35, 0.0, vHairSilkUv.y);
float hZig = sin(vHairSilkUv.x * 31.4159) * 0.04 + cos(vHairSilkUv.x * 18.85) * 0.02;
float hBand1 = exp(-pow((hElev + hZig - 0.56) / 0.14, 2.0));
float hBand2 = exp(-pow((hElev - hZig * 0.6 - 0.24) / 0.20, 2.0));
float hRing = (hBand1 * 0.85 + hBand2 * 0.28) * smoothstep(0.22, 0.9, hNdotV);
vec3 hPastelRim = mix(uHairSheenColor, vec3(0.95, 0.92, 0.98), 0.35);
float hInkEdge = smoothstep(0.26, 0.07, hNdotV);
gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.35, hInkEdge * 0.45);
gl_FragColor.rgb += uHairSheenColor * (hRing * uHairSheenStr * 0.78) + hPastelRim * (hRim * uHairRimStr * 1.05 + hTipAiry * uHairRimStr * 0.18);
#include <dithering_fragment>`,
      );
  };
}

/**
 * Cycle 11: Genshin/Atelier-Grade Porcelain Sakura Cel-Subsurface & Warm Shadow-Lift Skin Shader!
 * - Eliminates muddy gray shadows on faces, necks, shoulders & legs under dark night lighting
 * - Lifts dark shadow floors into warm rosy peach-ivory + adds luminous porcelain rim halo!
 */
export function makeBeautySkinRimOnBeforeCompile(
  rimHex = '#ffe8f0',
  rimStrength = 0.36,
): (shader: THREE.WebGLProgramParametersWithUniforms) => void {
  const rimCol = new THREE.Color(rimHex);
  return (shader) => {
    shader.uniforms.uSkinRimColor = {value: rimCol};
    shader.uniforms.uSkinRimStr = {value: rimStrength};

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uSkinRimColor;
uniform float uSkinRimStr;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 sViewDir = normalize(vViewPosition);
vec3 sNorm = normalize(normal);
float sNdotV = clamp(dot(sNorm, sViewDir), 0.0, 1.0);
float sRim = pow(1.0 - sNdotV, 2.2);
// Cycle 11: Soft anime warm shadow lift (prevents gray/muddy shadow blotches on cute faces & skin!)
float sLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
float sDarkMask = smoothstep(0.52, 0.08, sLuma);
vec3 sWarmLift = vec3(1.0, 0.80, 0.82) * (sDarkMask * uSkinRimStr * 0.36);
// Delicate sakura-peach subsurface wrap glow on grazing cheeks & limbs
float sSss = smoothstep(0.06, 0.62, 1.0 - sNdotV) * smoothstep(0.96, 0.32, 1.0 - sNdotV);
gl_FragColor.rgb += sWarmLift + uSkinRimColor * (sRim * uSkinRimStr * 1.1) + vec3(1.0, 0.74, 0.82) * (sSss * uSkinRimStr * 0.38);
#include <dithering_fragment>`,
      );
  };
}

export const CACHE_KEY_CLOTH_FLOW = () => 'pr_cloth_flow_v5';
export const CACHE_KEY_HAIR_SILK = () => 'pr_hair_silk_v5';
export const CACHE_KEY_SKIN_RIM = () => 'pr_skin_rim_v4';
