import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TEXTS } from './texts';
import type { MountedWorld, World } from './world';
import { WorldPage } from './world-page';

describe('the page of a world', () => {
  const mounted = {
    canUndo: signal(false),
    undo: vi.fn(),
    cancel: vi.fn(),
    pan: vi.fn(),
    destroy: vi.fn(),
  } satisfies MountedWorld;
  const world: World = {
    tools: [{ id: 'a', name: 'A', icon: '', hint: '' }],
    mount: () => mounted,
  };

  async function open() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(WorldPage);
    fixture.componentRef.setInput('world', world);
    fixture.componentRef.setInput('id', 'some-world');
    fixture.componentRef.setInput('worlds', [
      { id: 'some-world', name: 'Some world' },
      { id: 'another', name: 'Another' },
    ]);
    await fixture.whenStable();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }
  const press = (key: string) =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  beforeEach(() => {
    vi.clearAllMocks();
    mounted.canUndo.set(false);
  });

  it('mounts the world once and lets it go', async () => {
    const { fixture } = await open();
    expect(mounted.destroy).not.toHaveBeenCalled();
    fixture.destroy();
    expect(mounted.destroy).toHaveBeenCalledTimes(1);
  });

  it('opens every link in another tab, so that nobody loses their world', async () => {
    const { host } = await open(),
      links = [...host.querySelectorAll('a:not(nav a)')] as HTMLAnchorElement[];
    expect(links.length).toBe(2);
    for (const link of links) expect(link.target).toBe('_blank');
  });

  it('goes to another world, and leaves this one open when something was made', async () => {
    const { fixture, host } = await open(),
      name = host.querySelector<HTMLElement>('h1 button')!,
      list = host.querySelector<HTMLElement>('nav')!,
      links = [...list.querySelectorAll('a')];
    expect(name.textContent.trim()).toBe('Some world');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/some-world', '/another']);
    expect(links.map((a) => a.target)).toEqual(['', '']);
    const main = host.querySelector('main')!,
      toggled = () => new Promise((ok) => list.addEventListener('toggle', ok, { once: true }));
    let toggle = toggled();
    name.click();
    await toggle;
    await fixture.whenStable();
    expect(list.matches(':popover-open')).toBe(true);
    // The keys are for the list, and the click that closes it does not reach the world.
    press('ArrowLeft');
    expect(mounted.pan).not.toHaveBeenCalled();
    expect(main.inert).toBe(true);
    mounted.canUndo.set(true);
    await fixture.whenStable();
    expect(links.map((a) => a.target)).toEqual(['_blank', '_blank']);
    expect(list.textContent).toContain(TEXTS.worlds.stays);
    toggle = toggled();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await toggle;
    await fixture.whenStable();
    expect(main.inert).toBe(false);
  });

  it('gives its skill, and keeps the keys away from the world meanwhile', async () => {
    const { host } = await open(),
      dialog = host.querySelector('dialog')!;
    press('ArrowLeft');
    expect(mounted.pan).toHaveBeenCalledTimes(1);
    host.querySelector<HTMLElement>('app-take-skill .open')!.click();
    expect(dialog.open).toBe(true);
    expect(document.activeElement?.classList).toContain('copy');
    expect(dialog.textContent).toContain('/tree/main/skills/some-world');
    // Wherever the focus is: some browsers leave it on the page behind.
    press('ArrowLeft');
    expect(mounted.pan).toHaveBeenCalledTimes(1);
    dialog.close();
    press('ArrowLeft');
    expect(mounted.pan).toHaveBeenCalledTimes(2);
  });
});
