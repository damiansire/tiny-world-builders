import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialControl } from './dial';
import { FACE, onArc, type Dial } from './world';

describe('the dial', () => {
  const value = signal(50),
    running = signal(false);
  const dial = {
    names: { dial: 'Tide', run: 'Let it move', stop: 'Stop it' },
    min: 0,
    max: 100,
    step: 5,
    value,
    text: signal(['Half', '50 cm'] as const),
    toValue: (place: number) => place * 100,
    set: vi.fn((v: number) => value.set(v)),
    go: vi.fn(),
    running,
    run: vi.fn((yes: boolean) => running.set(yes)),
    paint: vi.fn(() => void value()),
  } satisfies Dial;

  beforeEach(() => {
    value.set(50);
    running.set(false);
    vi.clearAllMocks();
  });
  async function open() {
    const fixture = TestBed.createComponent(DialControl);
    fixture.componentRef.setInput('dial', dial);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement,
      face = host.querySelector('canvas')!;
    // A pointer that no hand moves cannot be captured.
    face.setPointerCapture = () => undefined;
    const pointer = (type: string, place: number, pointerId = 1) => {
      const box = face.getBoundingClientRect(),
        [x, y] = onArc(place);
      face.dispatchEvent(
        new PointerEvent(type, {
          clientX: box.left + (x / FACE.w) * box.width,
          clientY: box.top + (y / FACE.h) * box.height,
          pointerId,
        }),
      );
    };
    return { fixture, host, face, pointer };
  }

  it('says what it is to who does not see it', async () => {
    const { face } = await open();
    expect(face.getAttribute('role')).toBe('slider');
    expect(face.tabIndex).toBe(0);
    expect(face.getAttribute('aria-label')).toBe('Tide');
    expect(face.getAttribute('aria-valuenow')).toBe('50.0');
    expect(face.getAttribute('aria-valuetext')).toBe('Half, 50 cm');
  });

  it('moves with the keys, never past its ends, and keeps them from the world', async () => {
    const { face } = await open(),
      outside = vi.fn();
    document.addEventListener('keydown', outside);
    const press = (key: string) => {
      face.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      return value();
    };
    expect(press('ArrowRight')).toBe(55);
    expect(press('ArrowDown')).toBe(50);
    expect(press('PageUp')).toBe(70);
    expect(press('End')).toBe(100);
    expect(press('ArrowUp')).toBe(100);
    expect(press('Home')).toBe(0);
    expect(outside).not.toHaveBeenCalled();
    // The ones that are not for it go on: Escape, or the number of a tool.
    press('Escape');
    expect(outside).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', outside);
  });

  it('is there at once when it is dragged, and goes there when it is pointed at', async () => {
    const { pointer } = await open();
    pointer('pointermove', 0.9);
    pointer('pointerdown', 0.25);
    pointer('pointerup', 0.25);
    expect(dial.set).not.toHaveBeenCalled();
    expect(dial.go.mock.calls[0][0]).toBeCloseTo(25, 0);
    pointer('pointerdown', 0.25);
    pointer('pointermove', 0.75);
    expect(value()).toBeCloseTo(75, 0);
    pointer('pointerup', 0.75);
    expect(dial.go).toHaveBeenCalledTimes(1);
    pointer('pointerdown', 0.5);
    pointer('lostpointercapture', 0.5);
    pointer('pointermove', 0.1);
    expect(value()).toBeCloseTo(75, 0);
  });

  it('is in one finger, whatever another one does', async () => {
    const { pointer } = await open();
    pointer('pointerdown', 0.5);
    pointer('pointermove', 0.7);
    pointer('pointerdown', 0.1, 2);
    pointer('pointermove', 0.2, 2);
    pointer('pointerup', 0.2, 2);
    pointer('lostpointercapture', 0.2, 2);
    expect(value()).toBeCloseTo(70, 0);
    expect(dial.go).not.toHaveBeenCalled();
    pointer('pointermove', 0.8);
    expect(value()).toBeCloseTo(80, 0);
  });

  it('is painted again when something that it shows changes', async () => {
    const { fixture } = await open(),
      before = dial.paint.mock.calls.length;
    value.set(80);
    await fixture.whenStable();
    expect(dial.paint.mock.calls.length).toBe(before + 1);
  });

  it('is let go and stopped with the same button', async () => {
    const { fixture, host } = await open(),
      button = host.querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Let it move');
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-label')).toBe('Stop it');
    button.click();
    expect(running()).toBe(false);
  });
});
