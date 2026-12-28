import { Frame } from '../../kit/frame';
import type { MountedWorld } from '../../kit/world';
import { TEXTS } from './texts';
import { curvedSea } from './world';

const frames = (n: number) =>
  new Promise<void>((ok) => {
    const f = (): void => void (n-- > 0 ? requestAnimationFrame(f) : ok());
    f();
  });
/** Open sea in the first view, and how far up the hand goes for one level of land. */
const SEA = [450, 480] as const,
  PULL = 80;

const WAYS = Object.keys(TEXTS.ways);

describe('the page of the sea', () => {
  let stage: HTMLElement, frame: Frame, world: MountedWorld;
  beforeEach(async () => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    frame = new Frame(curvedSea);
    world = curvedSea.mount(frame, stage);
    // A pointer that no hand moves cannot be captured.
    canvas().setPointerCapture = () => undefined;
    await frames(3);
  });
  afterEach(() => {
    world.destroy();
    frame.destroy();
    stage.remove();
  });

  const canvas = () => stage.querySelector('canvas')!;
  function pointer(type: string, x: number, y: number, more: PointerEventInit = {}): void {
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
  }
  async function drag(x: number, y: number, toY: number): Promise<void> {
    pointer('pointerdown', x, y);
    pointer('pointermove', x, toY);
    await frames(2);
  }

  it('pulls land out of the sea, says what it becomes, and undoes it', async () => {
    const [x, y] = SEA;
    expect(canvas().width).toBeGreaterThan(0);
    frame.choose('tierra');
    frame.chooseVariant('tierra', 'levantar');
    await frames(3);
    await drag(x, y, y - PULL);
    expect(frame.label()?.text).toBe(TEXTS.land.becomes[2]);
    expect(world.canUndo()).toBe(false);
    pointer('pointerup', x, y - PULL);
    expect(world.canUndo()).toBe(true);
    // While the ground still settles.
    world.undo();
    expect(world.canUndo()).toBe(false);
    await frames(2);
    world.undo();
    expect(world.canUndo()).toBe(false);
  });

  it.each(WAYS)('forgets a stroke to %s with a second finger, or with Escape', async (way) => {
    const [x, y] = SEA;
    frame.choose('tierra');
    frame.chooseVariant('tierra', way);
    await frames(3);
    await drag(x, y, y - PULL);
    world.cancel();
    expect(frame.tool()).toBe('navegar');
    pointer('pointerup', x, y - PULL);
    expect(world.canUndo()).toBe(false);
    frame.choose('tierra');
    await frames(1);
    const first = { pointerId: 2, pointerType: 'touch' },
      second = { pointerId: 3, pointerType: 'touch' };
    pointer('pointerdown', x, y, first);
    pointer('pointermove', x, y - PULL, first);
    pointer('pointerdown', x + 90, y, second);
    pointer('pointerup', x + 90, y, second);
    pointer('pointerup', x, y - PULL, first);
    expect(world.canUndo()).toBe(false);
  });

  it('has a sea that stays still for who asks for less motion, and fills another size', async () => {
    world.destroy();
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    world = curvedSea.mount(frame, stage);
    const picture = () => canvas().toDataURL();
    // Until the drawings of the buildings have loaded.
    let before = '';
    await vi.waitUntil(async () => {
      const same = before === picture();
      before = picture();
      await frames(20);
      return same;
    }, 8000);
    expect(picture() === before).toBe(true);
    stage.style.width = '500px';
    await frames(3);
    expect(canvas().width).toBe(Math.round(500 * Math.min(2, devicePixelRatio)));
    expect(picture() === before).toBe(false);
    vi.restoreAllMocks();
  });

  it('sails without writing anything', async () => {
    const [x, y] = SEA;
    await drag(x, y, y - PULL);
    await frames(4);
    pointer('pointerup', x, y - PULL);
    world.hold?.(1, -1);
    world.pan?.(15, 0);
    await frames(3);
    expect(world.canUndo()).toBe(false);
  });
});
