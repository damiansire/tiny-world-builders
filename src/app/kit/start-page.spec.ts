import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { page } from 'vitest/browser';
import { routes } from '../app.routes';
import { StartPage } from './start-page';
import { WorldPage } from './world-page';

describe('the start page', () => {
  async function open() {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const fixture = TestBed.createComponent(StartPage);
    // There are no pictures here: each test says when one arrives, or that it does not.
    (fixture.nativeElement as HTMLElement).addEventListener(
      'error',
      (e) => e.isTrusted && e.stopImmediatePropagation(),
      true,
    );
    fixture.componentRef.setInput(
      'worlds',
      ['one', 'two', 'three'].map((id) => ({ id, name: `World ${id}` })),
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
    /** The last picture arrives. */
    const ready = async () => {
      const picture = behind().at(-1)!;
      picture.decode = () => Promise.resolve();
      await send(picture, new Event('load'));
      await new Promise((ok) => setTimeout(ok));
      await fixture.whenStable();
    };
    return { fixture, host, links, behind, seen, send, ready };
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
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
      expect(host.querySelector('app-toolbar, app-world-page, button')).toBeNull();
    }
  });

  it('puts behind the world that is pointed at, with the pointer or with the keys', async () => {
    const { host, links, seen, send } = await open();
    expect(seen()).toEqual(['one']);
    await send(links[2], new PointerEvent('pointerenter'));
    expect(seen().at(-1)).toBe('three');
    expect(host.querySelector('.shown')).toBe(links[2]);
    expect(host.querySelector('nav')!.classList).toContain('pointed');
    // Between two tiles it is still the same one.
    await send(links[2], new PointerEvent('pointerleave'));
    expect(host.querySelector('nav')!.classList).toContain('pointed');
    await send(host.querySelector('nav')!, new PointerEvent('pointerleave'));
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
    await send(host.querySelector('nav')!, new PointerEvent('pointerleave'));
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
    const { links, behind, seen, send, ready } = await open();
    await ready();
    for (const link of [links[1], links[0]]) {
      await send(link, new PointerEvent('pointerenter'));
      await ready();
    }
    expect(seen()).toEqual(['one', 'two', 'one']);
    // The one in the middle ends to appear first: what is over it stays.
    await send(behind()[1], new AnimationEvent('animationend'));
    expect(seen()).toEqual(['two', 'one']);
    await send(behind()[1], new AnimationEvent('animationend'));
    expect(seen()).toEqual(['one']);
  });

  it('does not pile up the worlds that the pointer passes over', async () => {
    const { links, behind, seen, send, ready } = await open(),
      begun = () => behind().map((i) => i.classList.contains('loaded'));
    await ready();
    for (let k = 1; k < 12; k++) {
      await send(links[k % 3], new PointerEvent('pointerenter'));
      await ready();
    }
    // What covers everything and two that appear over it. They stay: without them the first one would come back at once.
    expect(seen()).toEqual(['one', 'two', 'three', 'three']);
    expect(begun()).toEqual([true, true, true, false]);
    // The last one was waiting for a place.
    await send(behind()[1], new AnimationEvent('animationend'));
    expect(seen()).toEqual(['two', 'three', 'three']);
    expect(begun()).toEqual([true, true, true]);
  });

  it('does not wait for the picture of a world that the pointer left', async () => {
    const { links, seen, send, ready } = await open();
    await ready();
    for (let k = 1; k < 12; k++) await send(links[k % 3], new PointerEvent('pointerenter'));
    expect(seen()).toEqual(['one', 'three']);
  });

  it('changes nothing for a finger that scrolls, and marks the world that it opens', async () => {
    const { host, links, seen, send } = await open();
    await send(links[2], new PointerEvent('pointerenter', { pointerType: 'touch' }));
    expect(seen()).toEqual(['one']);
    expect(host.querySelector('.shown')).toBe(links[0]);
    await send(links[2], new MouseEvent('click', { cancelable: true }));
    expect(host.querySelector('.shown')).toBe(links[2]);
  });

  it('lets a picture appear when it is ready, also if it cannot be read ahead', async () => {
    const { fixture, behind, send } = await open(),
      picture = behind()[0];
    let ready = () => undefined as void;
    picture.decode = () => new Promise((_, no) => (ready = () => no(new Error('not now'))));
    await send(picture, new Event('load'));
    expect(picture.classList).not.toContain('loaded');
    ready();
    await new Promise((ok) => setTimeout(ok));
    await fixture.whenStable();
    expect(picture.classList).toContain('loaded');
  });

  it('brings the others after the first one, in the shape of the screen, until a world is opened', async () => {
    for (const shape of ['wide', 'tall']) {
      TestBed.resetTestingModule();
      const made: HTMLImageElement[] = [];
      vi.stubGlobal('Image', function () {
        return made[made.push(document.createElement('img')) - 1];
      });
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query) =>
          ({
            matches: query.includes('hover') || (shape === 'tall' && query.includes('ratio')),
          }) as MediaQueryList,
      );
      const { ready } = await open(),
        sources = () => made.map((i) => i.getAttribute('src'));
      expect(sources()).toEqual([]);
      await ready();
      expect(sources()).toEqual([`worlds/two-${shape}.webp`, `worlds/three-${shape}.webp`]);
      // Its code is still to come, and it needs the network.
      void TestBed.inject(Router).navigateByUrl('/two');
      expect(sources()).toEqual(['', '']);
    }
  });

  it('rests when everything is in its place', async () => {
    const { host } = await open(),
      forEver = host
        .getAnimations({ subtree: true })
        .filter((a) => a.effect!.getComputedTiming().endTime === Infinity);
    expect(forEver).toEqual([]);
  });

  it('shows them one by one while nobody points at any', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { fixture, links, behind, seen, send } = await open(),
      later = async () => {
        // One that does not come does not stop the others.
        await send(behind().at(-1)!, new Event('error'));
        vi.advanceTimersByTime(5000);
        await fixture.whenStable();
        return seen().at(-1);
      };
    // One that is still coming has all the time that it needs.
    vi.advanceTimersByTime(60000);
    await fixture.whenStable();
    expect(seen()).toEqual(['one']);
    expect([await later(), await later(), await later()]).toEqual(['two', 'three', 'one']);
    await send(links[1], new PointerEvent('pointerenter'));
    expect(await later()).toBe('two');
    await send(links[1].closest('nav')!, new PointerEvent('pointerleave'));
    expect(await later()).toBe('three');
    // Nobody looks at it.
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    await send(document.documentElement, new Event('visibilitychange', { bubbles: true }));
    expect([await later(), await later()]).toEqual(['three', 'three']);
    hidden.mockRestore();
    await send(document.documentElement, new Event('visibilitychange', { bubbles: true }));
    expect(await later()).toBe('one');
    // What is behind is the world that was opened, until its code arrives.
    void TestBed.inject(Router).navigateByUrl('/two');
    expect(await later()).toBe('one');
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
