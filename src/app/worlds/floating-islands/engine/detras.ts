/*
 * What a terrace hides: it stands before the ground that is behind its edge, as far as it is high. It is so at its
 * back, in a bite that opens to the side, and in a pit.
 */
import { limitar } from '../../../drawings/azar';
import type { Cosa } from './cosas';
import { FIJAS } from './derivar';
import type { Mundo } from './mundo';
import { OBRAS } from './obras';
import { curva, frentes, normales, pantalla, type Ventanas } from './pintar';
import { PLANTAS } from './plantas';
import { ALTO, K, LARGO } from './suelo';
import type { Cascada, Escalera, Isla, Lienzo, Linea, Loma, Punto } from './tipos';

/**
 * What is seen of something, in columns from the left to the right: each one down to where a terrace hides it. Without
 * any, it is seen whole.
 */
export type Columnas = readonly {
  readonly x0: number;
  readonly x1: number;
  readonly hasta: number;
}[];
/** Where the pixels of a canvas are: how many for each unit of the world, and where its (0, 0) is. */
export interface Plano {
  readonly e: number;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  /** Two columns that end this near one from the other are drawn as one. */
  readonly junta: number;
}
/**
 * It takes long to ask for it: once for each island, and not for each thing that is on it. `dpr` is how many pixels of
 * the canvas are one of the screen: the smaller they are, the less a step is seen.
 */
export function planoDe(ctx: Lienzo, dpr: number): Plano {
  const { a, e, f } = ctx.getTransform();
  return { e: a, x: e, y: f, ancho: ctx.canvas.width, junta: (2 * dpr) / a };
}
/**
 * Draws something through its columns. They are rectangles of whole pixels: a clip of any other shape is another mask
 * for the graphics card, and in a phone those are what makes a full world slow. `deUnaVez` is for what is drawn with
 * lines and not with a picture: to draw it again for each column would take longer than one clip with all of them.
 */
export function enColumnas(
  ctx: Lienzo,
  { e, x, y, ancho, junta }: Plano,
  columnas: Columnas,
  dibujar: () => boolean | void,
  deUnaVez = false,
): boolean {
  if (!columnas.length) return !!dibujar();
  const px = (u: number) => Math.max(0, Math.min(ancho, Math.round(u * e + x)));
  let sigue = false;
  if (deUnaVez) {
    ctx.save();
    ctx.beginPath();
  }
  for (let k = 0; k < columnas.length;) {
    const a = px(columnas[k].x0),
      { hasta } = columnas[k];
    let b = a;
    for (; k < columnas.length; k++) {
      const otra = columnas[k].hasta;
      if (otra !== hasta && !(Math.abs(otra - hasta) < junta)) break;
      b = px(columnas[k].x1);
    }
    const alto = Math.min(9999, Math.round(hasta * e + y));
    if (a >= b || alto <= 0) continue;
    if (!deUnaVez) {
      ctx.save();
      ctx.beginPath();
    }
    ctx.rect((a - x) / e, -y / e, (b - a) / e, alto / e);
    if (deUnaVez) continue;
    ctx.clip();
    sigue = !!dibujar() || sigue;
    ctx.restore();
  }
  if (deUnaVez) {
    ctx.clip();
    sigue = !!dibujar();
    ctx.restore();
  }
  return sigue;
}

/** Where a thing is seen. Most of them have nothing before their foot. */
export function cosaALaVista(isla: Isla, o: Cosa): Columnas {
  if (o.z >= ALTO) return [];
  if (o.tipo === 'puente') {
    // Its near side, all around: a bridge that goes towards us has its two ends in the same column.
    const { a, b } = o.p,
      largo = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      [nx, ny] = [((a.y - b.y) / largo) * 24, ((b.x - a.x) / largo) * 24],
      vuelta: Linea = [
        [a.x + nx, a.y + ny],
        [b.x + nx, b.y + ny],
        [b.x - nx, b.y - ny],
        [a.x - nx, a.y - ny],
        [a.x + nx, a.y + ny],
      ];
    return columnasDe(isla, { ...sobre(vuelta, 0), baja: 20 });
  }
  const { lado, baja, alto } = pieDe(o);
  return columnasDe(isla, { ...enPie(o.x, o.y, lado), baja, alto });
}
/**
 * How much something takes of the ground to each side, how much lower it is painted, and how high it is if it is low.
 * The box of a drawing has some 8 pixels of air at each side.
 */
function pieDe(o: Exclude<Cosa, { tipo: 'puente' }>): {
  readonly lado: number;
  readonly baja: number;
  readonly alto?: number;
} {
  // Its side goes back to the right, and an awning or a round roof come out of it.
  if (o.tipo === 'casa') return { lado: o.casa.ancho / 2 + 40, baja: 30 };
  if (o.tipo === 'poste') return { lado: 6, baja: 4 };
  const fija = FIJAS.find((f) => f.id === o.clave);
  if (fija) return { lado: fija.rx + 45, baja: 60 };
  if (o.tipo === 'planta') {
    const [x0, y0, x1] = PLANTAS[o.planta].caja;
    // Of the round trees it is the trunk. Their lowest leaves can be over a terrace that is beside it, and it is hard to
    // see: to cut them too, a phone would draw each tree more than twice, and there are more of them than of all else.
    if (o.planta === 'manzano' || o.planta === 'cerezo' || o.planta === 'ambar')
      return { lado: 9, baja: 8 };
    return { lado: Math.max(-x0, x1) - 8, baja: 8, alto: -y0 };
  }
  if (o.tipo === 'obra') {
    const [x0, , x1] = OBRAS[o.id].caja;
    return { lado: Math.max(-x0, x1) - 8, baja: 10 };
  }
  return { lado: 60, baja: 30 };
}
/** Where somebody who walks is seen, with a shadow that is that long when the sun is low. */
export const alguienALaVista = (
  isla: Isla,
  { x, y, z }: { readonly x: number; readonly y: number; readonly z: number },
): Columnas => (z >= ALTO ? [] : columnasDe(isla, { ...enPie(x, y, 18), baja: 58 }));
/** The same for the water that falls from a terrace: it begins under its own edge. */
export function cascadaALaVista(isla: Isla, { z, borde }: Cascada): Columnas {
  if (!z) return [];
  // Its foot follows the edge that it falls from, and is before it: that terrace is never the one that hides it.
  return columnasDe(isla, { ...sobre(borde, 12), baja: 10 });
}
/** The ground of what stands along a line, so much nearer to us. */
function sobre(linea: Linea, cerca: number): Omit<Cuerpo, 'baja'> {
  const xs = linea.map(([x]) => x),
    ys = linea.map(([, y]) => y + cerca),
    [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  return {
    // Its ink comes out a bit at the sides.
    ...{ x0: x0 - 10, x1: x1 + 10, y0: Math.min(...ys), y1: Math.max(...ys) },
    suelo: (x) => enLinea(linea, limitar(x, x0, x1)) + cerca,
  };
}
/** Where a line is at that place. If it is there more than once, the nearest to us. */
function enLinea(linea: Linea, x: number): number {
  let y = -Infinity;
  for (let k = 1; k < linea.length; k++) {
    const [[ax, ay], [bx, by]] = [linea[k - 1], linea[k]];
    if (x < Math.min(ax, bx) || x > Math.max(ax, bx)) continue;
    y = Math.max(y, ax === bx ? Math.max(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
  }
  return y;
}

/** What something takes: from side to side, and the ground where it stands in each place between them. */
interface Cuerpo {
  readonly x0: number;
  readonly x1: number;
  /** The farthest and the nearest of that ground. */
  readonly y0: number;
  readonly y1: number;
  readonly suelo: (x: number) => number;
  /** It is painted down to this under its ground, and up to this over it. */
  readonly baja: number;
  readonly alto?: number;
}
/** What stands in one place, that wide to each side. */
const enPie = (x: number, y: number, lado: number): Omit<Cuerpo, 'baja'> => ({
  ...{ x0: x - lado, x1: x + lado, y0: y, y1: y },
  suelo: () => y,
});
/** How wide a column is, at most. */
const PASO = 1.25;
/** What is narrower than this is not worth a cut. */
const ANGOSTO = 6;
function columnasDe(isla: Isla, cuerpo: Cuerpo): Columnas {
  const { x0, x1, y0, y1, suelo, baja, alto = Infinity } = cuerpo,
    // The ones that are all behind it, or too far before it, hide nothing.
    lomas = isla.lomas.filter(
      ({ caja: c }) => c.x0 < x1 && c.x1 > x0 && c.y1 > y0 && c.y0 * K - ALTO < y1 * K + baja,
    );
  if (!lomas.length) return [];
  const ancho = x1 - x0,
    hastaDonde = (x: number): number => {
      const pie = suelo(x) * K,
        borde = bordeDelante(lomas, x, pie - ALTO);
      return borde >= pie + baja ? Infinity : borde <= pie - alto ? -Infinity : borde;
    },
    // Nearly all of them have nothing before them, and a few places are enough to know it.
    pocos = Math.ceil(ancho / ANGOSTO),
    vistos = Array.from({ length: pocos + 1 }, (_, k) => hastaDonde(x0 + (ancho * k) / pocos));
  if (vistos.every((h) => h === Infinity)) return [];
  const n = Math.ceil(ancho / PASO),
    // What comes out at its sides is cut as what is beside.
    en = (q: number) => (q <= 0 ? -Infinity : q >= n ? Infinity : x0 + (ancho * q) / n);
  return Array.from({ length: n }, (_, q) => {
    const u = (q + 0.5) / n,
      k = Math.floor(u * pocos),
      [a, b] = [vistos[k], vistos[k + 1]];
    let hasta = a;
    // Between two places of the same edge it goes straight. Where it is another edge, it is looked at.
    if (a !== b)
      hasta =
        Math.abs(a - b) < ANGOSTO ? a + (b - a) * (u * pocos - k) : hastaDonde(x0 + ancho * u);
    return { x0: en(q), x1: en(q + 1), hasta };
  });
}
/** An edge that is this near is at the side of something, and its wall does not hide it. */
const AL_LADO = 30 * K;
/** From where a terrace hides what stands in a place, going down. `desde` is where its top would be seen over there. */
function bordeDelante(lomas: readonly Loma[], x: number, desde: number): number {
  let cuantos = 0,
    primero = Infinity,
    segundo = Infinity;
  for (const loma of lomas) {
    if (loma.caja.x0 > x || loma.caja.x1 < x || loma.caja.y1 * K - ALTO < desde) continue;
    for (const [a, b] of bordesDe(loma).lados.get(Math.floor(x / FRANJA)) ?? []) {
      if (a[0] > x === b[0] > x) continue;
      const sy = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      if (sy < desde) continue;
      cuantos++;
      if (sy < primero) {
        segundo = primero;
        primero = sy;
      } else if (sy < segundo) segundo = sy;
    }
  }
  // With an odd number of edges before it the place is on a terrace: the side of something that stands beside it.
  if (cuantos % 2) return primero - desde < AL_LADO ? segundo : desde;
  return primero;
}

/** How far from its edge a terrace is still the one that some stairs come down from: they begin over its grass. */
const SUYO = 14;
/** Whether a terrace is before some stairs: before their middle, or one of their sides. */
const tapada = (isla: Isla, { x, y, dx, dy, w }: Escalera): boolean =>
  [0.1, 0.25, 0.5, 0.75, 1].some((u) =>
    [-0.5, -0.25, 0, 0.25, 0.5].some((a) => {
      const px = x + dx * u * LARGO - dy * w * a,
        suelo = (y + dy * u * LARGO + dx * w * a) * K;
      // Each step goes down to the ground, and its line a bit more.
      return bordeDelante(isla.lomas, px, suelo - ALTO) < suelo + 6;
    }),
  );
/**
 * Where some stairs are seen. They are in the picture of the island, and there the shape can be the exact one: it is
 * painted once. But a piece of that picture is painted again in each step of the hand, so only the stairs that have a
 * terrace before them are cut.
 */
export function escaleraALaVista(isla: Isla, escalera: Escalera): Ventanas {
  if (!tapada(isla, escalera)) return [];
  const { lomas } = isla,
    { x, y, dx, dy, w } = escalera,
    baja = Math.max(0, dy),
    cerca = y + (Math.abs(dx) * w) / 2,
    pie = (cerca + baja * LARGO) * K,
    arriba = (cerca + baja * SUYO) * K - ALTO,
    [x0, x1] = [x - LARGO - w, x + LARGO + w],
    /** Around all of it. What is added to it is what is not seen. */
    marco = (): Path2D => {
      const p = new Path2D();
      p.rect(x0 - 500, pie - 900, x1 - x0 + 1000, 1300);
      return p;
    },
    techos = marco(),
    r = [techos];
  for (const loma of lomas) {
    const { caja } = loma;
    if (caja.x1 < x0 || caja.x0 > x1 || caja.y1 * K - ALTO < arriba) continue;
    if (caja.y0 * K - ALTO > pie + MARGEN) continue;
    const { todos, frentes: suyos } = bordesDe(loma);
    for (const l of todos)
      curva(
        l.map(([a, b]) => [a, Math.max(b, arriba)]),
        techos,
      );
    // Under the front edge of a narrow top there is still its wall.
    for (const t of suyos) {
      let tramo: Linea = [];
      for (let k = 0; k <= t.length; k++) {
        const p = t[k];
        if (p && p[1] > pie - ALTO && p[1] < pie + MARGEN && p[0] > x0 && p[0] < x1) tramo.push(p);
        else {
          if (tramo.length > 1) r.push(muro(tramo, marco()));
          tramo = [];
        }
      }
    }
  }
  return r;
}
/** The edges of a terrace as they are seen, and the pieces of them that have their wall towards us. */
interface Bordes {
  readonly todos: readonly Linea[];
  readonly frentes: readonly Linea[];
  /** Their sides by the place where they are: only the ones that cross a column are looked at. */
  readonly lados: ReadonlyMap<number, readonly (readonly [Punto, Punto])[]>;
}
const FRANJA = 24;
const bordes = new WeakMap<Loma, Bordes>();
function bordesDe(loma: Loma): Bordes {
  let b = bordes.get(loma);
  if (!b) {
    const todos = [loma.puntos, ...loma.hoyos].map((l) => pantalla(l, ALTO)),
      lados = new Map<number, [Punto, Punto][]>();
    for (const l of todos)
      l.forEach((q, k) => {
        const p = l[k ? k - 1 : l.length - 1],
          hasta = Math.floor(Math.max(p[0], q[0]) / FRANJA);
        for (let f = Math.floor(Math.min(p[0], q[0]) / FRANJA); f <= hasta; f++) {
          const suyos = lados.get(f);
          if (suyos) suyos.push([p, q]);
          else lados.set(f, [[p, q]]);
        }
      });
    b = {
      todos,
      lados,
      frentes: todos.flatMap((l) => frentes(normales(l)).map((t) => t.map((k) => l[k]))),
    };
    bordes.set(loma, b);
  }
  return b;
}
/** How much of the ink of some stairs is under their foot. */
const MARGEN = 14;
function muro(tramo: Linea, p: Path2D): Path2D {
  // It begins under the grass: side by side with the top, a thin line would be seen between the two.
  tramo.forEach(([x, y], k) => (k ? p.lineTo(x, y - 3) : p.moveTo(x, y - 3)));
  for (const [x, y] of [...tramo].reverse()) p.lineTo(x, y + ALTO);
  p.closePath();
  return p;
}

/** What can change of a thing that stays in its place: a plant beside new water is another one, and a house grows. */
function formaDe(o: Cosa): string {
  if (o.tipo === 'planta') return o.planta;
  if (o.tipo === 'casa') return `${o.casa.ancho}`;
  return o.tipo === 'puente' ? [o.p.a.x, o.p.a.y, o.p.b.x, o.p.b.y].join() : '';
}
/** Where the things are seen, for as long as the ground is the same. It is only worked out for the ones that are drawn. */
export function crearDetras(mundo: Mundo) {
  let islas: readonly Isla[] = [],
    suyas = new WeakMap<Cosa, Columnas>(),
    // When the hand builds, the things are other objects, and nearly all of them are in the same place.
    porSitio = new Map<string, Columnas>();
  return (i: number, o: Cosa): Columnas => {
    if (islas !== mundo.islas()) {
      islas = mundo.islas();
      suyas = new WeakMap();
      porSitio = new Map();
    }
    if (!islas[i].lomas.length) return [];
    let v = suyas.get(o);
    if (v) return v;
    const sitio = [o.clave, formaDe(o), o.x, o.y, o.z].join();
    v = porSitio.get(sitio) ?? cosaALaVista(islas[i], o);
    porSitio.set(sitio, v);
    suyas.set(o, v);
    return v;
  };
}
