import { NoticeQueue } from '../../../kit/notice-queue';
import { AVISOS } from './avisos';
import { hacia, ir, lejos, mapa, unidad, type V3 } from './esfera';
import { cortar } from './herramientas/borrar';
import { PASO } from './inicio';
import { crearMundo } from './mundo';
import { crearNovedades, type Suceso } from './novedades';
import { crearTiempos } from './tiempos';
import type { Empuje, Escrito, Trazo } from './tipos';

const MAR = mapa(unidad([0.3, -0.8, 0.5]), [0, 1, 0]);
let id = 1000;
const empuje = (x: number, y: number, r: number, alto = 1, baja = false): Empuje => ({
  id: ++id,
  p: MAR.p(x, y),
  r,
  alto,
  baja,
});
type Par = readonly [x: number, y: number];
function camino(de: Par, a: Par): Trazo {
  const fin = MAR.p(...a),
    pts: V3[] = [MAR.p(...de)];
  for (let p = pts[0]; lejos(p, fin) > PASO; pts.push(p)) p = ir(p, hacia(p, fin), PASO);
  return { id: ++id, pts: [...pts, fin] };
}
const casa = (x: number, y: number) =>
  ({ id: ++id, c: id, p: MAR.p(x, y), estilo: 'gema', ancho: 112, pisos: 1 }) as const;

/** A world, and what is told of it after `cambia`. */
function alCambiar(con: Partial<Escrito>, cambia: (m: ReturnType<typeof crearMundo>) => void) {
  const m = crearMundo({ tierra: [], casas: [], camino: [], semillas: [], ...con }),
    dicho: Suceso[] = [],
    novedades = crearNovedades(
      m,
      () => [],
      crearTiempos(() => false),
      (que) => dicho.push(que),
      () => undefined,
    );
  cambia(m);
  novedades.decir();
  return dicho;
}

describe('what is told', () => {
  it('is that the ground sank only when the sea covers it', () => {
    const tierra = [empuje(0, 0, 300), empuje(0, 0, 200, 3)];
    expect(
      alCambiar({ tierra }, (m) => m.tierra.set([...tierra, empuje(0, 0, 118, 2, true)])),
    ).toEqual([]);
    expect(
      alCambiar({ tierra }, (m) => m.tierra.set([...tierra, empuje(0, 0, 118, 0.02, true)])),
    ).toEqual(['hundida']);
  });

  it('is not that the ground sank when it is the hill that goes', () => {
    const baja = empuje(0, 0, 200, 0.9, true),
      loma = empuje(0, 0, 180, 2.05);
    // The sea was there before the hill.
    expect(alCambiar({ tierra: [loma, baja] }, (m) => m.tierra.set([baja]))).toEqual([]);
    const lejana = empuje(300, 0, 400);
    expect(
      alCambiar({ tierra: [lejana, loma, baja] }, (m) => m.tierra.set([lejana, baja])),
    ).toEqual([]);
  });

  it('is not what was taken away before it could be told', () => {
    const m = crearMundo({ tierra: [empuje(0, 0, 300)], casas: [], camino: [], semillas: [] }),
      dicho: (string | undefined)[] = [],
      tiempos = crearTiempos(() => false),
      cola = new NoticeQueue({ tell: (n) => dicho.push(n.text) }, AVISOS, tiempos.ahora),
      novedades = crearNovedades(
        m,
        () => [],
        tiempos,
        (que) => cola.add(que),
        (cuales) => cola.forget(cuales),
      ),
      pasar = (s: number) => {
        for (let t = 0; t < s; t += 0.1) {
          tiempos.avanzar(0.05);
          tiempos.avanzar(0.05);
          novedades.decir();
          cola.advance(false);
        }
      },
      [una, otra] = [casa(30, 0), casa(-100, 0)];
    m.casas.set([una]);
    pasar(1);
    // One of the two things that a house brings is told, and the other one waits.
    expect(dicho.length).toBe(1);
    m.casas.set([una, otra]);
    pasar(1);
    m.casas.set([otra]);
    pasar(1);
    m.casas.set([]);
    pasar(12);
    expect(dicho.length).toBe(1);
    // It was never told: the next time it is.
    m.casas.set([otra]);
    pasar(12);
    expect(dicho.length).toBe(2);
    expect(new Set(dicho)).toEqual(new Set([AVISOS.faro.text, AVISOS.vecino.text]));
  });

  it('is still what came with something that was taken away', () => {
    const m = crearMundo({ tierra: [empuje(0, 0, 300)], casas: [], camino: [], semillas: [] }),
      tiempos = crearTiempos(() => false),
      novedades = crearNovedades(
        m,
        () => [],
        tiempos,
        (what) => cola.push({ what, since: tiempos.ahora() }),
        (cuales) => (cola = cola.filter((d) => !cuales(d))),
      );
    let cola: { readonly what: Suceso; readonly since: number }[] = [];
    // A path with a square and a pier, all at once. Then only the pier goes.
    const cruz = [camino([-200, 0], [200, 0]), camino([0, 0], [0, 200])];
    m.camino.set([...cruz, camino([200, 0], [420, 0])]);
    novedades.decir();
    expect(cola.map((d) => d.what).sort()).toEqual(['muelle', 'plaza']);
    m.camino.set(cruz);
    novedades.decir();
    expect(cola.map((d) => d.what)).toEqual(['plaza']);
  });

  it('is nothing when the eraser bites near a crossing where no path ends', () => {
    const cruz = [camino([-300, 0], [300, 0]), camino([0, -300], [0, 300])];
    let plazas = -1;
    expect(
      alCambiar({ tierra: [empuje(0, 0, 500)], camino: cruz }, (m) => {
        expect(m.plazas()).toEqual([]);
        m.camino.update((l) => l.flatMap((t) => cortar(t, MAR.p(45, 0), () => ++id)));
        expect(m.camino().length).toBe(3);
        plazas = m.plazas().length;
      }),
    ).toEqual([]);
    expect(plazas).toBe(0);
  });

  it('is nothing when the eraser takes away the path that opened a square, and the square stays', () => {
    const puntas: Par[] = [
        [300, 0],
        [-300, 0],
        [0, 300],
        [0, -300],
      ],
      tramos = puntas.map((a) => camino([0, 0], a));
    let abrio: string | undefined;
    expect(
      alCambiar({ tierra: [empuje(0, 0, 500)], camino: tramos }, (m) => {
        abrio = m.plazas()[0].id;
        m.camino.update((l) =>
          l.flatMap((t) => (t === tramos[0] ? cortar(t, MAR.p(10, 0), () => ++id) : [t])),
        );
        expect(m.plazas().length).toBe(1);
        expect(m.plazas()[0].id).not.toBe(abrio);
      }),
    ).toEqual([]);
  });

  it('is nothing when the eraser bites a path before its bridge, its stairs and its square', () => {
    // From the left: a meadow, water, another meadow with a hill, and a crossing at the end.
    const tierra = [empuje(-500, 0, 260), empuje(400, 0, 480), empuje(250, 0, 130, 2)],
      cruce: Par = [600, 0],
      largo = camino([-600, 0], cruce),
      otros = [camino(cruce, [700, 130]), camino(cruce, [700, -130])],
      con = { tierra, camino: [largo, ...otros] },
      antes = crearMundo({ ...con, casas: [], semillas: [] });
    expect(antes.puentes().length).toBe(1);
    expect(antes.escaleras().length).toBe(2);
    expect(antes.plazas().length).toBe(1);
    const dicho = alCambiar(con, (m) => {
      // Read first, as the page does: it is the same bridge as before.
      const [puente] = m.puentes(),
        [plaza] = m.plazas(),
        escaleras = m.escaleras().map((e) => e.id);
      m.camino.update((l) => l.flatMap((t) => cortar(t, MAR.p(-500, 0), () => ++id)));
      expect(m.camino().length).toBe(4);
      expect(m.puentes().map((o) => o.id)).toEqual([puente.id]);
      expect(m.plazas().map((z) => z.id)).toEqual([plaza.id]);
      expect(m.escaleras().map((e) => e.id)).toEqual(escaleras);
    });
    expect(dicho).toEqual([]);
  });

  it('is nothing when a house goes and others stay: the lighthouse of the island is the same', () => {
    const casas = [casa(30, 0), casa(-100, 0)];
    expect(
      alCambiar({ tierra: [empuje(0, 0, 220)], casas }, (m) => m.casas.set(casas.slice(1))),
    ).toEqual([]);
  });
});
