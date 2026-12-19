import { lazy, Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import { useWorld } from '../store/useWorld';
import { useHashRoute } from '../hooks/useHashRoute';
import { hasWebGL } from '../lib/random';

// Each mode loads only its own code: the plain page never downloads the world's interface, and back.
const WorldApp = lazy(() => import('./WorldApp').then((m) => ({ default: m.WorldApp })));
const PlainPage = lazy(() => import('../plain/PlainPage').then((m) => ({ default: m.PlainPage })));

// the analytics script exists only on Vercel; locally it would just 404
const onVercel = import.meta.env.PROD && !/^(localhost|127\.|\[::1\])/.test(window.location.hostname);

export default function App() {
  useHashRoute();
  const mode = useWorld((s) => s.route.mode);
  const place = useWorld((s) => s.route.place);
  const item = useWorld((s) => s.route.item);
  // the site routes by hash, so hand analytics the place as its page path
  const path = mode === 'plain' ? '/plain' : '/' + [place, item].filter(Boolean).join('/');

  return (
    // "user": panels and overlays fade instead of sliding when the OS asks for less motion
    <MotionConfig reducedMotion="user">
      <Suspense fallback={null}>
        {/* the WebGL check runs only when the world is wanted (it is cached after the first time) */}
        {mode === 'plain' ? <PlainPage noWebGL={false} /> : hasWebGL() ? <WorldApp /> : <PlainPage noWebGL />}
      </Suspense>
      {/* page views only, no cookies */}
      {onVercel && <Analytics route={path} path={path} />}
    </MotionConfig>
  );
}
