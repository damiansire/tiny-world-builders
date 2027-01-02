import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { page } from 'vitest/browser';
import { routes } from '../app.routes';
import { WORLDS } from '../worlds/worlds';
import type { Frame } from './frame';
import type { Action, Dial, MountedWorld, Way, WayBack, World } from './world';
import { WorldPage } from './world-page';

describe('the page of a world', () => {
  const mounted = {
    canUndo: signal(false),
    undo: vi.fn(),
    cancel: vi.fn(),
    pan: vi.fn(),
    back: signal<WayBack | null>(null),
    destroy: vi.fn(),
    ways: signal<readonly Way[]>(['left', 'right']),
    exit: { name: signal<string | null>(null), leave: vi.fn() },
  } satisfies MountedWorld;
  const draw = vi.fn();
  let frame: Frame;
  const plain: World = {
    tools: [
      { id: 'a', name: 'A', icon: '', hint: '' },
      {
        id: 'b',
        name: 'B',
        icon: '',
        hint: '',
        variants: [
          { id: 'x', name: 'X' },
          { id: 'y', name: 'Y' },
        ],
        drawer: draw,
      },
    ],
    mount: (its) => {
      frame = its;
      return mounted;
    },
  };

  async function open(shown = plain) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(WorldPage);
    fixture.componentRef.setInput('world', shown);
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
    mounted.back.set(null);
  });

  it('mounts the world once and lets it go', async () => {
    const { fixture } = await open();
    expect(mounted.destroy).not.toHaveBeenCalled();
    fixture.destroy();
    expect(mounted.destroy).toHaveBeenCalledTimes(1);
  });

  it('lists every world in the left column and marks the current one', async () => {
    const { fixture, host } = await open(),
      links = [...host.querySelectorAll('app-world-rail a')],
      code = host.querySelector<HTMLAnchorElement>('header a')!;
    expect(host.querySelector('h1')!.textContent).toBe('Some world');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/some-world', '/another']);
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual(['Some world', 'Another']);
    expect(links.map((a) => a.querySelector('img')!.getAttribute('src'))).toEqual([
      'worlds/some-world-tile.webp',
      'worlds/another-tile.webp',
    ]);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['page', null]);
    expect(host.querySelector('app-world-rail .tip')).toBeNull();
    links[1].dispatchEvent(new PointerEvent('pointerenter'));
    await fixture.whenStable();
    expect(host.querySelector('app-world-rail .tip')?.textContent).toBe('Another');
    host.querySelector('app-world-rail nav')!.dispatchEvent(new PointerEvent('pointerleave'));
    await fixture.whenStable();
    expect(host.querySelector('app-world-rail .tip')).toBeNull();
    expect(code.target).toBe('_blank');
  });

  it('asks to preload another world on hover, press and focus, but not the current one', async () => {
    const { fixture, host } = await open(),
      preload = vi.fn(),
      links = [...host.querySelectorAll<HTMLAnchorElement>('app-world-rail a')];
    fixture.componentRef.setInput('preload', preload);
    await fixture.whenStable();
    links[0].dispatchEvent(new PointerEvent('pointerenter'));
    links[0].dispatchEvent(new PointerEvent('pointerdown'));
    links[0].dispatchEvent(new FocusEvent('focus'));
    expect(preload).not.toHaveBeenCalled();
    links[1].dispatchEvent(new PointerEvent('pointerenter'));
    links[1].dispatchEvent(new PointerEvent('pointerdown'));
    links[1].dispatchEvent(new FocusEvent('focus'));
    expect(preload.mock.calls).toEqual([['another'], ['another'], ['another']]);
  });

  it('opens the first world at the root and on an unknown address', async () => {
    for (const url of ['/', '/not-a-world']) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideRouter(routes, withComponentInputBinding())],
      });
      const harness = await RouterTestingHarness.create(url),
        host = harness.fixture.nativeElement as HTMLElement;
      expect(harness.routeDebugElement!.componentInstance).toBeInstanceOf(WorldPage);
      expect(host.querySelectorAll('app-world-rail a').length).toBe(WORLDS.length);
      expect(
        host.querySelector('app-world-rail a[aria-current="page"]')!.getAttribute('href'),
      ).toBe(`/${WORLDS[0].id}`);
      harness.fixture.destroy();
    }
  });

  it('toggles the world column as a drawer on a phone and closes it with Escape', async () => {
    const { fixture, host } = await open(),
      { innerWidth, innerHeight } = window,
      rail = host.querySelector<HTMLElement>('app-world-rail')!,
      toggle = host.querySelector<HTMLButtonElement>('header button.worlds')!;
    await page.viewport(390, 700);
    expect(rail.checkVisibility()).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    await fixture.whenStable();
    expect(rail.checkVisibility()).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    press('Escape');
    await fixture.whenStable();
    expect(rail.checkVisibility()).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await page.viewport(innerWidth, innerHeight);
  });

  it('has a dial only when the world brings one', async () => {
    expect((await open()).host.querySelector('app-dial')).toBeNull();
    TestBed.resetTestingModule();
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
    const { host } = await open({ ...plain, mount: () => ({ ...mounted, dial }) });
    expect(host.querySelector('app-dial')).not.toBeNull();
  });

  it('keeps the dial inside the screen and clear of seven tools', async () => {
    const dial = {
      names: { dial: 'Hour', run: 'Go', stop: 'Stop' },
      min: 0,
      max: 24,
      step: 1,
      value: signal(12),
      text: signal(['Noon', '12:00'] as const),
      toValue: (p: number) => p * 24,
      set: vi.fn(),
      go: vi.fn(),
      running: signal(false),
      run: vi.fn(),
      paint: vi.fn(),
    } satisfies Dial;
    const tools = ['Hand', 'Land', 'Hill', 'Water', 'House', 'Path', 'Plant', 'Erase'].map(
      (name) => ({
        id: name,
        name,
        icon: '',
        hint: '',
      }),
    );
    const { fixture, host } = await open({ ...plain, tools, mount: () => ({ ...mounted, dial }) }),
      { innerWidth, innerHeight } = window,
      over = (a: Element, b: Element) => {
        const [r, d] = [a, b].map((e) => e.getBoundingClientRect());
        return r.right > d.left && r.left < d.right && r.bottom > d.top && r.top < d.bottom;
      };
    fixture.componentRef.setInput(
      'worlds',
      WORLDS.map(({ id, name }) => ({ id, name })),
    );
    await fixture.whenStable();
    for (const [w, h] of [
      [1280, 720],
      [1420, 800],
      [1600, 900],
    ]) {
      await page.viewport(w, h);
      const d = host.querySelector('app-dial')!,
        rail = host.querySelector('app-world-rail')!,
        dr = d.getBoundingClientRect(),
        buttons = [...host.querySelectorAll('app-toolbar button')];
      expect(dr.left, `${w}x${h} left`).toBeGreaterThanOrEqual(0);
      expect(dr.right, `${w}x${h} right`).toBeLessThanOrEqual(w);
      expect(
        buttons.filter((b) => over(b, d)),
        `${w}x${h} overlap`,
      ).toEqual([]);
      expect(over(d, rail), `${w}x${h} rail overlap`).toBe(false);
    }
    await page.viewport(innerWidth, innerHeight);
  });

  it('has the tools that the world offers now, in the bar and in the keys', async () => {
    const { fixture, host } = await open(),
      names = () =>
        [...host.querySelectorAll('[data-tool]')].map((b) => b.getAttribute('data-tool'));
    expect(names()).toEqual(['a', 'b']);
    frame.offer([
      { id: 'c', name: 'C', icon: '', hint: '' },
      { id: 'd', name: 'D', icon: '', hint: '' },
    ]);
    await fixture.whenStable();
    expect(names()).toEqual(['c', 'd']);
    press('2');
    expect(frame.tool()).toBe('d');
  });

  it('does not lose the focus with a button that goes away', async () => {
    const { fixture, host } = await open(),
      stage = host.querySelector('.stage'),
      right = host.querySelector<HTMLElement>('app-move-arrows .right')!;
    mounted.exit.name.set('Go out');
    await fixture.whenStable();
    host.querySelector<HTMLElement>('.exit')!.focus();
    mounted.exit.name.set(null);
    await fixture.whenStable();
    expect(document.activeElement).toBe(stage);
    mounted.back.set({ name: 'Back home', go: () => mounted.back.set(null) });
    await fixture.whenStable();
    const back = host.querySelector<HTMLElement>('.back')!;
    back.focus();
    back.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(stage);
    right.focus();
    mounted.ways.set(['left']);
    await fixture.whenStable();
    expect(document.activeElement).toBe(stage);
    // With the keys, the tool changes without going to its button.
    press('2');
    await fixture.whenStable();
    host.querySelector<HTMLElement>('app-drawer button')!.focus();
    press('1');
    await fixture.whenStable();
    expect(host.querySelector('app-drawer')).toBeNull();
    expect(document.activeElement).toBe(stage);
    // It is only for what goes away: nobody takes the focus from the bars.
    const tool = host.querySelector<HTMLElement>('[data-tool=a]')!;
    tool.focus();
    mounted.ways.set(['left', 'right']);
    await fixture.whenStable();
    expect(document.activeElement).toBe(tool);
    // The same tool in another place keeps its button.
    frame.offer([{ id: 'a', name: 'A', icon: '', hint: 'Now it does something else' }]);
    await fixture.whenStable();
    expect(document.activeElement).toBe(tool);
  });

  it('has a way out only while there is something to go out of', async () => {
    const { fixture, host } = await open(),
      exit = () => host.querySelector<HTMLElement>('.exit');
    expect(exit()).toBeNull();
    mounted.exit.name.set('Go out');
    await fixture.whenStable();
    expect(exit()!.textContent.trim()).toBe('Go out');
    exit()!.click();
    expect(mounted.exit.leave).toHaveBeenCalledTimes(1);
    mounted.exit.name.set(null);
    await fixture.whenStable();
    expect(exit()).toBeNull();
  });

  it('shows only the arrows that lead somewhere, and lets go of one that stops leading', async () => {
    const { fixture, host } = await open(),
      arrows = () => [...host.querySelectorAll<HTMLElement>('app-move-arrows button')],
      seen = () => arrows().filter((b) => b.checkVisibility()).map((b) => b.className); // prettier-ignore
    expect(seen()).toEqual(['left', 'right']);
    const right = arrows()[1];
    right.setPointerCapture = () => undefined;
    right.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }));
    mounted.ways.set(['left']);
    await fixture.whenStable();
    expect(seen()).toEqual(['left']);
    const times = mounted.pan.mock.calls.length;
    await new Promise((ok) => setTimeout(ok, 100));
    expect(mounted.pan.mock.calls.length).toBeLessThanOrEqual(times + 1);
    mounted.ways.set(['left', 'right']);
  });

  it('has no arrow behind the drawer, and no hint over any of them, on any screen', async () => {
    const { fixture, host } = await open(),
      { innerWidth, innerHeight } = window,
      over = (a: Element, b: Element) => {
        const [r, d] = [a, b].map((e) => e.getBoundingClientRect());
        return r.right > d.left && r.left < d.right && r.bottom > d.top && r.top < d.bottom;
      };
    mounted.ways.set(['left', 'right', 'up', 'down']);
    mounted.exit.name.set('Go out');
    press('2');
    await fixture.whenStable();
    const drawer = host.querySelector('app-drawer')!,
      hint = host.querySelector('.hint')!,
      variant = drawer.querySelector('button')!;
    // As full as the one of a world, and with a hint as long.
    for (let k = 0; k < 14; k++) variant.after(variant.cloneNode(true));
    hint.textContent = 'Drag a piece into the house, or move the ones there are';
    const screens = [[568, 320], [390, 700], [667, 375], [768, 1024], [800, 600], [844, 390], [900, 600], [915, 412], [1024, 768], [1161, 700], [1280, 720], [1300, 900]]; // prettier-ignore
    for (const [w, h] of screens) {
      await page.viewport(w, h);
      const arrows = [...host.querySelectorAll('app-move-arrows button')];
      expect(arrows.filter((b) => over(b, drawer)), `${w}x${h}`).toEqual([]); // prettier-ignore
      expect([drawer, ...arrows].filter((b) => over(b, hint)), `${w}x${h}`).toEqual([]); // prettier-ignore
    }
    await page.viewport(innerWidth, innerHeight);
    mounted.exit.name.set(null);
    mounted.ways.set(['left', 'right']);
  });

  it('has every button on a phone of the narrowest, with all of its name', async () => {
    const variants = ['Colgante', 'De pie', 'Farol', 'Guirnalda'].map((name) => ({
        id: name,
        name,
      })),
      { innerWidth, innerHeight } = window;
    for (const names of [
      ['Mover', 'Tierra', 'Casa', 'Camino', 'Plantar', 'Borrar'],
      ['Mano', 'Tierra', 'Loma', 'Agua', 'Casa', 'Camino', 'Plantar', 'Borrar'],
      ['Hand', 'Land', 'Hill', 'Water', 'House', 'Path', 'Plant', 'Erase'],
    ]) {
      const tools = names.map((name) => ({ id: name, name, icon: '', hint: '', variants })),
        { host } = await open({ ...plain, tools }),
        cut = (b: Element, left: number, right: number) => {
          const r = b.getBoundingClientRect();
          return r.left < left || r.right > right;
        };
      await page.viewport(480, 800);
      // The way to the worlds is at one side and the rest is at the other.
      const undo = host.querySelector('.undo')!.getBoundingClientRect();
      expect(480 - undo.right).toBeLessThan(20);
      await page.viewport(320, 568);
      // Not every computer has the same font: some are wider.
      for (const spacing of ['0', '0.5px']) {
        const buttons = [
          ...host.querySelectorAll('header a, header button, app-toolbar button, .variants button'),
        ];
        for (const b of host.querySelectorAll<HTMLElement>('app-toolbar button, .variants button'))
          b.style.letterSpacing = spacing;
        expect(buttons.length).toBeGreaterThanOrEqual(names.length + variants.length);
        expect(buttons.filter((b) => cut(b, 0, 320)).map((b) => b.textContent)).toEqual([]);
        expect(
          [...host.querySelectorAll('app-toolbar button')]
            .filter((b) => {
              const r = b.getBoundingClientRect();
              return cut(b.querySelector('span')!, r.left, r.right);
            })
            .map((b) => b.textContent),
        ).toEqual([]);
      }
      TestBed.resetTestingModule();
    }
    await page.viewport(innerWidth, innerHeight);
  });

  it('leaves the middle to the world on a phone on its side: the variants go in the bar, beside the tools', async () => {
    const six = ['Navegar', 'Tierra', 'Casa', 'Camino', 'Plantar', 'Borrar'],
      five = ['Mueble', 'Luz', 'Ventana', 'Cuarto', 'Borrar'],
      inEnglish = ['Furniture', 'Light', 'Window', 'Room', 'Erase'],
      variants = (...names: string[]) => names.map((name) => ({ id: name, name })),
      // The widest that there are: the most tools, and the most variants.
      full = [
        { names: six, variants: variants('Estirar', 'Subir o bajar') },
        { names: ['Sail', 'Land', 'House', 'Path', 'Plant', 'Erase'], variants: variants('Gem', 'Mushroom', 'Workshop') }, // prettier-ignore
        { names: ['Hand', 'Land', 'Hill', 'Water', 'House', 'Path', 'Plant', 'Erase'], variants: variants('Gem', 'Mushroom', 'Workshop') }, // prettier-ignore
        { names: five, variants: variants('Colgante', 'De pie', 'Farol', 'Guirnalda') },
        { names: inEnglish, variants: variants('Hanging', 'Standing', 'Lantern', 'String') },
      ],
      { innerWidth, innerHeight } = window;
    for (const { names, variants } of full) {
      const [first, second, ...others] = names.map((name) => ({ id: name, name, icon: '', hint: 'Tap the ground' })), // prettier-ignore
        tools = [first, { ...second, variants }, ...others],
        { fixture, host } = await open({ ...plain, tools }),
        box = (e: Element) => e.getBoundingClientRect(),
        places = () => [...host.querySelectorAll('[data-tool]')].map((b) => box(b).left);
      for (const [w, h] of [
        [640, 310],
        [667, 331],
        [767, 298],
        [844, 340],
        [1200, 400],
      ]) {
        await page.viewport(w, h);
        frame.choose(first.id);
        await fixture.whenStable();
        const before = places();
        frame.choose(second.id);
        await fixture.whenStable();
        // A tool stays where it was, whether the one in the hand has variants or not.
        expect(places()).toEqual(before);
        const bar = box(host.querySelector('app-toolbar')!);
        for (const spacing of ['0', '0.5px']) {
          // The tools first, and then the variants.
          const buttons = ['app-toolbar', '.variants'].flatMap((bar) => [...host.querySelectorAll<HTMLElement>(`${bar} button`)]); // prettier-ignore
          for (const b of buttons) {
            b.style.letterSpacing = spacing;
            const name = b.querySelector('span');
            if (name)
              expect(box(name).width, `${w} ${spacing} ${name.textContent}`).toBeLessThanOrEqual(
                box(b).width,
              );
          }
          buttons.map(box).forEach((b, k, all) => {
            const which = `${w}x${h} ${spacing} ${buttons[k].textContent.trim()}`;
            expect(b.top, which).toBeGreaterThanOrEqual(bar.top);
            expect(b.bottom, which).toBeLessThanOrEqual(bar.bottom);
            expect(b.right, which).toBeLessThanOrEqual(all[k + 1]?.left ?? w);
          });
        }
      }
      TestBed.resetTestingModule();
    }
    await page.viewport(innerWidth, innerHeight);
  });

  it('has the hint on a phone on its side until the world is touched, and again with its tool', async () => {
    const tools = [
        {
          id: 'a',
          name: 'A',
          icon: '',
          hint: 'Drag',
          variants: [
            { id: 'x', name: 'X' },
            { id: 'y', name: 'Y' },
          ],
        },
        { id: 'b', name: 'B', icon: '', hint: 'Tap' },
        {
          id: 'c',
          name: 'C',
          icon: '',
          hint: 'Take one',
          variants: [{ id: 'z', name: 'Z' }],
          drawer: draw,
        },
      ],
      { fixture, host } = await open({ ...plain, tools }),
      { innerWidth, innerHeight } = window,
      canvas = host.querySelector('.stage')!.appendChild(document.createElement('canvas')),
      touch = (on: Element = canvas, isPrimary = true) =>
        on.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary })),
      seen = async () => {
        await fixture.whenStable();
        const hint = host.querySelector('.hint')!;
        return hint.checkVisibility() ? hint.textContent : null;
      };
    await page.viewport(767, 298);
    frame.say('Welcome');
    // As some worlds do: the welcome goes away with the first touch.
    canvas.addEventListener('pointerdown', () => frame.say(null), { once: true });
    expect(await seen()).toBe('Welcome');
    touch();
    // The second finger comes right after the first one.
    touch(canvas, false);
    expect(await seen()).toBe('Drag');
    touch();
    expect(await seen()).toBeNull();
    host.querySelector<HTMLElement>('[data-variant=y]')!.click();
    expect(await seen()).toBeNull();
    // What is new is seen, and it does not bring back what was read.
    frame.say('Two fingers move it');
    expect(await seen()).toBe('Two fingers move it');
    frame.say(null);
    expect(await seen()).toBeNull();
    // Between two tools there is only bar.
    host.querySelector<HTMLElement>('app-toolbar')!.click();
    expect(await seen()).toBeNull();
    host.querySelector<HTMLElement>('[data-tool=a]')!.click();
    expect(await seen()).toBe('Drag');
    touch();
    // An answer that is given again is seen again.
    for (let k = 0; k < 2; k++) {
      frame.say('Not there');
      expect(await seen()).toBe('Not there');
      touch();
      expect(await seen()).toBeNull();
      frame.say(null);
      expect(await seen()).toBeNull();
    }
    press('2');
    expect(await seen()).toBe('Tap');
    press('1');
    expect(await seen()).toBe('Drag');
    press('2');
    expect(await seen()).toBe('Tap');
    touch();
    expect(await seen()).toBeNull();
    // What is dragged out of a drawer does not touch the world to begin.
    press('3');
    expect(await seen()).toBe('Take one');
    touch(host.querySelector('app-drawer button')!);
    expect(await seen()).toBeNull();
    // Where there is room, it stays.
    await page.viewport(390, 700);
    expect(await seen()).toBe('Take one');
    await page.viewport(innerWidth, innerHeight);
  });

  it('takes a variant out of the drawer with a tap or dragging it, and gives it back', async () => {
    const { fixture, host } = await open(),
      item = (id: string) => host.querySelector<HTMLElement>(`app-drawer [data-variant=${id}]`)!,
      taken = async () => {
        await fixture.whenStable();
        return host.querySelector('app-drawer [aria-pressed=true]')?.textContent.trim();
      },
      point = (id: string, type: string) => item(id).dispatchEvent(new PointerEvent(type, { bubbles: true })), // prettier-ignore
      goOut = () => host.querySelector('app-drawer')!.dispatchEvent(new PointerEvent('pointerleave')); // prettier-ignore
    expect(host.querySelector('app-drawer')).toBeNull();
    host.querySelector<HTMLElement>('[data-tool=b]')!.click();
    expect(await taken()).toBeUndefined();
    expect(draw.mock.calls.map(([, id]) => id)).toEqual(['x', 'y']);
    item('x').click();
    expect(await taken()).toBe('X');
    item('x').click();
    expect(await taken()).toBeUndefined();
    // A finger that scrolls goes out of the button, and then the browser takes the pointer.
    point('y', 'pointerdown');
    item('y').dispatchEvent(new PointerEvent('pointerleave'));
    point('x', 'pointercancel');
    goOut();
    expect(await taken()).toBeUndefined();
    point('y', 'pointerdown');
    goOut();
    expect(await taken()).toBe('Y');
    // It comes back, and there it is let go: it was not put away.
    point('y', 'pointerup');
    item('y').dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(await taken()).toBe('Y');
    item('y').click();
    expect(await taken()).toBeUndefined();
  });

  it('shows the button of a world that has one, with what it does now', async () => {
    expect((await open()).host.querySelector('.action')).toBeNull();
    TestBed.resetTestingModule();
    const run = vi.fn(),
      action = signal<Action>({ name: 'Close', icon: 'M0 0', run });
    const { fixture, host } = await open({ ...plain, mount: () => ({ ...mounted, action }) }),
      button = host.querySelector<HTMLElement>('.action')!;
    expect(button.textContent.trim()).toBe('Close');
    button.click();
    expect(run).toHaveBeenCalledTimes(1);
    action.set({ name: 'Open', icon: 'M1 1', run });
    await fixture.whenStable();
    expect(button.textContent.trim()).toBe('Open');
  });

  it('tells which arrows are down to a world that asks for it', async () => {
    const hold = vi.fn(),
      release = (key: string) =>
        document.body.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
    Object.assign(mounted, { hold });
    await open();
    press('ArrowUp');
    press('ArrowLeft');
    expect(hold).toHaveBeenLastCalledWith(-1, -1);
    release('ArrowUp');
    expect(hold).toHaveBeenLastCalledWith(-1, 0);
    // The key will go up in another window.
    window.dispatchEvent(new Event('blur'));
    expect(hold).toHaveBeenLastCalledWith(0, 0);
    // A Mac says nothing of the arrow that goes up while the command key is down.
    press('ArrowRight');
    release('Meta');
    expect(hold).toHaveBeenLastCalledWith(0, 0);
    expect(mounted.pan).not.toHaveBeenCalled();
    Reflect.deleteProperty(mounted, 'hold');
  });

  it('gives its skill, and keeps the keys away from the world meanwhile', async () => {
    const { host } = await open(),
      dialog = host.querySelector('dialog')!;
    press('ArrowLeft');
    expect(mounted.pan).toHaveBeenCalledTimes(1);
    host.querySelector<HTMLElement>('app-take-skill .open')!.click();
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(dialog.querySelector('input'));
    expect(dialog.textContent).toContain('/tree/main/skills/some-world');
    // Wherever the focus is: some browsers leave it on the page behind.
    press('ArrowLeft');
    expect(mounted.pan).toHaveBeenCalledTimes(1);
    dialog.close();
    press('ArrowLeft');
    expect(mounted.pan).toHaveBeenCalledTimes(2);
  });

  it('offers the way back only while the world is out of sight', async () => {
    const { fixture, host } = await open(),
      go = vi.fn();
    expect(host.querySelector('.back')).toBeNull();
    mounted.back.set({ name: 'Back home', go });
    await fixture.whenStable();
    const button = host.querySelector<HTMLElement>('.back')!;
    expect(button.textContent.trim()).toBe('Back home');
    button.click();
    expect(go).toHaveBeenCalledTimes(1);
    mounted.back.set(null);
    await fixture.whenStable();
    expect(host.querySelector('.back')).toBeNull();
  });
});
