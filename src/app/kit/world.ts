import type { Signal } from '@angular/core';
import type { Frame } from './frame';

/** What a link to a world needs. Its pictures are in `public/worlds/`, and `scripts/picture.mjs` makes them. */
export interface WorldLink {
  readonly id: string;
  readonly name: string;
}

export interface Tool {
  readonly id: string;
  readonly name: string;
  /** The path of its icon, in a box of 32. */
  readonly icon: string;
  readonly hint: string;
  readonly variants?: readonly { readonly id: string; readonly name: string }[];
  /**
   * Draws a variant in a box of 68 x 50. They are kept in a drawer then: nothing is chosen until one of them is
   * tapped, or dragged out to the world. The world gets that pointer when it arrives, already pressed.
   */
  readonly drawer?: (ctx: CanvasRenderingContext2D, variant: string) => void;
}

/** The box where a world paints the face of its dial, and the arc that the handle follows in it. */
export const FACE = { w: 244, h: 100, arc: { x: 122, y: 86, rx: 91, ry: 57 } };
/** From 0, at the left, to 1. */
export const onArc = (place: number): readonly [x: number, y: number] => [
  FACE.arc.x - Math.cos(Math.PI * place) * FACE.arc.rx,
  FACE.arc.y - Math.sin(Math.PI * place) * FACE.arc.ry,
];

/**
 * A value that is always at hand and is not a tool, such as the hour of a day or the height of a tide. The page
 * has the arc where it moves, the keys and the button; the world paints what is seen in it.
 */
export interface Dial {
  readonly names: { readonly dial: string; readonly run: string; readonly stop: string };
  readonly min: number;
  /** The keys get here, even if the arc ends before. */
  readonly max: number;
  /** How much an arrow key moves it. */
  readonly step: number;
  /** From `min` to `max`. */
  readonly value: Signal<number>;
  /** What is written beside it: in words, and in numbers. */
  readonly text: Signal<readonly [words: string, number: string]>;
  /** What value there is at a place of the arc, from 0 to 1. Some parts of it may have more room. */
  toValue(place: number): number;
  /** The hand has it: it is there at once. */
  set(value: number): void;
  /** Somebody pointed there: it can take its time. */
  go(value: number): void;
  /** Whether it moves alone. */
  readonly running: Signal<boolean>;
  run(yes: boolean): void;
  /** Paints its face in a box of `FACE`, with the handle `onArc`. Again when a signal that it read changes. */
  paint(g: CanvasRenderingContext2D): void;
}

/** What a world gives to the page that shows it. Adding a world is writing one of these. */
export interface World {
  readonly tools: readonly Tool[];
  /** The hint with no tool chosen. Without it, some tool is always chosen. */
  readonly handHint?: string;
  /** Draws the world inside `stage` and listens to the hand there. */
  mount(frame: Frame, stage: HTMLElement): MountedWorld;
}

/** Where the view can go. */
export type Way = 'left' | 'right' | 'up' | 'down';

/** The way out of a place that is inside the world, such as a room. */
export interface Exit {
  /** What its button says, or `null` when there is nothing to go out of. */
  readonly name: Signal<string | null>;
  leave(): void;
}

export interface WayBack {
  readonly name: string;
  go(): void;
}

/** Something that is done to the whole world, and not with the hand: a button apart from the tools. */
export interface Action {
  readonly name: string;
  /** The path of its icon, in a box of 32. */
  readonly icon: string;
  run(): void;
}

/** A world that is on the screen. After `destroy` nothing of it runs or listens. */
export interface MountedWorld {
  readonly canUndo: Signal<boolean>;
  undo(): void;
  /** The Escape key. Lets go of what the hand was doing, without leaving a trace. */
  cancel(): void;
  /** Moves the view, in pixels. A world that is seen whole does not have it. */
  pan?(dx: number, dy: number): void;
  /** Beside the tools, when the world has something that is not one of them. */
  readonly dial?: Dial;
  /** Which of the arrows lead somewhere. Without it, all of them. */
  readonly ways?: Signal<readonly Way[]>;
  readonly exit?: Exit;
  /** The way back, while what was built is out of sight. */
  readonly back?: Signal<WayBack | null>;
  /** What its button does now. Most worlds do not have it. */
  readonly action?: Signal<Action>;
  /**
   * The arrows of the keyboard that are down, added up: from -1 to 1 each way, and 0 when they go up. For a world
   * that moves while a key is held. Without it, each press is a step of `pan`.
   */
  hold?(dx: number, dy: number): void;
  destroy(): void;
}
