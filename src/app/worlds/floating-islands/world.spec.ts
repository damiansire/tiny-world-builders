import { Frame } from '../../kit/frame';
import { floatingIslands } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the islands', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => stage.remove());

  const canvas = () => stage.querySelectorAll('canvas')[1];
  const pointer = (type: string, x: number, y: number) => {
    const { left, top } = stage.getBoundingClientRect();
    canvas().dispatchEvent(
      new PointerEvent(type, {
        clientX: left + x,
        clientY: top + y,
        pointerId: 1,
        pointerType: 'mouse',
      }),
    );
  };

  it('draws, takes a gesture and undoes it', async () => {
    const frame = new Frame(floatingIslands),
      world = floatingIslands.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    await frames(3);
    // The hand starts selected; switch to land to make a new island.
    expect(frame.tool()).toBe('mano');
    frame.choose('tierra');
    expect(canvas().width).toBeGreaterThan(0);
    pointer('pointerdown', 100, 560);
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', 100, 560);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    world.destroy();
    frame.destroy();
  });
});
