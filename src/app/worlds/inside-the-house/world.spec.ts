import { Frame } from '../../kit/frame';
import { insideTheHouse } from './world';

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** A house opens as fast as its frames are drawn, and here they are slow. */
const SLOW = { timeout: 20_000 };
const opened = (frame: Frame) =>
  vi.waitFor(() => expect(frame.current()!.drawer).toBeDefined(), SLOW);

describe('the page of the houses', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => stage.remove());

  const canvas = () => stage.querySelectorAll('canvas')[1];
  function pointer(type: string, x: number, y: number, buttons = 0): void {
    const { left, top } = canvas().getBoundingClientRect();
    canvas().dispatchEvent(
      new PointerEvent(type, { clientX: left + x, clientY: top + y, buttons, pointerId: 1, pointerType: 'mouse' }), // prettier-ignore
    );
  }
  function tap(x: number, y: number): void {
    pointer('pointerdown', x, y, 1);
    pointer('pointerup', x, y);
  }

  it('opens a house, puts something in it, undoes it and goes out', SLOW, async () => {
    const frame = new Frame(insideTheHouse),
      world = insideTheHouse.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    await wait(120);
    expect(frame.current()!.variants).toBeUndefined();
    expect(world.exit!.name()).toBeNull();

    tap(450, 380);
    expect(world.exit!.name()).not.toBeNull();
    await opened(frame);
    // Nothing is chosen yet: a tap in the room writes nothing.
    tap(420, 440);
    expect(world.canUndo()).toBe(false);

    // Out of the drawer, the pointer arrives already pressed.
    frame.chooseVariant('mueble', 'cofre');
    pointer('pointermove', 420, 470, 1);
    expect(frame.label()).not.toBeNull();
    pointer('pointermove', 420, 480, 1);
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', 420, 480);
    expect(world.canUndo()).toBe(true);
    expect(frame.variant('mueble')).toBe('');
    world.undo();
    expect(world.canUndo()).toBe(false);

    world.exit!.leave();
    expect(world.exit!.name()).toBeNull();
    await wait(50);
    expect(frame.current()!.drawer).toBeUndefined();
    world.destroy();
    frame.destroy();
  });

  it('lets go of what is in the hand before it closes the house', SLOW, async () => {
    const frame = new Frame(insideTheHouse),
      world = insideTheHouse.mount(frame, stage);
    canvas().setPointerCapture = () => undefined;
    await wait(120);
    tap(450, 380);
    await opened(frame);
    frame.chooseVariant('mueble', 'planta');
    pointer('pointermove', 420, 470, 1);
    world.cancel();
    pointer('pointerup', 420, 470);
    expect(world.canUndo()).toBe(false);
    expect(world.exit!.name()).not.toBeNull();
    world.cancel();
    expect(world.exit!.name()).toBeNull();
    world.destroy();
    frame.destroy();
  });
});
