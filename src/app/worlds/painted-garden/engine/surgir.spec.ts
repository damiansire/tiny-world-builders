import { crearCosas, type Cosa } from './cosas';
import { crearMundo } from './mundo';
import { crearSurgir } from './surgir';
import { crearTiempos } from './tiempos';
import type { Punto, Trazo } from './tipos';

/** To the north from that far to the south. It goes over the river, that is far from the place that is pulled. */
const alNorte = (desde: number): readonly Punto[] =>
    Array.from({ length: Math.round((desde + 480) / 20) + 1 }, (_, k) => [90, desde - k * 20]),
  HOYO = { x: 90, y: 130, alto: -78 };

/** What appears and what goes away, looked at as the view does. */
function mirando(puntos: readonly Punto[], tierra = [HOYO]) {
  const m = crearMundo({ tierra, camino: [{ id: 1, puntos }], casas: [], semillas: [] }),
    tiempos = crearTiempos(),
    nacer = vi.spyOn(tiempos, 'nacer'),
    nada = (): void => undefined,
    surgir = crearSurgir(
      crearCosas(m),
      tiempos,
      { tarda: () => 1 } as never,
      { hojas: nada, polvo: nada } as never,
      { apartar: nada } as never,
      () => false,
    );
  const puentes = (l: readonly Cosa[]) =>
    l.flatMap((o) =>
      o.tipo === 'puente' && o.parte === 'detras'
        ? [o.y > 0 ? 'hoyo' : o.y > -300 ? 'río' : 'norte']
        : [],
    );
  return {
    m,
    creciendo: () => puentes(surgir.lista().filter((o) => tiempos.crece(o.clave) !== 1)),
    mira() {
      nacer.mockClear();
      tiempos.avanzar(1);
      surgir.mirar();
      return {
        nacen: puentes(nacer.mock.calls.map(([clave]) => surgir.porClave().get(clave)!)),
        van: puentes(surgir.idas().map(({ o }) => o)),
      };
    },
    /** As the eraser leaves it: the pieces with a few points go away, and only the first one keeps its number. */
    borra(sur: number, norte: number): void {
      const [{ puntos, de }] = m.lineas(),
        a = puntos.findIndex(([, y]) => y < sur),
        b = puntos.findIndex(([, y]) => y < norte),
        trozos = [
          { puntos: puntos.slice(0, a), resto: { de, desde: 0 } },
          { puntos: puntos.slice(b), resto: { de, desde: b } },
        ];
      m.camino.set(
        trozos.filter((t) => t.puntos.length >= 6).map((t, k): Trazo => ({ id: 1 + k, ...t })),
      );
    },
  };
}

describe('a bridge that nobody touches', () => {
  it('stays when its path is cut before it', () => {
    const { mira, borra } = mirando(alNorte(330), []);
    borra(100, 60);
    expect(mira()).toEqual({ nacen: [], van: [] });
  });

  it('stays when the one before it is erased, also if nothing is left before', () => {
    for (const desde of [330, 250]) {
      const { mira, borra } = mirando(alNorte(desde));
      borra(230, 0);
      expect(mira()).toEqual({ nacen: [], van: ['hoyo'] });
    }
  });

  it('stays when what cut it comes back with the one that was erased before it', () => {
    const { m, mira, borra } = mirando(alNorte(330)),
      entero = m.camino();
    borra(330, -220);
    mira();
    m.camino.set(entero);
    expect(mira()).toEqual({ nacen: ['hoyo'], van: [] });
  });

  it('is as big as it was when it takes the number of one that is growing', () => {
    const { m, mira, creciendo } = mirando([...alNorte(330)].reverse(), []);
    m.tierra.set([HOYO]);
    mira();
    m.tierra.set([HOYO, { ...HOYO, y: -430 }]);
    expect([mira(), creciendo()]).toEqual([{ nacen: ['norte'], van: [] }, ['norte', 'hoyo']]);
  });

  it('stays while the ground is pulled, and the water comes in before it or under it', () => {
    for (const [y, nacen] of [
      [130, ['hoyo']],
      [-120, []],
    ] as const) {
      const { m, mira } = mirando(alNorte(330), []),
        visto = [];
      for (let alto = -6; alto >= -78; alto -= 6) {
        m.tierra.set([{ x: 90, y, alto }]);
        visto.push(mira());
      }
      expect(visto.flatMap((v) => v.nacen)).toEqual(nacen);
      expect(visto.flatMap((v) => v.van)).toEqual([]);
    }
  });
});
