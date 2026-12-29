import { mapa, type V3 } from './esfera';
import { INICIO, PASO } from './inicio';
import { crearMundo, type Mundo } from './mundo';
import type { Paso } from './tipos';

/** All that stands, without the names: a world that was always there gives its own ones. */
function loQueHay(m: Mundo) {
  const pasos = (ps: readonly Paso[]) => ps.map((q) => q.p),
    { suelo, sobreAgua, escaleras, alturas } = m.tramos();
  return {
    plantas: m.plantas(),
    casas: m.enPie(),
    plazas: m.plazas(),
    suelo: suelo.map(({ nivel, w, pasos: ps }) => ({ nivel, w, ps: pasos(ps) })),
    sobreAgua: sobreAgua.map(({ tipo, h, pasos: ps }) => ({ tipo, h, ps: pasos(ps) })),
    escaleras: escaleras.map(({ p, d, h0, h1 }) => ({ p, d, h0, h1 })),
    alturas: [...alturas],
    detalle: m.detalle(),
  };
}

describe('what remembers what did not change', () => {
  it('has the same as a world that is worked out from nothing', { timeout: 60_000 }, () => {
    const mundo = crearMundo(),
      lugar = mapa([0.2, 0.96, 0.2], [0, 0, 1]);
    let s = 11,
      id = 9000;
    const azar = (): number => (s = (s * 16807) % 2147483647) / 2147483647,
      uno = <T>(de: readonly T[]): T => de[Math.floor(azar() * de.length)],
      comprobar = (): void => expect(loQueHay(mundo)).toEqual(loQueHay(crearMundo(mundo.foto())));
    /**
     * One that leaves from the middle of another one makes a square there, with the next one it has four arms, and the
     * last one goes by and touches nobody.
     */
    function dibujar(): void {
      const { pts } = uno(mundo.camino()),
        { p: junto } = mapa(pts[pts.length >> 1], [0, 1, 0]);
      const rutas = [
        (k: number) => junto(k * 5, k * 12),
        (k: number) => junto(k * -5, k * -12),
        (k: number) => junto(k * PASO - 90, 90),
      ];
      for (const ruta of rutas) {
        const nuevo = { id: ++id, pts: Array.from({ length: 14 }, (_, k) => ruta(k)) };
        mundo.camino.update((l) => [...l, nuevo]);
        comprobar();
      }
    }
    /** One that is cut leaves two. */
    function cortar(): void {
      const t = uno(mundo.camino().filter(({ pts }) => pts.length > 12)),
        k = t.pts.length >> 1;
      const trozos = [
        { ...t, pts: t.pts.slice(0, k - 2) },
        { id: ++id, pts: t.pts.slice(k + 2) },
      ];
      mundo.camino.update((l) => l.flatMap((o) => (o === t ? trozos : [o])));
    }
    comprobar();
    for (let vez = 0; vez < 10; vez++) {
      const { tierra: base, casas, semillas, camino } = mundo.foto(),
        // Beside something that is there: a house, a plant, a path or the shore of another island.
        lugares = [casas, semillas, camino.map((t) => ({ p: uno(t.pts) })), INICIO.tierra],
        { p: cerca } = uno<{ readonly p: V3 }>(lugares[vez % 4]),
        plaza = vez === 6 ? mundo.plazas().at(0) : undefined,
        // Right under a square, once: it goes up with its ground.
        p =
          plaza?.p ??
          (vez % 3
            ? mapa(cerca, [0, 1, 0]).p(azar() * 260 - 130, azar() * 260 - 130)
            : lugar.p(azar() * 900, azar() * 900)),
        baja = vez % 4 === 3;
      id++;
      // The hand pulls, and all of it is looked at on the way.
      for (const alto of baja ? [0.05] : [0.7, 2.9]) {
        mundo.tierra.set([...base, { id, p, r: 120 + azar() * 60, alto, baja }]);
        comprobar();
      }
      if (vez % 5 === 2) mundo.tierra.set(base);
      if (vez % 5 === 3) {
        // One where it fell, and one on some grass.
        const mata = uno(mundo.detalle().filter(({ que }) => que === 'mata'));
        for (const q of [p, mata.p]) mundo.semillas.update((l) => [...l, { id: ++id, p: q }]);
      }
      if (vez % 5 === 4) mundo.casas.update((l) => l.slice(1));
      comprobar();
      if (vez % 3 === 1) dibujar();
      if (vez % 3 === 2) cortar();
      comprobar();
    }
  });

  it('gives the same objects for what is far from the hand', () => {
    const mundo = crearMundo(),
      antes = [mundo.plantas(), mundo.enPie(), mundo.tramos().suelo, mundo.detalle()],
      [lejos] = [...mundo.islas()].sort((a, b) => a.rad - b.rad);
    mundo.tierra.update((l) => [...l, { id: 9999, p: lejos.c, r: 130, alto: 2.9, baja: false }]);
    expect(mundo.islas()).not.toContain(lejos);
    [mundo.plantas(), mundo.enPie(), mundo.tramos().suelo, mundo.detalle()].forEach((ahora, k) => {
      const mismos = new Set<unknown>(antes[k]),
        iguales = (ahora as readonly unknown[]).filter((o) => mismos.has(o)).length;
      expect(iguales / ahora.length).toBeGreaterThan(0.6);
    });
  });
});
