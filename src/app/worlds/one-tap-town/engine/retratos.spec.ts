import { LUGAR_EN, NADA } from './inicio';
import { crearLugares } from './lugares';
import { altura, ver } from './mapa';
import { crearMundo } from './mundo';
import { crearOleada } from './oleada';
import { crearRetratos } from './retratos';
import { celdas, orden, punto, type Celda } from './tablero';
import { MARCO, crearTerreno } from './terreno';
import type { Lienzo, Mano, Punto } from './tipos';

const TORRE: Mano = { ...NADA, que: 'casa', estilo: 'taller', pisos: 6 };
const lugares = crearLugares();
/** All the pieces that are behind that one, or in front of it, however far. */
function hacia(c: Celda, donde: 'fondos' | 'frentes', van = new Set<number>()): Set<number> {
  for (const j of c[donde].map((k) => c.lados[k]))
    if (j >= 0 && !van.has(j)) hacia(celdas[j], donde, van.add(j));
  return van;
}

/** The dots of the town with its pieces, and without them: only the ground. */
function pintar(escrito: readonly Mano[]) {
  const oleada = crearOleada(crearMundo(escrito), () => true),
    suelo = crearTerreno(oleada),
    retratos = crearRetratos(oleada, suelo, lugares),
    ctx = new OffscreenCanvas(MARCO.w, MARCO.h).getContext('2d', { willReadFrequently: true })!,
    leer = () => ctx.getImageData(0, 0, MARCO.w, MARCO.h).data;
  suelo.afinar(1);
  // A building is there whatever is written, and only when its picture is loaded.
  const cuales = orden.filter((i) => escrito[i] !== NADA && !LUGAR_EN.has(i));
  retratos.avanzar(cuales, Infinity);
  ctx.setTransform(1, 0, 0, 1, -MARCO.x, -MARCO.y);
  suelo.estampar(ctx as unknown as Lienzo);
  const solo = leer();
  for (const i of cuales)
    for (const que of ['tapa', 'atras', 'frente'] as const) {
      const f = retratos.de(i)[que];
      if (f) ctx.drawImage(f.img, f.x, f.y, f.w, f.h);
    }
  const todo = leer();
  suelo.destruir();
  retratos.olvidar(() => true);
  return { solo, todo };
}
/** Points of its top, and of its walls down to the meadow. */
function enLaPiedra(c: Celda, nivel: number, abiertos: readonly number[]): Punto[] {
  const h = altura(nivel),
    van = [0.3, 0.4, 0.5, 0.6, 0.7],
    arriba = van.flatMap((u) => van.map((v) => ver(...punto(c, u, v), h)));
  const paredes = abiertos.flatMap((k) => {
    const [a, b] = [c.q[k], c.q[(k + 1) % 4]];
    // Seen from its edge, a wall is a line.
    if (Math.abs(a[0] - b[0]) < 25) return [];
    return van.flatMap((s) =>
      Array.from({ length: Math.floor((h - 10) / 6) }, (_, n) =>
        ver(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, 5 + n * 6),
      ),
    );
  });
  return [...arriba, ...paredes];
}

describe('high ground', () => {
  it('hides what is behind it down to its foot, also two pieces deep', { timeout: 60_000 }, () => {
    const vistas = new Set<string>();
    let miradas = 0;
    for (const id of [29, 33, 64, 139])
      for (const honda of [false, true]) {
        const nivel = 4 + (id % 2),
          c = celdas[id],
          otra = honda ? celdas[c.lados[c.frentes.find((k) => c.lados[k] >= 0)!]] : c,
          // What is in front of any of the two is seen. The rest, as far as a tower gets, is not.
          delante = new Set([...hacia(c, 'frentes'), ...hacia(otra, 'frentes')]),
          escrito = celdas.map((): Mano => NADA);
        for (const j of hacia(c, 'fondos'))
          if (!delante.has(j) && Math.hypot(celdas[j].x - c.x, celdas[j].y - c.y) < 260)
            escrito[j] = TORRE;
        for (const { id: i } of [c, otra]) escrito[i] = { ...NADA, nivel };
        const { solo, todo } = pintar(escrito);
        for (const p of new Set([c, otra])) {
          const abiertos = p.frentes.filter((k) => ![c.id, otra.id].includes(p.lados[k]));
          for (const [x, y] of enLaPiedra(p, nivel, abiertos)) {
            const o = (Math.round(y - MARCO.y) * MARCO.w + Math.round(x - MARCO.x)) * 4;
            miradas++;
            if ([0, 1, 2].some((k) => Math.abs(solo[o + k] - todo[o + k]) > 40))
              vistas.add(`through ${p.id}, with ${c.id} and ${otra.id} high`);
          }
        }
      }
    expect([...vistas]).toEqual([]);
    expect(miradas).toBeGreaterThan(500);
  });
});
