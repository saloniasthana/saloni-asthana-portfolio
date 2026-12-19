import { TIME } from './shaders';
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
} from 'three';

/**
 * Shared materials: created once and reused by every building, so the GPU
 * switches state as little as possible. Flat shading gives the low-poly look.
 */
const std = (color: string, extra: Partial<MeshStandardMaterial> = {}) =>
  Object.assign(new MeshStandardMaterial({ color, flatShading: true, roughness: 0.92 }), extra);

/**
 * Glowing materials use colours brighter than white (HDR). Only these cross the
 * bloom threshold, so only they bleed light: windows, lamps, the moon, crystals.
 */
const glow = (color: string, strength: number) =>
  new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), toneMapped: false });

export const M = {
  stone: std('#6a6f93'),
  stoneLight: std('#8489ad'),
  stoneDark: std('#454a70'),
  roof: std('#43357d', { roughness: 0.75 }),
  roofBlue: std('#2b4f86', { roughness: 0.75 }),
  trim: std('#c9a45c', { metalness: 0.55, roughness: 0.4 }),
  grass: std('#2d5d4f'),
  grassDark: std('#234a42'),
  /** island top: per-vertex meadow colours */
  meadow: std('#ffffff', { vertexColors: true, roughness: 1 }),
  earth: std('#3a3350'),
  rock: std('#3e3858'),
  rockDark: std('#2b2742'),
  paving: std('#4c5072'),
  path: std('#5b5f80'),
  iron: std('#26243a', { roughness: 0.6, metalness: 0.4 }),
  /** tinted per instance (pines) */
  foliage: std('#ffffff', { roughness: 1 }),
  owl: std('#d9cdb8', { roughness: 1 }),
  /** lit windows: per-instance warm tints, multiplied into HDR */
  window: new MeshBasicMaterial({ color: new Color(2.4, 2.4, 2.4), toneMapped: false }),
  warmGlow: glow('#ffc46b', 2.2),
  goldGlow: glow('#ffd98a', 2.6),
  lamp: glow('#ffcf7a', 3.2),
  eye: glow('#ffcf4d', 2.5),
};

export const G = {
  window: new BoxGeometry(0.17, 0.32, 0.06),
  pine: new ConeGeometry(0.55, 1.3, 6),
  step: new BoxGeometry(0.38, 0.12, 0.95),
  merlon: new BoxGeometry(0.2, 0.26, 0.2),
  lampPost: new CylinderGeometry(0.035, 0.05, 1.15, 5),
  lamp: new OctahedronGeometry(0.11, 0),
};

export const WINDOW_COLORS = ['#ffd38a', '#ffbe63', '#ffe4ad', '#ffc977'];

/*
 * Lit windows flicker like candlelight, each at its own pace, and about one in
 * seven is dimmed, so the academy looks lived-in rather than switched on.
 * The variation is hashed from each instance's position: no extra data needed.
 */
M.window.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = TIME;
  shader.vertexShader =
    'uniform float uTime;\nvarying float vFlick;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
        float h = fract(sin(dot(ip, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float dim = step(0.86, h) * 0.6;
        vFlick = (1.0 - dim) * (0.88 + 0.12 * sin(uTime * (1.3 + h * 2.4) + h * 60.0) * sin(uTime * (0.41 + h) + h * 9.0));
      #else
        vFlick = 1.0;
      #endif`,
    );
  shader.fragmentShader =
    'varying float vFlick;\n' +
    shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vFlick;');
};
