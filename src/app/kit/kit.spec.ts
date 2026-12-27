import { signal } from '@angular/core';
import { Frame } from './frame';
import { NoticeQueue } from './notice-queue';
import { languageFor } from './language';
import { onChange } from './on-change';

const TOOLS = [
  { id: 'a', name: 'A', icon: '', hint: 'hint of a' },
  {
    id: 'b',
    name: 'B',
    icon: '',
    hint: 'hint of b',
    variants: [
      { id: 'x', name: 'X' },
      { id: 'y', name: 'Y' },
    ],
  },
];

describe('the frame', () => {
  it('puts down the tool that is chosen twice, if the world has something for an empty hand', () => {
    const frame = new Frame({ tools: TOOLS, handHint: 'empty' });
    frame.choose('b');
    expect(frame.hint()).toBe('hint of b');
    frame.choose('b');
    expect([frame.tool(), frame.hint()]).toEqual(['', 'empty']);
    const always = new Frame({ tools: TOOLS });
    always.choose('a');
    expect(always.tool()).toBe('a');
  });
  it('remembers the variant of each tool', () => {
    const frame = new Frame({ tools: TOOLS });
    expect(frame.variant('b')).toBe('x');
    frame.chooseVariant('b', 'y');
    expect(frame.variant('b')).toBe('y');
  });
  it('has nothing out of a drawer until somebody takes it', () => {
    const [a, b] = TOOLS,
      frame = new Frame({ tools: [a, { ...b, drawer: () => undefined }] });
    expect(frame.variant('b')).toBe('');
    frame.chooseVariant('b', 'y');
    expect(frame.variant('b')).toBe('y');
    frame.chooseVariant('b', '');
    expect(frame.variant('b')).toBe('');
  });
  it('can change its tools, and keeps the one in the hand if it is still there', () => {
    const [a, b] = TOOLS,
      frame = new Frame({ tools: TOOLS });
    frame.choose('b');
    frame.offer([a, { ...b, hint: 'another hint of b' }]);
    expect([frame.tool(), frame.hint()]).toEqual(['b', 'another hint of b']);
    frame.offer([a]);
    expect([frame.tool(), frame.tools().length]).toEqual(['a', 1]);
  });
  it('keeps a no on the screen for a while, and hides the rest at once', () => {
    vi.useFakeTimers();
    const frame = new Frame({ tools: TOOLS });
    frame.show(1, 2, 'fine');
    frame.hide();
    expect(frame.label()).toBeNull();
    frame.show(1, 2, 'no', true);
    frame.hide();
    expect(frame.label()?.text).toBe('no');
    vi.advanceTimersByTime(2000);
    expect(frame.label()).toBeNull();
    vi.useRealTimers();
  });
});

describe('onChange', () => {
  it('runs once for many changes, and never after it is stopped', async () => {
    const n = signal(0),
      seen: number[] = [];
    const stop = onChange(() => void seen.push(n()));
    n.set(1);
    n.set(2);
    await Promise.resolve();
    expect(seen).toEqual([0, 2]);
    n.set(3);
    stop();
    await Promise.resolve();
    expect(seen).toEqual([0, 2]);
  });
});

describe('the language', () => {
  it('is the first one that the page speaks', () => {
    expect(languageFor(['pt-BR', 'es-UY', 'en'])).toBe('es');
    expect(languageFor(['ja'])).toBe('en');
  });
});

describe('the queue of notices', () => {
  const heard: string[] = [];
  let now = 0;
  const say = (text: string) => ({ text, code: '' });
  const queue = () => {
    heard.length = now = 0;
    return new NoticeQueue(
      { tell: (n) => void heard.push(n.text) },
      { bridge: say('bridge'), plant: say('plant') },
      () => now,
    );
  };

  it('tells each thing once, what says more first, and one at a time', () => {
    const q = queue();
    q.add('plant');
    q.add('bridge');
    q.add('bridge');
    q.advance(true);
    expect(heard).toEqual([]);
    q.advance(false);
    q.advance(false);
    expect(heard).toEqual(['bridge']);
    now = 5;
    q.advance(false);
    q.add('plant');
    now = 20;
    q.advance(false);
    expect(heard).toEqual(['bridge', 'plant']);
  });

  it('says when a notice begins to wait, so that each wait is counted from its own beginning', () => {
    const q = queue();
    expect([q.add('plant'), q.add('plant')]).toEqual([true, false]);
    q.forget();
    expect(q.add('plant')).toBe(true);
    // It waited too long, with a hand that was busy.
    now = 12;
    q.advance(true);
    expect(q.add('plant')).toBe(true);
    q.advance(false);
    expect([heard, q.add('plant')]).toEqual([['plant'], false]);
  });

  it('can tell again what it had no time to tell', () => {
    const q = queue();
    q.add('plant');
    q.forget();
    q.add('bridge');
    now = 30;
    q.advance(false);
    expect(heard).toEqual([]);
    q.add('bridge');
    q.add('plant');
    q.advance(false);
    now = 35;
    q.advance(false);
    expect(heard).toEqual(['bridge', 'plant']);
  });

  it('tells again what nobody could read', () => {
    const q = queue();
    q.add('bridge');
    q.advance(false);
    q.again('bridge');
    now = 5;
    q.advance(false);
    expect(heard).toEqual(['bridge', 'bridge']);
  });

  it('waits only once for its turn, however many times it was covered', () => {
    const q = queue();
    q.add('bridge');
    q.again('bridge');
    q.again('bridge');
    for (now = 0; now < 11; now += 5) q.advance(false);
    expect(heard).toEqual(['bridge']);
  });

  it('forgets only what is not true any more', () => {
    const q = queue();
    q.add('bridge');
    q.add('plant');
    q.forget(({ what }) => what === 'bridge');
    q.advance(false);
    expect(heard).toEqual(['plant']);
  });
});
