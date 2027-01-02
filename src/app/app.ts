import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WORLDS, isWorldLoaded, preloadWorld } from './worlds/worlds';

const FIRST_IDLE_DELAY_MS = 1000;
const IDLE_TIMEOUT_MS = 2000;
const FALLBACK_IDLE_MS = 400;

interface NetworkInfo {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

function isDataLimited(): boolean {
  const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  return (
    !!connection?.saveData ||
    connection?.effectiveType === '2g' ||
    connection?.effectiveType === 'slow-2g'
  );
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet />`,
})
export class App {
  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (isDataLimited()) return;
      let cancelled = false;
      let idleId = 0;
      let timerId = 0;
      destroyRef.onDestroy(() => {
        cancelled = true;
        clearTimeout(timerId);
        if (idleId && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleId);
      });
      const ids = WORLDS.map((w) => w.id);
      let index = 0;
      const schedule = (): void => {
        if (cancelled) return;
        idleId = 0;
        if (typeof requestIdleCallback === 'function') {
          idleId = requestIdleCallback(step, { timeout: IDLE_TIMEOUT_MS });
        } else {
          timerId = window.setTimeout(step, FALLBACK_IDLE_MS);
        }
      };
      const step = (): void => {
        idleId = 0;
        while (index < ids.length && isWorldLoaded(ids[index])) index++;
        if (cancelled || index >= ids.length) return;
        void preloadWorld(ids[index++]).then(schedule);
      };
      // Let the first world settle before warming the remaining chunks one at a time.
      timerId = window.setTimeout(schedule, FIRST_IDLE_DELAY_MS);
    });
  }
}
