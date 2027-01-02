import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import { TEXTS } from './texts';
import type { Way } from './world';

interface Arrow {
  readonly id: Way;
  readonly name: string;
  readonly dx: number;
  readonly dy: number;
  readonly icon: string;
}
const TAP = 70,
  EACH_FRAME = 15,
  KEY = 140;

/** Four buttons on the borders: for who has one finger, or a mouse with one button. */
@Component({
  selector: 'app-move-arrows',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (a of arrows; track a.id) {
      <button
        type="button"
        [class]="a.id"
        [hidden]="!leads(a)"
        [attr.aria-label]="a.name"
        (pointerdown)="hold($event, a)"
        (pointerup)="release()"
        (pointercancel)="release()"
        (lostpointercapture)="release()"
        (click)="press($event, a)"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true"><path [attr.d]="a.icon" /></svg>
      </button>
    }
  `,
  styles: `
    button {
      position: absolute;
      z-index: 3;
      width: 44px;
      height: 44px;
      padding: 10px;
      border-radius: 12px;
      background: rgb(27 23 18 / 0.72);
      touch-action: none;
    }
    .left {
      left: var(--at-the-left, 10px);
      top: calc(50% - 22px);
    }
    .right {
      right: var(--at-the-right, 10px);
      top: calc(50% - 22px);
    }
    .up {
      right: var(--at-the-right, 10px);
      top: var(--at-the-top, 10px);
    }
    .down {
      right: var(--at-the-right, 10px);
      bottom: calc(var(--at-the-bottom, 0px) + 14px);
    }
    /* On a phone the hint and the notices take the whole width: up and down go next to the right one. */
    @media (max-width: 640px) {
      .up {
        top: calc(50% - 74px);
      }
      .down {
        top: calc(50% + 30px);
        bottom: auto;
      }
      /* Inside a place, everything that can be touched is in the middle: they go up, by the way out. */
      :host(.inside) .left,
      :host(.inside) .up {
        left: auto;
        right: calc(var(--at-the-right, 10px) + 52px);
      }
      :host(.inside) .left,
      :host(.inside) .right {
        top: 14px;
      }
      :host(.inside) .up,
      :host(.inside) .down {
        top: 66px;
      }
    }
  `,
})
export class MoveArrows {
  /** How much to move the view, in pixels. */
  readonly move = output<{ readonly dx: number; readonly dy: number }>();

  /** Which ones lead somewhere: all of them when nobody says it. */
  readonly ways = input<readonly Way[]>();

  protected readonly arrows: readonly Arrow[] = [
    { id: 'left', name: TEXTS.move.left, dx: -1, dy: 0, icon: 'M20 6L10 16l10 10' },
    { id: 'right', name: TEXTS.move.right, dx: 1, dy: 0, icon: 'M12 6l10 10-10 10' },
    { id: 'up', name: TEXTS.move.up, dx: 0, dy: -1, icon: 'M6 20L16 10l10 10' },
    { id: 'down', name: TEXTS.move.down, dx: 0, dy: 1, icon: 'M6 12l10 10 10-10' },
  ];
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.release());
  }

  protected leads({ id }: Arrow): boolean {
    return this.ways()?.includes(id) ?? true;
  }
  protected hold(e: PointerEvent, a: Arrow): void {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    this.release();
    this.by(TAP, a);
    const step = (): void => {
      if (!this.leads(a)) return;
      this.by(EACH_FRAME, a);
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  protected release(): void {
    cancelAnimationFrame(this.frame);
  }
  /** A click that no pointer made: it comes from the keyboard. */
  protected press(e: MouseEvent, a: Arrow): void {
    if (!e.detail) this.by(KEY, a);
  }
  private by(n: number, { dx, dy }: Arrow): void {
    this.move.emit({ dx: dx * n, dy: dy * n });
  }
}
