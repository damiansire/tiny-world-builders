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
}

/** The way in: all the worlds, over the one that is pointed at. There is no bar and no tool until one is opened. */
@Component({
  selector: 'app-start-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="behind" [class.pointed]="pointed()" aria-hidden="true">
      @for (s of showings(); track s.turn) {
        <img
          #picture
          [src]="'worlds/' + s.id + '-wide.webp'"
          alt=""
          (load)="appear(picture)"
          (animationend)="covered(s.turn)"
        />
      }
    </div>
    <main>
      <header>
        <h1>{{ texts.title }}</h1>
        <p>{{ texts.choose }}</p>
      </header>
      <nav [class.pointed]="pointed()" [attr.aria-label]="texts.worlds">
        @for (w of worlds(); track w.id) {
          <a
            #link
            [routerLink]="['/', w.id]"
            [class.shown]="w.id === shown()"
            (pointerenter)="enter(w)"
            (pointerleave)="over.set(null)"
            (focus)="focus(link, w)"
            (blur)="focused.set(null)"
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
  /** The last one is the one that is behind. The others are under it only until it covers them. */
  protected readonly showings = linkedSignal<string, readonly Showing[]>({
    source: this.shown,
    computation: (id, before) => {
      const under = before?.value ?? [];
      return [...under, { turn: (under.at(-1)?.turn ?? 0) + 1, id }];
    },
  });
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
      if (this.pointed()) return;
      const turn = setTimeout(() => this.shown.set(next), TURN_MS);
      onCleanup(() => clearTimeout(turn));
    });
  }

  protected enter(world: WorldLink): void {
    this.over.set(world.id);
    this.warmUp(world);
  }
  /** A click also leaves the focus on a link, and that is not somebody going through them with the keyboard. */
  protected focus(link: HTMLElement, world: WorldLink): void {
    if (!link.matches(':focus-visible')) return;
    // The last one that moves is the one that counts: the pointer can be resting on a tile.
    this.over.set(null);
    this.focused.set(world.id);
    this.warmUp(world);
  }
  private warmUp(world: WorldLink): void {
    // Its code arrives while they decide. If it does not, opening it asks again.
    world.load?.().catch(() => undefined);
  }
  protected async appear(picture: HTMLImageElement): Promise<void> {
    this.bringTheRest();
    // A picture this big takes a while to be ready after it arrives: until then it would fade in without being seen.
    await picture.decode().catch(() => undefined);
    picture.classList.add('loaded');
  }
  /** With a pointer any of them can be next, at once. A phone saves its data: they come one by one. */
  private bringTheRest(): void {
    if (this.ahead.length || !matchMedia('(hover: hover)').matches) return;
    this.ahead = this.worlds().map(({ id }) =>
      Object.assign(new Image(), { src: `worlds/${id}-wide.webp` }),
    );
  }
  protected covered(turn: number): void {
    this.showings.update((all) => all.filter((s) => s.turn >= turn));
  }
}
