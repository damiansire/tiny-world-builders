import { Frame } from '../kit/frame';
import type { MountedWorld } from '../kit/world';
import { WORLDS, isWorldLoaded, loadWorld, preloadWorld } from './worlds';

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

describe.each(WORLDS)('$id', ({ load }) => {
  let stage: HTMLElement, frame: Frame | null, mounted: MountedWorld | null;
  beforeEach(() => {
    stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 900px; height: 600px';
    document.body.append(stage);
    frame = mounted = null;
  });
  // Also when it fails: what is left running would make the next world fail.
  afterEach(() => {
    vi.restoreAllMocks();
    mounted?.destroy();
    frame?.destroy();
    stage.remove();
  });

  it('leaves nothing running when it goes', async () => {
    const asks = vi.spyOn(window, 'requestAnimationFrame'),
      listens = vi.spyOn(EventTarget.prototype, 'addEventListener');
    const world = await load();
    frame = new Frame(world);
    mounted = world.mount(frame, stage);
    await wait(120);
    expect(asks).toHaveBeenCalled();
    expect(stage.querySelector('canvas')!.width).toBeGreaterThan(0);
    // What it listens to outside of its own canvas would still be there: it needs a signal that ends it.
    const outside = listens.mock.contexts.flatMap((on, k) => {
      const options = listens.mock.calls[k][2] as AddEventListenerOptions | undefined;
      return on === window || on === document ? [options?.signal] : [];
    });
    mounted.destroy();
    mounted = null;
    for (const signal of outside) expect(signal?.aborted).toBe(true);
    expect(stage.childElementCount).toBe(0);
    await wait(60);
    asks.mockClear();
    await wait(120);
    expect(asks).not.toHaveBeenCalled();
  });
});

describe('loadWorld', () => {
  it('deduplicates loads and returns cached worlds synchronously', async () => {
    const { id } = WORLDS[0];
    await preloadWorld(id);
    expect(isWorldLoaded(id)).toBe(true);
    const first = loadWorld(id);
    expect(first).not.toBeInstanceOf(Promise);
    expect(loadWorld(id)).toBe(first);
  });

  it('rejects unknown worlds and swallows preload errors', async () => {
    await expect(preloadWorld('no-such-world')).resolves.toBeUndefined();
    await expect(loadWorld('no-such-world')).rejects.toThrow('Unknown world: no-such-world');
  });
});
