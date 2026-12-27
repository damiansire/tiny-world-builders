/*
 * What is painted once and stamped: the stars, the night, the page, the ink and the sheets of the ground. Each
 * one is a job, and a frame does only one: nobody feels them.
 */
import { limitar } from '../../../drawings/azar';
import type { Camara } from './camara';
import { CAPAS, type CapaDelCielo } from './cielo';
import { pintarEspacio } from './espacio';
import type { Capa } from './hoja';
import { pintarPagina } from './libro';
import type { Mundo } from './mundo';
import { soltar, type TallerDePapel } from './papel';
import type { Recortes } from './recortes';
import { pasosDelSuelo, type HojaPintada, type Paso } from './suelo';
import { pintarTinta } from './tinta';
import type { Papel } from './tipos';

export type Horno = ReturnType<typeof crearHorno>;
/** The size of the big pictures and the one of the cut-outs, in pixels for each unit. */
const GRANDES = [0.4, 1.5] as const,
  RECORTES = [0.4, 2.2] as const;
/** A size that is almost the same is not worth painting again. */
const parecida = (a: number, b: number): boolean => Math.abs(a / b - 1) < 0.05;

export function crearHorno(mundo: Mundo, camara: Camara, papel: TallerDePapel, recortes: Recortes) {
  const capas = CAPAS(),
    cielo: CapaDelCielo[] = [],
    tareas: (() => void)[] = [];
  let e = 0,
    espacio: HTMLCanvasElement | null = null,
    libro: Capa | null = null,
    tinta: Capa | null = null,
    /** What was written, and the size, when the ink was painted. */
    conTinta: readonly [escrito: unknown, e: number] = [null, 0];
  let suelo: readonly HojaPintada[] = [],
    /** The ground is changed when all of its sheets are ready. */
    hechas: HojaPintada[] = [],
    faltan: Paso[] = [],
    /** The world of the last ground that was asked for, and its size. */
    pedido: readonly [Papel | null, e: number] = [null, 0];

  function pedirSuelo(p: Papel): void {
    if (pedido[0] === p && pedido[1] === e) return;
    pedido = [p, e];
    const antes = [...hechas, ...suelo];
    faltan = pasosDelSuelo(p, e, antes, papel, recortes);
    // What was painted for a ground that nobody will see.
    const sirven = new Set([...suelo, ...faltan.map((q) => q.lista)]);
    for (const q of hechas) if (!sirven.has(q)) soltar(q.img);
    hechas = [];
  }
  function unaHoja(): void {
    for (let paso = faltan.shift(); paso; paso = faltan.shift()) {
      hechas.push(paso.lista ?? paso.pintar());
      if (!paso.lista) break;
    }
    if (faltan.length) return;
    for (const q of suelo) if (!hechas.includes(q)) soltar(q.img);
    suelo = hechas;
    hechas = [];
  }
  /** False when the ink that is painted is already the one of now. */
  function hornearTinta(): boolean {
    const escrito = mundo.tintas();
    if (conTinta[0] === escrito && conTinta[1] === e) return false;
    if (tinta) soltar(tinta.img);
    tinta = pintarTinta(e, mundo.foto());
    conTinta = [escrito, e];
    return true;
  }
  return {
    cielo: () => cielo,
    espacio: () => espacio,
    libro: () => libro,
    tinta: () => tinta,
    suelo: () => suelo,
    /** The nearest edge of the sheet of that level. */
    bordeDe: (nivel: number): number => suelo.find((q) => q.nivel === nivel)?.z ?? 0,
    /** The ground of that world at the size of now. When it is already asked for, nothing happens. */
    pedirSuelo,
    hornearTinta,
    /** There is ground that is still not painted. */
    faltaSuelo: () => faltan.length > 0,
    trabaja: () => faltan.length > 0 || tareas.length > 0,
    otroTamano(): void {
      if (espacio) soltar(espacio);
      espacio = pintarEspacio(camara.ancho(), camara.alto(), camara.dpr());
    },
    /** Paints everything again when the size on the screen is another one. True when the cut-outs are old. */
    pedirEscala(): boolean {
      const n = camara.resolucion(),
        chica = limitar(n, ...RECORTES),
        grande = limitar(n, ...GRANDES),
        viejos = !parecida(chica, papel.escala());
      if (viejos) papel.aEscala(chica);
      if (parecida(grande, e)) return viejos;
      e = grande;
      tareas.length = 0;
      capas.forEach((pintar, k) =>
        tareas.push(() => {
          const antes = cielo[k];
          cielo[k] = pintar(e, papel);
          if (antes) soltar(antes.img);
        }),
      );
      tareas.push(() => {
        if (libro) soltar(libro.img);
        libro = pintarPagina(e, papel);
      });
      tareas.push(() => {
        // The ink that nobody sees waits until the book closes.
        if (!mundo.abierto()) hornearTinta();
      });
      return viejos;
    },
    /** One more job, after the ones that wait. */
    encargar(tarea: () => void): void {
      tareas.push(tarea);
    },
    /** Does one job. True when something that is seen changed. */
    avanzar(): boolean {
      if (faltan.length) {
        unaHoja();
        return !faltan.length;
      }
      const tarea = tareas.shift();
      tarea?.();
      return tarea !== undefined;
    },
    destruir(): void {
      tareas.length = faltan.length = 0;
      soltar(...[...cielo, ...suelo, ...hechas].map((q) => q.img));
      for (const c of [espacio, libro?.img, tinta?.img]) if (c) soltar(c);
    },
  };
}
