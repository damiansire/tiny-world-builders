import { alturaDelPuente, pisada, tramos } from './camino';
import { partesDeCasa } from './casa';
import { muros } from './huella';
import { crearDado } from './reja';
import { ESTILOS, escribir, HERRAMIENTAS } from './escribir';
import { INICIO, NADA } from './inicio';
import { MAX_NIVEL, MAX_PISOS, PISO, tope } from './mapa';
import { crearMundo, type Mundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';
import { pared } from './paredes';
import { alrededor, celdaEn, celdas, contraria, orden, type Celda } from './tablero';
import type { Dibujo, Lienzo, Mano, Pieza } from './tipos';

type Escribe = Partial<Mano>;
/** A town with nothing but what the test says. */
const pueblo = (que: Readonly<Record<number, Escribe>> = {}): Mundo =>
  crearMundo(celdas.map((c) => ({ ...NADA, ...que[c.id] })));
const casa = (pisos = 1, mas: Escribe = {}): Escribe => ({ que: 'casa', pisos, ...mas }),
  camino: Escribe = { que: 'camino' },
  semilla: Escribe = { semilla: true },
  agua: Escribe = { nivel: 0 };

/** Pieces with somebody at every side, and at every side of those too. */
const entera = (c: Celda) => c.lados.every((j) => j >= 0),
  centro = celdas.find((c) => entera(c) && c.lados.every((j) => entera(celdas[j])))!,
  [N0, N1, N2, N3] = centro.lados,
  yo = centro.id;

/** Any town at all, always the same one for the same number. */
function alAzar(n: number): Mano[] {
  const dado = crearDado(n),
    uno = <T>(l: readonly T[]): T => l[Math.floor(dado() * l.length)];
  return celdas.map(() => {
    const que = uno(['', 'casa', 'casa', 'camino', 'camino'] as const);
    return {
      nivel: uno([0, 1, 1, 1, 1, 2, 2, 3, 5]),
      que,
      estilo: uno(ESTILOS),
      pisos: que === 'casa' ? 1 + Math.floor(dado() * MAX_PISOS) : 0,
      semilla: dado() < 0.4,
    };
  });
}
const MUCHOS = Array.from({ length: 30 }, (_, n) => n + 1);
/** Groups of `todos`: two are together when `junta` says so. */
function grupos<T>(todos: readonly T[], junta: (a: T, b: T) => boolean): T[][] {
  const faltan = new Set(todos),
    out: T[][] = [];
  for (const primero of todos) {
    if (!faltan.delete(primero)) continue;
    const grupo = [primero];
    for (const a of grupo)
      for (const b of faltan) if (junta(a, b) && faltan.delete(b)) grupo.push(b);
    out.push(grupo);
  }
  return out;
}
const contarEntre = (antes: readonly Mano[], despues: Readonly<Record<number, Escribe>>) => {
  const m = crearMundo(antes),
    oidos: Suceso[] = [],
    { comparar } = crearNovedades(m, (que) => !!oidos.push(que));
  for (const [id, que] of Object.entries(despues)) m.manos[+id].update((x) => ({ ...x, ...que }));
  comparar();
  return oidos;
};

describe('the board', () => {
  it('knows who is beside whom, from both sides', () => {
    for (const c of celdas)
      c.lados.forEach((j, k) => {
        if (j < 0) return;
        const otro = contraria(c, k);
        expect(celdas[j].lados[otro]).toBe(c.id);
        expect(celdas[j].v[otro]).toBe(c.v[(k + 1) % 4]);
      });
  });
  it('draws a piece after the ones that are behind it', () => {
    expect(new Set(orden).size).toBe(celdas.length);
    for (const c of celdas)
      for (const k of c.frentes)
        if (c.lados[k] >= 0) expect(celdas[c.lados[k]].turno).toBeGreaterThan(c.turno);
  });
});

describe('the rules, whatever is written', () => {
  it('never go around in circles, and the order of writing does not matter', () => {
    for (const n of MUCHOS) {
      const escrito = alAzar(n),
        derecho = crearMundo(escrito),
        alReves = pueblo();
      // It looks at the town in the middle: what was computed then cannot stay.
      for (let id = celdas.length - 1; id >= 0; id--) {
        alReves.manos[id].set(escrito[id]);
        if (id % 40 === 0) alReves.dibujos();
      }
      expect(alReves.dibujos().map((d) => d.clave)).toEqual(derecho.dibujos().map((d) => d.clave));
      expect(alReves.guirnaldas()).toEqual(derecho.guirnaldas());
    }
  });

  it('say the same thing at both sides of a wall', () => {
    for (const n of MUCHOS)
      for (const p of crearMundo(alAzar(n)).piezas)
        p.lados.forEach((v, k) => {
          if (!v) return;
          const a = p.techo()[k],
            b = v.techo()[contraria(p.c, k)];
          expect(a === 1).toBe(b === 1);
          if (a === 2) expect(b).toBe(3);
          expect(a === 0).toBe(!p.volumen() || !v.volumen());
        });
  });

  it('take a path to a door, and only to the wall that has it', () => {
    for (const n of MUCHOS)
      for (const p of crearMundo(alAzar(n)).piezas)
        p.lados.forEach((v, k) => {
          if (!p.casa() || !v?.camino()) return;
          expect(v.conecta().includes(contraria(p.c, k))).toBe(p.puerta() === k);
        });
  });

  it('put no door, balcony or path against a wall or inside of a hill', () => {
    for (const n of MUCHOS)
      for (const p of crearMundo(alAzar(n)).piezas)
        for (const k of [p.puerta(), ...p.dibujo().balcones]) {
          if (k < 0) continue;
          expect(p.lados[k]?.volumen() ?? null).toBeNull();
          expect(p.lados[k]?.suela() ?? 0).toBeLessThanOrEqual(p.suela());
        }
  });

  it('put steps only on the lower side, as high as the other one is', () => {
    for (const n of MUCHOS)
      for (const p of crearMundo(alAzar(n)).piezas)
        for (const [k, sube] of p.dibujo().escaleras) {
          const v = p.lados[k]!;
          expect(sube).toBe(v.suela() - p.suela());
          expect(sube).toBeGreaterThan(0);
          expect(v.dibujo().escaleras.some(([j]) => j === contraria(p.c, k))).toBe(false);
        }
  });

  it('leave no roof without somebody at home, and no two chimneys together', () => {
    for (const n of MUCHOS) {
      const m = crearMundo(alAzar(n)),
        casas = m.piezas.filter((p) => p.casa()),
        unTecho = (a: Pieza, b: Pieza) => a.lados.some((v, k) => v === b && a.techo()[k] === 1);
      for (const techo of grupos(casas, unTecho)) {
        const conChimenea = techo.filter((p) => p.chimenea());
        expect(conChimenea.length + techo.filter((p) => p.torre()).length).toBeGreaterThan(0);
        for (const a of conChimenea)
          for (const b of conChimenea) expect(a !== b && unTecho(a, b)).toBe(false);
      }
    }
  });

  it('put one fountain in a square, drawn by one piece', () => {
    for (const n of MUCHOS) {
      const m = crearMundo(alAzar(n).map((x) => (x.que === 'casa' ? { ...x, ...camino } : x))),
        en = (de: 'plaza' | 'fuentes') =>
          m.piezas.flatMap((p) => p.dibujo()[de].map((k) => p.c.v[k])),
        juntas = (a: number, b: number) => alrededor[a].some((id) => alrededor[b].includes(id)),
        plazas = grupos([...new Set(en('plaza'))], juntas),
        fuentes = en('fuentes');
      expect(new Set(fuentes).size).toBe(fuentes.length);
      for (const plaza of plazas) expect(plaza.some((v) => fuentes.includes(v))).toBe(true);
      for (const a of fuentes) for (const b of fuentes) expect(a !== b && juntas(a, b)).toBe(false);
    }
  });

  it('change nothing far away: those pieces are the very same object', () => {
    const m = crearMundo(),
      antes = m.dibujos(),
      lejos = (a: Celda) => Math.hypot(a.x - centro.x, a.y - centro.y) > 700;
    m.manos[yo].update((x) => ({ ...x, ...casa(6) }));
    const cambian = m.dibujos().filter((d, i) => d !== antes[i]);
    expect(cambian.length).toBeGreaterThan(1);
    celdas.filter(lejos).forEach((c) => expect(m.dibujos()[c.id]).toBe(antes[c.id]));
  });

  it('are the same ones in the rehearsal: what it shows is what is going to be', () => {
    for (const n of MUCHOS) {
      const m = crearMundo(alAzar(n)),
        dado = crearDado(n * 7),
        id = Math.floor(dado() * celdas.length);
      for (const que of HERRAMIENTAS) {
        const seria = escribir(m.manos[id](), que, 'hongo');
        if (!seria || !('mano' in seria)) continue;
        const antes = m.dibujos();
        m.idea.set({ id, mano: seria.mano });
        const pensado = m.ensayo.dibujos().map((d) => d.clave);
        // Thinking changes nothing.
        expect(m.dibujos()).toBe(antes);
        m.manos[id].set(seria.mano);
        m.idea.set(null);
        expect(m.dibujos().map((d) => d.clave)).toEqual(pensado);
      }
    }
  });
});

describe('houses', () => {
  it('that touch are under one roof, if they are as high and of one kind', () => {
    const lado = (a: Escribe, b: Escribe) => pueblo({ [yo]: a, [N0]: b }).piezas[yo].techo()[0];
    expect(lado(casa(2), casa(2))).toBe(1);
    expect(lado(casa(1), casa(2))).toBe(2);
    expect(lado(casa(2), casa(1))).toBe(3);
    expect(lado(casa(2), casa(2, { estilo: 'hongo' }))).toBe(3);
    expect(lado(casa(2), casa(2, { nivel: 2 }))).toBe(2);
    expect(lado(casa(2), {})).toBe(0);
  });

  it('are towers when they stand out, hills and arches included', () => {
    const esTorre = (que: Record<number, Escribe>) => pueblo(que).piezas[yo].torre();
    expect(esTorre({ [yo]: casa(2) })).toBe(false);
    expect(esTorre({ [yo]: casa(3) })).toBe(true);
    expect(esTorre({ [yo]: casa(3), [N0]: casa(1) })).toBe(true);
    expect(esTorre({ [yo]: casa(3), [N0]: casa(2) })).toBe(false);
    // A house of one floor, but on a mountain.
    expect(esTorre({ [yo]: casa(3), [N0]: casa(1, { nivel: 4 }) })).toBe(false);
    // Beside it there is a path, with rooms over it that are nearly as high.
    const bajo = celdas[N0].lados[(contraria(centro, 0) + 2) % 4],
      arco = pueblo({ [yo]: casa(4), [N0]: camino, [bajo]: casa(3) });
    expect(arco.piezas[N0].volumen()).toMatchObject({ base: 1, pisos: 3 });
    expect(arco.piezas[yo].torre()).toBe(false);
  });

  it('open the door to a path before anything else, and to nobody when it is buried', () => {
    const k = centro.frentes.at(-1)!,
      puerta = (que: Record<number, Escribe>) =>
        pueblo({ [yo]: casa(), ...que }).piezas[yo].puerta();
    expect(puerta({})).toBe(centro.frentes[0]);
    expect(puerta({ [centro.lados[k]]: camino })).toBe(k);
    expect(puerta({ [centro.lados[k]]: { ...camino, nivel: 3 } })).not.toBe(k);
    expect(
      puerta(Object.fromEntries(centro.frentes.map((f) => [centro.lados[f], { nivel: 2 }]))),
    ).toBe(-1);
  });

  it('have a balcony from the second floor, if there is something to look at', () => {
    const k = centro.frentes[0],
      balcones = (pisos: number, frente: Escribe) =>
        pueblo({ [yo]: casa(pisos), [centro.lados[k]]: frente }).piezas[yo].dibujo().balcones;
    expect(balcones(1, agua)).toEqual([]);
    expect(balcones(2, agua)).toEqual([k]);
    expect(balcones(2, camino)).toEqual([k]);
    expect(balcones(2, {})).toEqual([]);
  });

  it('open a door or a balcony only where it is seen', () => {
    const { manos, piezas } = pueblo(),
      g = new OffscreenCanvas(1, 1).getContext('2d') as unknown as Lienzo;
    let colores: unknown[] = [];
    vi.spyOn(g, 'fill').mockImplementation(() => void colores.push(g.fillStyle));
    /** What that wall is painted with. */
    const pintada = (c: Celda, d: Dibujo, k: number, piso: number): unknown[] => {
      colores = [];
      pared(
        c,
        d,
        muros(c, d).find((m) => m.lado === k)!,
        piso,
        0,
      ).dibujar(g);
      return colores;
    };
    for (const { c, dibujo } of piezas) {
      manos[c.id].set({ ...NADA, que: 'casa', pisos: 2 });
      for (const j of c.lados) {
        if (j < 0) continue;
        manos[j].set({ ...NADA, que: 'camino' });
        const d = dibujo(),
          ciega = { ...d, puerta: -1, balcones: [] };
        expect(pintada(c, d, d.puerta, 0), `${c.id}`).not.toEqual(pintada(c, ciega, d.puerta, 0));
        for (const k of d.balcones)
          expect(pintada(c, d, k, 1), `${c.id}`).not.toEqual(pintada(c, ciega, k, 1));
        manos[j].set(NADA);
      }
      manos[c.id].set(NADA);
    }
  });

  it('have the balcony that is told, also on the narrowest wall', () => {
    const { manos, piezas } = pueblo();
    for (const { c, dibujo } of piezas) {
      manos[c.id].update((m) => ({ ...m, ...casa(2) }));
      const partes = (balcones: readonly number[]) =>
        partesDeCasa(c, { ...dibujo(), balcones }).partes.length;
      expect(partes(c.frentes) - partes([]), `${c.id}`).toBe(c.frentes.length);
      manos[c.id].set(NADA);
    }
  });

  it('close a courtyard, also the ones that stand on the water', () => {
    const vuelta = (que: Escribe) => ({ [N0]: casa(), [N1]: casa(), [N2]: casa(), [N3]: que }),
      patio = (que: Record<number, Escribe>) => pueblo(que).piezas[yo].patio();
    expect(patio(vuelta(casa()))).toBe(true);
    expect(patio(vuelta(casa(1, agua)))).toBe(true);
    expect(patio(vuelta({}))).toBe(false);
    expect(patio(vuelta(camino))).toBe(false);
    expect(patio({ ...vuelta(casa()), [yo]: agua })).toBe(false);
    // Nobody sows it, and it has its garden.
    expect(pueblo(vuelta(casa())).piezas[yo].dibujo().brota).toBe('jardin');
  });

  it('tie a rope from tower to tower, the nearest first, two in each at most', () => {
    const m = pueblo(
      Object.fromEntries(celdas.filter((c) => c.id % 9 === 0).map((c) => [c.id, casa(5)])),
    );
    const cuerdas = m.guirnaldas().flat();
    expect(cuerdas.length).toBeGreaterThan(4);
    for (const id of cuerdas) {
      expect(m.piezas[id].torre()).toBe(true);
      expect(cuerdas.filter((j) => j === id).length).toBeLessThan(3);
    }
  });
});

describe('paths', () => {
  it('between two houses have as many rooms above as the lower one', () => {
    const arco = (a: Escribe, b: Escribe, medio: Escribe = camino) =>
      pueblo({ [N0]: a, [N2]: b, [yo]: medio }).piezas[yo];
    expect(arco(casa(3), casa(2)).volumen()).toMatchObject({ base: 1, pisos: 2 });
    expect(arco(casa(3), casa(1)).volumen()).toBeNull();
    expect(arco(casa(3), casa(1)).arco()).toMatchObject({ pisos: 1 });
    expect(arco(casa(2), casa(2, { nivel: 2 })).arco()).toBeNull();
    // The room copies the house at its side, and they are one roof.
    const { volumen, techo } = arco(casa(2, { estilo: 'taller' }), casa(2));
    expect(volumen()!.estilo).toBe('taller');
    expect(techo()[0]).toBe(1);
  });

  it('are a pier with one end, a bridge with two, and go up from the boards', () => {
    const puente = (que: Record<number, Escribe>) =>
      pueblo({ [yo]: { ...camino, ...agua }, ...que }).piezas[yo].dibujo();
    expect(puente({ [N0]: camino })).toMatchObject({ puente: true, muelle: true });
    expect(puente({ [N0]: camino, [N2]: camino }).muelle).toBe(false);
    // The boards are as high as the meadow: from there to the first hill there is one step of ground.
    const alta = pueblo({ [N0]: { ...camino, nivel: 2 } }).piezas[N0].suela();
    expect(puente({ [N0]: { ...camino, nivel: 2 } }).escaleras).toEqual([
      [0, alta - pueblo().piezas[yo].suela()],
    ]);
  });

  it('go on over the water at one height, for the boards and for the feet, also with steps or in a crossing', () => {
    const rio = { ...camino, ...agua },
      loma = { ...camino, nivel: 2 },
      pueblos = [
        pueblo({ [yo]: rio, [N0]: rio, [N2]: loma }),
        pueblo({ [yo]: rio, [N0]: loma, [N2]: rio }),
        pueblo({ [yo]: rio, [N0]: rio, [N1]: rio, [N2]: camino }),
        pueblo({ [yo]: rio, [N0]: rio }),
        ...MUCHOS.map((n) => crearMundo(alAzar(n))),
      ];
    /** At side `k`: how high the boards are drawn, and where somebody that comes in by there has the feet. */
    const llega = (p: Pieza, k: number): [tablas: number, pies: number] => {
      const d = p.dibujo(),
        i = d.conecta.indexOf(k),
        largo = tramos(p.c, d).length === 1 && !d.muelle;
      return [alturaDelPuente(d, largo ? i : 1, largo ? 0 : i), pisada(p.c, d, k, -1, 0)[2]];
    };
    let juntos = 0;
    for (const { piezas } of pueblos)
      for (const p of piezas)
        for (const k of p.puente() ? p.conecta() : []) {
          const v = p.lados[k]!;
          if (!v.puente()) continue;
          juntos++;
          const alturas = [...llega(p, k), ...llega(v, contraria(p.c, k))];
          for (const h of alturas) expect(h).toBeCloseTo(alturas[0]);
        }
    expect(juntos).toBeGreaterThan(20);
  });

  it('have boards to stand on with nobody beside them', () => {
    const { manos, piezas } = pueblo();
    for (const { c, dibujo } of piezas) {
      manos[c.id].set({ ...NADA, ...camino, nivel: 0 });
      const [l] = tramos(c, dibujo()),
        [[ax, ay], [bx, by]] = [l[0], l.at(-1)!];
      expect(Math.hypot(bx - ax, by - ay)).toBeGreaterThan(30);
      for (const p of l) expect(celdaEn(...p)?.id).toBe(c.id);
      manos[c.id].set(NADA);
    }
  });

  it('have a lamp at the end, and a square where four of them meet', () => {
    const m = pueblo({ [yo]: camino, [N0]: camino });
    expect(m.piezas[yo].dibujo().farol).toBe(true);
    const k = centro.v.findIndex((v) => alrededor[v].length === 4),
      v = centro.v[k],
      plaza = pueblo(Object.fromEntries(alrededor[v].map((id) => [id, camino])));
    expect(plaza.piezas[yo].dibujo().plaza).toEqual([k]);
    expect(alrededor[v].flatMap((id) => plaza.piezas[id].dibujo().fuentes).length).toBe(1);
  });
});

describe('seeds and water', () => {
  it('grow what the place says', () => {
    const brota = (que: Escribe, cerca: Record<number, Escribe> = {}) =>
      pueblo({ [yo]: { ...semilla, ...que }, ...cerca }).piezas[yo].dibujo().brota;
    expect(brota(casa())).toBe('enredadera');
    expect(brota(camino)).toBe('macetas');
    expect(brota(agua)).toBe('juncos');
    expect(brota(agua, { [N0]: agua, [N1]: agua, [N2]: agua })).toBe('nenufares');
    // On a bridge nothing hangs in the air: it grows from the water.
    expect(brota({ ...camino, ...agua }, { [N0]: agua, [N1]: agua, [N2]: agua })).toBe('juncos');
    expect(brota({ nivel: 3 })).toBe('pinos');
    expect(brota({}, { [N0]: agua, [N1]: casa() })).toBe('sauce');
    expect(brota({}, { [N1]: casa() })).toBe('huerto');
    expect(brota({}, { [N0]: semilla, [N1]: semilla })).toBe('bosque');
    expect(['cerezo', 'manzano']).toContain(brota({}));
    expect(pueblo().piezas[yo].dibujo().brota).toBe('');
  });

  it('fall from a mountain, and out of the planet', () => {
    const k = centro.fondos[0],
      baja = (nivel: number) =>
        pueblo({ [yo]: agua, [centro.lados[k]]: { nivel } }).piezas[yo].dibujo().cascada;
    expect(baja(2)).toEqual([]);
    expect(baja(4)).toEqual([[k, 4]]);
    const orilla = celdas.find((c) => c.frentes.some((f) => c.lados[f] < 0))!;
    expect(pueblo({ [orilla.id]: agua }).piezas[orilla.id].dibujo().alVacio.length).toBeGreaterThan(
      0,
    );
    expect(pueblo({ [yo]: agua }).piezas[yo].dibujo().alVacio).toEqual([]);
  });
});

describe('the hand', () => {
  const de = (que: Escribe): Mano => ({ ...NADA, ...que });
  it('writes one thing, and says why when it cannot', () => {
    expect(escribir(de({}), 'casa', 'hongo')).toEqual({ mano: de(casa(1, { estilo: 'hongo' })) });
    // One more floor does not change the kind of the house.
    expect(escribir(de(casa(2)), 'casa', 'hongo')).toEqual({ mano: de(casa(3)) });
    expect(escribir(de(casa(MAX_PISOS)), 'casa', 'gema')).toHaveProperty('no');
    expect(escribir(de(camino), 'casa', 'gema')).toHaveProperty('no');
    expect(escribir(de(casa()), 'camino', '')).toHaveProperty('no');
    expect(escribir(de(camino), 'camino', '')).toBeNull();
    expect(escribir(de({ nivel: MAX_NIVEL }), 'tierra', 'sube')).toHaveProperty('no');
    expect(escribir(de(agua), 'tierra', 'baja')).toHaveProperty('no');
    for (const que of HERRAMIENTAS)
      expect(escribir(de({ que: 'obra' }), que, '')).toHaveProperty('no');
  });
  it('erases from the top, one thing at a time', () => {
    let m = de(casa(2, semilla)),
      veces = 0;
    for (;;) {
      const e = escribir(m, 'borrar', '');
      if (!e || !('mano' in e)) break;
      m = e.mano;
      veces++;
    }
    expect(veces).toBe(2);
    expect(m).toEqual(NADA);
  });
  it('goes back to exactly what was written', () => {
    const m = crearMundo(),
      antes = m.foto(),
      dibujos = m.dibujos().map((d) => d.clave);
    for (const c of celdas) m.manos[c.id].update((x) => ({ ...x, ...casa(1 + (c.id % 6)) }));
    m.volver(antes);
    expect(m.foto()).toEqual(INICIO);
    expect(m.dibujos().map((d) => d.clave)).toEqual(dibujos);
  });
});

describe('the notices', () => {
  const nada = celdas.map(() => NADA);
  it('tell what appeared, once, and nothing when it goes back', () => {
    expect(contarEntre(nada, { [yo]: casa(3) })).toEqual(['torre']);
    expect(contarEntre(nada, { [yo]: casa(), [N0]: casa() })).toContain('techo');
    expect(contarEntre(nada, { [yo]: { ...camino, ...agua } })).toContain('muelle');
    expect(contarEntre(nada, { [yo]: casa(1, agua) })).toContain('palafito');
    const m = crearMundo(nada),
      oidos: Suceso[] = [],
      { comparar } = crearNovedades(m, (que) => !!oidos.push(que));
    m.manos[yo].set({ ...NADA, ...casa(3) });
    comparar(true);
    comparar();
    expect(oidos).toEqual([]);
  });
  it('tell of a door only when it moves to look at a path', () => {
    const k = centro.frentes.at(-1)!,
      conCasa = nada.map((m, id) => (id === yo ? { ...m, ...casa() } : m));
    expect(contarEntre(conCasa, { [centro.lados[k]]: camino })).toContain('puerta');
    expect(contarEntre(nada, { [yo]: casa() })).not.toContain('puerta');
  });
});

describe('the town at the beginning', () => {
  it('has a bit of everything', () => {
    const d = crearMundo().dibujos(),
      hay = (si: (x: (typeof d)[number]) => boolean) => d.filter(si).length;
    expect(hay((x) => x.torre)).toBeGreaterThan(1);
    expect(hay((x) => x.patio)).toBeGreaterThan(0);
    expect(hay((x) => x.cascada.length > 0)).toBeGreaterThan(1);
    expect(hay((x) => x.alVacio.length > 0)).toBeGreaterThan(0);
    expect(hay((x) => x.fuentes.length > 0)).toBeGreaterThan(0);
    expect(hay((x) => !!x.arco)).toBeGreaterThan(0);
    expect(hay((x) => x.puente && !x.muelle)).toBeGreaterThan(0);
    expect(crearMundo().guirnaldas().length).toBeGreaterThan(0);
  });
  it('gets as high as its floors', () => {
    const { volumen } = pueblo({ [yo]: casa(2) }).piezas[yo];
    expect(tope(volumen()!) - pueblo({ [yo]: casa(1) }).piezas[yo].suela()).toBe(2 * PISO);
  });
});
