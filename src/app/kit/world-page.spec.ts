import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TEXTS } from './texts';
import type { Dial, MountedWorld, World } from './world';
import { WorldPage } from './world-page';

describe('the page of a world', () => {
  const mounted = {
    canUndo: signal(false),
    undo: vi.fn(),
    cancel: vi.fn(),
    pan: vi.fn(),
    destroy: vi.fn(),
  } satisfies MountedWorld;
  const plain: World = {
    tools: [{ id: 'a', name: 'A', icon: '', hint: '' }],
    mount: () => mounted,
  };

  async function open(world = plain) {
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
      button = host.querySelector<HTMLElement>('.open')!,
      list = host.querySelector<HTMLElement>('nav')!,
      links = [...list.querySelectorAll('a')];
    expect(host.querySelector('h1')!.textContent).toBe('Some world');
    expect(list.matches(':popover-open')).toBe(false);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/some-world', '/another']);
    expect(links.map((a) => a.target)).toEqual(['', '']);
    const main = host.querySelector('main')!,
      toggled = () => new Promise((ok) => list.addEventListener('toggle', ok, { once: true }));
    let toggle = toggled();
    button.click();
    await toggle;
    await fixture.whenStable();
    expect(list.matches(':popover-open')).toBe(true);
    // The keys are for the list, and the click that closes it does not reach the world.
    press('ArrowLeft');
    expect(mounted.pan).not.toHaveBeenCalled();
    expect(main.inert).toBe(true);
    mounted.canUndo.set(true);
    await fixture.whenStable();
    // The one that is already open is not opened again.
    expect(links.map((a) => a.target)).toEqual(['', '_blank']);
    expect(list.textContent).toContain(TEXTS.worlds.stays);
    toggle = toggled();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await toggle;
    await fixture.whenStable();
    expect(main.inert).toBe(false);
  });

  it('shows all the worlds first to whoever comes to the site, and not to one of them', async () => {
    const data = { id: 'some-world', world: plain, worlds: [{ id: 'some-world', name: 'Some' }] },
      shown = async (url: string) => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
          providers: [
            provideRouter(
              [
                { path: 'some-world', component: WorldPage, data },
                { path: '**', redirectTo: 'some-world' },
              ],
              withComponentInputBinding(),
            ),
          ],
        });
        const { fixture } = await RouterTestingHarness.create(url);
        await fixture.whenStable();
        return fixture.nativeElement.querySelector('nav').matches(':popover-open');
      };
    expect(await shown('/')).toBe(true);
    expect(await shown('/some-world')).toBe(false);
  });

  it('has a dial only when the world brings one', async () => {
    const { host } = await open();
    expect(host.querySelector('app-dial')).toBeNull();
  });

  it('does not let the click that closes the list move the dial', async () => {
    const dial = {
      names: { dial: 'Tide', run: 'Go', stop: 'Stop' },
      min: 0,
      max: 1,
      step: 1,
      value: signal(0),
      text: signal(['Low', '0 m'] as const),
      toValue: () => 0,
      set: vi.fn(),
      go: vi.fn(),
      running: signal(false),
      run: vi.fn(),
      paint: vi.fn(),
    } satisfies Dial;
    const { fixture, host } = await open({ ...plain, mount: () => ({ ...mounted, dial }) }),
      shown = host.querySelector<HTMLElement>('app-dial')!,
      list = host.querySelector<HTMLElement>('nav')!;
    expect(shown.inert).toBe(false);
    const toggled = new Promise((ok) => list.addEventListener('toggle', ok, { once: true }));
    host.querySelector<HTMLElement>('.open')!.click();
    await toggled;
    await fixture.whenStable();
    expect(shown.inert).toBe(true);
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
