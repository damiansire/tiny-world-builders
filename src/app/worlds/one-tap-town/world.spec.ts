import { Frame } from '../../kit/frame';
import { oneTapTown } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the town', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => stage.remove());

  /** The one of the town. The other one is the sky. */
  const canvas = () => stage.querySelectorAll('canvas')[1];
  const pointer = (type: string, x: number, y: number, buttons = 1) => {
    const { left, top } = canvas().getBoundingClientRect();
    canvas().dispatchEvent(
      new PointerEvent(type, {
        clientX: left + x,
        clientY: top + y,
        pointerId: 1,
        pointerType: 'mouse',
        buttons,
      }),
    );
  };
  const mount = async () => {
    const frame = new Frame(oneTapTown),
      world = oneTapTown.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    await frames(3);
    return { frame, world, leave: () => (world.destroy(), frame.destroy()) };
  };

  it('begins with a house in the hand: one tap writes, and undoing takes it back', async () => {
    const { frame, world, leave } = await mount();
    expect(frame.tool()).toBe('casa');
    pointer('pointerdown', 450, 390);
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', 450, 390, 0);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    leave();
  });

  it('is one stroke from the button down to the button up, however many pieces it touches', async () => {
    const { frame, world, leave } = await mount();
    frame.choose('plantar');
    await frames(2);
    pointer('pointerdown', 250, 420);
    pointer('pointermove', 650, 430);
    await frames(2);
    pointer('pointerup', 650, 430, 0);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    leave();
  });

  it('says why it cannot, also when the touch is shorter than a frame', async () => {
    const { frame, leave } = await mount();
    frame.choose('camino');
    await frames(2);
    // In the middle of the workshops at the right there is no room for a path.
    const refused = (x: number, y: number) => {
      pointer('pointerdown', x, y);
      pointer('pointerup', x, y, 0);
      return frame.label()?.bad ?? false;
    };
    const somewhere = [700, 720, 740].some((x) => [300, 320, 340].some((y) => refused(x, y)));
    expect(somewhere).toBe(true);
    leave();
  });

  it('lets go of a stroke without a trace, and ends the one that nobody ended', async () => {
    const { frame, world, leave } = await mount();
    frame.choose('plantar');
    await frames(2);
    pointer('pointerdown', 250, 420);
    pointer('pointermove', 450, 430);
    await frames(2);
    world.cancel();
    pointer('pointerup', 450, 430, 0);
    expect(world.canUndo()).toBe(false);
    pointer('pointerdown', 250, 420);
    pointer('pointermove', 450, 430);
    // The button went up out of the window.
    pointer('pointermove', 460, 430, 0);
    expect(world.canUndo()).toBe(true);
    leave();
  });
});
