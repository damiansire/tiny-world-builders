import { Frame } from '../../kit/frame';
import { spinningPlanet } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the planet', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    // The entrance is a turn: nobody can point at anything until it is over.
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('reduced-motion') }) as MediaQueryList,
    );
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => {
    stage.remove();
    vi.restoreAllMocks();
  });

  const canvas = () => stage.querySelectorAll('canvas')[1];
  const pointer = (type: string, x: number, y: number, more: PointerEventInit = {}) => {
    const { left, top } = canvas().getBoundingClientRect();
    canvas().dispatchEvent(
      new PointerEvent(type, {
        clientX: left + x,
        clientY: top + y,
        pointerId: 1,
        pointerType: 'mouse',
        buttons: type === 'pointerup' ? 0 : 1,
        ...more,
      }),
    );
  };
  async function open() {
    const frame = new Frame(spinningPlanet),
      world = spinningPlanet.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    // It takes its first pictures before there is a planet, in as many frames as it needs.
    const hay = () => {
      const { width, height } = canvas(),
        ctx = canvas().getContext('2d')!;
      return ctx.getImageData(width / 2, height / 2, 1, 1).data[3] > 0;
    };
    while (!hay()) await frames(1);
    await frames(4);
    return {
      frame,
      world,
      close() {
        world.destroy();
        frame.destroy();
      },
    };
  }

  it('starts with an empty hand, that turns the planet and builds nothing', async () => {
    const { frame, world, close } = await open();
    expect(frame.tool()).toBe('');
    pointer('pointerdown', 450, 400);
    pointer('pointermove', 600, 380);
    pointer('pointerup', 600, 380);
    expect(world.canUndo()).toBe(false);
    close();
  });

  it('raises the ground, undoes it, and turns from the sky', async () => {
    const { frame, world, close } = await open();
    frame.choose('tierra');
    await frames(2);
    pointer('pointerdown', 450, 4);
    pointer('pointerup', 450, 4);
    expect(world.canUndo()).toBe(false);
    pointer('pointerdown', 300, 420);
    // Not until the stroke is over.
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', 300, 420);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    close();
  });

  it('forgets a stroke that is left halfway, or that was the first of two fingers', async () => {
    const { frame, world, close } = await open();
    frame.choose('camino');
    await frames(2);
    pointer('pointerdown', 300, 420);
    pointer('pointermove', 380, 460);
    await frames(2);
    world.cancel();
    pointer('pointerup', 380, 460);
    expect(world.canUndo()).toBe(false);
    const finger = (type: string, id: number, x: number) =>
      pointer(type, x, 420, { pointerId: id, pointerType: 'touch' });
    finger('pointerdown', 2, 300);
    finger('pointermove', 2, 340);
    await frames(2);
    finger('pointerdown', 3, 500);
    finger('pointermove', 3, 540);
    finger('pointerup', 3, 540);
    finger('pointerup', 2, 340);
    expect(world.canUndo()).toBe(false);
    close();
  });

  it('says what would happen before it does', async () => {
    const { frame, close } = await open();
    frame.choose('tierra');
    await frames(2);
    pointer('pointermove', 300, 420);
    await frames(2);
    const up = frame.label()?.text;
    expect(up).toBeTruthy();
    frame.chooseVariant('tierra', 'bajar');
    await frames(2);
    expect(frame.label()?.text).toBeTruthy();
    expect(frame.label()?.text).not.toBe(up);
    close();
  });
});
