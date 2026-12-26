import { Frame } from '../../kit/frame';
import type { MountedWorld } from '../../kit/world';
import { isometricVillage } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the village', () => {
  let stage: HTMLElement, frame: Frame, world: MountedWorld;
  beforeEach(async () => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    frame = new Frame(isometricVillage);
    world = isometricVillage.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    await frames(3);
  });
  afterEach(() => {
    world.destroy();
    frame.destroy();
    stage.remove();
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
  const drag = async (from: readonly [number, number], to: readonly [number, number]) => {
    pointer('pointerdown', ...from);
    pointer('pointermove', ...to);
    await frames(2);
    pointer('pointerup', ...to);
  };

  it('only looks around with the empty hand', async () => {
    expect(frame.tool()).toBe('mover');
    await drag([300, 300], [500, 360]);
    expect(world.canUndo()).toBe(false);
  });

  it('digs along a drag, and undoes the whole stroke at once', async () => {
    frame.choose('tierra');
    await frames(2);
    await drag([380, 300], [560, 340]);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
  });

  it('leaves a stroke as it was when it is cancelled, and goes back to the empty hand', async () => {
    frame.choose('tierra');
    await frames(2);
    pointer('pointerdown', 450, 320);
    world.cancel();
    pointer('pointerup', 450, 320);
    expect(world.canUndo()).toBe(false);
    expect(frame.tool()).toBe('mover');
  });

  it('does nothing with the first of two fingers', async () => {
    frame.choose('tierra');
    await frames(2);
    const finger = (id: number) => ({ pointerId: id, pointerType: 'touch' });
    pointer('pointerdown', 400, 300, finger(1));
    pointer('pointerdown', 500, 300, finger(2));
    pointer('pointermove', 560, 340, finger(2));
    await frames(2);
    pointer('pointerup', 560, 340, finger(2));
    pointer('pointermove', 300, 200, finger(1));
    pointer('pointerup', 300, 200, finger(1));
    expect(world.canUndo()).toBe(false);
  });
});
