/**
 * One-time quality tier. Phones and low-core machines get the world without
 * shadows or multisampling, and with fewer clouds and fireflies, so it stays smooth.
 */
export type Quality = 'high' | 'low';

function detect(): Quality {
  if (typeof window === 'undefined') return 'high';
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('quality');
  if (forced === 'low' || forced === 'high') return forced;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency ?? 8;
  return coarse || small || cores <= 4 ? 'low' : 'high';
}

export const QUALITY: Quality = detect();
export const HIGH = QUALITY === 'high';
