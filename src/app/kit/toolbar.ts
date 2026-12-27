import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Frame } from './frame';
import { TEXTS } from './texts';
import type { Tool } from './world';

/** The tools of a world, at the bottom. */
@Component({
  selector: 'app-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'toolbar', '[attr.aria-label]': 'name' },
  template: `
    @for (tool of tools(); track tool.id) {
      <button
        type="button"
        [attr.data-tool]="tool.id"
        [attr.aria-pressed]="frame().tool() === tool.id"
        (click)="frame().choose(tool.id)"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true"><path [attr.d]="tool.icon" /></svg>
        <span>{{ tool.name }}</span>
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      justify-content: center;
      gap: 6px;
      padding: 8px 12px max(8px, env(safe-area-inset-bottom));
      background: var(--bar);
    }
    button {
      display: grid;
      justify-items: center;
      gap: 2px;
      min-width: 76px;
      padding: 6px 10px;
      border-radius: 12px;
      font-size: 13px;
    }
    button[aria-pressed='true'] {
      background: var(--amber);
      color: var(--bar);
    }
    svg {
      width: 28px;
      height: 28px;
    }
    @media (max-width: 640px) {
      :host {
        gap: 2px;
        padding-inline: 6px;
      }
      button {
        /* They get narrower before one goes out of the screen, but never more than their name. */
        flex: 0 1 56px;
        min-width: min-content;
        padding: 5px 2px;
        font-size: 12px;
      }
    }
  `,
})
export class Toolbar {
  readonly frame = input.required<Frame>();
  readonly tools = input.required<readonly Tool[]>();
  protected readonly name = TEXTS.tools;
}
