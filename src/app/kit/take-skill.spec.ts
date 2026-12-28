import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { TakeSkill } from './take-skill';
import { TEXTS } from './texts';

describe('taking a skill', () => {
  const texts = TEXTS.skill;

  async function open() {
    const fixture = TestBed.createComponent(TakeSkill);
    fixture.componentRef.setInput('id', 'some-world');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement,
      dialog = host.querySelector('dialog')!,
      button = host.querySelector<HTMLElement>('.open')!,
      field = host.querySelector('input')!,
      copy = host.querySelector<HTMLElement>('.copy')!;
    button.click();
    return {
      button,
      dialog,
      field,
      copy,
      idea: host.querySelector<HTMLElement>('.ideas button')!,
      said: () => host.querySelector('.say')!.textContent,
      settle: () => fixture.whenStable(),
      write: (text: string) => {
        field.value = text;
        field.dispatchEvent(new Event('input'));
        return fixture.whenStable();
      },
    };
  }
  afterEach(() => vi.restoreAllMocks());

  it('is a whole sentence with an idea and without one', async () => {
    const { said, write } = await open(),
      alone = said();
    expect(alone).toContain('/tree/main/skills/some-world');
    expect(alone).toMatch(/\.$/);
    await write(' dragons who knit. ');
    expect(said()).toMatch(/\S dragons who knit\.$/);
    await write('dragons!');
    expect(said()).toMatch(/ dragons!$/);
    await write('  ');
    expect(said()).toBe(alone);
  });

  it('writes an idea that is tapped, also over another one', async () => {
    const { field, idea, said, settle, write } = await open();
    await write('dragons');
    idea.click();
    await settle();
    expect(field.value).toBe(texts.ideas[0]);
    expect(idea.getAttribute('aria-pressed')).toBe('true');
    expect(said()).toContain(` ${texts.ideas[0]}.`);
  });

  it('copies what is read, and says so until it changes', async () => {
    const { button, copy, dialog, said, settle, write } = await open(),
      writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await write('dragons');
    copy.click();
    await settle();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(said());
    expect(copy.textContent.trim()).toBe(texts.copied);
    await write('dragons and tea');
    expect(copy.textContent.trim()).toBe(texts.copy);
    copy.click();
    await settle();
    dialog.close();
    button.click();
    await settle();
    expect(copy.textContent.trim()).toBe(texts.copy);
  });

  it('does not say that it copied a sentence that came after', async () => {
    const { copy, settle, write } = await open();
    let done!: () => void;
    vi.spyOn(navigator.clipboard, 'writeText').mockReturnValue(
      new Promise<void>((r) => (done = r)),
    );
    await write('dragons');
    copy.click();
    await write('dragons and tea');
    done();
    await new Promise((r) => setTimeout(r));
    await settle();
    expect(copy.textContent.trim()).toBe(texts.copy);
  });

  it('does not open the keyboard of a phone', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    const { dialog } = await open();
    expect(document.activeElement).toBe(dialog);
  });

  it('closes the keyboard of a phone when it copies, and leaves a person with a mouse in the field', async () => {
    const touch = vi.spyOn(window, 'matchMedia'),
      show = vi.spyOn(Element.prototype, 'scrollIntoView'),
      { copy, field, settle } = await open();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    for (const [matches, focused] of [
      [false, field],
      [true, copy],
    ] as const) {
      touch.mockReturnValue({ matches } as MediaQueryList);
      field.focus();
      field.form!.requestSubmit();
      await settle();
      expect(document.activeElement).toBe(focused);
      expect(show).toHaveBeenCalledTimes(matches ? 1 : 0);
    }
  });

  it('begins again from the top, also where it does not fit', async () => {
    const { innerWidth: width, innerHeight: height } = window;
    await page.viewport(767, 298);
    const { button, dialog } = await open();
    dialog.scrollTop = 50;
    expect(dialog.scrollTop).toBe(50);
    dialog.close();
    button.click();
    expect(dialog.scrollTop).toBe(0);
    await page.viewport(width, height);
  });

  it('leaves it selected, out of the field, when the browser does not let it copy', async () => {
    const { copy, field, said, settle, write } = await open();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
    await write('dragons');
    field.focus();
    copy.click();
    await settle();
    expect(copy.textContent.trim()).toBe(texts.selected);
    expect(document.activeElement).not.toBe(field);
    expect(getSelection()?.toString()).toBe(said());
  });
});
