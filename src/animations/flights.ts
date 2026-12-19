import gsap from 'gsap';
import { CatmullRomCurve3, type PerspectiveCamera, type Vector3 } from 'three';
import type { Shot } from '../camera/shots';
import { ease } from './tokens';

// Flights must take their real duration even on slow devices. GSAP's default lag
// smoothing treats any frame slower than 500 ms as 33 ms, which would stretch a
// 1.7 s flight into minutes on a struggling GPU.
gsap.ticker.lagSmoothing(0);

/**
 * Flies the camera along a smooth arc to a shot. The look-at target travels
 * separately, so the camera turns toward its destination as it flies.
 * Returns the tween so a newer flight can cancel it mid-air.
 */
export function flyTo(
  camera: PerspectiveCamera,
  lookAt: Vector3,
  shot: Shot,
  duration: number,
  onComplete: () => void,
): gsap.core.Tween | null {
  if (duration <= 0) {
    camera.position.copy(shot.pos);
    lookAt.copy(shot.target);
    camera.lookAt(lookAt);
    onComplete();
    return null;
  }

  const startPos = camera.position.clone();
  const startTarget = lookAt.clone();
  const mid = startPos.clone().lerp(shot.pos, 0.5);
  mid.y += startPos.distanceTo(shot.pos) * 0.16;
  const path = new CatmullRomCurve3([startPos, mid, shot.pos]);

  const p = { t: 0 };
  return gsap.to(p, {
    t: 1,
    duration,
    ease: ease.flight,
    onUpdate: () => {
      camera.position.copy(path.getPointAt(p.t));
      lookAt.lerpVectors(startTarget, shot.target, p.t);
      camera.lookAt(lookAt);
    },
    onComplete,
  });
}
