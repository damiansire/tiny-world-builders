import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { REPOSITORY } from './repository';
import { TEXTS } from './texts';

/** How to take the skill of a world: they say what theirs is about, and it writes what to tell their agent. */
@Component({
  selector: 'app-take-skill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="open" [title]="texts.openTitle" (click)="open()">
      {{ texts.open }}
    </button>
    <dialog #dialog aria-labelledby="take-skill" tabindex="-1">
      <form (submit)="$event.preventDefault(); copy()">
        <h2 id="take-skill">{{ texts.title }}</h2>
        <p class="what">{{ texts.what }}</p>
        <label for="skill-idea">{{ texts.about }}</label>
        <!-- "Done" is what the keyboard of a phone says: it copies, and closes. -->
        <input
          #field
          id="skill-idea"
          autocomplete="off"
          enterkeyhint="done"
          [placeholder]="texts.noIdea"
          [value]="idea()"
          (input)="idea.set(field.value)"
        />
        <div class="ideas" role="group" [attr.aria-label]="texts.ideasTitle">
          @for (some of texts.ideas; track some) {
            <button type="button" [attr.aria-pressed]="idea() === some" (click)="idea.set(some)">
              {{ some }}
            </button>
          }
        </div>
        <p class="paste">{{ texts.paste }}</p>
        <p class="say" #say>{{ prompt() }}</p>
        <div class="actions">
          <a [href]="folder()" target="_blank" rel="noopener">{{ texts.see }}</a>
          <button type="button" (click)="dialog.close()">{{ texts.close }}</button>
          <button type="submit" class="copy" #copyButton aria-live="polite">
            {{ texts[answer()] }}
          </button>
        </div>
      </form>
    </dialog>
  `,
  styles: `
    .open {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      padding: 8px 12px;
      border-radius: 12px;
      background: rgb(27 23 18 / 0.46);
      backdrop-filter: blur(8px);
      border: 1px solid rgb(255 246 230 / 0.14);
      color: var(--amber);
    }
    a {
      padding: 9px 0;
      color: var(--amber);
      text-decoration: none;
    }
    dialog {
      width: min(92vw, 520px);
      padding: 22px 22px 0;
      border: 0;
      border-radius: 18px;
      background: var(--bar);
      color: var(--cream);
      outline: none;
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
    label,
    .paste {
      display: block;
      margin: 0 0 6px;
      font-weight: 600;
    }
    input {
      width: 100%;
      min-height: 44px;
      padding: 8px 14px;
      border: 2px solid rgb(255 246 230 / 0.45);
      border-radius: 12px;
      background: none;
      color: inherit;
      font: inherit;
      /* With less, an iPhone zooms the page in to write. */
      font-size: 16px;
    }
    input:placeholder-shown {
      text-overflow: ellipsis;
    }
    input::placeholder {
      color: rgb(255 246 230 / 0.65);
      font-weight: 400;
    }
    input:focus {
      border-color: var(--amber);
      outline: none;
    }
    .ideas {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 8px 0 18px;
    }
    .ideas button {
      min-height: 40px;
      padding: 6px 14px;
      border-radius: 99px;
      background: rgb(255 246 230 / 0.14);
      font-size: 14px;
      font-weight: 400;
    }
    .ideas button[aria-pressed='true'] {
      background: var(--amber);
      color: var(--bar);
    }
    .say {
      /* What the buttons hide when it is brought into sight. */
      scroll-margin-bottom: 120px;
      /* The lines of the sentence without an idea: a short one does not make the dialog jump. */
      min-height: calc(4lh + 24px);
      margin: 0;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgb(255 246 230 / 0.1);
      overflow-wrap: anywhere;
      -webkit-user-select: text;
      user-select: text;
    }
    /* Always in sight, also when the rest does not fit. */
    .actions {
      position: sticky;
      bottom: 0;
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 -22px;
      padding: 14px 22px 22px;
      background: var(--bar);
    }
    @media (max-width: 480px) {
      .say {
        min-height: calc(6lh + 24px);
      }
    }
    /* A phone on its side: the beginning of the sentence is seen, so that somebody looks for the rest. */
    @media (max-height: 460px) {
      dialog {
        max-height: calc(100dvh - 12px);
        padding-top: 14px;
      }
      .ideas {
        margin-bottom: 10px;
      }
      .actions {
        padding: 6px 22px 8px;
      }
    }
    /* And on a lower one it would not be seen: the explanation leaves its place to it. */
    @media (max-height: 360px) {
      .what {
        display: none;
      }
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
  /** What their world is about, as they write it. */
  protected readonly idea = signal('');
  protected readonly prompt = computed(() => {
    const idea = this.idea().trim(),
      ended = !idea || /[.!?…]$/.test(idea);
    return TEXTS.skill.prompt(this.folder(), ended ? idea : `${idea}.`);
  });
  /** What the button says. With another sentence, the one that was copied is not this one. */
  protected readonly answer = linkedSignal<string, 'copy' | 'copied' | 'selected'>({
    source: this.prompt,
    computation: () => 'copy',
  });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly copyButton = viewChild.required<ElementRef<HTMLElement>>('copyButton');
  private readonly say = viewChild.required<ElementRef<HTMLElement>>('say');

  protected open(): void {
    this.answer.set('copy');
    const dialog = this.dialog().nativeElement;
    // It gives the focus to the field.
    dialog.showModal();
    // The last copy left it at the sentence.
    dialog.scrollTop = 0;
    // On a phone that opens the keyboard, which hides the rest before it is read.
    if (this.writesOnScreen()) dialog.focus();
  }
  /** Whether a finger is what points here: the keyboard is then on the screen, over the dialog. */
  private writesOnScreen(): boolean {
    return matchMedia('(pointer: coarse)').matches;
  }
  protected async copy(): Promise<void> {
    const said = this.prompt();
    let answer: 'copied' | 'selected' = 'copied';
    try {
      await navigator.clipboard.writeText(said);
    } catch {
      answer = 'selected';
    }
    // The browser can take its time, to ask for permission: they wrote something else meanwhile, or left.
    if (said !== this.prompt() || !this.dialog().nativeElement.open) return;
    this.answer.set(answer);
    if (answer === 'copied' && !this.writesOnScreen()) return;
    // Out of the field. The keyboard of a phone closes then, and what was copied is seen; and when it was not copied,
    // the keys would copy what is in the field.
    const say = this.say().nativeElement;
    this.copyButton().nativeElement.focus();
    say.scrollIntoView({ block: 'nearest' });
    // The browser did not allow it: the text is left selected, to be copied by hand.
    if (answer === 'selected') getSelection()?.selectAllChildren(say);
  }
}
