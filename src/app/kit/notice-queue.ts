import type { Frame, Notice } from './frame';

/** In seconds: how long each one stays, how long until the next one, and how long one can wait. */
const LASTS = 5.6,
  UNTIL_NEXT = 4.4,
  CAN_WAIT = 11;

/** What appeared by itself is told once, one thing at a time, and never while the hand is busy. */
export class NoticeQueue<What extends string> {
  private readonly told = new Set<What>();
  private readonly order: readonly string[];
  private waiting: { readonly what: What; readonly since: number }[] = [];
  private free = 0;

  /** `notices` has the ones that say more first. `now` is the clock of the world, in seconds. */
  constructor(
    private readonly frame: Pick<Frame, 'tell'>,
    private readonly notices: Readonly<Record<What, Notice>>,
    private readonly now: () => number,
  ) {
    this.order = Object.keys(notices);
  }

  /** Whether it begins to wait with this: who has to know if it is still true counts from here. */
  add(what: What): boolean {
    if (this.told.has(what)) return false;
    this.told.add(what);
    this.waiting.push({ what, since: this.now() });
    this.waiting.sort((a, b) => this.order.indexOf(a.what) - this.order.indexOf(b.what));
    return true;
  }

  /** It was taken off the screen before anybody could read it. */
  again(what: What): void {
    // If it was already waiting, it is told only once.
    this.forget((w) => w.what === what);
    this.told.delete(what);
    this.add(what);
  }

  /** Once in each frame. */
  advance(busy: boolean): void {
    // What waited too long is no longer about what is seen: it will be told the next time.
    this.forget(({ since }) => this.now() - since >= CAN_WAIT);
    if (busy || !this.waiting.length || this.now() < this.free) return;
    this.free = this.now() + UNTIL_NEXT;
    this.frame.tell(this.notices[this.waiting.shift()!.what], LASTS * 1000);
  }

  /** What was going to be told was undone, or is not true any more. */
  forget(
    which: (w: { readonly what: What; readonly since: number }) => boolean = () => true,
  ): void {
    this.waiting = this.waiting.filter((w) => {
      const goes = which(w);
      if (goes) this.told.delete(w.what);
      return !goes;
    });
  }
}
