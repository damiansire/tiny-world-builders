import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TEXTS } from './texts';
import type { WorldLink } from './world';

/** The vertical icon-only column of all the worlds, floating at the left of the map. */
@Component({
  selector: 'app-world-rail',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav [attr.aria-label]="label" (pointerleave)="hide()" (scroll)="hide()">
      @for (w of worlds(); track w.id) {
        <a
          [routerLink]="['/', w.id]"
          [attr.aria-label]="w.name"
          [attr.aria-current]="w.id === current() ? 'page' : null"
          (pointerenter)="show($event, w.name); askPreload(w.id)"
          (pointerdown)="askPreload(w.id)"
          (focus)="show($event, w.name); askPreload(w.id)"
          (blur)="hide()"
          (click)="hide(); picked.emit()"
        >
          <img [src]="'worlds/' + w.id + '-tile.webp'" alt="" width="40" height="40" />
        </a>
      }
    </nav>
    @if (tip(); as t) {
      <span class="tip" [style.left.px]="t.x" [style.top.px]="t.y">{{ t.name }}</span>
    }
  `,
  styles: `
    :host {
      display: flex;
      min-height: 0;
      max-height: 100%;
      width: 60px;
      border-radius: 16px;
      background: rgb(27 23 18 / 0.36);
      backdrop-filter: blur(8px);
      border: 1px solid rgb(255 246 230 / 0.14);
    }
    nav {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 8px 6px;
      overflow-y: auto;
      scrollbar-width: none;
    }
    a {
      display: grid;
      place-items: center;
      padding: 3px;
      border-radius: 12px;
      transition:
        background 140ms,
        scale 140ms;
    }
    a:hover {
      background: rgb(255 246 230 / 0.18);
      scale: 1.06;
    }
    a[aria-current='page'] {
      background: rgb(242 194 122 / 0.92);
    }
    img {
      display: block;
      width: 40px;
      height: 40px;
      border-radius: 9px;
      object-fit: cover;
      border: 2px solid rgb(255 246 230 / 0.38);
    }
    a[aria-current='page'] img {
      border-color: var(--bar);
    }
    .tip {
      position: fixed;
      z-index: 12;
      padding: 5px 12px;
      border-radius: 99px;
      background: rgb(27 23 18 / 0.9);
      color: var(--cream);
      font-size: 13px;
      white-space: nowrap;
      pointer-events: none;
      transform: translateY(-50%);
      box-shadow: 0 4px 14px rgb(0 0 0 / 0.35);
    }
    @media (prefers-reduced-motion: reduce) {
      a {
        transition: none;
      }
    }
  `,
})
export class WorldRail {
  readonly worlds = input.required<readonly WorldLink[]>();
  readonly current = input.required<string>();
  readonly picked = output<void>();
  readonly preload = output<string>();

  protected readonly label = TEXTS.worlds.title;
  protected readonly tip = signal<{
    readonly name: string;
    readonly x: number;
    readonly y: number;
  } | null>(null);

  protected show(e: Event, name: string): void {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.tip.set({ name, x: r.right + 10, y: r.top + r.height / 2 });
  }
  protected askPreload(id: string): void {
    if (id !== this.current()) this.preload.emit(id);
  }
  protected hide(): void {
    this.tip.set(null);
  }
}
