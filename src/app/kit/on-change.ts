import { createWatch } from '@angular/core/primitives/signals';

/**
 * Runs `fn` now, and again in the next microtask each time a signal it read changes. An `effect()` waits for
 * Angular's own cycle and needs an injector; what a world draws needs neither. Returns how to stop it.
 */
export function onChange(fn: () => void): () => void {
  let asked = true;
  const watch = createWatch(
    fn,
    () => {
      if (asked) return;
      asked = true;
      queueMicrotask(() => {
        asked = false;
        watch.run();
      });
    },
    true,
  );
  watch.notify();
  asked = false;
  watch.run();
  return () => watch.destroy();
}
