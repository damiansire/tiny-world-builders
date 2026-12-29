/*
 * The pictures of the things that repeat, lit. Each one is painted once in its own colors, and those are lit again
 * when the hour changes: that is only laying a few layers over them, however long the drawing took.
 */
import type { Estampa, Estampas } from '../../floating-islands/engine/estampas';
import type { Retrato } from '../../floating-islands/engine/dibujar-cosa';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import { alumbrar, type SinLuz } from './alumbrar';
import type { Mundo } from './mundo';
import { crearPliegos, repartir, type Pliego } from './pliegos';
import { nuevoLienzo, type Talleres } from './talleres';
import { sinSombra, soloLuz, tenir, type Emite } from './tenir';

const VENTANAS: Emite = { '#ffd96a': '#ffb347', '#fff0b0': '#ffe08c', '#ffe08a': '#ffd070' };
/** What gives light in each drawing. The name is the first word of its key. */
const EMITE: Readonly<Record<string, Emite | undefined>> = {
  gema: VENTANAS,
  hongo: VENTANAS,
  taller: VENTANAS,
  idea: VENTANAS,
  farol: { '#ffe08a': '#ffcf6a', '#fff8d8': '#fff3c4' },
  poste: { '#ffd37a': '#ffd37a' },
  baliza: { '#ffd96a': '#ffb347', '#ff5a4a': '#ff4a3c', '#d63a3a': '#e02c38' },
  mercado: {
    '#fff6e6': '#fff0d2',
    '#6fe0b4': '#6fe0b4',
    '#ffe08a': '#ffcf5a',
    '#f2ab41': '#c97a20',
  },
  tesoreria: { '#fff8e6': '#8a6a3a' },
};
/** Thin things have a thinner edge of light: with the whole one they would be nothing but edge. */
const FINO: Readonly<Record<string, number | undefined>> = {
  farol: 0.5,
  banco: 0.5,
  poste: 0.45,
  junco: 0.36,
  helecho: 0.45,
  flores: 0.4,
  nenufar: 0.4,
};
/** From here on, something is at one side of the light and not under it. */
const BAJO_LA_LUZ = 330;
/** In the units of what a frame has to spend, what it costs to paint a picture. */
const PINTAR = 0.6;
/** Of the ones that are late, half of them are lit in each turn, and not less than these. */
const POR_TURNO = 12;
/** In frames: with nothing to light for so long, the canvases that it takes are not needed. */
const DESCANSO = 90;
/** In frames: a picture that was lit this much before another one has the light of another moment of the day. */
const DE_OTRA_HORA = 60;

/** One of its pictures, with the hour that it has and the frame when it was lit. */
interface ConLuz extends Estampa {
  pliego: Pliego;
  c: HTMLCanvasElement;
  en: NonNullable<Estampa['en']>;
  sello: number;
  cuando: number;
}
interface Ficha extends SinLuz {
  readonly retrato: Retrato;
  readonly brilla?: { readonly emite: Emite; dibujar(g: Lienzo): void };
  readonly matriz: DOMMatrix;
  readonly con: Map<number, ConLuz>;
  emi: HTMLCanvasElement | null;
}
/** How many of the ones that the hour made late: when it is their turn, only some of them. */
export type Cuantas = 'todas' | 'algunas' | 'ninguna';
/** What a frame draws, and where: what is seen in one is most likely seen in the next one. */
type Pedida = readonly [Retrato, x: number];
/** A thing at one side of the light. */
interface Pareja {
  readonly s: Ficha;
  readonly zona: number;
}
const claveDe = (s: Ficha, zona: number): string => [s.retrato.clave, zona].join();
export type EstampasConLuz = ReturnType<typeof crearEstampas>;

export function crearEstampas(mundo: Mundo, talleres: Talleres) {
  const pliegos = crearPliegos(),
    /** Pictures of another scale. The memory of a canvas is given back late if it is only let go. */
    restos: HTMLCanvasElement[] = [];
  let nuevas = new Map<string, Ficha>(),
    viejas = new Map<string, Ficha>(),
    res = 1,
    queda = 0,
    cuadro = 0,
    /** The last frame that lit some of them. */
    ultima = 0,
    pedidas: Pedida[] = [];

  function soltar(s: Ficha): void {
    // An island may still need it in this frame, for its shadow.
    restos.push(s.c);
    if (s.emi) restos.push(s.emi);
    for (const { pliego, en } of s.con.values()) pliegos.soltar(pliego, en.w * en.h);
    s.con.clear();
  }
  function ficha(retrato: Retrato): Ficha {
    const {
      clave,
      caja: [x0, y0, x1, y1],
      dibujar,
    } = retrato;
    const ya = nuevas.get(clave);
    if (ya) return ya;
    const vieja = viejas.get(clave);
    if (vieja && queda <= 0) return vieja;
    queda -= PINTAR;
    // More air around than what does not change: the light of the edge takes some.
    const m = 6,
      c = nuevoLienzo((x1 - x0) * res + 2 * m, (y1 - y0) * res + 2 * m),
      g = tenir(c.getContext('2d')!, sinSombra),
      nombre = /^[a-z]+/.exec(clave)?.[0] ?? '',
      emite = EMITE[nombre];
    g.setTransform(res, 0, 0, res, m - x0 * res, m - y0 * res);
    const matriz = g.getTransform();
    dibujar(g);
    const s: Ficha = {
      c,
      x: x0 - m / res,
      y: y0 - m / res,
      w: c.width / res,
      h: c.height / res,
      fino: FINO[nombre] ?? 1,
      claro: 0,
      matriz,
      retrato,
      brilla: emite && { emite, dibujar },
      con: new Map(),
      emi: null,
    };
    if (vieja) soltar(vieja);
    nuevas.set(clave, s);
    viejas.delete(clave);
    return s;
  }
  function loQueBrilla(s: Ficha): HTMLCanvasElement | null {
    if (!s.brilla || mundo.luz().ventanas <= 0.02) return null;
    if (!s.emi) {
      s.emi = nuevoLienzo(s.c.width, s.c.height);
      const g = tenir(s.emi.getContext('2d')!, soloLuz(s.brilla.emite));
      g.setTransform(s.matriz);
      s.brilla.dibujar(g);
    }
    return s.emi;
  }
  /** Three pictures of each thing are enough: at one side of the light, under it and at the other side. */
  function zonaDe(x: number): number {
    const d = x - mundo.astro()[0];
    return Math.abs(d) < BAJO_LA_LUZ ? 0 : Math.sign(d);
  }
  /** At night the light jumps to the other side, and the picture that was there can be from the morning. */
  function laMasNueva({ con }: Ficha, ya: ConLuz): ConLuz {
    let q = ya;
    for (const otra of con.values()) if (otra.cuando > q.cuando) q = otra;
    return q.cuando - ya.cuando > DE_OTRA_HORA ? q : ya;
  }
  /** With the light of now, all of them in as few canvases as they fit in. */
  function encender(parejas: readonly Pareja[]): void {
    for (const { sitios, w, h } of repartir(parejas, ({ s }) => s.c)) {
      const pliego = pliegos.nuevo(w, h);
      alumbrar(
        mundo,
        talleres,
        sitios.map(({ que: { s, zona }, x, y }) => ({ s, zona, x, y, brilla: loQueBrilla(s) })),
        pliego.c,
        w,
        h,
      );
      for (const { que, x, y } of sitios) {
        const { s, zona } = que,
          { width, height } = s.c,
          ya = s.con.get(zona),
          ahora = {
            pliego,
            c: pliego.c,
            en: { x, y, w: width, h: height },
            sello: mundo.paso(),
            cuando: cuadro,
          };
        pliegos.tomar(pliego, width * height);
        if (ya) {
          pliegos.soltar(ya.pliego, ya.en.w * ya.en.h);
          Object.assign(ya, ahora);
        } else s.con.set(zona, { ...ahora, x: s.x, y: s.y, w: s.w, h: s.h });
      }
    }
    if (parejas.length) ultima = cuadro;
  }
  /**
   * Lights together the ones of these that do not have the light of now: one by one, each of them would cost nearly as
   * much as all of them. The ones that have none never wait. With `sitio`, sheets that are nearly empty are left too.
   */
  function preparar(cosas: readonly Pedida[], cuantas: Cuantas, sitio = false): void {
    const miradas = new Set<string>(),
      faltan: Pareja[] = [],
      tarde: (Pareja & { readonly cuando: number })[] = [];
    const mirar = (s: Ficha, zona: number): void => {
      const q = s.con.get(zona),
        clave = claveDe(s, zona);
      if (q?.sello === mundo.paso() || miradas.has(clave)) return;
      miradas.add(clave);
      if (q) tarde.push({ s, zona, cuando: q.cuando });
      else faltan.push({ s, zona });
    };
    for (const [r, x] of cosas) mirar(ficha(r), zonaDe(x));
    // The one that has waited longest goes first: if the hand does not stop, all of them move forward.
    tarde.sort((a, b) => a.cuando - b.cuando);
    if (cuantas === 'ninguna') tarde.length = 0;
    else if (cuantas === 'algunas') tarde.splice(Math.max(POR_TURNO, Math.ceil(tarde.length / 2)));
    encender([...faltan, ...tarde, ...(sitio && pliegos.sobran() ? olvidadas(miradas) : [])]);
  }
  /** Some that nobody sees now. They do not need the light, but in another sheet they leave theirs to others. */
  function olvidadas(menos: ReadonlySet<string>): Pareja[] {
    return [...nuevas.values(), ...viejas.values()]
      .flatMap((s) => [...s.con].map(([zona, { cuando, sello }]) => ({ s, zona, cuando, sello })))
      .filter(({ s, zona, sello }) => sello !== mundo.paso() && !menos.has(claveDe(s, zona)))
      .sort((a, b) => a.cuando - b.cuando)
      .slice(0, POR_TURNO);
  }
  /** With the light of now or, when it has to wait for its turn, with the one of a moment ago. */
  function encendida(s: Ficha, x: number): Estampa {
    const zona = zonaDe(x),
      ya = s.con.get(zona);
    if (ya) return ya.sello === mundo.paso() ? ya : laMasNueva(s, ya);
    encender([{ s, zona }]);
    return s.con.get(zona)!;
  }

  const estampas: Estampas = {
    escala(e) {
      res = e;
      viejas = new Map([...viejas, ...nuevas]);
      nuevas = new Map();
    },
    cuadro(cuantas) {
      queda = cuantas / 2;
      cuadro++;
      for (const c of restos.splice(0)) c.width = 0;
    },
    de(clave, caja, dibujar, x) {
      const r = { clave, caja, dibujar };
      pedidas.push([r, x]);
      return encendida(ficha(r), x);
    },
    vaciar() {
      nuevas.clear();
      viejas.clear();
      pliegos.vaciar();
    },
  };
  return {
    ...estampas,
    /**
     * Its own colors, to make its shadow or to stop the light. Only for this frame: after a zoom, the ones of the
     * scale before lose their canvas in the next one.
     */
    sinLuz: (r: Retrato): Estampa => ficha(r),
    preparar: (cosas: readonly Pedida[]): void => preparar(cosas, 'todas'),
    /** Once in each frame, before anything is drawn: what was seen in the one before is seen again. */
    alDia(cuantas: Cuantas): void {
      const antes = pedidas;
      pedidas = [];
      preparar(antes, cuantas, cuantas !== 'ninguna');
      if (cuadro === ultima + DESCANSO) {
        pliegos.descansar();
        talleres.soltar('colores', 'ancho', 'fino');
      }
    },
    escalaDeAhora: () => res,
    zonaDe,
    /** What is seen inside of something that takes long cannot be left for later. */
    conTiempo(f: () => void): void {
      const quedaba = queda;
      queda = Math.max(queda, 30);
      f();
      queda = quedaba;
    },
  };
}
