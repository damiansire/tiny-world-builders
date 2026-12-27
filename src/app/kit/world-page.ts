import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { CodeLine } from './code-line';
import { DialControl } from './dial';
import { Drawer } from './drawer';
import { Frame, type Notice } from './frame';
import { MoveArrows } from './move-arrows';
import { REPOSITORY } from './repository';
import { TakeSkill } from './take-skill';
import { TEXTS } from './texts';
import { Toolbar } from './toolbar';
import type { MountedWorld, World } from './world';
import { WorldList, type WorldLink } from './world-list';

const KEY_STEP = 90;
const ARROWS: Readonly<Record<string, readonly [dx: number, dy: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Any world, with its bars around. It mounts the world when it is shown and unmounts it when it goes. */
@Component({
  selector: 'app-world-page',
  imports: [CodeLine, DialControl, Drawer, MoveArrows, TakeSkill, Toolbar, WorldList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'key($event)' },
  templateUrl: './world-page.html',
  styleUrl: './world-page.css',
})
export class WorldPage {
  readonly world = input.required<World>();
  /** Its folder. */
  readonly id = input.required<string>();
  /** All that can be opened. */
  readonly worlds = input.required<readonly WorldLink[]>();

  protected readonly texts = TEXTS;
  protected readonly frame = computed(() => new Frame(this.world()));
  protected readonly mounted = signal<MountedWorld | null>(null);
  protected readonly source = computed(
    () => `${REPOSITORY}/tree/main/src/app/worlds/${this.id()}/engine`,
  );
  /** The list of worlds is open. */
  protected readonly listing = signal(false);
  protected readonly notice = computed(() => this.frame().notice());
  /** What it said stays written while it fades away. */
  protected readonly lastNotice = linkedSignal<Notice | null, Notice | null>({
    source: this.notice,
    computation: (now, before) => now ?? before?.value ?? null,
  });
  /** The last thing of the world that had the focus. */
  protected focused: EventTarget | null = null;
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  constructor() {
    afterNextRender(() =>
      this.mounted.set(this.world().mount(this.frame(), this.stage().nativeElement)),
    );
    // The way out, the arrows and the variants come and go. If one had the focus, it does not go back to the beginning.
    afterRenderEffect(() => {
      const mounted = this.mounted();
      mounted?.exit?.name();
      mounted?.ways?.();
      this.frame().current();
      const { activeElement: now, body } = document,
        { focused } = this;
      if (!(focused instanceof HTMLElement) || focused.checkVisibility()) return;
      if (now === body || now === focused)
        this.stage().nativeElement.focus({ preventScroll: true });
    });
    inject(DestroyRef).onDestroy(() => {
      this.mounted()?.destroy();
      this.frame().destroy();
    });
  }

  protected key(e: KeyboardEvent): void {
    const mounted = this.mounted(),
      arrow = ARROWS[e.key],
      tool = this.frame().tools()[+e.key - 1];
    // While a dialog or a list is open the keys are for it, not for the world behind.
    if (!mounted || e.altKey || this.listing() || document.querySelector('dialog[open]')) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() !== 'z' || e.shiftKey) return;
      mounted.undo();
    } else if (arrow && mounted.pan) mounted.pan(arrow[0] * KEY_STEP, arrow[1] * KEY_STEP);
    else if (e.key === 'Escape') mounted.cancel();
    else if (tool) this.frame().choose(tool.id);
    else return;
    e.preventDefault();
  }
}
