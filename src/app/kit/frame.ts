import { computed, signal } from '@angular/core';
import type { Tool, World } from './world';

export interface Notice {
  readonly text: string;
  readonly code: string;
}
export interface Label {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly bad: boolean;
}
/** How long what was refused stays after the finger is up: a finger has no hover to read it before. */
const BAD_STAYS = 1300;

/**
 * What surrounds a world: the tool in the hand, the hint, the label beside the pointer and the notice of what
 * appeared by itself. The page shows it; the world reads it and writes on it.
 */
export class Frame {
  private readonly chosen;
  private readonly variants = signal<Readonly<Record<string, string>>>({});
  private readonly ownHint = signal<string | null>(null);
  /** A world may say where it is on every frame: the page only hears about it when it changes. */
  private readonly shownLabel = signal<Label | null>(null, {
    equal: (a, b) =>
      a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.text === b.text && a.bad === b.bad),
  });
  private readonly shownNotice = signal<Notice | null>(null);
  private badUntil = 0;
  private hideLabel = 0;
  private hideNotice = 0;

  /** The tool in the hand, or '' when the hand is empty. */
  readonly tool;
  readonly label = this.shownLabel.asReadonly();
  readonly notice = this.shownNotice.asReadonly();
  readonly current = computed((): Tool | undefined =>
    this.world.tools.find((t) => t.id === this.tool()),
  );
  readonly hint = computed(
    () => this.ownHint() ?? this.current()?.hint ?? this.world.handHint ?? '',
  );

  constructor(private readonly world: Pick<World, 'tools' | 'handHint'>) {
    this.chosen = signal(world.tools[0].id);
    this.tool = this.chosen.asReadonly();
  }

  /** Choosing the tool that is in the hand puts it down, when the world has something for an empty hand. */
  choose(id: string): void {
    this.ownHint.set(null);
    this.chosen.set(id === this.chosen() && this.world.handHint ? '' : id);
  }

  variant(tool: string): string {
    return (
      this.variants()[tool] ?? this.world.tools.find((t) => t.id === tool)?.variants?.[0].id ?? ''
    );
  }
  chooseVariant(tool: string, id: string): void {
    this.variants.update((v) => ({ ...v, [tool]: id }));
  }

  /** A hint that stays instead of the one of the tool. `null` gives it back. */
  say(text: string | null): void {
    this.ownHint.set(text);
  }

  /** The label beside the pointer, in pixels of the stage. */
  show(x: number, y: number, text: string, bad = false): void {
    clearTimeout(this.hideLabel);
    this.badUntil = bad ? performance.now() + BAD_STAYS : 0;
    this.shownLabel.set({ x, y, text, bad });
  }
  /** With `atOnce` nothing stays: a mouse has already read why not. */
  hide(atOnce = false): void {
    clearTimeout(this.hideLabel);
    const left = atOnce ? 0 : this.badUntil - performance.now();
    if (left > 0) this.hideLabel = window.setTimeout(() => this.shownLabel.set(null), left);
    else this.shownLabel.set(null);
  }

  /** What appeared by itself, and the line of code that made it. It goes away alone. */
  tell(notice: Notice, lasts = 5200): void {
    clearTimeout(this.hideNotice);
    this.shownNotice.set(notice);
    this.hideNotice = window.setTimeout(() => this.shownNotice.set(null), lasts);
  }

  destroy(): void {
    clearTimeout(this.hideLabel);
    clearTimeout(this.hideNotice);
  }
}
