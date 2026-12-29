import { crearPliegos, repartir } from './pliegos';

describe('the sheets', () => {
  it('have a place for each picture, and none is over another', () => {
    const cosas = Array.from({ length: 90 }, (_, k) => ({
        width: 20 + ((k * 37) % 260),
        height: 12 + ((k * 53) % 310),
      })),
      // Wider than a sheet should be.
      ancha = { width: 1500, height: 90 },
      hojas = repartir([...cosas, ancha], (c) => c);
    expect(hojas.length).toBeGreaterThan(1);
    expect(hojas.flatMap(({ sitios }) => sitios.map((s) => s.que)).length).toBe(91);
    expect(new Set(hojas.flatMap(({ sitios }) => sitios.map((s) => s.que))).size).toBe(91);
    for (const { sitios, w, h } of hojas) {
      expect(h).toBeLessThanOrEqual(1024);
      sitios.forEach(({ que: a, x, y }, k) => {
        expect(x + a.width).toBeLessThanOrEqual(w);
        expect(y + a.height).toBeLessThanOrEqual(h);
        for (const { que: b, x: bx, y: by } of sitios.slice(k + 1))
          expect(
            x + a.width <= bx || bx + b.width <= x || y + a.height <= by || by + b.height <= y,
          ).toBe(true);
      });
    }
  });

  it('serve again only when nobody uses any of their pictures', () => {
    const pliegos = crearPliegos(),
      uno = pliegos.nuevo(500, 230);
    pliegos.tomar(uno, 3000);
    pliegos.tomar(uno, 500);
    pliegos.soltar(uno, 3000);
    expect(pliegos.nuevo(500, 230).c).not.toBe(uno.c);
    pliegos.soltar(uno, 500);
    // For something wider it does not serve, and for something a bit smaller, it does.
    expect(pliegos.nuevo(600, 230).c).not.toBe(uno.c);
    expect(pliegos.nuevo(200, 100).c).toBe(uno.c);
    pliegos.vaciar();
    expect(uno.c.width).toBe(0);
  });

  it('do not keep more than six big ones waiting, and give them back', () => {
    const pliegos = crearPliegos(),
      hojas = Array.from({ length: 8 }, () => pliegos.nuevo(1000, 1000)),
      vivas = () => hojas.map((p) => p.c.width > 0);
    for (const p of hojas) {
      pliegos.tomar(p, 800_000);
      pliegos.tomar(p, 100_000);
    }
    expect(pliegos.sobran()).toBe(false);
    for (const p of hojas) pliegos.soltar(p, 800_000);
    expect(pliegos.sobran()).toBe(true);
    for (const p of hojas.slice(0, 7)) pliegos.soltar(p, 100_000);
    expect(vivas()).toEqual([false, true, true, true, true, true, true, true]);
    pliegos.descansar();
    expect(vivas()).toEqual([false, false, false, false, false, false, false, true]);
    pliegos.vaciar();
    expect(vivas()).not.toContain(true);
  });

  it('have the size of something that is bigger than any sheet', () => {
    const pliegos = crearPliegos(),
      { c } = pliegos.nuevo(1500, 90);
    expect([c.width, c.height]).toEqual([1500, 256]);
    pliegos.vaciar();
  });
});
