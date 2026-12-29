/*
 * The islands, each one with the light of now. What the hand changed is lit in the same frame; when it is the hour
 * that changed all of them have to be lit again, and they take turns. A picture with light is as big as the one
 * without it, so only the islands that are seen have one.
 */
import type { Camara } from '../../floating-islands/engine/camara';
import type { Cosa } from '../../floating-islands/engine/cosas';
import type { Retrato } from '../../floating-islands/engine/dibujar-cosa';
import type { Hoja, Pintada } from '../../floating-islands/engine/pintura';
import { juntas } from '../../floating-islands/engine/parche';
import { conMargen, enElPasto } from '../../floating-islands/engine/pintar';
import { enCampo } from '../../floating-islands/engine/suelo';
import type { Caja } from '../../floating-islands/engine/tipos';
import { columnaDe, reflejoDe, type Aguas } from './agua';
import type { Cuantas, EstampasConLuz } from './estampas';
import type { Faro } from './faros';
import { charcoDe, crearLuzDeIsla, type ConSombra, type Reflejada } from './isla';
import type { Mundo } from './mundo';
import { nuevoLienzo, type Talleres } from './talleres';

interface Encendida {
  /** The picture without light that it was made from, and the things that were standing on it. */
  readonly de: Hoja;
  readonly firma: number;
  /** Without all the drawings of the things, there are some without a shadow. */
  readonly completos: boolean;
  /** Where there is a shadow, a reflection or the light of a lamp. The same name leaves the same in the same place. */
  readonly huellas: ReadonlyMap<string, Caja>;
  readonly hoja: Hoja;
  readonly aguas: Aguas;
  /** The hour that it has, and how many had been lit before it. */
  readonly sello: number;
  readonly turno: number;
}
/** One that has the light of another hour. */
interface Vieja {
  readonly seVe: boolean;
  readonly turno: number;
  readonly mide: number;
  encender(): void;
}
/** From the edge of the window, in units of the world: what is seen, with all that falls from it and floats. */
const SE_VE = [10, 320] as const,
  /** Here the hand can bring it in a moment. */
  CERCA = [160, 420] as const;
/** How wide the light of the edge is: a bit more than the widest one that `alumbrarIsla` paints. */
const FILO = 22;
/** What is this far behind the shore, or less, is seen in the water. */
const DETRAS = [26, 60, 100];

export function crearEncendidas(
  mundo: Mundo,
  talleres: Talleres,
  estampas: EstampasConLuz,
  retratoDe: (o: Cosa) => Retrato | null,
  camara: Camara,
) {
  const { alumbrarIsla, sombraDe, seTiende } = crearLuzDeIsla(mundo, talleres),
    firmas = new WeakMap<readonly Cosa[], number>();
  let hechas = new Map<number, Encendida>(),
    turno = 0;

  /** Whether a picture is this near of the window. */
  function aMenosDe([ladea, sube]: readonly [number, number], { x, y, w, h }: Hoja): boolean {
    const { cam } = camara,
      { w: ancho, h: alto } = camara.tamano(),
      mx = ancho / 2 / cam.e + ladea,
      my = alto / 2 / cam.e + sube;
    return x < cam.x + mx && x + w > cam.x - mx && y < cam.y + my && y + h > cam.y - my;
  }
  /** Nobody uses them any more. The memory of a canvas is given back late if it is only let go. */
  function soltar(vieja: Encendida, nueva?: Encendida): void {
    if (vieja.hoja.c !== nueva?.hoja.c) vieja.hoja.c.width = 0;
    for (const [z, m] of vieja.aguas) if (m.c !== nueva?.aguas.get(z)?.c) m.c.width = 0;
  }
  /** A number that changes when something appears, goes or moves. */
  function firmaDe(suyas: readonly Cosa[]): number {
    let r = firmas.get(suyas);
    if (r !== undefined) return r;
    r = suyas.length;
    for (const o of suyas) {
      const alto = o.tipo === 'casa' ? o.casa.pisos * o.casa.lado : 0;
      for (const v of [o.x, o.y, o.z, alto, o.tipo.length])
        r = (Math.imul(r, 31) + Math.round(v * 4)) | 0;
    }
    firmas.set(suyas, r);
    return r;
  }
  /** Where a picture is not as its light was made, or nothing when all of it has to be lit. */
  function zonaDe(
    vieja: Encendida,
    { hoja, huellas, sello, completos }: Omit<Encendida, 'aguas' | 'turno'>,
    { isla }: Pintada,
  ): { readonly zona: Caja | null } | null {
    const { vez, parche, cw, ch, x, y } = hoja,
      antes = vieja.hoja;
    if (vieja.sello !== sello || vieja.completos !== completos) return null;
    if (antes.cw !== cw || antes.ch !== ch || antes.x !== x || antes.y !== y) return null;
    if (vez !== antes.vez && parche?.de !== antes.vez) return null;
    const cajas = vez === antes.vez ? [] : [parche!.zona];
    for (const [n, caja] of huellas) if (!vieja.huellas.has(n)) cajas.push(caja);
    for (const [n, caja] of vieja.huellas) if (!huellas.has(n)) cajas.push(caja);
    if (!cajas.length) return { zona: null };
    const zona = conMargen(cajas.reduce(juntas), 2);
    // The light of the edge goes some way in from it.
    return { zona: enElPasto(isla, zona) ? zona : conMargen(zona, FILO) };
  }
  function encender(
    p: Pintada,
    de: Hoja,
    suyas: readonly Cosa[],
    faros: readonly Faro[],
    { firma, completos }: Pick<Encendida, 'firma' | 'completos'>,
    vieja?: Encendida,
  ): Encendida {
    const { agua } = mundo.reflejo(),
      noche = mundo.oscuro() > 0.05,
      huellas = new Map<string, Caja>(),
      sombras: ConSombra[] = [],
      reflejadas: Reflejada[] = [],
      enElAgua: (readonly [Retrato, number])[] = [];
    for (const o of suyas) {
      // A water lily is lying on the water: it has neither.
      const r = o.tipo === 'planta' && o.planta === 'nenufar' ? null : retratoDe(o);
      if (!r) continue;
      const { x, y, z } = o,
        suya = { x, y, z, silueta: estampas.sinLuz(r) },
        nombre = [r.clave, x, y, z].join();
      sombras.push(suya);
      huellas.set(`sombra ${nombre}`, sombraDe(suya));
      if (DETRAS.some((d) => enCampo(agua, x, y + d) > 4)) {
        const otra = { ...suya, estampa: () => estampas.de(r.clave, r.caja, r.dibujar, x) };
        reflejadas.push(otra);
        enElAgua.push([r, x]);
        huellas.set(`reflejo ${nombre}`, reflejoDe(otra));
      }
    }
    if (noche)
      for (const f of faros) {
        const nombre = [f.x, f.sy, f.z, f.r, f.a, f.color].join();
        huellas.set(`charco ${nombre}`, charcoDe(f));
        if (seTiende(f)) huellas.set(`columna ${nombre}`, columnaDe(f));
      }
    const ahora = { de, firma, completos, huellas, hoja: de, sello: mundo.paso() },
      cambia = vieja && zonaDe(vieja, ahora, p);
    if (vieja && cambia && !cambia.zona)
      return { ...vieja, ...ahora, hoja: { ...de, c: vieja.hoja.c } };
    const { cw, ch } = de,
      antes = vieja?.hoja,
      cabe =
        antes &&
        antes.c.width >= cw &&
        antes.c.height >= ch &&
        antes.c.width * antes.c.height < cw * ch * 1.4,
      // The hand is making land: with some room, the next frame does not need another one.
      crece =
        antes && antes.w !== de.w && Math.abs(antes.cw / antes.w - cw / de.w) < 0.01 ? 1.08 : 1,
      c = cabe ? antes.c : nuevoLienzo(cw * crece, ch * crece),
      aguas: Aguas = new Map(vieja?.aguas);
    estampas.conTiempo(() => {
      // What is seen in the water needs its light before.
      estampas.preparar(enElAgua);
      alumbrarIsla(c.getContext('2d')!, p, de, sombras, reflejadas, faros, aguas, cambia?.zona);
    });
    const nueva = { ...ahora, hoja: { ...de, c }, aguas, turno: turno++ };
    if (vieja) soltar(vieja, nueva);
    return nueva;
  }

  return {
    hojaDe: ({ vaiven: { n } }: Pintada): Hoja | null => hechas.get(n)?.hoja ?? null,
    /** What the hour changed waits for its turn, unless it is `todo`. */
    avanzar(
      pintadas: readonly Pintada[],
      cosas: readonly (readonly Cosa[])[],
      faros: readonly (readonly Faro[])[],
      completos: boolean,
      cuantas: Cuantas,
    ): void {
      const antes = hechas,
        viejas: Vieja[] = [];
      hechas = new Map();
      pintadas.forEach((p, i) => {
        const { hoja, escala, vaiven } = p,
          ya = antes.get(vaiven.n),
          suyas = cosas[i] ?? [];
        if (hoja && !aMenosDe(CERCA, hoja)) return;
        if (ya) hechas.set(vaiven.n, ya);
        if (!hoja) return;
        const firma = firmaDe(suyas) + (completos ? 1 : 0),
          seVe = aMenosDe(SE_VE, hoja),
          encenderla = () =>
            hechas.set(
              vaiven.n,
              encender(p, hoja, suyas, faros[i] ?? [], { firma, completos }, ya),
            );
        // At scale 0 it is about to be painted again: then it will have its light.
        if (ya ? escala && (ya.de !== hoja || ya.firma !== firma) : seVe) encenderla();
        else if (escala && ya?.sello !== mundo.paso())
          viejas.push({
            seVe,
            turno: ya?.turno ?? -1,
            mide: hoja.cw * hoja.ch,
            encender: encenderla,
          });
      });
      for (const [n, v] of antes) if (!hechas.has(n)) soltar(v);
      if (cuantas === 'ninguna') return;
      // The one that has waited longest goes first: if the hand does not stop, all of them move forward.
      viejas.sort((a, b) => Number(b.seVe) - Number(a.seVe) || a.turno - b.turno);
      // In each frame as much ground as the biggest one has: the small ones go together.
      let caben = cuantas === 'todas' ? Infinity : Math.max(...viejas.map((v) => v.mide));
      for (const v of viejas) {
        caben -= v.mide;
        if (caben < 0) break;
        v.encender();
      }
    },
    destruir(): void {
      for (const v of hechas.values()) soltar(v);
      hechas.clear();
    },
  };
}
