/* Each island in its own picture. While nothing of it changes, a frame only stamps it. */
import { TAU } from '../../../drawings/pincel';
import { onChange } from '../../../kit/on-change';
import type { crearCosas } from './cosas';
import type { Mundo } from './mundo';
import { OBRAS } from './obras';
import { sombraDeCasa } from './casas';
import { escaleraALaVista } from './detras';
import { juntas, loQueCambia } from './parche';
import { pintarIsla, type Capa, type Nivel, type Sombra } from './pintar';
import { PLANTAS } from './plantas';
import type { Estampa } from './estampas';
import type { Cosa } from './cosas';
import { ALTO, K, dentro, hash } from './suelo';
import type { Caja, Isla, Linea, Punto } from './tipos';

/** How an island floats. It outlives the island: one that grew goes on from where it was. */
export interface Vaiven {
  readonly n: number;
  readonly fase: number;
  readonly ritmo: number;
  readonly nace: number;
  /** Where a push has it, and how fast it moves. */
  y: number;
  v: number;
  /** How far down it is now. */
  dy: number;
}
export interface Hoja extends Estampa {
  readonly cw: number;
  readonly ch: number;
  /** A new one each time that it is painted, also when only a part of it was. */
  readonly vez: number;
  /** When it was only a part: the one that it was before, and where it is different. */
  readonly parche: { readonly de: number; readonly zona: Caja } | null;
}
export interface Pintada {
  readonly firma: number;
  readonly isla: Isla;
  readonly capa: Capa;
  readonly vaiven: Vaiven;
  hoja: Hoja | null;
  /** The scale at which it was painted, or 0 when it has to be painted again. */
  escala: number;
  /** Where its picture is not as it has to be. Without it, all of it. */
  zona: Caja | null;
}
/** No picture is bigger than this: a phone does not have memory for it. */
const TOPE_DE_PIXELES = 11e6;

export function crearPintura(
  mundo: Mundo,
  cosas: ReturnType<typeof crearCosas>,
  reloj: () => number,
  empezo: () => boolean,
  alCambiar: () => void,
  conSombras = true,
) {
  let vaivenes = new Map<Isla, Vaiven>(),
    pintadas: Pintada[] = [],
    pendientes: Pintada[] = [],
    siguiente = 1,
    veces = 0,
    descansa = 0,
    res = 1;
  const libres: HTMLCanvasElement[] = [];

  function emparejar(islas: readonly Isla[]): void {
    const antes = [...vaivenes],
      usados = new Set<Vaiven>();
    vaivenes = new Map();
    for (const s of [...islas].sort((a, b) => b.area - a.area)) {
      const suyo = antes
        .filter(
          ([v, e]) =>
            !usados.has(e) && (dentro(s.puntos, ...anclaDe(v)) || dentro(v.puntos, ...anclaDe(s))),
        )
        .sort((a, b) => b[0].area - a[0].area)[0]?.[1];
      if (suyo) usados.add(suyo);
      vaivenes.set(s, suyo ?? nuevoVaiven());
    }
  }
  function nuevoVaiven(): Vaiven {
    const n = siguiente++;
    return {
      n,
      y: 0,
      v: 0,
      dy: 0,
      fase: hash(siguiente, 1, 200) * TAU,
      ritmo: 0.55 + hash(siguiente, 2, 200) * 0.3,
      nace: empezo() ? reloj() : -99,
    };
  }

  const cajaDe = (isla: Isla) => {
    const m = 46;
    return {
      x0: isla.caja.x0 - m,
      x1: isla.caja.x1 + m,
      y0: isla.caja.y0 * K - (isla.lomas.length ? ALTO : 0) - 40,
      y1: isla.caja.y1 * K + isla.fondo * 1.28 + 24,
    };
  };
  function escalaDe(isla: Isla): number {
    const { x0, x1, y0, y1 } = cajaDe(isla);
    return Math.min(res, Math.sqrt(TOPE_DE_PIXELES / ((x1 - x0) * (y1 - y0))));
  }
  function pintar(p: Pintada): void {
    const { hoja } = p;
    if (hoja && p.zona && Math.abs(hoja.cw / hoja.w - escalaDe(p.isla)) < 1e-6) {
      p.hoja = remendar(p, hoja, p.zona);
      p.escala = escalaDe(p.isla);
      p.zona = null;
      return;
    }
    const { x0, x1, y0, y1 } = cajaDe(p.isla),
      e = escalaDe(p.isla),
      cw = Math.ceil((x1 - x0) * e),
      ch = Math.ceil((y1 - y0) * e);
    // While the hand makes land this happens on each frame: the big pictures are used again, not thrown away.
    const k = libres.findIndex(
      (c) => c.width >= cw && c.height >= ch && c.width * c.height < cw * ch * 1.8 + 90000,
    );
    const c = k >= 0 ? libres.splice(k, 1)[0] : document.createElement('canvas'),
      g = c.getContext('2d')!;
    if (k >= 0) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
    } else {
      c.width = Math.ceil(cw * 1.08);
      c.height = Math.ceil(ch * 1.08);
    }
    g.setTransform(e, 0, 0, e, -x0 * e, -y0 * e);
    pintarIsla(g, p.isla, p.capa, p.vaiven.n, conSombras ? undefined : 'transparent');
    if (hoja && !pintadas.some((o) => o !== p && o.hoja === hoja)) {
      libres.push(hoja.c);
      if (libres.length > 3) libres.shift();
    }
    p.hoja = { c, cw, ch, x: x0, y: y0, w: cw / e, h: ch / e, vez: ++veces, parche: null };
    p.escala = e;
    p.zona = null;
  }
  /** Paints again only what changed, on the same picture. */
  function remendar({ isla, capa, vaiven }: Pintada, hoja: Hoja, zona: Caja): Hoja {
    const { c, cw, ch, x, y, w } = hoja,
      e = cw / w,
      g = c.getContext('2d')!,
      // In whole pixels: the edge of the patch is not seen.
      px = Math.max(0, Math.floor((zona.x0 - x) * e)),
      py = Math.max(0, Math.floor((zona.y0 - y) * e)),
      pw = Math.min(cw, Math.ceil((zona.x1 - x) * e)) - px,
      ph = Math.min(ch, Math.ceil((zona.y1 - y) * e)) - py;
    if (pw <= 0 || ph <= 0) return hoja;
    const entera = {
      x0: x + px / e,
      y0: y + py / e,
      x1: x + (px + pw) / e,
      y1: y + (py + ph) / e,
    };
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.rect(px, py, pw, ph);
    g.clip();
    g.clearRect(px, py, pw, ph);
    g.setTransform(e, 0, 0, e, -x * e, -y * e);
    pintarIsla(g, isla, capa, vaiven.n, conSombras ? undefined : 'transparent', entera);
    g.restore();
    return { ...hoja, vez: ++veces, parche: { de: hoja.vez, zona: entera } };
  }
  /** Where the picture that there is differs from what it has to be, when it is worth to keep it. */
  function zonaDe(isla: Isla, capa: Capa, vieja: Pintada | undefined): Caja | null {
    if (!vieja?.hoja || vieja.isla !== isla || vieja.hoja.w <= 0) return null;
    // One that is still waiting has its own.
    if (!vieja.escala && !vieja.zona) return null;
    if (vieja.escala && vieja.escala !== escalaDe(isla)) return null;
    const cambia = loQueCambia(vieja.capa, capa, isla.lomas.length > 0);
    return cambia && vieja.zona ? juntas(cambia, vieja.zona) : (cambia ?? vieja.zona);
  }

  const parar = onChange(() => {
    const islas = mundo.islas();
    if (vaivenes.size !== islas.length || islas.some((s) => !vaivenes.has(s))) emparejar(islas);
    const antes = pintadas,
      porFirma = new Map(antes.map((p) => [p.firma, p])),
      porNumero = new Map(antes.map((p) => [p.vaiven.n, p]));
    pintadas = [];
    pendientes = [];
    islas.forEach((isla, i) => {
      const capa = capaDe(mundo, isla, conSombras ? cosas()[i] : []),
        vaiven = vaivenes.get(isla)!;
      const firma = firmaDe(isla, capa, vaiven.n),
        igual = porFirma.get(firma);
      const p: Pintada = {
        firma,
        isla,
        capa,
        vaiven,
        hoja: igual?.hoja ?? porNumero.get(vaiven.n)?.hoja ?? null,
        escala: igual?.escala ?? 0,
        zona: igual ? igual.zona : zonaDe(isla, capa, porNumero.get(vaiven.n)),
      };
      pintadas.push(p);
      if (p.escala !== escalaDe(isla)) pendientes.push(p);
    });
    alCambiar();
  });

  return {
    pintadas: (): readonly Pintada[] => pintadas,
    escala(e: number): void {
      res = e;
      pendientes = pintadas.filter((p) => p.escala !== escalaDe(p.isla));
    },
    /** Paints what changed, the nearest first, for so many milliseconds. Says whether something is left. */
    avanzar(ms: number, x: number, sy: number): boolean {
      if (!pendientes.length) return false;
      const ahora = performance.now();
      if (ahora < descansa) return true;
      const lejos = ({ isla }: Pintada) => Math.hypot(isla.centro[0] - x, isla.centro[1] * K - sy);
      // First what has no picture at all, then what changed, and at the end what is only at another scale.
      const apuro = (p: Pintada) => (!p.hoja ? 0 : !p.escala ? 1 : 2);
      pendientes.sort((a, b) => apuro(a) - apuro(b) || lejos(a) - lejos(b));
      while (pendientes.length && performance.now() < ahora + ms) pintar(pendientes.shift()!);
      // A huge island takes long: while the hand changes it, the frames in between are for the rest.
      const tardo = performance.now() - ahora;
      if (tardo > ms) descansa = ahora + tardo * 3;
      return pendientes.length > 0;
    },
    destruir(): void {
      parar();
      pintadas = [];
      pendientes = [];
      vaivenes.clear();
      libres.length = 0;
    },
  };
}

const anclas = new WeakMap<Isla, Punto>();
/** A place that is inside the island for sure. */
function anclaDe(s: Isla): Punto {
  let a = anclas.get(s);
  if (!a)
    anclas.set(
      s,
      (a = dentro(s.puntos, ...s.centro) ? s.centro : [s.puntos[0][0], s.puntos[0][1] + 24]),
    );
  return a;
}

function sombraDe(o: Cosa): Sombra | null {
  const { x, y } = o;
  switch (o.tipo) {
    case 'casa':
      return { x, y, poli: sombraDeCasa(o.casa) };
    case 'planta': {
      const s = PLANTAS[o.planta].sombra;
      return s && { x, y, rx: s[0], ry: s[1] };
    }
    case 'remache':
      return { x, y: y + 8, rx: 128, ry: 30 };
    case 'fuente':
      return { x, y, poli: OBRAS.fuente.sombra! };
    case 'poste':
      return { x, y, rx: 11, ry: 4 };
    case 'obra': {
      const s = OBRAS[o.id].sombra;
      return s ? { x, y, poli: s } : { x, y, rx: 14, ry: 5 };
    }
    default:
      return null;
  }
}
/** What is painted on the ground of an island. */
function capaDe(mundo: Mundo, isla: Isla, suyas: readonly Cosa[]): Capa {
  const { x0, y0, x1, y1 } = isla.caja;
  const toca = (l: readonly (readonly number[])[]) =>
    l.some(([x, y]) => x > x0 - 60 && x < x1 + 60 && y > y0 - 60 && y < y1 + 60);
  const suya = ({ x, y }: { readonly x: number; readonly y: number }) =>
    x > x0 && x < x1 && y > y0 && y < y1 && dentro(isla.puntos, x, y);
  const { agua, honda } = mundo.orillas(),
    plazas = mundo.plazas().filter(suya),
    silvestre = mundo.silvestre().filter(suya);
  const comun = {
    agua: agua.filter(toca),
    honda: honda.filter(toca),
    caminos: mundo.camino().filter((c) => toca(c.puntos)),
  };
  const nivel = (z: number): Nivel => ({
    ...comun,
    plazas: plazas.filter((p) => p.z === z),
    silvestre: silvestre.filter((s) => s.z === z),
    sombras: suyas
      .filter((o) => o.z === z)
      .map(sombraDe)
      .filter((s) => s !== null),
  });
  return {
    bajo: nivel(0),
    alto: nivel(ALTO),
    escaleras: mundo
      .escaleras()
      .filter(suya)
      .map((e) => [e, escaleraALaVista(isla, e)]),
  };
}
/** A number that changes when something that is painted changes. */
function firmaDe(
  { puntos, hoyos, lomas }: Isla,
  { bajo, alto, escaleras }: Capa,
  n: number,
): number {
  let r = 7;
  const suma = (v: number): void => {
    r = (Math.imul(r, 31) + Math.round(v * 4)) | 0;
  };
  const linea = (l: readonly (readonly number[])[]): void => {
    suma(l.length);
    for (const p of l) for (const v of p) suma(v);
  };
  const lineas = (l: readonly Linea[]): void => {
    suma(l.length);
    l.forEach(linea);
  };
  suma(n);
  linea(puntos);
  lineas(hoyos);
  lineas(lomas.flatMap((l) => [l.puntos, ...l.hoyos]));
  lineas(bajo.agua as Linea[]);
  lineas(bajo.honda as Linea[]);
  suma(bajo.caminos.length);
  for (const c of bajo.caminos) linea(c.puntos);
  for (const { plazas, sombras, silvestre } of [bajo, alto]) {
    suma(plazas.length);
    for (const p of plazas) {
      suma(p.x);
      suma(p.y);
      suma(p.r);
      suma(p.brazos);
    }
    suma(sombras.length);
    for (const s of sombras) {
      suma(s.x);
      suma(s.y);
      suma(s.rx ?? 0);
      if (s.poli) linea(s.poli);
    }
    suma(silvestre.length);
    for (const s of silvestre) suma(s.s);
  }
  for (const [e] of escaleras) {
    suma(e.x);
    suma(e.y);
    suma(e.dx);
  }
  return r;
}
