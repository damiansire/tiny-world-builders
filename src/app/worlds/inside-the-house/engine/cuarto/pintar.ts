/*
 * A house without its front. It is painted in two layers, behind and in front of who walks inside, and they are
 * kept until something changes.
 */
import { limitar } from '../../../../drawings/azar';
import { type Caja, D, ESCALERA, cajaDe } from '../casa';
import { TAMANOS, contorno, hondoDe } from '../catalogo';
import { pisosConLuz, sombrasDe, tubosDe } from '../derivar';
import type { Hogar } from '../mundo';
import { aspectoDe, pintarPieza } from '../muebles/pintar';
import { type Pincel, enPiso } from '../proyeccion';
import type { Casa, Cosa, Lienzo, Punto } from '../tipos';
import { lienzo, soltar, traza } from '../trazos';
import { pintarChimenea, pintarCorte, pintarCorteDelTecho } from './corte';
import { pintarEscalera, pintarHueco, pintarTubo } from './escalera';
import { type Luminaria, pintarBombillas, pintarLuz, pintarParches, pintarRayos } from './luz';
import { pintarParedes } from './paredes';
import { pintarSuelo } from './suelo';

/** Who walks inside goes along this line: what is farther is painted behind, and what is nearer, in front. */
const PASILLO = 26;
export const vaDelante = (m: Cosa): boolean => hondoDe(m) < PASILLO;
/** The light has no edges: a small picture of it, stretched, looks the same. */
const NITIDEZ_DE_LA_LUZ = 0.42;
/** One pixel for each of these many units, to know what light there is in a place. */
const PASO = 12;

export interface Capas extends Caja {
  /** How many pixels there are for each unit. */
  readonly q: number;
  readonly atras: HTMLCanvasElement;
  readonly adelante: HTMLCanvasElement;
  /** How dark it is there: 0 is noon, 1 is night. */
  readonly sombraEn: (x: number, y: number) => number;
}
export const soltarCapas = (c: Capas | null): void => soltar(c?.atras, c?.adelante);

/** A sheet for a whole house, with `q` pixels for each unit. */
function hoja({ x, y, w, h }: Caja, q: number): Lienzo {
  const ctx = lienzo(w * q, h * q).getContext('2d')!;
  ctx.setTransform(q, 0, 0, q, -x * q, -y * q);
  return ctx;
}
/** The rooms with nothing in them: they only change with the house, so they are kept to paint it again. */
export interface Vacia {
  readonly casa: Casa;
  readonly q: number;
  readonly ctx: Lienzo;
  /** How many floors it already has. */
  pisos: number;
}
export const crearVacia = (casa: Casa, q: number): Vacia => ({ casa, q, ctx: hoja(cajaDe(casa), q), pisos: 0 }); // prettier-ignore
export const soltarVacia = (v: Vacia | null): void => soltar(v?.ctx.canvas);

/** The same pictures, smaller. */
export function achicar(c: Capas, q: number): Capas {
  const [atras, adelante] = [c.atras, c.adelante].map((img) => {
    const ctx = hoja(c, q);
    encimar(ctx, img);
    return ctx.canvas;
  });
  return { ...c, q, atras, adelante };
}

/**
 * The pictures of a house, painted in steps: whoever asks for them can rest in between. `sin` is the piece that is in
 * the hand. Told to stop before the end, it leaves nothing.
 */
export function* pintarAdentro(
  hogar: Hogar,
  vacia: Vacia,
  sin: number | null = null,
): Generator<void, Capas> {
  const { casa, q } = vacia,
    caja = cajaDe(casa),
    ql = Math.min(q, NITIDEZ_DE_LA_LUZ);
  const [atras, adelante, cosas] = [q, q, q].map((e) => hoja(caja, e)),
    [luz, luzDeCosas] = [ql, ql].map((e) => hoja(caja, e));
  const estan = (m: Cosa): boolean => m.id !== sin,
    vanos = hogar.vanos().filter(estan),
    charcos = hogar.charcos().filter((c) => estan(c.de));
  const alumbra: Luminaria = {
    casa,
    encendidos: pisosConLuz(casa, charcos),
    charcos,
    sombras: sombrasDe(hogar.suyos().filter(estan), charcos),
  };
  let lista = false;
  try {
    for (; vacia.pisos < casa.pisos; vacia.pisos++) {
      enSuCuarto(vacia.ctx, casa, vacia.pisos, (v) => {
        pintarSuelo(v, casa);
        pintarParedes(vacia.ctx, v, casa);
      });
      yield;
    }
    encimar(atras, vacia.ctx.canvas);
    for (let p = 0; p < casa.pisos; p++) {
      pintarPlanas(atras, hogar, p, estan);
      yield;
    }
    pintarLuz(luz, alumbra, { sombras: true });
    // A window is not lit by the room: it is where the light comes from.
    luz.fillStyle = '#fff';
    for (const w of vanos)
      enPiso(luz, w.piso).plano(w.x, w.y, D, (c) => {
        traza(
          c,
          contorno(w.tipo).map(([x, y]): Punto => [x, -y]),
        );
        c.fill();
      });
    multiplicar(atras, luz);
    yield;
    pintarParches(atras, alumbra);
    pintarLuz(luzDeCosas, alumbra, { sombras: false });
    yield;

    for (let p = 0; p < casa.pisos; p++) {
      yield* pintarCosas(cosas, adelante, hogar, p, estan);
    }
    for (const ctx of [cosas, adelante]) iluminar(ctx, luzDeCosas);
    encimar(atras, cosas.canvas);
    for (const ctx of [atras, adelante])
      pintarBombillas(
        ctx,
        hogar.lamparas().filter((l) => estan(l) && vaDelante(l) === (ctx === adelante)),
      );
    yield;

    pintarRayos(adelante, alumbra);
    pintarChimenea(adelante, casa);
    pintarCorteDelTecho(adelante, casa);
    pintarCorte(adelante, casa);
    lista = true;
    const sombraEn = medirLuz(luzDeCosas.canvas, caja);
    return { ...caja, q, atras: atras.canvas, adelante: adelante.canvas, sombraEn };
  } finally {
    soltar(cosas.canvas, luz.canvas, luzDeCosas.canvas);
    if (!lista) soltar(atras.canvas, adelante.canvas);
  }
}

/** Inside the opening of a room, and nowhere else. */
function enSuCuarto(ctx: Lienzo, casa: Casa, p: number, pintar: (v: Pincel) => void): void {
  const v = enPiso(ctx, p);
  ctx.save();
  v.recortar(casa);
  pintar(v);
  ctx.restore();
}
/** What is flat in a room: the windows, the rugs and, over them, the hole of the stairs with its rail. */
function pintarPlanas(ctx: Lienzo, hogar: Hogar, p: number, estan: (m: Cosa) => boolean): void {
  const casa = hogar.casa(),
    deAbajo = hogar.escaleras().find((e) => e.piso === p - 1),
    alfombras = hogar.suyos().filter((m) => TAMANOS[m.tipo].va === 'plana');
  enSuCuarto(ctx, casa, p, (v) => {
    for (const m of [...hogar.vanos(), ...alfombras])
      if (m.piso === p && estan(m)) pintarPieza(ctx, m, aspectoDe(hogar, m));
    if (deAbajo) pintarHueco(v, deAbajo, casa.estilo);
  });
}
/** How many things are painted between two rests. */
const DE_A = 12;
/** What stands or hangs in a room, from the back to the front. */
function* pintarCosas(
  atras: Lienzo,
  adelante: Lienzo,
  hogar: Hogar,
  p: number,
  estan: (m: Cosa) => boolean,
): Generator<void> {
  const casa = hogar.casa(),
    todo: { readonly z: number; readonly pintar: (ctx: Lienzo, v: Pincel) => void }[] = [];
  for (const m of [...hogar.suyos(), ...hogar.lamparas()])
    if (m.piso === p && estan(m) && TAMANOS[m.tipo].va !== 'plana')
      todo.push({ z: hondoDe(m), pintar: (ctx) => pintarPieza(ctx, m, aspectoDe(hogar, m)) });
  for (const e of hogar.escaleras())
    if (e.piso === p)
      todo.push({ z: D - ESCALERA.fondo, pintar: (_, v) => pintarEscalera(v, e, casa.estilo) });
  for (const t of tubosDe(casa, hogar.suyos().filter(estan)))
    if (t.piso === p) todo.push({ z: t.z, pintar: (_, v) => pintarTubo(v, t, casa) });
  todo.sort((a, b) => b.z - a.z);
  for (let k = 0; k < todo.length; k += DE_A) {
    const tanda = todo.slice(k, k + DE_A);
    for (const ctx of [atras, adelante])
      enSuCuarto(ctx, casa, p, (v) => {
        for (const c of tanda) if (c.z >= PASILLO === (ctx === atras)) c.pintar(ctx, v);
      });
    yield;
  }
}

// --- Putting one picture over another ---------------------------------------------------------------
function encimar(ctx: Lienzo, img: HTMLCanvasElement, modo?: GlobalCompositeOperation): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (modo) ctx.globalCompositeOperation = modo;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}
const multiplicar = (ctx: Lienzo, mapa: Lienzo): void => encimar(ctx, mapa.canvas, 'multiply');
/** Multiplying paints also where there was nothing: the shape is kept, to cut it out again. */
function iluminar(ctx: Lienzo, mapa: Lienzo): void {
  const forma = lienzo(ctx.canvas.width, ctx.canvas.height);
  forma.getContext('2d')!.drawImage(ctx.canvas, 0, 0);
  multiplicar(ctx, mapa);
  encimar(ctx, forma, 'destination-in');
  soltar(forma);
}
/** The light of each place, read only once: reading pixels in each frame would stop everything. */
function medirLuz(mapa: HTMLCanvasElement, { x: x0, y: y0, w, h }: Caja): Capas['sombraEn'] {
  const chico = lienzo(w / PASO, h / PASO),
    ctx = chico.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(mapa, 0, 0, chico.width, chico.height);
  const { data, width, height } = ctx.getImageData(0, 0, chico.width, chico.height);
  return (x, y) => {
    const f = limitar(Math.floor((y - y0) / PASO), 0, height - 1),
      c = limitar(Math.floor((x - x0) / PASO), 0, width - 1),
      k = 4 * (f * width + c);
    return 1 - (data[k] + data[k + 1] + data[k + 2]) / 765;
  };
}
