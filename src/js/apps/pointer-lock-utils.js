// Shared Pointer Lock helper + anti-flick mouse delta filter.
// Guards against Chromium/Windows Pointer Lock API movementX/movementY spikes
// without blocking normal mouse/touchpad movement.

export function requestSafePointerLock(canvas) {
  if (!canvas || typeof canvas.requestPointerLock !== 'function') return;
  try {
    canvas.requestPointerLock();
  } catch {}
}

export function createMouseLookFilter() {
  let lockAcquiredAt = 0;

  return {
    onLockAcquired() {
      lockAcquiredAt = performance.now();
    },
    filter(e) {
      const rawX = e.movementX || 0;
      const rawY = e.movementY || 0;
      if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return null;

      const absX = Math.abs(rawX);
      const absY = Math.abs(rawY);

      // 1. Ignore sudden recenter jump right after pointer lock engages
      if (performance.now() - lockAcquiredAt < 40 && (absX > 60 || absY > 60)) {
        return null;
      }

      // 2. Drop impossible Chromium recenter teleport spikes (e.g. 400-1800px in 1 event)
      if (absX > 350 || absY > 350) {
        return null;
      }

      // 3. Soft per-event clamp so any medium glitch can never snap-spin the camera,
      // while normal & fast turns remain completely smooth and responsive
      const MAX_STEP = 75;
      const dx = Math.max(-MAX_STEP, Math.min(MAX_STEP, rawX));
      const dy = Math.max(-MAX_STEP, Math.min(MAX_STEP, rawY));
      return { dx, dy };
    },
  };
}
