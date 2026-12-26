import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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
    name: 'Some world',
    tools: [{ id: 'a', name: 'A', icon: '', hint: '' }],
    mount: () => mounted,
  };

  async function open() {
    const fixture = TestBed.createComponent(WorldPage);
    fixture.componentRef.setInput('world', world);
    fixture.componentRef.setInput('id', 'some-world');
    await fixture.whenStable();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }
  const press = (key: string) =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  beforeEach(() => vi.clearAllMocks());

  it('mounts the world once and lets it go', async () => {
    const { fixture } = await open();
    expect(mounted.destroy).not.toHaveBeenCalled();
    fixture.destroy();
    expect(mounted.destroy).toHaveBeenCalledTimes(1);
  });

  it('opens every link in another tab, so that nobody loses their world', async () => {
    const { host } = await open(),
      links = [...host.querySelectorAll('a')];
    expect(links.length).toBe(2);
    for (const link of links) expect(link.target).toBe('_blank');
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
