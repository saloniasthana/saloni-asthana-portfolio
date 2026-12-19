/**
 * Resolves after the canvas has drawn `n` more frames. A frame that compiles new
 * shaders blocks until they are ready, so waiting a few frames after mounting
 * something means it is truly on screen. Fed by <FrameCounter> inside the canvas.
 */
let waiters: { left: number; done: () => void }[] = [];

export function tickFrames() {
  if (!waiters.length) return;
  waiters = waiters.filter((w) => {
    w.left -= 1;
    if (w.left <= 0) w.done();
    return w.left > 0;
  });
}

export function afterFrames(n: number, maxMs = 4000): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    waiters.push({ left: n, done });
    // never hold the visitor behind the portal for long, even if frames stall
    window.setTimeout(done, maxMs);
  });
}
