import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { REPOSITORY } from './repository';
import { TEXTS } from './texts';

/** How to take the skill of a world: a sentence ready for the agent of whoever wants to make their own. */
@Component({
  selector: 'app-take-skill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="open" [title]="texts.openTitle" (click)="open()">
      {{ texts.open }}
    </button>
    <dialog #dialog aria-labelledby="take-skill">
      <h2 id="take-skill">{{ texts.title }}</h2>
      <p>{{ texts.what }}</p>
      <p class="say" #say>{{ prompt() }}</p>
      <div class="actions">
        <a [href]="folder()" target="_blank" rel="noopener">{{ texts.see }}</a>
        <button type="button" (click)="dialog.close()">{{ texts.close }}</button>
        <button type="button" class="copy" #copyButton aria-live="polite" (click)="copy()">
          {{ texts[answer()] }}
        </button>
      </div>
    </dialog>
  `,
  styles: `
    .open,
    a {
      padding: 9px 0;
      color: var(--amber);
      text-decoration: none;
    }
    dialog {
      width: min(92vw, 520px);
      padding: 22px;
      border: 0;
      border-radius: 18px;
      background: var(--bar);
      color: var(--cream);
    }
    dialog::backdrop {
      background: rgb(10 8 24 / 0.6);
    }
    h2 {
      margin: 0 0 8px;
      font-size: 20px;
    }
    p {
      margin: 0 0 14px;
      font-weight: 400;
    }
    .say {
      padding: 12px 14px;
      border-radius: 12px;
      background: rgb(255 246 230 / 0.1);
      overflow-wrap: anywhere;
      -webkit-user-select: text;
      user-select: text;
    }
    /* Where the idea goes. It is seen and not copied. */
    .say::after {
      content: '…';
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .actions a {
      flex: 1;
    }
    .actions button {
      min-height: 44px;
      padding: 8px 16px;
      border-radius: 99px;
    }
    .actions .copy {
      background: var(--amber);
      color: var(--bar);
    }
  `,
})
export class TakeSkill {
  /** The world, which is also the folder of its skill. */
  readonly id = input.required<string>();

  protected readonly texts = TEXTS.skill;
  protected readonly folder = computed(() => `${REPOSITORY}/tree/main/skills/${this.id()}`);
  protected readonly prompt = computed(() => TEXTS.skill.prompt(this.folder()));
  protected readonly answer = signal<'copy' | 'copied' | 'selected'>('copy');
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly copyButton = viewChild.required<ElementRef<HTMLElement>>('copyButton');
  private readonly say = viewChild.required<ElementRef<HTMLElement>>('say');

  protected open(): void {
    this.answer.set('copy');
    this.dialog().nativeElement.showModal();
    this.copyButton().nativeElement.focus();
  }
  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.prompt());
      this.answer.set('copied');
    } catch {
      // The browser did not allow it: the text is left selected, to be copied by hand.
      getSelection()?.selectAllChildren(this.say().nativeElement);
      this.answer.set('selected');
    }
  }
}
