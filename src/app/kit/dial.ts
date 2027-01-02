import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  input,
  viewChild,
} from '@angular/core';
import { FACE, type Dial } from './world';

/** Pixels of its canvas for each unit of the box. */
const SHARP = 2;
/** A pointer that moves less than this is a tap. */
const TAP = 4;

/** Something that is always at hand and is not a tool: a handle that goes over an arc, and a button that lets it go. */
@Component({
  selector: 'app-dial',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <canvas
      #face
      role="slider"
      tabindex="0"
      [width]="width"
      [height]="height"
      [attr.aria-label]="dial().names.dial"
      [attr.aria-valuemin]="dial().min"
      [attr.aria-valuemax]="dial().max"
      [attr.aria-valuenow]="dial().value().toFixed(1)"
      [attr.aria-valuetext]="dial().text().join(', ')"
      (pointerdown)="grab($event)"
      (pointermove)="drag($event)"
      (pointerup)="release($event)"
      (lostpointercapture)="lose($event)"
      (keydown)="key($event)"
    ></canvas>
    <div>
      <button
        type="button"
        [attr.aria-label]="action()"
        [title]="action()"
        (click)="dial().run(!dial().running())"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path [attr.d]="dial().running() ? 'M11 7v18M21 7v18' : 'M10 6l16 10-16 10z'" />
        </svg>
      </button>
      <p>
        <b>{{ dial().text()[0] }}</b>
        <span>{{ dial().text()[1] }}</span>
      </p>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      width: 186px;
      border-radius: 93px 93px 16px 16px;
      background: rgb(27 23 18 / 0.86);
    }
    canvas {
      display: block;
      width: 100%;
      aspect-ratio: 244 / 100;
      border-radius: 93px 93px 0 0;
      touch-action: none;
      cursor: grab;
    }
    canvas:active {
      cursor: grabbing;
    }
    canvas:focus-visible {
      outline: 3px solid var(--amber);
      outline-offset: 2px;
    }
    div {
      display: flex;
      align-items: center;
      height: 44px;
      padding: 0 12px 2px 2px;
      font-size: 13px;
      white-space: nowrap;
    }
    button {
      width: 44px;
      height: 44px;
      padding: 9px;
      border-radius: 12px;
    }
    p {
      display: flex;
      flex: 1;
      align-items: baseline;
      justify-content: space-between;
      margin: 0;
    }
    span {
      color: var(--amber);
      font-variant-numeric: tabular-nums;
    }
    /* There is room in the bar, beside the tools: it covers nothing of the world. */
    @media (min-width: 1580px) {
      :host {
        display: flex;
        flex-direction: row-reverse;
        align-items: end;
        gap: 6px;
        width: auto;
        background: none;
      }
      canvas {
        width: 236px;
        border-radius: 118px 118px 0 0;
      }
      div {
        flex-direction: row-reverse;
        gap: 6px;
        height: 64px;
        padding: 4px 10px;
        border-radius: 14px;
        background: rgb(27 23 18 / 0.52);
        backdrop-filter: blur(8px);
        font-size: inherit;
      }
      button {
        background: rgb(255 246 230 / 0.1);
      }
      p {
        display: grid;
        justify-content: end;
        justify-items: end;
        min-width: 98px;
      }
    }
  `,
})
export class DialControl {
  readonly dial = input.required<Dial>();

  protected readonly width = FACE.w * SHARP;
  protected readonly height = FACE.h * SHARP;
  protected readonly action = computed(() => {
    const { names, running } = this.dial();
    return running() ? names.stop : names.run;
  });
  /** The finger that has it. Another one does nothing until this one is up. */
  private grabbed: {
    readonly id: number;
    readonly x: number;
    readonly y: number;
    moved: boolean;
  } | null = null;
  private readonly face = viewChild.required<ElementRef<HTMLCanvasElement>>('face');

  constructor() {
    afterRenderEffect({
      write: () => {
        const g = this.face().nativeElement.getContext('2d')!;
        g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
        g.clearRect(0, 0, FACE.w, FACE.h);
        // The frame has the color of the bar, and what is painted is behind it.
        g.fillStyle = '#1b1712';
        g.fill(dome(0));
        g.save();
        g.clip(dome(6));
        this.dial().paint(g);
        g.restore();
      },
    });
  }

  protected grab(e: PointerEvent): void {
    if (e.button || this.grabbed) return;
    this.face().nativeElement.setPointerCapture(e.pointerId);
    this.grabbed = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  }
  protected drag(e: PointerEvent): void {
    const g = this.grabbed;
    if (g?.id !== e.pointerId) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < TAP) return;
    g.moved = true;
    this.dial().set(this.valueAt(e));
  }
  protected release(e: PointerEvent): void {
    const g = this.grabbed;
    this.lose(e);
    if (g?.id === e.pointerId && !g.moved) this.dial().go(this.valueAt(e));
  }
  protected lose(e: PointerEvent): void {
    if (this.grabbed?.id === e.pointerId) this.grabbed = null;
  }
  private valueAt(e: PointerEvent): number {
    const box = this.face().nativeElement.getBoundingClientRect(),
      { arc } = FACE,
      x = ((e.clientX - box.left) / box.width) * FACE.w - arc.x,
      y = arc.y - ((e.clientY - box.top) / box.height) * FACE.h;
    // Under the arc, the nearest end.
    const turn = Math.atan2(Math.max(0, y / arc.ry), x / arc.rx);
    return this.dial().toValue(1 - turn / Math.PI);
  }

  protected key(e: KeyboardEvent): void {
    const { min, max, step, value } = this.dial(),
      now = value(),
      to = {
        ArrowLeft: now - step,
        ArrowDown: now - step,
        ArrowRight: now + step,
        ArrowUp: now + step,
        PageDown: now - 4 * step,
        PageUp: now + 4 * step,
        Home: min,
        End: max,
      }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    // The same arrows move the view of the world.
    e.stopPropagation();
    this.dial().set(Math.max(min, Math.min(max, to)));
  }
}

/** The shape of the dial, that much inside. */
function dome(inside: number): Path2D {
  const { w, h } = FACE,
    foot = inside ? 88 : h;
  return new Path2D(
    `M${inside} ${foot}V88A${w / 2 - inside} ${88 - inside} 0 0 1 ${w - inside} 88V${foot}Z`,
  );
}
