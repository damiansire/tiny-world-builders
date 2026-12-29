/*
 * The ground is one picture. From the lowest height to the highest one: the wall of the step, what is flat on it
 * and the shades that fall there. When something changes, only the part around it is painted again.
 */
import { COLOR_DE_SOMBRA, SOL, pintarSombras, type Sombra } from './sombras';
import { ESCALON, P, U } from './iso';
import { trazar } from './contorno';
import { PASTO, pintarEscalon } from './escalones';
import { CAJA, crearPasto, pintarLosa } from './losa';
import { EN_OBRA, bloque, piso, xDe, yDe, celda } from './mapa';
import type { Mundo } from './mundo';
import { pintarAgua, pintarCalle, pintarHuerta, pintarPlaza } from './pisos';
import { pintarDetalle, pintarManchas, pintarOrilla } from './pradera';
import type { Nivel, Relieve } from './relieve';
import type { Escalera, Lienzo } from './tipos';
import { dibujarEscalera } from './dibujo/pasos';

/** A part of the drawing, at zoom 1. */
export interface Recuadro {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}
/** A canvas with all of the drawing, and how many pixels it has for each unit. */
interface Hoja {
  readonly l: HTMLCanvasElement;
  readonly e: number;
}
/** The ground at another scale, while it is being painted: the one that there is stays until it is whole. */
interface Otra {
  readonly e: number;
  readonly losa: Hoja;
  /** Parts of the slab that are left, and then of the drawing. */
  losas: Recuadro[];
  dibujo: Hoja | null;
  faltan: Recuadro[];
}
/** How big each part is, in pixels: all of them in the same frame would stop the page. */
const PARTE = 512;
/** What a square can change around it: its height moves it up, and its shade goes to the right. */
const ALREDEDOR = { izq: 170, der: 260, arriba: 170, abajo: 90 };
export type Suelo = ReturnType<typeof crearSuelo>;

export function crearSuelo(mundo: Mundo, relieve: Relieve, sombras: () => readonly Sombra[]) {
  const pasto = crearPasto();
  let losa: Hoja | null = null,
    dibujo: Hoja = { l: document.createElement('canvas'), e: 0 },
    otra: Otra | null = null;

  /** From the units of the drawing at zoom 1 to the pixels of the picture. */
  function preparar(e: number, l = document.createElement('canvas')): Hoja {
    l.width = Math.ceil((CAJA.x1 - CAJA.x0) * e);
    l.height = Math.ceil((CAJA.y1 - CAJA.y0) * e);
    l.getContext('2d')!.setTransform(e, 0, 0, e, -CAJA.x0 * e, -CAJA.y0 * e);
    return { l, e };
  }
  /** The memory of a canvas is given back late if it is only let go. */
  const soltar = (h: Hoja | null | undefined): void => {
    if (h) h.l.width = h.l.height = 0;
  };
  function soltarOtra(): void {
    if (otra && otra.losa !== losa) soltar(otra.losa);
    soltar(otra?.dibujo);
    otra = null;
  }
  /** All of a drawing in parts, each one on whole pixels: no line is seen between two. */
  function enPartes(e: number): Recuadro[] {
    const lado = PARTE / e,
      r: Recuadro[] = [];
    for (let y0 = CAJA.y0; y0 < CAJA.y1; y0 += lado)
      for (let x0 = CAJA.x0; x0 < CAJA.x1; x0 += lado)
        r.push({ x0, y0, x1: x0 + lado, y1: y0 + lado });
    return r;
  }
  function dentroDe(c: Lienzo, R: Recuadro, f: () => void): void {
    c.save();
    c.beginPath();
    c.rect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
    c.clip();
    f();
    c.restore();
  }
  const escalera = (c: Lienzo, { x, y, a, b, sube }: Escalera, z: number): void => {
    c.save();
    c.translate(...P((x + 0.5) * U, (y + 0.5) * U, z));
    dibujarEscalera(c, a, b, sube * ESCALON);
    c.restore();
  };

  function pintar({ l }: Hoja, R: Recuadro): void {
    const c = l.getContext('2d')!;
    dentroDe(c, R, () => pintarEn(c, R));
  }
  function pintarEn(c: Lienzo, R: Recuadro): void {
    const seVe = (x: number, y: number, m = 0): boolean =>
      x > R.x0 - m && x < R.x1 + m && y > R.y0 - m && y < R.y1 + m;
    const celdaVista = (z: number, m: number) => (s: number) =>
      seVe(...P((xDe(s) + 0.5) * U, (yDe(s) + 0.5) * U, z), m);
    c.clearRect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
    if (losa) c.drawImage(losa.l, CAJA.x0, CAJA.y0, losa.l.width / losa.e, losa.l.height / losa.e);
    c.save();
    c.clip(pasto);
    c.fillStyle = PASTO[0];
    c.fill(pasto);
    pintarManchas(c, seVe);
    c.lineWidth = 9;
    c.strokeStyle = '#c8eaa6';
    c.stroke(pasto);
    c.restore();
    pintarOrilla(c, seVe);

    const charco = relieve.charco();
    if (charco) {
      c.save();
      c.clip(pasto);
      pintarAgua(c, charco);
      c.restore();
    }
    const caen = sombras().filter(({ pie: [[x, y]], z }) => seVe(...P(x, y, z), 260));
    for (const n of relieve.niveles()) {
      if (n.nivel) subir(c, n, (x, y) => seVe(x, y, 40));
      const { z, nivel, celdas, tapa } = n;
      for (const s of celdas) if (vacia(s) && celdaVista(z, 60)(s)) pintarDetalle(c, s, z, nivel);
      const calle = relieve.calles()[nivel],
        huerta = relieve.huertas()[nivel];
      if (calle) pintarCalle(c, calle.forma, [...calle.celdas].filter(celdaVista(z, 60)), z);
      for (const p of mundo.plazas()) if (celdas.has(celda(p.x, p.y))) pintarPlaza(c, p, z);
      if (huerta) pintarHuerta(c, huerta.forma, [...huerta.celdas].filter(celdaVista(z, 60)), z);
      c.save();
      c.clip(nivel ? tapa : pasto);
      pintarSombras(
        c,
        caen.filter((s) => s.z === z),
      );
      c.restore();
      // The stairs that come towards us are over this height; the others are behind the next step.
      for (const s of mundo.escaleras())
        if (s.a + s.b > 0 && celdas.has(celda(s.x, s.y))) escalera(c, s, z);
    }
  }
  function subir(c: Lienzo, n: Nivel, seVe: (x: number, y: number) => boolean): void {
    c.save();
    c.clip(pasto);
    c.fillStyle = COLOR_DE_SOMBRA;
    c.fill(trazar(n.lazos, n.z - ESCALON, SOL[0] * ESCALON * 1.4, SOL[1] * ESCALON * 1.4));
    c.restore();
    pintarEscalon(c, n, n.nivel, seVe);
    for (const s of mundo.escaleras()) {
      const desde = piso(mundo.terreno(), celda(s.x, s.y));
      if (s.a + s.b < 0 && desde + s.sube === n.nivel) escalera(c, s, desde * ESCALON);
    }
  }
  const vacia = (s: number): boolean =>
    !mundo.calles().has(s) &&
    !mundo.huertos().has(s) &&
    !mundo.ocupadas().has(s) &&
    !EN_OBRA.has(s);

  // --- What changed -----------------------------------------------------------------------------------
  let firmas = new Map<number, string>();
  /** All that is seen of each square on the ground, in one text. */
  function firmar(): Map<number, string> {
    const nuevas = new Map<number, string>(),
      sumar = (s: number, que: string): void => {
        nuevas.set(s, (nuevas.get(s) ?? '') + que);
      };
    for (const [s, h] of mundo.terreno()) sumar(s, `h${h}`);
    for (const s of mundo.calles()) sumar(s, 'c');
    for (const s of mundo.huertos()) sumar(s, 'u');
    for (const p of mundo.plazas()) sumar(celda(p.x, p.y), 'p');
    for (const p of mundo.picos()) sumar(celda(p.x, p.y), 'm');
    for (const f of mundo.farolas()) sumar(celda(f.x, f.y), `f${f.a}${f.b}`);
    for (const f of mundo.cercas()) sumar(celda(f.x, f.y), `v${f.a}${f.b}`);
    for (const [s, tipo] of mundo.plantas()) sumar(s, tipo);
    for (const h of mundo.casas()) {
      const suyas = bloque(h, 2),
        nivel = Math.max(...suyas.map((s) => piso(mundo.terreno(), s)));
      for (const s of suyas) sumar(s, `${h.estilo}${h.pisos},${nivel}`);
    }
    return nuevas;
  }
  /** The box around the squares that are not as they were, or null. */
  function cambio(): Recuadro | null {
    const antes = firmas;
    firmas = firmar();
    const mudadas = [...new Set([...antes.keys(), ...firmas.keys()])].filter(
      (s) => antes.get(s) !== firmas.get(s),
    );
    if (!mudadas.length) return null;
    const puntos = mudadas.map((s) => P((xDe(s) + 0.5) * U, (yDe(s) + 0.5) * U)),
      xs = puntos.map((p) => p[0]),
      ys = puntos.map((p) => p[1]),
      // On whole pixels of the picture: a border that falls in the middle of one leaves a line.
      { e } = dibujo,
      justo = (n: number, desde: number): number => desde + Math.round((n - desde) * e) / e;
    return {
      x0: justo(Math.min(...xs) - ALREDEDOR.izq, CAJA.x0),
      y0: justo(Math.min(...ys) - ALREDEDOR.arriba, CAJA.y0),
      x1: justo(Math.max(...xs) + ALREDEDOR.der, CAJA.x0),
      y1: justo(Math.max(...ys) + ALREDEDOR.abajo, CAJA.y0),
    };
  }

  const seTocan = (a: Recuadro, b: Recuadro): boolean =>
    a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

  return {
    get dibujo(): HTMLCanvasElement {
      return dibujo.l;
    },
    /** How many pixels of the picture there are for each unit. */
    escala: () => dibujo.e,
    /** The one that it will have when what is being painted is whole. */
    escalaQueViene: () => otra?.e ?? dibujo.e,
    /** Paints everything now, `e` pixels for each unit. */
    entero(e: number): void {
      soltarOtra();
      losa = preparar(e, losa?.l);
      pintarLosa(losa.l.getContext('2d')!);
      firmas = firmar();
      dibujo = preparar(e, dibujo.l);
      pintar(dibujo, CAJA);
    },
    /** From now on it is painted again at another scale, a part in each frame. */
    empezar(e: number): void {
      soltarOtra();
      // Back at the one that is seen. If its slab is already gone, what changed since then is on another one.
      if (e === dibujo.e && losa?.e === e) return;
      otra = { e, losa: preparar(e), losas: enPartes(e), dibujo: null, faltan: enPartes(e) };
    },
    /** Paints the next part. True when it was the last one, and the picture is the new one. */
    seguir(): boolean {
      if (!otra) return false;
      const c = otra.losa.l.getContext('2d')!,
        // The slab is a few big shapes: some parts of it are not longer than one of the drawing.
        ahora = otra.losas.splice(0, 4);
      if (ahora.length) {
        const [{ x0, y0 }] = ahora,
          { x1, y1 } = ahora[ahora.length - 1];
        // The ones of the same row, together.
        if (y1 - y0 < (PARTE * 1.5) / otra.e) dentroDe(c, { x0, y0, x1, y1 }, () => pintarLosa(c));
        else for (const R of ahora) dentroDe(c, R, () => pintarLosa(c));
        return false;
      }
      if (!otra.dibujo) {
        // The new slab also serves the old picture, if something changes meanwhile.
        soltar(losa);
        ({ losa } = otra);
        otra.dibujo = preparar(otra.e);
      }
      const R = otra.faltan.shift();
      if (R) pintar(otra.dibujo, R);
      if (otra.faltan.length) return false;
      soltar(dibujo);
      ({ dibujo } = otra);
      otra = null;
      return true;
    },
    /** Something is still being painted. */
    falta: () => !!otra,
    /** Paints what changed, and says where that was. */
    retocar(): Recuadro | null {
      const R = cambio();
      if (!R) return null;
      pintar(dibujo, R);
      if (otra?.dibujo) {
        const quedan = new Set(otra.faltan.map(({ x0, y0 }) => `${x0},${y0}`));
        otra.faltan.push(
          ...enPartes(otra.e).filter((p) => seTocan(p, R) && !quedan.has(`${p.x0},${p.y0}`)),
        );
      }
      return R;
    },
    destruir(): void {
      soltarOtra();
      soltar(losa);
      soltar(dibujo);
    },
  };
}
