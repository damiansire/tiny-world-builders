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
import type { MountedWorld, World, WorldLink } from './world';
import { WorldRail } from './world-rail';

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
  imports: [CodeLine, DialControl, Drawer, MoveArrows, TakeSkill, Toolbar, WorldRail],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'key($event)',
    '(document:keyup)': 'release($event.key)',
    '(window:blur)': 'release()',
  },
  templateUrl: './world-page.html',
  styleUrl: './world-page.css',
})
export class WorldPage {
  readonly world = input.required<World>();
  /** Its folder. */
  readonly id = input.required<string>();
  /** All that can be opened. */
  readonly worlds = input.required<readonly WorldLink[]>();
  /** Optional warmer called when a world link is hovered, focused or pressed. */
  readonly preload = input<(id: string) => void>();

  protected readonly texts = TEXTS;
  protected readonly frame = computed(() => new Frame(this.world()));
  protected readonly mounted = signal<MountedWorld | null>(null);
  protected readonly source = computed(
    () => `${REPOSITORY}/tree/main/src/app/worlds/${this.id()}/engine`,
  );
  protected readonly name = computed(() => this.worlds().find((w) => w.id === this.id())?.name);
  protected readonly menu = signal(false);
  protected readonly notice = computed(() => this.frame().notice());
  /** What it said stays written while it fades away. */
  protected readonly lastNotice = linkedSignal<Notice | null, Notice | null>({
    source: this.notice,
    computation: (now, before) => now ?? before?.value ?? null,
  });
  /** The last thing of the world that had the focus. */
  protected focused: EventTarget | null = null;
  /** The arrows that are down. */
  private readonly held = new Set<string>();
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  /**
   * The hints that were there when the world or its drawer was touched. Where there is no room for them, they do not
   * come back: the one of a tool while it is in the hand, and any other one while the world says it.
   */
  protected readonly read = linkedSignal<
    { readonly tool: string; readonly hints: readonly string[] },
    ReadonlySet<string>
  >({
    source: () => {
      const { tool, toolHint, hint } = this.frame();
      return { tool: tool(), hints: [toolHint(), hint()] };
    },
    computation: ({ tool, hints }, before) =>
      new Set(before?.source.tool === tool ? hints.filter((h) => before.value.has(h)) : []),
  });

  constructor() {
    afterNextRender(() => {
      const stage = this.stage().nativeElement;
      // Before the world hears it, because it may change the hint: that one is not read yet.
      stage.addEventListener('pointerdown', (e) => this.touched(e), { capture: true });
      this.mounted.set(this.world().mount(this.frame(), stage));
    });
    // The ways out and back, the arrows and the variants come and go. If one had the focus, it does not go back to the
    // beginning.
    afterRenderEffect(() => {
      const mounted = this.mounted();
      mounted?.exit?.name();
      mounted?.back?.();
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
    // While a dialog is open the keys are for it, not for the world behind.
    if (!mounted || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() !== 'z' || e.shiftKey) return;
      mounted.undo();
    } else if (arrow && mounted.hold) {
      this.held.add(e.key);
      this.hold();
    } else if (arrow && mounted.pan) mounted.pan(arrow[0] * KEY_STEP, arrow[1] * KEY_STEP);
    else if (e.key === 'Escape') {
      if (this.menu()) this.menu.set(false);
      else mounted.cancel();
    } else if (tool) this.frame().choose(tool.id);
    else return;
    e.preventDefault();
  }
  /** The first finger only: the second one comes too soon to have read anything else. */
  protected touched(e: PointerEvent): void {
    if (e.isPrimary) this.read.update((read) => new Set(read).add(this.frame().hint()));
  }
  /** A tool was tapped, and maybe it is the one that was in the hand: its hint can be read again. */
  protected again(e: Event): void {
    if ((e.target as Element).closest('button')) this.read.set(new Set());
  }
  /**
   * An arrow went up; without a key, all of them: the window that lost the focus will not hear it. With the command
   * key down, a Mac does not tell about the others either.
   */
  protected release(key?: string): void {
    const all = !key || key === 'Meta',
      some = all ? this.held.size > 0 : this.held.delete(key);
    if (all) this.held.clear();
    if (some) this.hold();
  }
  private hold(): void {
    const down = [...this.held].map((k) => ARROWS[k]);
    this.mounted()?.hold?.(
      down.reduce((x, [dx]) => x + dx, 0),
      down.reduce((y, [, dy]) => y + dy, 0),
    );
  }
}
