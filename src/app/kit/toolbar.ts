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
      gap: 4px;
      width: fit-content;
      max-width: calc(100vw - 12px);
      padding: 6px 8px;
      border-radius: 18px;
      background: rgb(27 23 18 / 0.52);
      backdrop-filter: blur(8px);
      border: 1px solid rgb(255 246 230 / 0.14);
    }
    button {
      display: grid;
      justify-items: center;
      gap: 2px;
      min-width: 68px;
      padding: 6px 8px;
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
        padding: 5px 6px;
        border-radius: 16px;
      }
      button {
        /* They get narrower before one goes out of the screen, but never more than their name. */
        flex: 0 1 52px;
        min-width: min-content;
        padding: 5px 2px;
        font-size: 12px;
      }
    }
    @media (max-width: 440px) {
      :host {
        gap: 0;
        padding: 3px 2px;
      }
      button {
        padding: 4px 1px;
        font-size: 9.5px;
      }
      svg {
        width: 22px;
        height: 22px;
      }
    }
    /* A phone on its side: lower. */
    @media (max-width: 1279px) and (max-height: 460px) {
      :host {
        padding: 4px 6px;
        border-radius: 14px;
      }
      button {
        gap: 0;
        height: 42px;
        padding-block: 2px;
        font-size: 11.5px;
      }
      svg {
        width: 22px;
        height: 22px;
      }
    }
    /* And at one side, always: the variants of the tool in the hand are at the other. */
    @media (min-width: 640px) and (max-width: 1279px) and (max-height: 460px) {
      :host {
        justify-content: start;
        gap: 2px;
      }
      button {
        flex: none;
        min-width: 52px;
        padding-inline: 4px;
      }
    }
    @media (min-width: 640px) and (max-width: 740px) and (max-height: 460px) {
      :host {
        gap: 1px;
        padding-inline: 3px;
      }
      button {
        min-width: 38px;
        padding-inline: 1px;
        font-size: 10.5px;
      }
    }
  `,
})
export class Toolbar {
  readonly frame = input.required<Frame>();
  readonly tools = input.required<readonly Tool[]>();
  protected readonly name = TEXTS.tools;
}
