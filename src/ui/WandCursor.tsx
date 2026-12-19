import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  hue: number;
}

/**
 * A trail of gold sparks that follows the pointer, as if the cursor were a wand.
 * Only on mouse and trackpad devices, and never with reduced motion. Purely decorative.
 */
export function WandCursor() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced || !window.matchMedia('(pointer: fine)').matches) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;

    const sparks: Spark[] = [];
    let raf = 0;
    let last = { x: -1, y: -1 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      el.width = window.innerWidth * dpr;
      el.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const n = last.x < 0 ? 1 : Math.min(4, 1 + Math.floor(Math.hypot(dx, dy) / 14));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        sparks.push({
          x: e.clientX - dx * t,
          y: e.clientY - dy * t,
          vx: (Math.random() - 0.5) * 0.6,
          vy: Math.random() * 0.5 + 0.15,
          life: 1,
          size: 1 + Math.random() * 2.2,
          hue: Math.random() < 0.2 ? 210 : 42,
        });
      }
      if (sparks.length > 180) sparks.splice(0, sparks.length - 180);
      last = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= 0.028;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx;
        s.y += s.vy;
        const r = s.size * (0.4 + s.life);
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 3);
        g.addColorStop(0, `hsla(${s.hue}, 100%, 85%, ${s.life})`);
        g.addColorStop(0.35, `hsla(${s.hue}, 90%, 62%, ${s.life * 0.45})`);
        g.addColorStop(1, `hsla(${s.hue}, 90%, 50%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = sparks.length ? requestAnimationFrame(tick) : 0;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', resize);
    document.documentElement.classList.add('wand');
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
      document.documentElement.classList.remove('wand');
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[60] size-full" />;
}
