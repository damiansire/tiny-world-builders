import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TEXTS } from './texts';

/** What a link to a world needs. Its picture is `public/worlds/<id>.webp`. */
export interface WorldLink {
  readonly id: string;
  readonly name: string;
}

/** The button of all the worlds, with their pictures, and the name of the one that is open. */
@Component({
  selector: 'app-world-list',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:pointerdown)': 'outside($event)' },
  template: `
    <button type="button" class="open" popovertarget="world-list" [title]="texts.title">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M5 5h8v8H5zM19 5h8v8h-8zM5 19h8v8H5zM19 19h8v8h-8z" />
      </svg>
      {{ texts.open }}
    </button>
    <h1>{{ name() }}</h1>
    <nav
      popover
      id="world-list"
      #list
      [attr.aria-label]="texts.title"
      (toggle)="opened.emit($event.newState === 'open')"
    >
      <p>{{ built() ? texts.stays : texts.choose }}</p>
      <div>
        @for (w of worlds(); track w.id) {
          <a
            [routerLink]="['/', w.id]"
            [target]="built() && w.id !== id() ? '_blank' : undefined"
            [attr.aria-current]="w.id === id() ? 'page' : null"
            (click)="list.hidePopover()"
          >
            <img
              [src]="'worlds/' + w.id + '.webp'"
              alt=""
              width="480"
              height="300"
              loading="lazy"
            />
            {{ w.name }}
            @if (w.id === id()) {
              <small>{{ texts.here }}</small>
            }
          </a>
        }
      </div>
    </nav>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }
    h1 {
      margin: 0;
      overflow: hidden;
      font-size: 15px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .open {
      display: flex;
      flex: none;
      align-items: center;
      gap: 9px;
      min-height: 44px;
      padding: 0 16px 0 12px;
      border-radius: 12px;
      background: var(--amber);
      color: var(--bar);
    }
    svg {
      width: 20px;
    }
    nav {
      inset: 64px 0 auto;
      width: min(max(1240px, 56vw), 100vw - 24px);
      max-height: calc(100dvh - 76px);
      margin: 0 auto;
      padding: 14px 18px 18px;
      overflow-y: auto;
      border: 0;
      border-radius: 20px;
      background: var(--bar);
      color: var(--cream);
    }
    /* The world behind goes dark: it is still there. */
    nav::backdrop {
      background: rgb(12 10 24 / 0.6);
    }
    p {
      margin: 0 0 12px;
    }
    div {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(max(210px, 10vw), 44%), 1fr));
      gap: 14px;
    }
    a {
      position: relative;
      padding-bottom: 10px;
      overflow: hidden;
      border-radius: 14px;
      background: rgb(255 246 230 / 0.08);
      color: inherit;
      text-align: center;
      text-decoration: none;
    }
    a:hover {
      background: rgb(255 246 230 / 0.2);
    }
    a[aria-current] {
      background: var(--amber);
      color: var(--bar);
    }
    img {
      display: block;
      width: 100%;
      height: auto;
      margin-bottom: 9px;
    }
    small {
      position: absolute;
      top: 8px;
      left: 8px;
      padding: 3px 10px;
      border-radius: 99px;
      background: var(--amber);
      font-size: 12px;
    }
    @media (max-width: 480px) {
      /* There is no room for the name: the list marks the world that is open. */
      h1 {
        position: absolute;
        clip-path: inset(50%);
      }
    }
  `,
})
export class WorldList {
  readonly worlds = input.required<readonly WorldLink[]>();
  /** The one that is open. */
  readonly id = input.required<string>();
  /** Something was made in this one: another world opens in another tab, so that nobody loses it. */
  readonly built = input.required<boolean>();
  /** Whether the list is open now. */
  readonly opened = output<boolean>();

  protected readonly texts = TEXTS.worlds;
  protected readonly name = computed(() => this.worlds().find((w) => w.id === this.id())?.name);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    // Whoever comes to the site, and not to one of its worlds, sees all of them first.
    const visit = inject(Router).currentNavigation(),
      sent = visit?.finalUrl && visit.finalUrl.toString() !== visit.initialUrl.toString();
    if (sent) afterNextRender(() => this.list().nativeElement.showPopover());
  }

  /** Some versions of Safari for phones do not close a list that is touched outside. */
  protected outside(e: Event): void {
    if (!this.host.nativeElement.contains(e.target as Node))
      this.list().nativeElement.hidePopover();
  }
}
