import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const OF_SIGNALS = /\b(computed|signal|effect|set|update)\b/;

/** A line of code, with what belongs to signals in another color. */
@Component({
  selector: 'app-code-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<code>
    @for (part of parts(); track $index) {
      <span [class.signals]="$odd">{{ part }}</span>
    }
  </code>`,
  styles: `
    code {
      display: block;
      font:
        600 14px/1.4 ui-monospace,
        Consolas,
        monospace;
      color: #dcd6ea;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .signals {
      color: #7fe3c0;
    }
  `,
})
export class CodeLine {
  readonly code = input.required<string>();
  /** Splitting by a group leaves what matched in the odd places. */
  protected readonly parts = computed(() => this.code().split(OF_SIGNALS));
}
