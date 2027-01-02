import { Frame } from '../../kit/frame';
import { islandsByTheHour } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the islands by the hour', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => {
    stage.remove();
    vi.restoreAllMocks();
  });

  const canvas = (k = 1) => stage.querySelectorAll('canvas')[k];
  /** How bright a canvas is, on the whole. */
  function claridad(c: HTMLCanvasElement): number {
    const p = document.createElement('canvas');
    p.width = p.height = 16;
    const g = p.getContext('2d')!;
    g.drawImage(c, 0, 0, 16, 16);
    return g.getImageData(0, 0, 16, 16).data.reduce((s, v, k) => (k % 4 < 3 ? s + v : s), 0);
  }
  function open() {
    const frame = new Frame(islandsByTheHour),
      world = islandsByTheHour.mount(frame, stage),
      dial = world.dial!;
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    return { frame, world, dial };
  }

  it('is another one at night: the sky and also the islands', async () => {
    const { world, dial } = open();
    dial.set(13);
    await frames(30);
    const dia = [claridad(canvas(0)), claridad(canvas(1))];
    dial.set(23);
    await frames(30);
    expect(claridad(canvas(0))).toBeLessThan(dia[0] * 0.6);
    expect(claridad(canvas(1))).toBeLessThan(dia[1] * 0.8);
    world.destroy();
  });

  it('tells the hour, and what it made appear', async () => {
    const { frame, world, dial } = open();
    await frames(3);
    expect(frame.notice()).toBeNull();
    expect(dial.text()[1]).toBe('18:00');
    dial.set(23.5);
    await frames(3);
    expect(dial.text()[1]).toBe('23:30');
    expect(frame.notice()?.code).toContain('luciernagas');
    world.destroy();
  });

  it('lets time go by until it is stopped or the hand takes it', async () => {
    const { world, dial } = open();
    dial.run(true);
    await frames(12);
    const h = dial.value();
    expect(h).toBeGreaterThan(18);
    dial.set(9);
    expect(dial.running()).toBe(false);
    await frames(6);
    expect(dial.value()).toBe(9);
    world.destroy();
  });

  it('goes to the hour that is pointed at, or is there at once for who asked for no movement', async () => {
    const { world, dial } = open();
    dial.go(13);
    for (let k = 0; k < 60 && dial.value() === 18; k++) await frames(1);
    expect(dial.value()).toBeLessThan(18);
    expect(dial.value()).toBeGreaterThan(13);
    world.destroy();
    const as = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation((q) =>
      Object.defineProperty(as(q), 'matches', { value: q.includes('reduce') }),
    );
    const quieto = open();
    quieto.dial.go(13);
    expect(quieto.dial.value()).toBe(13);
    quieto.world.destroy();
  });

  it('builds as the floating islands do, and undoing does not change the hour', async () => {
    const { frame, world, dial } = open();
    frame.choose('tierra');
    await frames(3);
    dial.set(21);
    const { left, top } = canvas().getBoundingClientRect();
    for (const type of ['pointerdown', 'pointerup'])
      canvas().dispatchEvent(
        new PointerEvent(type, {
          clientX: left + 100,
          clientY: top + 560,
          pointerId: 1,
          pointerType: 'mouse',
        }),
      );
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    expect(dial.value()).toBe(21);
    world.destroy();
  });
});
