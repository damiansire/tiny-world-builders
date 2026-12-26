import { Frame } from '../kit/frame';
import { WORLDS } from './worlds';

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

describe.each(WORLDS)('$id', ({ load }) => {
  it('leaves nothing running when it goes', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    const asks = vi.spyOn(window, 'requestAnimationFrame'),
      listens = vi.spyOn(EventTarget.prototype, 'addEventListener');
    const world = await load(),
      frame = new Frame(world),
      mounted = world.mount(frame, stage);
    await wait(120);
    expect(asks).toHaveBeenCalled();
    expect(stage.querySelector('canvas')!.width).toBeGreaterThan(0);
    // What it listens to outside of its own canvas would still be there.
    const outside = listens.mock.contexts.filter((on, k) => {
      const options = listens.mock.calls[k][2];
      return (on === window || on === document) && !(options as AddEventListenerOptions)?.signal;
    });
    expect(outside).toEqual([]);
    mounted.destroy();
    frame.destroy();
    expect(stage.childElementCount).toBe(0);
    await wait(60);
    asks.mockClear();
    await wait(120);
    expect(asks).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    stage.remove();
  });
});
