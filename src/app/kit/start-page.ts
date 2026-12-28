import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TEXTS } from './texts';
import type { WorldLink } from './world-list';

/** How long a world stays behind when nobody points at any of them. */
const TURN_MS = 5000;

/** One time that a world was shown behind. The same world has another one when it comes back. */
interface Showing {
  readonly turn: number;
  readonly id: string;
  /** Its picture can be drawn. */
  readonly ready: boolean;
  /** It is appearing, or it did already. */
  readonly begun: boolean;
  /** Its picture did not come. */
  readonly failed: boolean;
}

/** How many worlds appear at the same time, over the one that covers everything. */
const AT_ONCE = 2;

/** The last one begins to appear if it is ready and there is room. If not, it waits for another one to finish. */
function begin(all: readonly Showing[]): readonly Showing[] {
  const last = all.at(-1);
  if (!last?.ready || last.begun || all.length > AT_ONCE + 1) return all;
  return [...all.slice(0, -1), { ...last, begun: true }];
}

/** The way in: all the worlds, over the one that is pointed at. There is no bar and no tool until one is opened. */
@Component({
  selector: 'app-start-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'look()' },
  template: `
    <div class="behind" [class.pointed]="pointed()" aria-hidden="true">
      @for (s of showings(); track s.turn) {
        <img
          #picture
          [src]="'worlds/' + s.id + '-wide.webp'"
          alt=""
          [class.loaded]="s.begun"
          (load)="appear(s.turn, picture)"
          (error)="change(s.turn, { failed: true })"
          (animationend)="covered(s.turn)"
        />
      }
    </div>
    <main>
      <header>
        <h1>{{ texts.title }}</h1>
        <p>{{ texts.choose }}</p>
      </header>
      <!-- Between two tiles nothing goes back: all of them would change twice for each one that is passed. -->
      <nav
        [class.pointed]="pointed()"
        [attr.aria-label]="texts.worlds"
        (pointerleave)="over.set(null)"
      >
        @for (w of worlds(); track w.id) {
          <a
            #link
            [routerLink]="['/', w.id]"
            [class.shown]="w.id === shown()"
            (pointerenter)="enter($event, w)"
            (focus)="focus(link, w)"
            (blur)="focused.set(null)"
            (click)="shown.set(w.id)"
          >
            <span class="tile">
              <img
                [src]="'worlds/' + w.id + '.webp'"
                [srcset]="'worlds/' + w.id + '.webp 480w, worlds/' + w.id + '-wide.webp 1920w'"
                sizes="(max-width: 780px) 160px, 40vh"
                alt=""
              />
            </span>
            <span class="name">{{ w.name }}</span>
          </a>
        }
      </nav>
    </main>
  `,
  styleUrl: './start-page.css',
})
export class StartPage {
  /** All that can be opened. */
  readonly worlds = input.required<readonly WorldLink[]>();

  protected readonly texts = TEXTS.start;
  /** The one under the pointer, and the one that the keyboard is on. */
  protected readonly over = signal<string | null>(null);
  protected readonly focused = signal<string | null>(null);
  /** When the pointer leaves, it is again the one of the keyboard: that is the one that Enter opens. */
  protected readonly pointed = computed(() => this.over() ?? this.focused());
  /** The one that is behind. When nobody points at any, it stays. */
  protected readonly shown = linkedSignal<string | null, string>({
    source: this.pointed,
    computation: (id, before) => id ?? before?.value ?? this.worlds()[0].id,
  });
  /**
   * The last one is the one that is behind. The others are under it only until it covers them. One that did not begin
   * to appear leaves its place to the next: a pointer that passes over all the tiles would pile up all the worlds. One
   * that did begin stays, because without it the one before would come back at once.
   */
  protected readonly showings = linkedSignal<string, readonly Showing[]>({
    source: this.shown,
    computation: (id, before) => {
      const all = before?.value ?? [],
        turn = (all.at(-1)?.turn ?? 0) + 1;
      return [
        ...all.filter((s) => s.begun),
        { turn, id, ready: false, begun: false, failed: false },
      ];
    },
  });
  /** On a slow network a picture can take longer than its turn: the next one would take its place before it is seen. */
  private readonly coming = computed(() => {
    const last = this.showings().at(-1);
    return !last?.ready && !last?.failed;
  });
  private readonly hidden = signal(document.hidden);
  private readonly next = computed(() => {
    const worlds = this.worlds();
    return worlds[(worlds.findIndex((w) => w.id === this.shown()) + 1) % worlds.length].id;
  });
  /** They are kept here, so that the browser does not let go of them. */
  private ahead: readonly HTMLImageElement[] = [];

  constructor() {
    // A finger cannot point without opening: they also pass alone. Not for whoever asked for less movement.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    effect((onCleanup) => {
      const next = this.next();
      if (this.pointed() || this.hidden() || this.coming()) return;
      const turn = setTimeout(() => this.shown.set(next), TURN_MS);
      onCleanup(() => clearTimeout(turn));
    });
  }

  /** Nobody looks at a tab that is hidden: the worlds stop passing. */
  protected look(): void {
    this.hidden.set(document.hidden);
  }
  /** A finger that lands on a tile is most of the times there to scroll. */
  protected enter(e: PointerEvent, world: WorldLink): void {
    if (e.pointerType !== 'touch') this.over.set(world.id);
  }
  /** A click also leaves the focus on a link, and that is not somebody going through them with the keyboard. */
  protected focus(link: HTMLElement, world: WorldLink): void {
    if (!link.matches(':focus-visible')) return;
    // The last one that moves is the one that counts: the pointer can be resting on a tile.
    this.over.set(null);
    this.focused.set(world.id);
  }
  protected async appear(turn: number, picture: HTMLImageElement): Promise<void> {
    this.bringTheRest();
    // A picture this big takes a while to be ready after it arrives: until then it would fade in without being seen.
    await picture.decode().catch(() => undefined);
    this.change(turn, { ready: true });
  }
  protected change(turn: number, what: Partial<Showing>): void {
    this.showings.update((all) => begin(all.map((s) => (s.turn === turn ? { ...s, ...what } : s))));
  }
  /** With a pointer any of them can be next, at once. A phone saves its data: they come one by one. */
  private bringTheRest(): void {
    if (this.ahead.length || !matchMedia('(hover: hover)').matches) return;
    this.ahead = this.worlds().map(({ id }) =>
      Object.assign(new Image(), { src: `worlds/${id}-wide.webp` }),
    );
  }
  protected covered(turn: number): void {
    this.showings.update((all) => begin(all.filter((s) => s.turn >= turn)));
  }
}
