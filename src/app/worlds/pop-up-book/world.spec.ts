import { Frame } from '../../kit/frame';
import type { MountedWorld } from '../../kit/world';
import { popUpBook } from './world';

describe('the page of the book', () => {
  let stage: HTMLElement, frame: Frame, world: MountedWorld;
  const canvas = () => stage.querySelector('canvas')!;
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
  const drag = (...points: (readonly [x: number, y: number])[]) => {
    pointer('pointerdown', ...points[0]);
    for (const p of points.slice(1)) pointer('pointermove', ...p);
    pointer('pointerup', ...points[points.length - 1]);
  };

  beforeEach(async () => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    frame = new Frame(popUpBook);
    world = popUpBook.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    // Until the book has opened.
    await vi.waitFor(
      () => {
        drag([450, 440], [452, 440]);
        expect(world.canUndo()).toBe(true);
      },
      { timeout: 12000, interval: 100 },
    );
    world.undo();
  }, 15000);
  afterEach(() => {
    world.destroy();
    frame.destroy();
    stage.remove();
  });

  it('writes a stroke when the hand lets go, undoes it, and nothing outside of the page', async () => {
    expect(world.canUndo()).toBe(false);
    drag([450, 4], [460, 6]);
    expect(world.canUndo()).toBe(false);
    expect(frame.label()?.bad).toBe(true);
    pointer('pointerdown', 400, 440);
    pointer('pointermove', 500, 440);
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', 500, 440);
    expect(world.canUndo()).toBe(true);
    world.undo();
    expect(world.canUndo()).toBe(false);
  });

  it('forgets a stroke that is left halfway', () => {
    pointer('pointerdown', 400, 440);
    pointer('pointermove', 500, 440);
    world.cancel();
    pointer('pointerup', 500, 440);
    expect(world.canUndo()).toBe(false);
  });

  it('closes and opens with its button, and is written on while it is flat', async () => {
    const button = () => world.action!().icon,
      open = button();
    world.action!().run();
    expect(button()).not.toBe(open);
    // While it moves, nobody opens it again nor writes.
    world.action!().run();
    drag([400, 440], [500, 440]);
    expect(button()).not.toBe(open);
    expect(world.canUndo()).toBe(false);
    await vi.waitFor(
      () => {
        drag([400, 440], [500, 440]);
        expect(world.canUndo()).toBe(true);
      },
      { timeout: 6000, interval: 50 },
    );
    world.action!().run();
    expect(button()).toBe(open);
  }, 15000);
});
