import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { page } from 'vitest/browser';
import { routes } from '../app.routes';
import { StartPage } from './start-page';
import { WorldPage } from './world-page';

describe('the start page', () => {
  const load = vi.fn(() => Promise.reject(new Error('no network')));

  async function open() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(StartPage);
    fixture.componentRef.setInput(
      'worlds',
      ['one', 'two', 'three'].map((id) => ({ id, name: `World ${id}`, load })),
    );
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement,
      links = [...host.querySelectorAll('a')],
      behind = () => [...host.querySelectorAll<HTMLImageElement>('.behind img')],
      seen = () => behind().map((i) => /worlds\/(.+)-wide/.exec(i.src)![1]),
      send = async (to: Element, event: Event) => {
        to.dispatchEvent(event);
        await fixture.whenStable();
      };
    return { fixture, host, links, behind, seen, send };
  }

  beforeEach(() => void vi.clearAllMocks());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is what the site opens with, and where an address that is not a world goes', async () => {
    for (const url of ['/', '/not-a-world']) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideRouter(routes, withComponentInputBinding())],
      });
      const harness = await RouterTestingHarness.create(url),
        host = harness.fixture.nativeElement as HTMLElement;
      expect(harness.routeDebugElement!.componentInstance).toBeInstanceOf(StartPage);
      expect(host.querySelectorAll('nav a').length).toBe(
        routes.filter((r) => r.component === WorldPage).length,
      );
      // The tools and the bars are of a world.
      expect(host.querySelector('app-toolbar, app-world-list, button')).toBeNull();
    }
  });

  it('puts behind the world that is pointed at, with the pointer or with the keys', async () => {
    const { host, links, seen, send } = await open();
    expect(seen()).toEqual(['one']);
    await send(links[2], new PointerEvent('pointerenter'));
    expect(seen().at(-1)).toBe('three');
    expect(host.querySelector('.shown')).toBe(links[2]);
    expect(host.querySelector('nav')!.classList).toContain('pointed');
    // Its code comes before the click, and nothing breaks if it does not.
    expect(load).toHaveBeenCalledTimes(1);
    await send(links[2], new PointerEvent('pointerleave'));
    expect(host.querySelector('nav')!.classList).not.toContain('pointed');
    expect(seen().at(-1)).toBe('three');
  });

  it('goes back to the one of the keyboard when the pointer leaves', async () => {
    const { fixture, host, links, send } = await open(),
      shown = () => host.querySelector('.shown');
    links[1].focus({ focusVisible: true } as FocusOptions);
    await fixture.whenStable();
    expect(shown()).toBe(links[1]);
    await send(links[2], new PointerEvent('pointerenter'));
    expect(shown()).toBe(links[2]);
    expect(getComputedStyle(links[1].querySelector('.tile')!).outlineStyle).toBe('solid');
    await send(links[2], new PointerEvent('pointerleave'));
    expect(shown()).toBe(links[1]);
    // And also when the pointer rests on another one.
    await send(links[2], new PointerEvent('pointerenter'));
    links[0].focus({ focusVisible: true } as FocusOptions);
    await fixture.whenStable();
    expect(shown()).toBe(links[0]);
    links[0].blur();
    await fixture.whenStable();
    expect(host.querySelector('nav')!.classList).not.toContain('pointed');
  });

  it('keeps the one before under the new one only until it is covered', async () => {
    const { links, behind, seen, send } = await open();
    await send(links[1], new PointerEvent('pointerenter'));
    await send(links[0], new PointerEvent('pointerenter'));
    expect(seen()).toEqual(['one', 'two', 'one']);
    // The one in the middle ends to appear first: what is over it stays.
    await send(behind()[1], new AnimationEvent('animationend'));
    expect(seen()).toEqual(['two', 'one']);
    await send(behind()[1], new AnimationEvent('animationend'));
    expect(seen()).toEqual(['one']);
  });

  it('lets a picture appear when it is ready, also if it cannot be read ahead', async () => {
    const { fixture, links, behind, send } = await open();
    await send(links[1], new PointerEvent('pointerenter'));
    const picture = behind()[1];
    let ready = () => undefined as void;
    picture.decode = () => new Promise((_, no) => (ready = () => no(new Error('not now'))));
    await send(picture, new Event('load'));
    expect(picture.classList).not.toContain('loaded');
    ready();
    await new Promise((ok) => setTimeout(ok));
    await fixture.whenStable();
    expect(picture.classList).toContain('loaded');
  });

  it('shows them one by one while nobody points at any', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { fixture, links, seen, send } = await open(),
      later = async () => {
        vi.advanceTimersByTime(5000);
        await fixture.whenStable();
        return seen().at(-1);
      };
    expect([await later(), await later(), await later()]).toEqual(['two', 'three', 'one']);
    await send(links[1], new PointerEvent('pointerenter'));
    expect(await later()).toBe('two');
    await send(links[1], new PointerEvent('pointerleave'));
    expect(await later()).toBe('three');
    fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stays still for whoever asked for less movement', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    await open();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('has every tile and its name inside the screen, one apart from the other', async () => {
    const { innerWidth, innerHeight } = window,
      { host } = await open(),
      nav = host.querySelector('nav')!,
      screens = [[320, 568], [390, 844], [781, 390], [844, 390], [1024, 768], [1663, 875], [3396, 1355]]; // prettier-ignore
    for (let k = 0; k < 7; k++) nav.append(nav.children[k % 3].cloneNode(true));
    for (const name of host.querySelectorAll('.name')) name.textContent = 'Islas con hora del día';
    // Not every computer has the same font: some are wider.
    for (const spacing of ['0', '1.5px']) {
      host.style.letterSpacing = spacing;
      for (const [w, h] of screens) {
        await page.viewport(w, h);
        const where = `${w}x${h}, ${spacing}`,
          boxes = [...host.querySelectorAll('nav a')].map((a) => {
            const [t, n] = ['.tile', '.name'].map((s) => a.querySelector(s)!.getBoundingClientRect()); // prettier-ignore
            return { left: Math.min(t.left, n.left), right: Math.max(t.right, n.right), top: t.top, bottom: n.bottom }; // prettier-ignore
          }),
          over = (a: (typeof boxes)[0], b: (typeof boxes)[0]) =>
            a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        expect(boxes.length).toBe(10);
        expect(boxes.filter((a, i) => boxes.some((b, j) => j > i && over(a, b))), where).toEqual([]); // prettier-ignore
        expect(
          boxes.filter((b) => b.left < 0 || b.right > w),
          where,
        ).toEqual([]);
        // On a computer all of them are seen at once.
        if (h > 700 && w > 1000)
          expect(Math.max(...boxes.map((b) => b.bottom)), where).toBeLessThan(h);
      }
    }
    await page.viewport(innerWidth, innerHeight);
  });
});
