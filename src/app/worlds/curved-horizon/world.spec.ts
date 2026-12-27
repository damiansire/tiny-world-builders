import { Frame } from '../../kit/frame';
import { curvedHorizon } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the horizon', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => stage.remove());

  const canvas = () => stage.querySelectorAll('canvas')[3];
  const pointer = (type: string, x: number, y: number) => {
    const { left, top } = canvas().getBoundingClientRect();
    canvas().dispatchEvent(
      new PointerEvent(type, {
        clientX: left + x,
        clientY: top + y,
        pointerId: 1,
        pointerType: 'mouse',
        buttons: type === 'pointerup' ? 0 : 1,
      }),
    );
  };

  it('raises the ground, undoes it, and does nothing in the sky', async () => {
    const frame = new Frame(curvedHorizon),
      world = curvedHorizon.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    await frames(3);
    pointer('pointerdown', 450, 4);
    pointer('pointerup', 450, 4);
    expect(world.canUndo()).toBe(false);
    pointer('pointerdown', 450, 570);
    // Not until the stroke is over.
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', 450, 570);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    world.destroy();
    frame.destroy();
  });

  it('forgets a stroke that is left halfway', async () => {
    const frame = new Frame(curvedHorizon),
      world = curvedHorizon.mount(frame, stage);
    canvas().setPointerCapture = () => undefined;
    await frames(3);
    pointer('pointerdown', 450, 570);
    pointer('pointermove', 600, 570);
    await frames(2);
    world.cancel();
    pointer('pointerup', 600, 570);
    expect(world.canUndo()).toBe(false);
    world.destroy();
    frame.destroy();
  });
});
