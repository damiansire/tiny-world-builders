import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterRenderEffect,
  input,
  viewChildren,
} from '@angular/core';
import type { Frame } from './frame';

/** How many pixels a picture has for each one of the page. */
const SHARP = 2;

/** The variants of the tool in the hand, each one with its picture: they are tapped, or dragged out to the world. */
@Component({
  selector: 'app-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    '[attr.aria-label]': 'frame().current()?.name',
    // Not out of its button: a finger that scrolls the drawer also goes out of it.
    '(pointerleave)': 'dragOut(pressed)',
    '(pointerup)': "pressed = ''",
    '(pointercancel)': "pressed = ''",
  },
  template: `
    @for (v of frame().current()?.variants; track v.id) {
      <button
        type="button"
        [attr.data-variant]="v.id"
        [attr.aria-pressed]="chosen() === v.id"
        (pointerdown)="press($event, v.id)"
        (click)="tap($event, v.id)"
      >
        <canvas #picture width="136" height="100"></canvas>
        {{ v.name }}
      </button>
    }
  `,
  styles: `
    :host {
      position: absolute;
      top: 50%;
      right: 14px;
      z-index: 3;
      display: grid;
      grid-template-columns: repeat(2, 86px);
      gap: 5px;
      max-height: calc(100% - 144px);
      padding: 8px;
      overflow: auto;
      border-radius: 16px;
      background: rgb(27 23 18 / 0.86);
      scrollbar-width: none;
      translate: 0 -50%;
    }
    button {
      display: grid;
      justify-items: center;
      padding: 4px 2px 5px;
      border-radius: 11px;
      cursor: grab;
      font-size: 12px;
      line-height: 1.2;
      touch-action: pan-y;
    }
    button:hover {
      background: rgb(255 246 230 / 0.1);
    }
    button[aria-pressed='true'] {
      background: var(--amber);
      color: var(--bar);
    }
    canvas {
      width: 68px;
      height: 50px;
      pointer-events: none;
    }
    @media (min-width: 900px) and (max-height: 800px) {
      :host {
        grid-template-columns: repeat(3, 80px);
      }
    }
    @media (max-width: 899px) and (min-height: 481px) {
      :host {
        inset: auto 0 84px;
        grid-auto-columns: 76px;
        grid-auto-flow: column;
        grid-template-columns: none;
        padding: 6px 8px;
        border-radius: 14px 14px 0 0;
        translate: none;
      }
      button {
        touch-action: pan-x;
      }
    }
  `,
})
export class Drawer {
  readonly frame = input.required<Frame>();
  /** The one that the pointer pressed and did not take out yet. */
  protected pressed = '';
  /** What was pressed already went out: when the pointer comes back, letting go is not another tap. */
  private wentOut = false;
  private readonly pictures = viewChildren<ElementRef<HTMLCanvasElement>>('picture');

  constructor() {
    afterRenderEffect(() => {
      const { variants, drawer } = this.frame().current() ?? {};
      this.pictures().forEach(({ nativeElement: canvas }, k) => {
        const ctx = canvas.getContext('2d')!;
        ctx.reset();
        ctx.scale(SHARP, SHARP);
        if (variants?.[k]) drawer?.(ctx, variants[k].id);
      });
    });
  }

  protected chosen(): string {
    return this.frame().variant(this.frame().tool());
  }
  private choose(id: string): void {
    this.frame().chooseVariant(this.frame().tool(), id);
  }
  protected press(e: PointerEvent, id: string): void {
    const button = e.currentTarget as Element;
    this.pressed = e.button ? '' : id;
    this.wentOut = false;
    // A finger belongs to what it touched first: let go, it can go on over the world.
    if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
  }
  protected dragOut(id: string): void {
    if (!id) return;
    this.choose(id);
    this.wentOut = true;
    this.pressed = '';
  }
  protected tap(e: MouseEvent, id: string): void {
    // A click without `detail` comes from the keyboard.
    if (this.wentOut && e.detail) return;
    this.choose(this.chosen() === id ? '' : id);
  }
}
