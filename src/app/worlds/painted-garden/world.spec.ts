import { Frame } from '../../kit/frame';
import { paintedGarden } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });

describe('the page of the garden', () => {
  let stage: HTMLElement;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
  });
  afterEach(() => stage.remove());

  /** From the middle of the canvas: here the lenses are not over it, they are under it. */
  const pointer = (type: string, dx: number, dy: number, pointerType = 'mouse', pointerId = 1) => {
    const canvas = stage.querySelector('canvas')!,
      { left, top } = canvas.getBoundingClientRect();
    // A pointer that no hand moves cannot be captured.
    canvas.setPointerCapture = () => undefined;
    canvas.dispatchEvent(
      new PointerEvent(type, {
        clientX: left + 450 + dx,
        clientY: top + 300 + dy,
        pointerId,
        pointerType,
        buttons: type === 'pointermove' ? 1 : 0,
      }),
    );
  };
  const mount = () => {
    const frame = new Frame(paintedGarden),
      world = paintedGarden.mount(frame, stage);
    return { frame, world, end: () => (world.destroy(), frame.destroy()) };
  };

  it('starts with the open hand, that builds nothing', async () => {
    const { frame, world, end } = mount();
    expect(frame.tool()).toBe('mano');
    await frames(2);
    pointer('pointerdown', 0, 60);
    pointer('pointermove', 80, 90);
    pointer('pointerup', 80, 90);
    pointer('pointerdown', 0, 60);
    pointer('pointerup', 0, 60);
    expect(world.canUndo()).toBe(false);
    end();
  });

  it('pulls the ground and undoes it', async () => {
    const { frame, world, end } = mount();
    frame.choose('tierra');
    await frames(2);
    pointer('pointerdown', 0, 60);
    expect(world.canUndo()).toBe(false);
    pointer('pointermove', 0, 0);
    await frames(2);
    pointer('pointerup', 0, 0);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
    end();
  });

  it('leaves nothing of a pull when another tool is chosen before it ends', async () => {
    const { frame, world, end } = mount();
    frame.choose('tierra');
    await frames(2);
    pointer('pointerdown', 0, 60);
    pointer('pointermove', 0, 0);
    await frames(2);
    frame.choose('camino');
    await frames(2);
    pointer('pointerup', 0, 0);
    expect(world.canUndo()).toBe(false);
    end();
  });

  it('leaves nothing of a pull that a second finger turns into a pinch', async () => {
    const { frame, world, end } = mount();
    frame.choose('tierra');
    await frames(2);
    pointer('pointerdown', 0, 60, 'touch', 1);
    pointer('pointermove', 0, 0, 'touch', 1);
    await frames(2);
    pointer('pointerdown', 100, 60, 'touch', 2);
    pointer('pointermove', 140, 60, 'touch', 2);
    pointer('pointerup', 140, 60, 'touch', 2);
    pointer('pointerup', 0, 0, 'touch', 1);
    expect(world.canUndo()).toBe(false);
    end();
  });
});
