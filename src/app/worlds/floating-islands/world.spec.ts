import { Frame } from '../../kit/frame';
import { floatingIslands } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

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
    // In the void: a new island.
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

  it('leaves nothing running when it goes', async () => {
    const asks = vi.spyOn(window, 'requestAnimationFrame');
    const frame = new Frame(floatingIslands),
      world = floatingIslands.mount(frame, stage);
    await frames(4);
    world.destroy();
    frame.destroy();
    expect(stage.childElementCount).toBe(0);
    await wait(60);
    asks.mockClear();
    await wait(120);
    expect(asks).not.toHaveBeenCalled();
    asks.mockRestore();
  });
});
