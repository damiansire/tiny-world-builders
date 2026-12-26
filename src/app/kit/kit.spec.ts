import { signal } from '@angular/core';
import { Frame } from './frame';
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
