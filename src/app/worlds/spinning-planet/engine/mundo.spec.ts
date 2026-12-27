import { signal } from '@angular/core';
import { crearAire } from './aire';
import { crearAngie } from './angie';
import { crearApuntar } from './apuntar';
import { AVISOS } from './avisos';
import { SUR, crearCosas } from './cosas';
import { INICIO } from './inicio';
import { crearOrden } from './orden';
import { crearPaisaje } from './paisaje';
import { crearTapar } from './tapar';
import { crearAndar } from './andar';
import { crearCamara } from './camara';
import { crearGiro } from './giro';
import { PISOS, noCabe } from './herramientas/casa';
import { pisable, rodeo } from './herramientas/camino';
import { cadaTanto, loQueCrece } from './derivar';
import { DE_OBRA, OBRAS, PLAZA, enCelda } from './lugares';
import { CELDAS, R, celda, celdaDe, cercaDe, distancia, vecinas, vueltasDe } from './malla';
import { crearMundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';
import { dibujarPuente, tramosDe } from './puentes';
import { alturaDe } from './relieve';
import { campoDe, region } from './region';
import type { Que } from './tallas';
import { crearTiempos } from './tiempos';
import type { Casa, Celdas, Escrito, TipoDePlanta } from './tipos';
import { crearTrazo } from './trazo';
import { suavizar } from './vias';
import {
  cruz,
  dot,
  ejeAngulo,
  girarQ,
  largo,
  norma,
  por,
  resta,
  suma,
  tangente,
  type V3,
} from './vector';
import { crearVolumen } from './volumen';

/** Flat, dry and empty. */
const LLANO: Escrito = {
  tierra: new Int8Array(CELDAS),
  camino: new Set(),
  casas: [],
  semillas: new Set(),
};
/** Far from what was already built. */
const LEJOS = enCelda(-1000, 0);
/** The cells from one to another, straight. */
function recta(a: number, b: number): number[] {
  const r = [a];
  while (r[r.length - 1] !== b) {
    const [mas] = [...vecinas[r[r.length - 1]]].sort(
      (p, q) => dot(celda[q], celda[b]) - dot(celda[p], celda[b]),
    );
    r.push(mas);
  }
  return r;
}
const alEste = (cuanto: number, norte = 0): number => enCelda(-1000 + cuanto, norte);
/** The ground, with some cells at another level. */
const conNivel = (...que: readonly (readonly [readonly number[], number])[]): Int8Array => {
  const t = new Int8Array(CELDAS);
  for (const [cs, n] of que) for (const c of cs) t[c] = n;
  return t;
};
const casaEn = (c: number, mas: Partial<Casa> = {}): Casa => ({
  id: 1,
  c,
  estilo: 'gema',
  ancho: 104,
  pisos: 1,
  giro: tangente(celda[c], [0.1, -1, 0]),
  ...mas,
});
/** A ring of cells where a plane through the middle cuts the ball. */
function anillo(n: V3): number[] {
  const e = tangente(n, [0.31, 0.9, 0.2]),
    g: V3 = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
  const pts = Array.from({ length: 400 }, (_, k) => {
    const a = (k / 400) * Math.PI * 2;
    return celdaDe(norma(suma(por(e, Math.cos(a)), por(g, Math.sin(a)))));
  });
  return [...new Set(pts)];
}

describe('the planet', () => {
  it('has cells that touch each other all the way round', () => {
    expect(vecinas.filter((v) => v.length === 5).length).toBe(12);
    expect(vecinas.every((v, c) => v.every((x) => vecinas[x].includes(c)))).toBe(true);
    for (let k = 0; k < 200; k++) {
      const d = norma([Math.sin(k * 7), Math.cos(k * 3.1), Math.sin(k * 1.7 + 2)]),
        nearest = celda.reduce((a, p, c) => (dot(p, d) > dot(celda[a], d) ? c : a), 0);
      expect(celdaDe(d)).toBe(nearest);
    }
  });
  it('starts with all that it can do in sight', () => {
    const m = crearMundo();
    expect(m.plantas().length).toBeGreaterThan(100);
    expect(m.vecinos().length).toBeGreaterThan(2);
    expect(m.plazas().length).toBeGreaterThan(0);
    expect(m.puentes().some((p) => !p.muelle)).toBe(true);
    expect(m.escaleras().length).toBeGreaterThan(0);
    expect(m.rios().length).toBeGreaterThan(0);
    expect(m.vuelta()).toBeNull();
    // What was already there stands on dry and even ground, with no house on it.
    for (const { suelo } of OBRAS) {
      expect(new Set(suelo.map((c) => m.tierra()[c])).size).toBe(1);
      expect(suelo.some((c) => m.agua().has(c) || m.casas().some((h) => h.c === c))).toBe(false);
    }
  });
  it('goes back to exactly how it was', () => {
    const m = crearMundo(),
      antes = m.foto();
    m.tierra.set(conNivel([[LEJOS], 3]));
    m.camino.set(new Set([1, 2]));
    m.casas.set([]);
    m.semillas.set(new Set());
    m.volver(antes);
    expect(m.foto()).toEqual(antes);
    expect(m.tierra()).toBe(antes.tierra);
  });
});

describe('the water', () => {
  it('comes in under its level, and melts down from a summit', () => {
    const cerro = [
        [cercaDe(LEJOS, 190), 1],
        [cercaDe(LEJOS, 130), 2],
        [cercaDe(LEJOS, 60), 3],
      ] as const,
      mar = cercaDe(alEste(300), 50),
      m = crearMundo({ ...LLANO, tierra: conNivel(...cerro, [mar, -1]) }),
      [rio] = m.rios(),
      niveles = rio.celdas.map((c) => m.tierra()[c]);
    expect(rio.laguna).toBe(false);
    expect(niveles[niveles.length - 1]).toBe(-1);
    // It never climbs.
    expect(niveles.every((n, i) => !i || n <= niveles[i - 1])).toBe(true);
    expect(mar.every((c) => m.agua().has(c))).toBe(true);
    // With no sea, it ends in a pond.
    m.tierra.set(conNivel(...cerro));
    expect(m.rios()[0].laguna).toBe(true);
    // It goes around a house.
    const medio = m.rios()[0].celdas.find((c) => m.tierra()[c] === 0)!;
    m.casas.set([casaEn(medio)]);
    expect(m.rios()[0].celdas.some((c) => m.solares().has(c))).toBe(false);
  });
  it('puts a peak on each summit, but not on a path', () => {
    const cima = cercaDe(LEJOS, 90),
      m = crearMundo({ ...LLANO, tierra: conNivel([cima, 3]) });
    expect(m.picos().length).toBe(1);
    const { n } = m.picos()[0];
    m.camino.set(new Set([celdaDe(n)]));
    expect(m.picos()[0].n).not.toEqual(n);
    m.camino.set(new Set(cima));
    expect(m.picos().length).toBe(0);
    // A summit around a valley: its middle is not on it.
    const corona = cima.filter((c) => distancia(celda[c], celda[LEJOS]) > 50),
      [pico] = crearMundo({ ...LLANO, tierra: conNivel([corona, 3]) }).picos();
    expect(corona).toContain(celdaDe(pico.n));
  });
});

describe('the paths', () => {
  const via = recta(LEJOS, alEste(420)),
    medio = via.slice(4, 8);

  it('cross the water with a bridge, and end in it with a pier', () => {
    const m = crearMundo({ ...LLANO, camino: new Set(via), tierra: conNivel([medio, -1]) });
    const [puente] = m.puentes();
    expect(m.puentes().length).toBe(1);
    expect(puente.muelle).toBe(false);
    // From shore to shore, one cell after another.
    expect(new Set(puente.celdas)).toEqual(new Set(via.slice(3, 9)));
    expect(puente.celdas.every((c, i) => !i || vecinas[c].includes(puente.celdas[i - 1]))).toBe(
      true,
    );
    m.camino.set(new Set(via.slice(0, 8)));
    expect(m.puentes().map((p) => p.muelle)).toEqual([true]);
    expect(m.puentes()[0].celdas[0]).toBe(via[3]);
    // Of one cell, wherever it is.
    const c = celdaDe([1, 0, 0]),
      solo = crearMundo({ ...LLANO, camino: new Set([c]), tierra: conNivel([[c], -1]) }),
      [{ filas }] = crearPaisaje(solo).puentes();
    expect(dot(filas[0].izq, filas[0].der)).toBeLessThan(0.9999);
  });
  it('have stairs that look down, also where they turn along the wall', () => {
    // Here the path is softened until it touches the wall.
    const [, p, q] = vecinas[1868],
      m = crearMundo({ ...LLANO, tierra: conNivel([[p, q], 1]), camino: new Set([1868, p, q]) }),
      cosas = crearCosas(m, crearPaisaje(m), crearCamara())();
    for (const { que, f } of cosas) if (que === 'escalera') expect(dot(f, f)).toBeCloseTo(1);
  });
  it('have the posts of a bridge in its water, also on the side of a hill', () => {
    const monte = conNivel(
        [cercaDe(LEJOS, 420), 1],
        [cercaDe(LEJOS, 250), 2],
        [cercaDe(LEJOS, 110), 3],
      ),
      camara = crearCamara(),
      ctx = document.createElement('canvas').getContext('2d')!;
    camara.medir(900, 600, 1);
    for (const [vuelta, alto] of [
      [7, 36],
      [4, 74],
    ]) {
      const m = crearMundo({
          ...LLANO,
          tierra: monte,
          camino: new Set(vueltasDe(LEJOS, vuelta)[vuelta]),
        }),
        volumen = crearVolumen(camara),
        alturas: number[] = [],
        [puente] = crearPaisaje(m).puentes(),
        [tramo] = tramosDe(puente);
      expect(m.tierra()[puente.celdas[1]]).toBe(vuelta === 7 ? 1 : 2);
      expect(camara.ver(tramo.n)).toEqual(tramo.n);
      volumen.pararse(ctx, tramo.n, SUR(tramo.n), 0);
      const en: typeof volumen.en = (n, h) => {
        alturas.push(h);
        return volumen.en(n, h);
      };
      dibujarPuente({ ...volumen, en }, camara, tramo, 1);
      expect(Math.min(...alturas)).toBe(alto - 4);
    }
  });
  it('leave round ends to what is painted after a bridge, whole or half built', () => {
    const camara = crearCamara(),
      ctx = document.createElement('canvas').getContext('2d')!,
      m = crearMundo({ ...LLANO, camino: new Set(via), tierra: conNivel([medio, -1]) }),
      volumen = crearVolumen(camara),
      tramos = crearPaisaje(m).puentes().flatMap(tramosDe);
    camara.medir(900, 600, 1);
    expect(tramos.length).toBeGreaterThan(1);
    for (const tramo of tramos)
      for (const crece of [0.5, 1]) {
        volumen.pararse(ctx, tramo.n, SUR(tramo.n), 0);
        dibujarPuente(volumen, camara, tramo, crece);
        expect(ctx.lineCap).toBe('round');
      }
  });
  it('have planks under every cell that is over the water', () => {
    const lago = cercaDe(LEJOS, 330),
      norte = recta(LEJOS, alEste(0, 240)),
      sur = recta(LEJOS, alEste(0, -240)),
      este = recta(LEJOS, alEste(240)),
      casos: readonly (readonly number[])[] = [
        // A cross with no shore, a branch in the middle of a bridge, and a ring.
        [...norte, ...sur, ...este],
        [...recta(alEste(-420), alEste(420)), ...norte],
        vueltasDe(LEJOS, 4)[4],
      ];
    for (const caso of casos) {
      const m = crearMundo({
        ...LLANO,
        camino: new Set(caso),
        tierra: conNivel([lago, -1]),
      });
      const con = new Set(m.puentes().flatMap((p) => p.celdas));
      for (const c of m.camino())
        if (m.agua().has(c)) expect(con.has(c) || vecinas[c].some((v) => con.has(v))).toBe(true);
      const claves = crearPaisaje(m)
        .puentes()
        .map((p) => p.clave);
      expect(new Set(claves).size).toBe(claves.length);
    }
  });
  it('get steps where the level changes, one for each place', () => {
    const m = crearMundo({
      ...LLANO,
      camino: new Set(via),
      tierra: conNivel([cercaDe(via[via.length - 1], 200), 1]),
    });
    const [[baja, alta]] = m.escaleras();
    expect(m.escaleras().length).toBe(1);
    expect(m.tierra()[alta] - m.tierra()[baja]).toBe(1);
    // The steps are where the wall is drawn.
    const pie = crearPaisaje(m).pieDe(baja, alta);
    expect(distancia(pie, celda[baja]) + distancia(pie, celda[alta])).toBeLessThan(
      distancia(celda[baja], celda[alta]) * 1.3,
    );
  });
  it('make a square where they fill a circle', () => {
    const m = crearMundo({ ...LLANO, camino: new Set([LEJOS, ...vecinas[LEJOS]]) });
    expect(m.plazas()).toEqual([LEJOS]);
    m.tierra.set(conNivel([[vecinas[LEJOS][0]], 1]));
    expect(m.plazas()).toEqual([]);
  });
  it('know when they go all the way round', () => {
    const vuelta = anillo(norma([0.4, 0.8, 0.1])),
      m = crearMundo({ ...LLANO, camino: new Set(vuelta) }),
      r = m.vuelta()!;
    expect(r.length).toBeGreaterThan(40);
    expect(r.every((c, i) => vecinas[c].includes(r[(i + 1) % r.length]))).toBe(true);
    // A ring around a hill is not enough, nor one with a gap.
    m.camino.set(new Set(vueltasDe(LEJOS, 5)[5]));
    expect(m.vuelta()).toBeNull();
    const roto = new Set(vuelta);
    for (const c of [vuelta[10], ...vecinas[vuelta[10]]]) roto.delete(c);
    m.camino.set(roto);
    expect(m.vuelta()).toBeNull();
  });
  it('go all the way round however wide they are, and whatever else is built', () => {
    const [x, y, z] = [
        [0.4, 0.8, 0.1],
        [0.8, -0.4, 0.05],
        [0.05, 0.02, 1],
      ].map((n) => norma(n as unknown as V3)),
      /** The cells at some distance from the plane of a circle. */
      banda = (n: V3, d = 0, ancho = 0.045): number[] =>
        celda.flatMap((p, c) => (Math.abs(dot(p, n) - d) < ancho ? [c] : []));
    const casos: Readonly<Record<string, readonly number[]>> = {
      'two cells wide': banda(x, 0, 0.08),
      'five cells wide': banda(x, 0, 0.2),
      'two of them': [...banda(x, 0.28), ...banda(x, -0.28)],
      // Each piece that is left has an eighth of the planet.
      'three that cross': [...banda(x), ...banda(y), ...banda(z)],
      'three wide ones': [x, y, z].flatMap((n) => banda(n, 0, 0.1)),
      'a grid': [x, y, z].flatMap((n) => [-0.6, -0.2, 0.2, 0.6].flatMap((d) => banda(n, d))),
    };
    for (const [nombre, cs] of Object.entries(casos)) {
      const camino = new Set(cs),
        r = crearMundo({ ...LLANO, camino }).vuelta();
      expect([nombre, r === null]).toEqual([nombre, false]);
      expect(r!.every((c, i) => vecinas[c].includes(r![(i + 1) % r!.length]))).toBe(true);
      expect(r!.every((c) => camino.has(c))).toBe(true);
      expect(new Set(r).size).toBe(r!.length);
      // Neither side of it is small.
      const ya = new Set(r),
        cola = [celda.findIndex((_, c) => !ya.has(c))];
      ya.add(cola[0]);
      for (const c of cola)
        for (const v of vecinas[c])
          if (!ya.has(v)) {
            ya.add(v);
            cola.push(v);
          }
      const otra = CELDAS - r!.length - cola.length;
      expect(Math.min(cola.length, otra)).toBeGreaterThan(CELDAS * 0.17);
    }
    for (const corto of [
      banda(x, 0.75),
      [x, y, z].flatMap((n) => banda(n, 0.85)),
      [...celda.keys()],
    ])
      expect(crearMundo({ ...LLANO, camino: new Set(corto) }).vuelta()).toBeNull();
  });
  it('go around a house when the hand goes over it', () => {
    const m = crearMundo({ ...LLANO, casas: [casaEn(LEJOS)] }),
      [a, b] = [alEste(-130), alEste(130)],
      r = rodeo(m, a, b);
    expect(r[r.length - 1]).toBe(b);
    expect([a, ...r].every((c, i, l) => !i || vecinas[c].includes(l[i - 1]))).toBe(true);
    expect(r.some((c) => m.solares().has(c))).toBe(false);
  });
  it('are walked without leaving the ground, the steps or the bridge', () => {
    const m = crearMundo({ ...LLANO, camino: new Set(via), tierra: conNivel([medio, -1]) }),
      andar = crearAndar(m, crearPaisaje(m));
    let antes = andar(via[0], via[1], 0);
    for (let i = 1; i < via.length; i++)
      for (let u = 0; u <= 1; u += 0.1) {
        const p = andar(via[i - 1], via[i], u);
        expect(distancia(p.n, antes.n)).toBeLessThan(14);
        expect(Math.abs(p.h - antes.h)).toBeLessThan(9);
        antes = p;
      }
  });
});

describe('who lives there', () => {
  const via = recta(alEste(-300), alEste(300));

  it('turns round where the path ends, and does not walk backwards', () => {
    const m = crearMundo({ ...LLANO, camino: new Set(via.slice(0, 2)) }),
      angie = crearAngie(m, crearAndar(m, crearPaisaje(m)), () => false);
    let pasos = 0,
      deEspaldas = 0;
    angie.mover(0.016);
    for (let i = 0; i < 3000; i++) {
      const { n } = angie.en;
      angie.mover(0.016);
      const d = resta(angie.en.n, n);
      if (largo(d) < 1e-9) continue;
      pasos++;
      if (dot(d, angie.en.f) < 0) deEspaldas++;
    }
    expect(pasos).toBeGreaterThan(1000);
    expect(deEspaldas / pasos).toBeLessThan(0.3);
    angie.destruir();
  });

  it('looks at the path, and a ship comes when there is room', () => {
    const c = alEste(0, 90),
      m = crearMundo({ ...LLANO, casas: [casaEn(c, { vacia: true })] });
    expect(m.puertas()[0]).toMatchObject({ camino: -1, f: m.casas()[0].giro });
    expect(m.vecinos().length).toBe(0);
    m.camino.set(new Set(via));
    const { camino, f } = m.puertas()[0];
    expect(via).toContain(camino);
    expect(dot(f, celda[camino])).toBeGreaterThan(0);
    m.casas.update(([h]) => [{ ...h, pisos: 2 }]);
    expect(m.vecinos().length).toBe(1);
  });
  it('puts lamps by the path, never in the water, in a yard or on another level', () => {
    const casas = [casaEn(alEste(0, 110))],
      ladera = cercaDe(alEste(0, 200), 185),
      orilla = via.flatMap((c) => vecinas[c]).filter((c) => !via.includes(c));
    for (const tierra of [
      LLANO.tierra,
      conNivel([ladera.filter((c) => !via.includes(c)), 1]),
      conNivel([orilla.filter((c, i) => i % 2 === 0), -1]),
    ]) {
      const m = crearMundo({ ...LLANO, camino: new Set(via), casas, tierra });
      for (const { c, n } of m.faroles()) {
        const pie = celdaDe(n);
        expect(m.solares().has(pie) || m.agua().has(pie)).toBe(false);
        expect(m.tierra()[pie]).toBe(m.tierra()[c]);
      }
    }
    expect(crearMundo({ ...LLANO, camino: new Set(via), casas }).faroles().length).toBeGreaterThan(
      0,
    );
  });
  it('stays where it is when some of it is erased', () => {
    const camino = new Set([...via, ...recta(via[4], alEste(200, -260))]),
      casas = [casaEn(alEste(0, 110)), casaEn(alEste(360, 110), { id: 2 })],
      faroles = (de: Celdas) => cadaTanto(de, casas, new Set(), LLANO.tierra).map(({ c }) => c),
      antes = suavizar(camino),
      lamparas = faroles(camino);
    expect(lamparas.length).toBeGreaterThan(1);
    for (const x of camino) {
      const queda = new Set([...camino].filter((c) => c !== x)),
        lejos = (c: number) => c !== x && !vecinas[x].includes(c),
        ahora = suavizar(queda),
        siguen = faroles(queda);
      expect(
        [...queda].filter((c) => lejos(c) && ahora.get(c)!.some((v, i) => v !== antes.get(c)![i])),
      ).toEqual([]);
      expect(lamparas.filter((c) => lejos(c) && !siguen.includes(c))).toEqual([]);
    }
  });
  it('says why a house does not fit', () => {
    const suelo = [LEJOS, ...vecinas[LEJOS]],
      prueba = (e: Partial<Escrito>) => noCabe(crearMundo({ ...LLANO, ...e }), LEJOS);
    const motivos = [
      prueba({ casas: [casaEn(vecinas[LEJOS][0])] }),
      prueba({ tierra: conNivel([[suelo[1]], -1]) }),
      prueba({ tierra: conNivel([suelo, 3]) }),
      prueba({ tierra: conNivel([[suelo[1]], 1]) }),
      prueba({ camino: new Set([suelo[2]]) }),
      noCabe(crearMundo(LLANO), OBRAS[0].c),
    ];
    expect(motivos.every(Boolean)).toBe(true);
    expect(new Set(motivos).size).toBe(motivos.length);
    expect(prueba({})).toBeUndefined();
  });
});

describe('a seed', () => {
  const crece = (e: Partial<Escrito>, c = LEJOS): TipoDePlanta | null =>
    loQueCrece(c, crearMundo({ ...LLANO, ...e }).sitio());

  it('is what the place says', () => {
    const v = vecinas[LEJOS];
    expect(crece({ tierra: conNivel([[LEJOS], -1]) })).toBe('nenufar');
    expect(crece({ tierra: conNivel([[LEJOS], -2]) })).toBeNull();
    expect(crece({ tierra: conNivel([[LEJOS], 3]) })).toBeNull();
    expect(crece({ camino: new Set([LEJOS]) })).toBeNull();
    expect(crece({ casas: [casaEn(v[0])] })).toBeNull();
    expect(['sauce', 'junco']).toContain(crece({ tierra: conNivel([[v[0]], -1]) }));
    expect(crece({ camino: new Set([v[0]]) })).toBe('flor');
    expect(crece({ tierra: conNivel([[LEJOS, ...v], 1]) })).toBe('pino');
    expect(
      crece({ camino: new Set([v[0], ...vecinas[v[0]]].filter((c) => c !== LEJOS)) }),
    ).not.toBe(null);
    expect(loQueCrece(OBRAS[0].c, crearMundo(LLANO).sitio())).toBeNull();
  });
  it('changes when the place changes, and comes back with it', () => {
    const m = crearMundo({ ...LLANO, semillas: new Set([LEJOS]) }),
      [antes] = m.plantas();
    m.tierra.set(conNivel([[LEJOS], -1]));
    expect(m.plantas()[0].que).toBe('nenufar');
    m.camino.set(new Set([LEJOS]));
    expect(m.plantas()).toEqual([]);
    m.camino.set(new Set());
    m.tierra.set(LLANO.tierra);
    expect(m.plantas()).toEqual([antes]);
  });
  it('leaves no grass where something is', () => {
    const m = crearMundo({ ...LLANO, camino: new Set([LEJOS]), casas: [casaEn(alEste(200))] });
    for (const c of [LEJOS, ...m.solares(), ...DE_OBRA.keys()])
      expect(m.pelado().has(c)).toBe(true);
    expect(m.pelado().has(alEste(100))).toBe(false);
  });
});

describe('how it is seen', () => {
  it('goes round an area with its inside on the left', () => {
    const dentro = new Set(cercaDe(LEJOS, 150)),
      { finos } = region(
        campoDe((c) => (dentro.has(c) ? 1 : 0)),
        0.42,
      );
    expect(finos.length).toBe(1);
    const [an] = finos;
    for (let i = 0; i + 5 < an.length; i += 3) {
      const p: V3 = [an[i], an[i + 1], an[i + 2]],
        q: V3 = [an[i + 3], an[i + 4], an[i + 5]],
        lado = dot(celda[LEJOS], [
          p[1] * q[2] - p[2] * q[1],
          p[2] * q[0] - p[0] * q[2],
          p[0] * q[1] - p[1] * q[0],
        ]);
      expect(lado).toBeGreaterThan(0);
      expect(Math.abs(distancia(p, celda[LEJOS]) - 150)).toBeLessThan(45);
    }
  });
  it('fills an area where it is, from any side of the planet', () => {
    const camara = crearCamara(),
      trazo = crearTrazo(camara),
      ctx = document.createElement('canvas').getContext('2d')!,
      manchas = [LEJOS, alEste(900), alEste(300, 700)].map((c) => new Set(cercaDe(c, 330))),
      casos: ((c: number) => number)[] = [
        (c) => +manchas.some((q) => q.has(c)),
        // Most of the planet, with holes.
        (c) => +!manchas.some((q) => q.has(c)),
        (c) => +(Math.abs(celda[c][1]) < 0.3),
        () => 1,
        () => 0,
      ];
    camara.medir(900, 600, 1);
    for (const [cual, valor] of casos.entries()) {
      const reg = region(campoDe(valor), 0.5);
      for (let k = 0; k < 30; k++) {
        camara.poner(ejeAngulo(celda[(k * 97) % CELDAS], k * 0.7));
        camara.cam.gruesa = k % 2 === 0;
        ctx.beginPath();
        trazo.region(ctx, reg, R);
        for (let c = k; c < CELDAS; c += 29) {
          const [x, y, z] = camara.en(celda[c], 0);
          // Next to the shore or to the rim, a pixel can be on either side.
          if (z < 0.1 || Math.abs(reg.campo[c] - 0.5) < 0.45) continue;
          if (ctx.isPointInPath(x, y) !== reg.campo[c] > 0.5)
            expect.fail(`area ${cual}, view ${k}, cell ${c}`);
        }
      }
    }
  });
  it('turns without a jump when the hand crosses the rim or lets go', () => {
    const camara = crearCamara(),
      giro = crearGiro(camara, () => false);
    camara.medir(900, 600, 1);
    giro.empezar();
    giro.avanzar(3);
    const { cam, bola } = camara;
    // The ball under the hand goes on past the rim, always a little.
    for (let x = 0; x < 900; x += 2) {
      const [a, b] = [bola(x, 300), bola(x + 2, 300)];
      expect(Math.acos(Math.min(1, dot(a, b)))).toBeLessThan(0.03);
    }
    // What the hand took stays under it.
    const n = camara.desver(bola(450, 330));
    giro.agarrar(450, 330);
    giro.llevar(520, 300);
    const [x, y] = camara.en(n, 0);
    expect(Math.hypot(x - 520, y - 300)).toBeLessThan(0.5);
    const antes = cam.q;
    giro.soltar(true);
    giro.avanzar(0.016);
    expect(cam.q).toEqual(antes);
  });
  it('keeps the ground under the pointer when it comes closer', () => {
    const camara = crearCamara(),
      giro = crearGiro(camara, () => false);
    camara.medir(900, 600, 1);
    giro.empezar();
    giro.avanzar(3);
    const n = camara.desver(camara.bola(560, 340)),
      cerca = camara.zoom();
    giro.rueda(560, 340, 0.2);
    for (let k = 0; k < 90; k++) {
      giro.avanzar(0.016);
      const [x, y] = camara.en(n, 0);
      expect(Math.hypot(x - 560, y - 340)).toBeLessThan(1);
    }
    expect(camara.zoom()).toBeCloseTo(cerca + 0.2);
  });
  it('does not turn by itself for who asked for less motion', () => {
    const calma = signal(true),
      camara = crearCamara(),
      giro = crearGiro(camara, calma);
    camara.medir(900, 600, 1);
    giro.empezar();
    giro.avanzar(0.016);
    expect(giro.corre()).toBe(false);
    expect(camara.zoom()).toBeCloseTo(camara.zoomInicial());
  });
  it('has the hills at the height they are drawn', () => {
    const t = conNivel([[LEJOS], 2], [[alEste(200)], -2]);
    expect(alturaDe(t, LEJOS)).toBe(74);
    expect(alturaDe(t, alEste(200))).toBe(0);
    expect(R).toBeGreaterThan(alturaDe(t, LEJOS) * 4);
  });
});

describe('what is told', () => {
  const conAgua = conNivel([cercaDe(LEJOS, 150), -1]),
    largo = recta(alEste(-300), alEste(300));
  /** What a change of the world tells. */
  function cuenta(antes: Partial<Escrito>, despues: Partial<Escrito>): Suceso[] {
    const m = crearMundo({ ...LLANO, ...antes }),
      dichas: Suceso[] = [],
      { comparar } = crearNovedades(m, (que) => dichas.push(que));
    m.volver({ ...m.foto(), ...despues });
    comparar();
    return dichas;
  }

  it('is what was not there', () => {
    expect(cuenta({ tierra: conAgua }, { camino: new Set(largo) })).toContain('puente');
    expect(cuenta({ camino: new Set(largo) }, { tierra: conAgua })).toContain('puente');
    expect(cuenta({}, { tierra: conNivel([cercaDe(LEJOS, 60), 3]) })).toContain('pico');
  });
  it('is not a bridge that was cut in two, nor a summit that grew', () => {
    const conIsla = conAgua.slice();
    for (const c of vueltasDe(LEJOS, 1).flat()) conIsla[c] = 1;
    const camino = new Set(largo),
      hay = crearMundo({ ...LLANO, tierra: conIsla, camino }).puentes().length;
    expect(hay).toBeGreaterThan(crearMundo({ ...LLANO, tierra: conAgua, camino }).puentes().length);
    const cortado = cuenta({ tierra: conAgua, camino }, { tierra: conIsla });
    expect(cortado).not.toContain('puente');
    expect(cortado).not.toContain('muelle');
    // A pier that is left when the shore goes away.
    const lago = conNivel([cercaDe(alEste(150), 330), -1]);
    expect(cuenta({ tierra: conAgua, camino }, { tierra: lago })).not.toContain('muelle');
    for (const r of [80, 130, 200])
      expect(
        cuenta(
          { tierra: conNivel([cercaDe(LEJOS, 60), 3]) },
          { tierra: conNivel([cercaDe(LEJOS, r), 3]) },
        ),
      ).not.toContain('pico');
  });
  it('is why it grew there, only when that is why', () => {
    const semillas = new Set(Array.from({ length: CELDAS }, (_, c) => c)),
      por = ['cerezo', 'manzano', 'pino'],
      casas = [casaEn(LEJOS)],
      plaza = new Set(cercaDe(alEste(400), 70));
    // On a plain with nobody, they grow because they like it there.
    const llano = cuenta({}, { semillas });
    expect(
      crearMundo({ ...LLANO, semillas })
        .plantas()
        .map(({ que }) => que),
    ).toEqual(expect.arrayContaining(por));
    for (const que of por) expect(llano).not.toContain(que);
    expect(cuenta({ casas, camino: plaza }, { semillas })).toEqual(
      expect.arrayContaining(['cerezo', 'manzano']),
    );
    const loma = conNivel([cercaDe(LEJOS, 100), 1]);
    expect(cuenta({ tierra: loma }, { semillas })).toContain('pino');
    // A tree that was already there did not grow because somebody came to live near it.
    const manzanos = new Set(
      crearMundo({ ...LLANO, semillas })
        .plantas()
        .filter(({ que }) => que === 'manzano')
        .map(({ c }) => c),
    );
    expect(cuenta({ semillas: manzanos }, { casas })).not.toContain('manzano');
  });
  it('is a neighbour also when the house was there, empty', () => {
    const vacia = casaEn(LEJOS, { vacia: true });
    expect(cuenta({}, { casas: [vacia] })).not.toContain('vecino');
    expect(cuenta({ casas: [vacia] }, { casas: [{ ...vacia, pisos: 2 }] })).toContain('vecino');
    expect(AVISOS.vecino.text).not.toMatch(/new|nueva/i);
  });
});

describe('the planet as it is found', () => {
  it('has nothing that cannot come back after it is erased', () => {
    const { casas, camino } = INICIO;
    for (const h of casas) {
      const sinElla = crearMundo({ ...INICIO, casas: casas.filter((x) => x !== h) });
      expect([h.id, noCabe(sinElla, h.c)]).toEqual([h.id, undefined]);
    }
    const mundo = crearMundo();
    expect([...camino].filter((c) => !pisable(mundo, c))).toEqual([]);
  });
});

describe('what is far away', () => {
  it('a bridge that goes past the rim is seen as far as it goes', () => {
    const lago = conNivel([cercaDe(LEJOS, 560), -1]),
      camino = new Set(recta(alEste(-620), alEste(620))),
      mundo = crearMundo({ ...LLANO, tierra: lago, camino }),
      camara = crearCamara(),
      paisaje = crearPaisaje(mundo);
    camara.medir(900, 600, 1);
    camara.acercar(0.8);
    const { mirar } = crearOrden(
        crearCosas(mundo, paisaje, camara),
        camara,
        crearTapar(mundo, camara),
      ),
      [{ filas }] = paisaje.puentes();
    expect(filas.length).toBeGreaterThan(80);
    let vistas = 0;
    for (let k = 0; k < 40; k++) {
      // One plank after another goes to the same place of the screen, each time from another side.
      const { p } = filas[k * 2],
        aca: V3 = norma([0, 0.8, 0.6]);
      camara.poner(
        girarQ(
          ejeAngulo(aca, k * 0.7),
          ejeAngulo(norma(cruz(p, aca)), Math.acos(dot(norma(p), aca))),
        ),
      );
      const { delante, atras } = mirar(),
        [aqui, detras] = [delante, atras].map((l) => {
          const estan = new Set<number>();
          for (const { cosa } of l)
            if (cosa?.puente)
              for (let i = cosa.puente.desde; i <= cosa.puente.hasta; i++) estan.add(i);
          return estan;
        });
      filas.forEach(({ p, h }, i) => {
        const [x, y, z] = camara.en(p, h),
          // The ground covers what is painted before it, and it does not cover what is painted after.
          sobreElSuelo = (R + h) * Math.sqrt(1 - z * z) < R;
        if (z < 0 && sobreElSuelo) expect(aqui.has(i)).toBe(false);
        if (z < 0.02 || x < 0 || x > 900 || y < 0 || y > 600) return;
        vistas++;
        expect(aqui.has(i) || (detras.has(i) && !sobreElSuelo)).toBe(true);
      });
    }
    expect(vistas).toBeGreaterThan(200);
  });
  it('a lily is always under the planks of a bridge', () => {
    const lago = conNivel([cercaDe(LEJOS, 300), -1]),
      camino = new Set(recta(alEste(-340), alEste(340))),
      semillas = new Set([...camino].flatMap((c) => vecinas[c]).filter((c) => !camino.has(c))),
      mundo = crearMundo({ ...LLANO, tierra: lago, camino, semillas }),
      camara = crearCamara();
    camara.medir(900, 600, 1);
    const { mirar } = crearOrden(
      crearCosas(mundo, crearPaisaje(mundo), camara),
      camara,
      crearTapar(mundo, camara),
    );
    expect(mundo.plantas().filter(({ que }) => que === 'nenufar').length).toBeGreaterThan(8);
    let bajas = 0;
    for (let k = 0; k < 80; k++) {
      // From the front, and with the bridge along the rim: there its planks are hardly nearer than the middle.
      const aca: V3 = norma([Math.sin(k) * 0.5, k % 2 ? 0.3 : 0.9, k % 2 ? 0.8 : 0.02]);
      camara.poner(
        girarQ(
          ejeAngulo(aca, k * 0.7),
          ejeAngulo(norma(cruz(celda[LEJOS], aca)), Math.acos(dot(celda[LEJOS], aca))),
        ),
      );
      const { delante } = mirar(),
        puente = delante.findIndex(({ cosa }) => cosa?.puente);
      expect(puente).toBeGreaterThan(-1);
      expect(delante.slice(puente).some(({ cosa }) => cosa?.planta === 'nenufar')).toBe(false);
      if (delante[puente].orden < 0) bajas++;
    }
    expect(bajas).toBeGreaterThan(5);
  });
  it('takes what stands right in front only where it is', () => {
    const mundo = crearMundo(INICIO),
      camara = crearCamara(),
      tapar = crearTapar(mundo, camara),
      cosas = crearCosas(mundo, crearPaisaje(mundo), camara),
      { cosa } = crearApuntar(mundo, camara, crearOrden(cosas, camara, tapar)),
      { cam } = camara;
    camara.medir(900, 600, 1);
    camara.poner([0, 0, 0, 1]);
    // The fountain, exactly in the middle.
    expect(camara.ver(PLAZA)).toEqual([0, 0, 1]);
    expect(cosa(cam.cx, cam.cy)?.que).toBe('fuente');
    for (const [x, y] of [
      [3, 3],
      [897, 3],
      [3, 597],
      [897, 597],
    ] as const)
      expect(cosa(x, y)).toBeNull();
  });
  it('the wall of a hill is touched where it is seen', () => {
    const mundo = crearMundo({
        ...LLANO,
        tierra: conNivel([cercaDe(LEJOS, 90), 3], [cercaDe(alEste(300), 80), 2]),
      }),
      camara = crearCamara(),
      tapar = crearTapar(mundo, camara),
      cosas = crearCosas(mundo, crearPaisaje(mundo), camara),
      { suelo } = crearApuntar(mundo, camara, crearOrden(cosas, camara, tapar)),
      { cam } = camara;
    camara.medir(900, 600, 1);
    camara.acercar(0.5);
    let cerros = 0,
      mal = 0;
    for (const z of [0.15, 0.35, 0.6]) {
      const aca: V3 = [0, Math.sqrt(1 - z * z), z];
      camara.poner(ejeAngulo(norma(cruz(celda[LEJOS], aca)), Math.acos(dot(celda[LEJOS], aca))));
      for (let x = 150; x < 900; x += 12)
        for (let y = 10; y < 600; y += 12) {
          // From here towards the planet, until something is higher than the line.
          const X = (x - cam.cx) / cam.E,
            Y = (cam.cy - y) / cam.E;
          let c = -1;
          for (let d = R + 130; d > R * 0.1 && c < 0; d -= 2) {
            const l = Math.hypot(X, Y, d),
              q = celdaDe(camara.desver([X / l, Y / l, d / l]));
            if (l <= R + alturaDe(mundo.tierra(), q)) c = q;
          }
          if (c < 0 || !mundo.tierra()[c]) continue;
          cerros++;
          const p = suelo(x, y);
          if (!p || distancia(celda[p.c], celda[c]) > 60) mal++;
          else expect(p.h).toBe(alturaDe(mundo.tierra(), p.c));
        }
    }
    expect(cerros).toBeGreaterThan(600);
    // Only some points on the very edge.
    expect(mal).toBeLessThan(cerros * 0.02);
  });
  it('a hill hides what is behind it, also far from it when it is next to the rim', () => {
    const camara = crearCamara();
    camara.medir(900, 600, 1);
    // The foot is almost on the rim, and the hill is between it and who looks.
    const pie = LEJOS,
      n = celda[pie];
    const mira = tangente(n, [0.2, 0.4, 1]),
      z = norma(suma(por(n, 0.06), mira)),
      x = norma([z[1], -z[0], 0]),
      y = cruz(z, x);
    [...x, ...y, ...z].forEach((v, i) => (camara.cam.m[i] = v));
    const lejos = (k: number) => celdaDe(norma(suma(n, por(mira, k / R)))),
      tapa = (k: number) =>
        crearTapar(
          crearMundo({ ...LLANO, tierra: conNivel([cercaDe(lejos(k), 80), 3]) }),
          camara,
        ).deLugar(n, pie, 0);
    expect(camara.cerca(n)).toBeCloseTo(0.06, 2);
    for (const k of [100, 200, 300]) expect(tapa(k)).toBe(3);
    expect(tapa(700)).toBe(0);
  });
  it('what moves or shines behind a hill still has its turn', () => {
    const mundo = crearMundo({ ...LLANO, camino: new Set([LEJOS, ...vecinas[LEJOS]]) }),
      camara = crearCamara(),
      tapar = crearTapar(mundo, camara),
      cosas = crearCosas(mundo, crearPaisaje(mundo), camara),
      { mirar } = crearOrden(cosas, camara, tapar),
      n = celda[LEJOS];
    camara.medir(900, 600, 1);
    /** Looks at it there, with a hill in front. Whether it has a turn, and it knows about the hill. */
    const turno = (que: Que, aca: V3): boolean | undefined => {
      camara.poner(ejeAngulo(norma(cruz(n, aca)), Math.acos(dot(n, aca))));
      const hacia = tangente(n, camara.desver([0, 0, 1])),
        cerro = celdaDe(norma(suma(n, por(hacia, 160 / R))));
      mundo.tierra.set(conNivel([cercaDe(cerro, 80), 2]));
      return mirar().delante.find(({ cosa }) => cosa?.que === que)?.tapada;
    };
    const dia = norma([-0.7, 0.6, 0.35]),
      noche = norma([0.75, -0.45, 0.35]);
    expect(turno('fuente', dia)).toBe(true);
    mundo.camino.set(new Set());
    mundo.casas.set([casaEn(LEJOS)]);
    // By day, a house is only a picture in the ground.
    expect(turno('casa', dia)).toBeUndefined();
    expect(
      mirar()
        .tapadas.flat()
        .some(({ cosa }) => cosa?.casa),
    ).toBe(true);
    expect(turno('casa', noche)).toBe(true);
  });
  it('the water behind a hill does not shine on it', () => {
    const camara = crearCamara(),
      lago = cercaDe(LEJOS, 90),
      n = celda[LEJOS],
      aca = norma([-0.7, 0.6, 0.35]),
      brillos = (nivel: number): number => {
        camara.medir(900, 600, 1);
        camara.poner(ejeAngulo(norma(cruz(n, aca)), Math.acos(dot(n, aca))));
        const cerro = celdaDe(norma(suma(n, por(tangente(n, camara.desver([0, 0, 1])), 210 / R)))),
          mundo = crearMundo({
            ...LLANO,
            tierra: conNivel([lago, -1], [cercaDe(cerro, 110), nivel]),
          }),
          ctx = document.createElement('canvas').getContext('2d')!,
          linea = vi.spyOn(ctx, 'lineTo');
        const { brillos } = crearAire(
          mundo,
          camara,
          crearVolumen(camara),
          crearTapar(mundo, camara),
        );
        for (let t = 0; t < 6; t++) brillos(ctx, t);
        return linea.mock.calls.length;
      };
    expect(brillos(0)).toBeGreaterThan(5);
    expect(brillos(3)).toBe(0);
  });
  it('the tallest house has all of its roof before it is a picture', () => {
    const casa = casaEn(LEJOS, { pisos: PISOS }),
      mundo = crearMundo({ ...LLANO, casas: [] }),
      camara = crearCamara(),
      volumen = crearVolumen(camara),
      cosas = crearCosas(mundo, crearPaisaje(mundo), camara),
      tiempos = crearTiempos(() => false),
      ctx = document.createElement('canvas').getContext('2d')!;
    ctx.canvas.width = ctx.canvas.height = 500;
    camara.medir(500, 500, 1);
    camara.poner(
      ejeAngulo(
        norma(cruz(celda[LEJOS], [0, 0.6, 0.8])),
        Math.acos(dot(celda[LEJOS], [0, 0.6, 0.8])),
      ),
    );
    mundo.casas.set([casa]);
    const suya = cosas().find((c) => c.casa)!,
      dibujo = (edad: number): string => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 500, 500);
        volumen.pararse(ctx, suya.n, suya.f, suya.h);
        suya.pintar(volumen, 0, edad);
        return ctx.canvas.toDataURL();
      };
    tiempos.mirar([suya]);
    while (!tiempos.quieta(suya)) tiempos.avanzar(1 / 120);
    expect(dibujo(1)).not.toBe(dibujo(Infinity));
    expect(dibujo(tiempos.edad(suya.clave))).toBe(dibujo(Infinity));
  });
  it('what is behind a hill does not get dark twice', () => {
    const camara = crearCamara(),
      volumen = crearVolumen(camara),
      ctx = document.createElement('canvas').getContext('2d')!,
      n = celda[LEJOS],
      sur = tangente(n, [0.2, 0.4, 1]),
      cerro = celdaDe(norma(suma(n, por(sur, 200 / R)))),
      tierra = conNivel([cercaDe(cerro, 90), 3]),
      mundo = crearMundo({ ...LLANO, tierra, semillas: new Set([LEJOS]) }),
      cosas = crearCosas(mundo, crearPaisaje(mundo), camara),
      { mirar } = crearOrden(cosas, camara, crearTapar(mundo, camara));
    camara.medir(900, 600, 1);
    // Low on the right, where it is night, with the hill between it and who looks.
    const aca: V3 = norma([0.75, -0.45, 0.35]),
      z = norma(suma(por(n, 0.35), por(sur, 0.94))),
      x = norma(suma(n, por(z, -dot(n, z)))),
      a = Math.atan2(aca[1], aca[0]),
      y = cruz(z, x);
    const [ex, ey] = [
      suma(por(x, Math.cos(a)), por(y, -Math.sin(a))),
      suma(por(x, Math.sin(a)), por(y, Math.cos(a))),
    ];
    [...ex, ...ey, ...z].forEach((v, i) => (camara.cam.m[i] = v));
    const [turno] = mirar().tapadas[3].filter(({ cosa }) => cosa?.planta),
      suya = cosas().find((c) => c.planta)!;
    expect(turno).toBeDefined();
    volumen.pararse(ctx, suya.n, suya.f, 0);
    expect(volumen.f.noche).toBeGreaterThan(0.3);
    const { cosa } = turno;
    volumen.pararse(ctx, cosa!.n, cosa!.f, 0, 1, cosa!.deDia);
    expect(volumen.f.noche).toBe(0);
    // Its picture is another one when it comes out.
    expect(cosa!.firma).not.toBe(suya.firma);
  });
});
