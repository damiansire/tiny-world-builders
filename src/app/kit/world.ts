import type { Signal } from '@angular/core';
import type { Frame } from './frame';

export interface Tool {
  readonly id: string;
  readonly name: string;
  /** The path of its icon, in a box of 32. */
  readonly icon: string;
  readonly hint: string;
  readonly variants?: readonly { readonly id: string; readonly name: string }[];
}

/** What a world gives to the page that shows it. Adding a world is writing one of these. */
export interface World {
  readonly name: string;
  readonly tools: readonly Tool[];
  /** The hint with no tool chosen. Without it, some tool is always chosen. */
  readonly handHint?: string;
  /** Draws the world inside `stage` and listens to the hand there. */
  mount(frame: Frame, stage: HTMLElement): MountedWorld;
}

/** A world that is on the screen. After `destroy` nothing of it runs or listens. */
export interface MountedWorld {
  readonly canUndo: Signal<boolean>;
  undo(): void;
  /** Lets go of what the hand was doing, without leaving a trace. */
  cancel(): void;
  /** Moves the view, in pixels. A world that is seen whole does not have it. */
  pan?(dx: number, dy: number): void;
  destroy(): void;
}
