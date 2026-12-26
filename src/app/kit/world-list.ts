import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TEXTS } from './texts';

/** What a link to a world needs. */
export interface WorldLink {
  readonly id: string;
  readonly name: string;
}

/** The name of the world, that opens the list of all of them. */
@Component({
  selector: 'app-world-list',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:pointerdown)': 'outside($event)' },
  template: `
    <h1>
      <button type="button" popovertarget="world-list" [title]="texts.title">
        <span>{{ name() }}</span>
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 13l8 8 8-8" /></svg>
      </button>
    </h1>
    <nav
      popover
      id="world-list"
      #list
      [attr.aria-label]="texts.title"
      (toggle)="opened.emit($event.newState === 'open')"
    >
      @for (w of worlds(); track w.id) {
        <a
          [routerLink]="['/', w.id]"
          [target]="built() ? '_blank' : undefined"
          [attr.aria-current]="w.id === id() ? 'page' : null"
          (click)="list.hidePopover()"
          >{{ w.name }}</a
        >
      }
      @if (built()) {
        <p>{{ texts.stays }}</p>
      }
    </nav>
  `,
  styles: `
    :host {
      flex: 1;
      min-width: 0;
    }
    h1 {
      margin: 0;
      font-size: 15px;
    }
    button {
      display: flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
      min-height: 44px;
      padding: 0;
    }
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    svg {
      flex: none;
      width: 18px;
    }
    nav {
      inset: 60px auto auto 12px;
      max-height: calc(100vh - 76px);
      margin: 0;
      padding: 8px;
      border: 0;
      border-radius: 16px;
      background: var(--bar);
      color: var(--cream);
    }
    a {
      display: block;
      padding: 11px 16px;
      border-radius: 10px;
      color: inherit;
      text-decoration: none;
    }
    a:hover {
      background: rgb(255 246 230 / 0.1);
    }
    a[aria-current] {
      color: var(--amber);
    }
    p {
      max-width: 230px;
      margin: 6px 16px 8px;
      font-size: 13px;
      font-weight: 400;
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

  /** Some versions of Safari for phones do not close a list that is touched outside. */
  protected outside(e: Event): void {
    if (!this.host.nativeElement.contains(e.target as Node))
      this.list().nativeElement.hidePopover();
  }
}
