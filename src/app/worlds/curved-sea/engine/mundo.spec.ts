import { azar } from '../../../drawings/azar';
import { estaSobre, rodea } from './contornos';
import { R, hacia, ir, lejos, llevar, mapa, punto, ronda, ruido, unidad, type V3 } from './esfera';
import { cortar } from './herramientas/borrar';
import { INICIO, OBRAS, PASO, en } from './inicio';
import { firmeEn } from './levantar';
import type { Motas } from './motas';
import { crearMundo, type Mundo } from './mundo';
import { CALADO, crearNave } from './nave';
import { ANCHO } from './partir';
import { crearPlatos } from './platos';
import { ALTURA, ES_ARENA, ES_BAJO, ES_PASTO, altoEn, nivelDe, nivelEn } from './suelo';
import type { Casa, Empuje, Escrito, Trazo } from './tipos';

const VACIO: Escrito = { tierra: [], casas: [], camino: [], semillas: [] };
/** A place of open sea to build on, and a map around it. */
const MAR = mapa(unidad([0.3, -0.8, 0.5]), [0, 1, 0]);
let id = 1000;
const empuje = (x: number, y: number, r: number, alto = 1, baja = false): Empuje => ({
    id: ++id,
    p: MAR.p(x, y),
    r,
    alto,
    baja,
  }),
  casa = (x: number, y: number): Casa => ({
    id: ++id,
    c: id,
    p: MAR.p(x, y),
    estilo: 'gema',
    ancho: 112,
    pisos: 1,
  });
function camino(...puntos: readonly (readonly [x: number, y: number])[]): Trazo {
  const pts: V3[] = [MAR.p(...puntos[0])];
  for (const [x, y] of puntos.slice(1)) {
    const fin = MAR.p(x, y);
    for (let p = pts[pts.length - 1]; lejos(p, fin) > PASO; pts.push(p))
      p = ir(p, hacia(p, fin), PASO);
    pts.push(fin);
  }
  return { id: ++id, pts };
}
const mundo = (con: Partial<Escrito>) => crearMundo({ ...VACIO, ...con });
/** Two islands with some water between them. */
const dosIslas = (agua: number) => [
  empuje(-150 - agua / 2, 0, 150 / 0.78),
  empuje(150 + agua / 2, 0, 150 / 0.78),
];

describe('the ball', () => {
  it('has no edge: sailing straight ahead for long enough comes back to the same place', () => {
    let p = en(0, -600),
      d = hacia(p, en(300, 200));
    const [desde, rumbo] = [p, d];
    const pasos = 400,
      vuelta = 2 * Math.PI * R;
    for (let k = 0; k < pasos; k++) {
      const q = ir(p, d, vuelta / pasos);
      d = llevar(d, p, q);
      p = unidad(q);
    }
    expect(lejos(p, desde)).toBeLessThan(1);
    expect(punto(d, rumbo)).toBeCloseTo(1, 5);
  });
});

describe('the world', () => {
  it('starts with a village that has everything', () => {
    const m = crearMundo();
    expect(m.puentes().length).toBeGreaterThan(1);
    expect(m.muelles().length).toBeGreaterThan(0);
    expect(m.escaleras().length).toBeGreaterThan(0);
    expect(m.plazas().some((z) => z.brazos > 3)).toBe(true);
    expect(m.faros().length).toBeGreaterThan(2);
    expect(m.vecinos().length).toBe(m.casas().length);
    expect(m.plantas().length).toBeGreaterThan(100);
    for (const o of OBRAS) expect(nivelEn(o.p, m.islas())).toBeGreaterThan(1);
  });

  it('is only what was written: going back gives the very same lists', () => {
    const m = crearMundo(),
      antes = m.foto(),
      islas = m.islas();
    m.tierra.update((l) => [...l, empuje(0, 0, 120)]);
    expect(m.islas().length).toBe(islas.length + 1);
    m.volver(antes);
    expect(m.foto()).toEqual(INICIO);
    expect(m.tierra()).toBe(INICIO.tierra);
    expect(m.islas().length).toBe(islas.length);
  });

  it('works out again only the island that was touched', () => {
    const m = crearMundo(),
      antes = new Set(m.islas());
    m.tierra.update((l) => [...l, { ...empuje(0, 0, 90), p: en(-690, -130) }]);
    expect(m.islas().filter((i) => !antes.has(i)).length).toBe(1);
  });

  it('asks each push only a few things, and not at each place of the island', () => {
    let preguntas = 0;
    const contado = (b: Empuje): Empuje => ({
        ...b,
        get r() {
          preguntas++;
          return b.r;
        },
      }),
      tierra = Array.from({ length: 60 }, (_, k) =>
        contado(empuje((k % 10) * 60 - 270, Math.floor(k / 10) * 60 - 150, 110, 1 + (k % 3))),
      ),
      m = mundo({ tierra });
    expect(m.islas().length).toBe(1);
    preguntas = 0;
    m.tierra.set([...tierra, empuje(0, 0, 90, 4)]);
    expect(m.islas()[0].n).toBeGreaterThan(50);
    expect(preguntas / tierra.length).toBeLessThan(200);
  });

  it('moves the stairs of a path with the ground, and they are the same ones', () => {
    const m = mundo({
        tierra: [empuje(-120, 0, 170), empuje(60, 0, 110, 3)],
        camino: [camino([-200, 0], [40, 0])],
      }),
      [antes] = m.escaleras();
    m.tierra.update((l) => [...l, empuje(10, 40, 90, 3)]);
    const [ahora] = m.escaleras();
    expect(lejos(ahora.p, antes.p)).toBeGreaterThan(PASO);
    expect(ahora.id).toBe(antes.id);
  });

  it('gives each island its beach, its grass and its shallow water', () => {
    const [isla] = mundo({ tierra: [empuje(0, 0, 160)] }).islas();
    for (const lineas of [isla.bajo, isla.claro, isla.arena, isla.pasto])
      expect(lineas.length).toBe(1);
    expect(isla.bajo[0].radio).toBeGreaterThan(isla.arena[0].radio);
    expect(isla.arena[0].radio).toBeGreaterThan(isla.pasto[0].radio);
    expect(isla.lomas[0].length).toBe(0);
  });

  it('sinks: what is pushed under the sea is water again', () => {
    const m = mundo({ tierra: [empuje(0, 0, 160)] });
    expect(nivelEn(MAR.c, m.islas())).toBe(2);
    m.tierra.update((l) => [...l, empuje(0, 0, 240, 0.02, true)]);
    expect(nivelEn(MAR.c, m.islas())).toBe(0);
    expect(m.islas().flatMap((i) => i.pasto).length).toBe(0);
  });

  it('is the same island for the longest half when it is cut in two', () => {
    const m = mundo({ tierra: [0, 1, 2, 3, 4].map((k) => empuje(k * 150 - 300, 0, 110)) }),
      [{ nombre }] = m.islas();
    m.tierra.update((l) => l.filter((_, k) => k !== 1));
    const [corta, larga] = m.islas().toSorted((a, b) => a.pasto[0].n - b.pasto[0].n);
    expect(larga.nombre).toBe(nombre);
    expect(corta.nombre).not.toBe(nombre);
  });

  it('keeps each hollow with its own terrace, and the hill inside a hollow apart', () => {
    const [isla] = mundo({
      tierra: [
        empuje(0, 0, 480, 2.05),
        empuje(0, 0, 300, 1, true),
        empuje(0, 0, 110, 2.05),
        empuje(420, 0, 160, 2.05),
      ],
    }).islas();
    expect(isla.lomas[0].map((l) => l.length).sort()).toEqual([1, 2]);
    const cual = (x: number) => isla.lomas[0].findIndex((l) => estaSobre(l, MAR.p(x, 0)));
    expect(cual(0)).toBeGreaterThanOrEqual(0);
    expect(cual(-120)).toBe(-1);
    expect(cual(300)).toBeGreaterThanOrEqual(0);
    expect(cual(300)).not.toBe(cual(0));
  });

  // The heights and the lines come from the same grid: before, a path found land that nobody saw.
  it('has no land that is not drawn, nor water where land is drawn', () => {
    for (let k = 0; k < 14; k++) {
      const z = (n: number, desde: number, hasta: number) =>
          desde + (hasta - desde) * azar(k * 7 + n),
        empujes = [0, 1, 2, 3].map((n) =>
          empuje(
            z(n, -160, 160),
            z(n + 9, -160, 160),
            z(n + 4, 50, 150),
            n === 3 ? 0.05 : 1,
            n === 3,
          ),
        ),
        islas = mundo({ tierra: empujes }).islas();
      let mal = 0;
      for (let x = -320; x <= 320; x += 23)
        for (let y = -320; y <= 320; y += 23) {
          const p = MAR.p(x, y),
            f = altoEn(p, islas),
            // A line goes around land, or around a lake: what counts is how many times it is inside.
            dentro = islas.flatMap((i) => i.arena).filter((l) => rodea(l, p)).length % 2 === 1;
          if (Math.abs(f - ES_ARENA) > 0.05 && f > ES_ARENA !== dentro) mal++;
        }
      expect(mal).toBe(0);
    }
  });

  it('never cuts the shore of an island, however rough it is', () => {
    for (let k = 0; k < 30; k++) {
      const p = unidad([ruido([k, 1, 2], 1), ruido([3, k, 1], 1), ruido([2, 5, k], 1.3) + 0.1]),
        r = 60 + azar(k) * 300,
        islas = mundo({ tierra: [{ ...empuje(0, 0, r), p }] }).islas();
      for (const { F, n } of islas)
        for (let j = 0; j < n; j++)
          for (const borde of [j + n, j + n * (n - 2), j * n + 1, j * n + n - 2])
            expect(F[borde]).toBeLessThan(ES_BAJO);
    }
    // A chain that is so long that its places are farther apart.
    const m = mapa(unidad([50, 25, 50]), [0, 1, 0]),
      p = (_: unknown, k: number) => ({ ...empuje(0, 0, 110, 2.05), p: m.p(0, k * 183.75 - 1470) }),
      [{ F, n }] = mundo({ tierra: Array.from({ length: 17 }, p) }).islas();
    for (let j = 0; j < n; j++)
      expect(Math.max(F[j + n], F[j + n * (n - 2)])).toBeLessThan(ES_BAJO);
  });
});

describe('what a path turns into', () => {
  const cruza = camino([-320, 0], [320, 0]);

  it('a bridge over the water, or stones if it is narrow', () => {
    const ancha = mundo({ tierra: dosIslas(150), camino: [cruza] });
    expect(ancha.puentes().length).toBe(1);
    expect(ancha.piedras().length).toBe(0);
    const angosta = mundo({ tierra: dosIslas(50), camino: [cruza] });
    expect(angosta.puentes().length).toBe(0);
    expect(angosta.piedras().length).toBe(1);
  });

  it('nothing where the tip of a pond ends under it', () => {
    const isla = empuje(0, 0, 420),
      charca = (y: number) => {
        const m = mundo({ tierra: [isla, empuje(0, y, 80, 0, true)], camino: [cruza] });
        return [...m.puentes(), ...m.piedras()];
      };
    expect(charca(55)).toEqual([]);
    // Longer than the path is wide, it is seen, also with ground at one side.
    expect(charca(50).map((o) => o.tipo)).toEqual(['piedras']);
  });

  it('a crossing in the same ponds when it is drawn from the other end', () => {
    const reves = { ...cruza, pts: cruza.pts.toReversed() };
    for (let y = 44; y < 60; y++) {
      const [ida, vuelta] = [cruza, reves].map((c) => {
        const m = mundo({ tierra: [empuje(0, 0, 420), empuje(0, y, 80, 0, true)], camino: [c] });
        return m.puentes().length + m.piedras().length;
      });
      expect(vuelta).toBe(ida);
    }
  });

  it('stones over a channel that goes from side to side, also when the path crosses it at an angle', () => {
    for (const [agua, giro, corre] of [
      [40, 0, 0],
      [40, 30, 0],
      [40, 40, 0],
      // Only the steps before and after the water show that it gets to both edges.
      [38, 40, 1.1],
    ]) {
      const a = (giro * Math.PI) / 180,
        [x, y] = [Math.cos(a) * 200, Math.sin(a) * 200],
        m = mundo({
          tierra: dosIslas(agua),
          camino: [camino([corre - x, -y], [corre + x, y])],
        });
      expect(m.piedras().length).toBe(1);
      expect(m.piedras()[0].largo).toBeLessThan(2 * ANCHO);
    }
  });

  it('nothing over the tip of a pond, also when a bridge is right beside it', () => {
    for (const pts of [cruza.pts, cruza.pts.toReversed()]) {
      const m = mundo({
        tierra: [empuje(0, 0, 420), empuje(-60, 5, 139, 0, true), empuje(92, 58, 88, 0, true)],
        camino: [{ ...cruza, pts }],
      });
      expect(m.puentes().length).toBe(1);
      expect(m.piedras()).toEqual([]);
    }
  });

  it('a path that is painted whole, also with the tip of a pond under its middle', () => {
    for (let y = 40; y < 60; y += 2) {
      const m = mundo({
          tierra: [empuje(0, 0, 420), empuje(0, y, 70, 0, true)],
          camino: [camino([-200, 0], [200, 0])],
        }),
        platos = crearPlatos(m, () => [])();
      expect([...platos.values()].flatMap((e) => e.bandas).length).toBe(m.tramos().suelo.length);
    }
  });

  it('the same stones when the shore moves a step, because of land that is far away', () => {
    const m = crearMundo(),
      sube = (x: number, y: number) =>
        m.tierra.update((l) => [...l, { ...empuje(0, 0, 190, 1.05), p: en(x, y) }]);
    sube(510, -150);
    const antes = m.piedras().map((o) => o.id);
    expect(antes.length).toBe(1);
    sube(-300, 420);
    expect(m.piedras().map((o) => o.id)).toEqual(antes);
  });

  it('the same ground when water opens in it, and the same bridge farther on', () => {
    const m = mundo({
        tierra: [empuje(0, 0, 520), empuje(150, 0, 80, 0, true)],
        camino: [camino([-300, 0], [300, 0])],
      }),
      [{ id: suelo }] = m.tramos().suelo.toSorted((a, b) => b.pasos.length - a.pasos.length),
      [{ id: puente }] = m.puentes();
    m.tierra.update((l) => [...l, empuje(-100, 0, 90, 0, true)]);
    expect(m.puentes().length).toBe(2);
    expect(m.puentes()[1].id).toBe(puente);
    expect(m.tramos().suelo.map((b) => b.id)).toContain(suelo);
  });

  it('the same bridge when half of it was filled, and then opened again as another one', () => {
    const m = mundo({
        tierra: [empuje(0, 0, 520), empuje(0, 0, 170, 0, true)],
        camino: [camino([-400, 0], [400, 0])],
      }),
      [{ id: puente }] = m.puentes();
    m.tierra.update((l) => [...l, empuje(-40, 0, 120)]);
    expect(m.puentes().map((o) => o.id)).toEqual([puente]);
    m.tierra.update((l) => [...l, empuje(-80, 0, 100, 0, true)]);
    expect(m.puentes().length).toBe(2);
    expect(m.puentes()[1].id).toBe(puente);
  });

  it('the same bridge when the path is made smooth, also if a hill is new before it', () => {
    const [isla, otra] = dosIslas(150),
      m = mundo({
        tierra: [isla, otra, empuje(-240, 0, 90, 2.05)],
        camino: [camino([-150, 0], [300, 0])],
      }),
      [{ id: puente }] = m.puentes();
    m.camino.update(([t]) => [{ ...t, pts: camino([-240, 0], [300, 0]).pts }]);
    expect(m.escaleras().length).toBe(1);
    expect(m.puentes().map((o) => o.id)).toEqual([puente]);
  });

  it('the same stairs when the eraser leaves a bit of the path before them', () => {
    const m = mundo({
        tierra: [empuje(0, 0, 420), empuje(-150, 0, 200, 2.05)],
        camino: [camino([-250, 0], [300, 0])],
      }),
      escaleras = m.escaleras().map((e) => e.id);
    expect(escaleras.length).toBe(1);
    m.camino.update(([t]) => [
      { ...t, pts: t.pts.slice(0, 3) },
      { id: ++id, pts: t.pts.slice(5) },
    ]);
    expect(m.escaleras().map((e) => e.id)).toEqual(escaleras);
  });

  it('a bridge where it goes around a pond by the inside, and comes out where it went in', () => {
    const vuelta = Array.from({ length: 43 }, (_, k): [number, number] => {
        const grados = k * 10 - 30,
          a = (grados * Math.PI) / 180,
          // Its outer edge is always on the ground.
          r = 36 + Math.max(0, Math.abs(grados - 180) - 125) * 0.6;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
      m = mundo({
        tierra: [empuje(0, 0, 420), empuje(0, 0, 80, 0, true)],
        camino: [camino(vuelta[0], ...vuelta.slice(1))],
      });
    expect(Math.max(...m.puentes().map((o) => o.largo))).toBeGreaterThan(100);
  });

  it('a pier where it ends in the sea, with its lamp, that is a bridge when land comes up there', () => {
    const [isla, otra] = dosIslas(150),
      m = mundo({ tierra: [isla], camino: [cruza] });
    expect(m.muelles().length).toBe(1);
    expect(m.faroles().some((f) => f.id === `f${m.muelles()[0].id}`)).toBe(true);
    m.tierra.update((l) => [...l, otra]);
    expect(m.muelles().length).toBe(0);
    expect(m.puentes().length).toBe(1);
  });

  it('lamps that only change where the hand is, and never far from it', () => {
    const cerca = [[420, -130], [420, -10], [460, -170], [540, -210], [540, 20]], // prettier-ignore
      lejanos = [[-560, -200], [-560, 100], [-300, 420], [100, 480]], // prettier-ignore
      sube = (m: Mundo, p: V3) => m.tierra.update((l) => [...l, { ...empuje(0, 0, 190, 1.05), p }]);
    // Land beside a path takes its shore to many places, and then the island grows somewhere else.
    for (const [x, y] of cerca)
      for (const [fx, fy] of lejanos) {
        const m = crearMundo(),
          lejano = en(fx, fy),
          hay = () => m.faroles().filter((f) => lejos(f.p, lejano) > 320);
        sube(m, en(x, y));
        const antes = hay();
        sube(m, lejano);
        expect(hay(), `${x},${y} ${fx},${fy}`).toEqual(antes);
        // The foot of each one is on the ground that is drawn there, and not beside a border. A pier is over the water.
        const piso = m.faroles().filter((f) => !m.muelles().some((o) => f.id === `f${o.id}`));
        expect(piso.length).toBeGreaterThan(2);
        for (const f of piso)
          expect([nivelEn(f.p, m.islas()), firmeEn(f.p, m.tierra())].map((n) => ALTURA[n])).toEqual(
            [f.alto, f.alto],
          );
      }
  });

  it('a lamp every so often, at one side of a path and at the other', () => {
    const m = mundo({
        tierra: [empuje(0, 0, 700), empuje(150, 0, 260, 2)],
        camino: [camino([-450, 0], [420, 0])],
      }),
      faroles = m.faroles(),
      lados = faroles.map((f) => Math.sign(MAR.xy(f.p)[1]));
    expect(faroles.length).toBeGreaterThan(3);
    lados.slice(1).forEach((l, k) => expect(l).toBe(-lados[k]));
  });

  it('no lamp beside its stairs, wherever the hill is', () => {
    const pasa = camino([-450, 0], [420, 0]);
    for (const x of [-170, 60, 90, 150]) {
      const m = mundo({ tierra: [empuje(0, 0, 700), empuje(x, 0, 260, 2)], camino: [pasa] });
      expect(m.escaleras().length).toBe(2);
      expect(m.faroles().length).toBeGreaterThan(2);
      for (const e of m.escaleras())
        for (const f of m.faroles()) expect(lejos(f.p, e.p), `${x}`).toBeGreaterThan(2 * ANCHO);
    }
  });

  it('firm ground is the one that is drawn, wherever its island grows', () => {
    // The shore is not the same in two places of the ball.
    const lugares = [[0, 0], [900, 200], [-300, 1100]], // prettier-ignore
      crece = [[480, 0], [-470, 120], [0, 500], [350, -350]]; // prettier-ignore
    for (const [cx, cy] of lugares)
      for (const [x, y] of crece) {
        const m = mundo({
          tierra: [
            empuje(cx, cy, 300),
            empuje(cx + 60, cy, 170, 2),
            empuje(cx - 90, cy + 60, 110, 0.02, true),
            empuje(cx + x, cy + y, 240),
          ],
        });
        expect(m.islas().length).toBe(1);
        const firmes = new Set<number>();
        for (let r = 0; r < 260; r += 4)
          for (const p of ronda(MAR.p(cx, cy), r, 24)) {
            const nivel = firmeEn(p, m.tierra());
            if (nivel) expect(nivelEn(p, m.islas())).toBe(nivel);
            firmes.add(nivel);
          }
        expect([...firmes].sort()).toEqual([0, 2, 3]);
      }
  });

  it('no lamp of a square over the water around it', () => {
    const cruce = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => camino([0, 0], [x * 200, y * 200])), // prettier-ignore
      deLaPlaza = (r: number) => {
        const m = mundo({ tierra: [empuje(0, 0, r)], camino: cruce });
        expect(m.plazas()[0].brazos).toBe(4);
        return m.faroles().filter((f) => f.id.startsWith('fz')).length;
      };
    expect([130, 400].map(deLaPlaza)).toEqual([0, 2]);
  });

  it('lamps that stay where they were when the eraser cuts the path far from them', () => {
    const m = mundo({
      tierra: [-500, 0, 500].map((x) => empuje(x, 0, 230)),
      camino: [camino([-620, 0], [620, 0])],
    });
    // Before the first bridge, and then what was left, before the second one.
    for (const x of [-540, -40]) {
      const lejanos = () => m.faroles().filter((f) => MAR.xy(f.p)[0] > x + 160),
        antes = lejanos();
      m.camino.update((l) => l.flatMap((t) => cortar(t, MAR.p(x, 0), () => ++id)));
      expect(antes.length).toBeGreaterThan(0);
      expect(lejanos(), `${x}`).toEqual(antes);
    }
    expect(m.camino().length).toBe(3);
  });

  it('lamps that are not near one another, nor on a house, and each one has its name', () => {
    const tierra = [empuje(0, 0, 700)],
      caminos = [-60, 0, 60].map((y) => camino([-400, y], [400, y])),
      solo = mundo({ tierra, camino: caminos }).faroles();
    const enUno = { ...casa(0, 0), p: solo[1].p };
    for (const faroles of [solo, mundo({ tierra, camino: caminos, casas: [enUno] }).faroles()]) {
      expect(faroles.length).toBeGreaterThan(3);
      expect(new Set(faroles.map((f) => f.id)).size).toBe(faroles.length);
      faroles.forEach((f, k) => {
        for (const o of faroles.slice(k + 1)) expect(lejos(f.p, o.p)).toBeGreaterThanOrEqual(120);
        if (faroles !== solo) expect(lejos(f.p, enUno.p)).toBeGreaterThan(enUno.ancho * 0.6);
      });
    }
  });

  it('lamps on any even ground, also when its height is almost the one of another level', () => {
    const pasa = camino([-260, 0], [260, 0]);
    for (const alto of [0.5, 0.6, 1.45, 1.55, 2.45]) {
      const altos = mundo({ tierra: [empuje(0, 0, 700, alto)], camino: [pasa] })
        .faroles()
        .map((f) => f.alto);
      expect(altos.length, `${alto}`).toBeGreaterThan(1);
      expect(new Set(altos), `${alto}`).toEqual(new Set([ALTURA[nivelDe(alto)]]));
    }
  });

  it('stairs up and down a hill', () => {
    const m = mundo({
      tierra: [empuje(0, 0, 300), empuje(0, 0, 170, 2)],
      camino: [camino([-180, 0], [180, 0])],
    });
    expect(m.escaleras().length).toBe(2);
    // Each one goes up toward the middle.
    for (const e of m.escaleras()) expect(punto(e.d, hacia(e.p, MAR.c))).toBeGreaterThan(0.8);
  });

  it('a square where three meet, with a fountain when they are four', () => {
    const tierra = [empuje(0, 0, 400)],
      tres = [camino([0, 0], [200, 0]), camino([0, 0], [-120, 160]), camino([0, 0], [-120, -160])];
    expect(mundo({ tierra, camino: tres.slice(1) }).plazas().length).toBe(0);
    expect(mundo({ tierra, camino: tres }).plazas()[0].brazos).toBe(3);
    const cuatro = [...tres, camino([0, 0], [-200, 0])];
    expect(mundo({ tierra, camino: cuatro }).plazas()[0].brazos).toBe(4);
  });

  it('is cut by the eraser in two, and a crumb of it does not stay', () => {
    let n = 5000;
    const numero = () => ++n,
      partes = cortar(cruza, MAR.p(0, 0), numero);
    expect(partes.map((t) => [t.id, t.fin])).toEqual([
      [cruza.id, 5001],
      [5002, cruza.id],
    ]);
    expect(cortar(cruza, MAR.p(0, 200), numero)).toEqual([cruza]);
    expect(cortar(camino([0, 0], [30, 0]), MAR.p(0, 0), numero)).toEqual([]);
  });
});

describe('what is built', () => {
  it('has stilts over the water, and stands on the ground when it comes up', () => {
    const m = mundo({ casas: [casa(0, 0)] });
    expect(m.pilotes().length).toBe(1);
    m.tierra.set([empuje(0, 0, 200)]);
    expect(m.pilotes().length).toBe(0);
    expect(m.enPie()[0].alto).toBe(ALTURA[2]);
  });

  it('brings somebody to each house, and a lighthouse to their island', () => {
    const m = mundo({ tierra: [empuje(0, 0, 220)] });
    expect(m.faros().length).toBe(0);
    m.casas.set([casa(30, 0), casa(-100, 0)]);
    expect(m.vecinos().length).toBe(2);
    expect(m.faros().length).toBe(1);
    const [{ p }] = m.faros();
    for (const c of m.casas()) expect(lejos(c.p, p)).toBeGreaterThan(70);
    // Whoever lives there does not change because another house goes.
    m.casas.update((l) => l.slice(1));
    expect(m.vecinos()[0].casa).toBe(m.casas()[0]);
  });
});

describe('what grows', () => {
  const semilla = (x: number, y: number, numero = 1) => ({ id: numero, p: MAR.p(x, y) });

  it('depends on the place, and changes with it', () => {
    const m = mundo({ semillas: [semilla(0, 0)] });
    expect(m.plantas()[0].que).toBe('coral');
    m.tierra.set([empuje(0, 0, 240)]);
    expect(['manzano', 'arbusto', 'cerezo', 'pino']).toContain(m.plantas()[0].que);
    m.tierra.set([empuje(0, 0, 240), empuje(0, 0, 200, 4.4)]);
    expect(m.plantas()[0].que).toBe('pino');
    m.tierra.set([empuje(0, 0, 240, (ES_ARENA + ES_PASTO) / 2)]);
    expect(m.plantas()[0].que).toBe('palmera');
  });
});

describe('the ship', () => {
  it('is not still while it turns, so where it looks is seen', () => {
    const nave = crearNave(mundo({}), {} as Motas);
    nave.navegar(0.02, { gira: 1, gas: 0 });
    expect(nave.quieta).toBe(0);
  });

  it('gets out of a hole where all around is higher, and stays in the sea', () => {
    // A ring of land, and in the middle a floor that is too high to sail and lower than all of it.
    const anillo = Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * 2 * Math.PI;
        return empuje(Math.cos(a) * 190, Math.sin(a) * 190, 170, 2.05);
      }),
      m = mundo({ tierra: [empuje(0, 0, 420, 0.5), ...anillo] }),
      nave = crearNave(m, {} as Motas),
      hondo = () => altoEn(nave.p, m.islas());
    Object.assign(nave, { p: MAR.p(0, 0), d: hacia(MAR.p(0, 0), MAR.p(0, 100)) });
    expect(hondo()).toBeGreaterThan(CALADO);
    for (const a of [0, 1, 2, 3, 4, 5, 6])
      expect(altoEn(MAR.p(Math.cos(a) * 40, Math.sin(a) * 40), m.islas())).toBeGreaterThan(hondo());
    for (let t = 0; t < 5; t += 0.02) nave.navegar(0.02, null);
    expect(hondo()).toBeLessThanOrEqual(CALADO);
    const { p } = nave;
    nave.navegar(0.02, null);
    expect(lejos(nave.p, p)).toBe(0);
  });
});
